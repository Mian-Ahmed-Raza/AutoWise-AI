"""
Load the saved model and run inference through the training feature module.

Feature engineering is imported from ml/src so training and prediction cannot drift.
"""
import json
import logging
import sys
from pathlib import Path
from typing import Any, Dict

import joblib
import pandas as pd

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ML_SRC = BASE_DIR / "ml" / "src"
MODEL_DIR = BASE_DIR / "ml" / "models"
MODEL_PATH = MODEL_DIR / "best_model.pkl"
PREPROCESSOR_PATH = MODEL_DIR / "preprocessor.pkl"
METADATA_PATH = MODEL_DIR / "model_metadata.json"

if str(ML_SRC) not in sys.path:
    sys.path.insert(0, str(ML_SRC))

from feature_engineering import (  # noqa: E402
    engineer_features,
    get_categorical_features,
    get_numerical_features,
)


def load_model():
    model = preprocessor = metadata = None
    try:
        if MODEL_PATH.exists():
            model = joblib.load(MODEL_PATH)
            logger.info("Model loaded from %s", MODEL_PATH)
        if PREPROCESSOR_PATH.exists():
            preprocessor = joblib.load(PREPROCESSOR_PATH)
            logger.info("Preprocessor loaded from %s", PREPROCESSOR_PATH)
        if METADATA_PATH.exists():
            metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
            logger.info("Metadata loaded")
    except Exception as exc:
        logger.error("Error loading ML model: %s", exc)
    return model, preprocessor, metadata


MODEL, PREPROCESSOR, METADATA = load_model()


def prepare_input(vehicle_data: Dict[str, Any]) -> pd.DataFrame:
    """Build one model row with the same columns used at training time."""
    row = {
        "make": vehicle_data.get("make") or "Unknown",
        "model": vehicle_data.get("model") or "Unknown",
        "year": pd.to_numeric(vehicle_data.get("year"), errors="coerce"),
        "engine": pd.to_numeric(vehicle_data.get("engine"), errors="coerce"),
        "mileage": pd.to_numeric(vehicle_data.get("mileage"), errors="coerce"),
        "city": vehicle_data.get("city") or "Unknown",
        "transmission": vehicle_data.get("transmission") or "Unknown",
        "fuel": vehicle_data.get("fuel") or "Unknown",
        "body": vehicle_data.get("body") or "Unknown",
        "registered": vehicle_data.get("registered") or "Unknown",
    }
    frame = engineer_features(pd.DataFrame([row]))
    columns = get_numerical_features() + get_categorical_features()
    for column in columns:
        if column not in frame.columns:
            frame[column] = "Unknown" if column in get_categorical_features() else 0
    return frame.loc[:, columns]


def _error_band(prediction: float) -> Dict[str, Any]:
    """Use the stored test MAE as a symmetric absolute-error band.

    This is the model's average absolute miss on the held-out test set.
    It is not a prediction interval and it is not a percentage invented around the price.
    """
    if not METADATA:
        return {}
    model_name = METADATA.get("best_model")
    metrics = (METADATA.get("metrics") or {}).get(model_name) or {}
    mae = metrics.get("mae")
    if mae is None:
        return {}
    return {
        "price_low": round(max(0.0, prediction - float(mae)), 2),
        "price_high": round(prediction + float(mae), 2),
        "range_method": "held_out_test_mae",
        "range_note": (
            "Lower and upper values are the prediction minus and plus the test-set mean absolute error."
        ),
    }


def predict(vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
    if MODEL is None or PREPROCESSOR is None:
        return {
            "status": "error",
            "message": "ML model not loaded",
            "predicted_price": None,
        }

    try:
        features = prepare_input(vehicle_data)
        prediction = float(MODEL.predict(PREPROCESSOR.transform(features))[0])
        prediction = max(prediction, 0.0)
        result = {
            "status": "success",
            "predicted_price": round(prediction, 2),
            "currency": "PKR",
            "input": vehicle_data,
            **_error_band(prediction),
        }
        if METADATA:
            model_name = METADATA.get("best_model", "Unknown")
            result["model_name"] = model_name
            result["model_metrics"] = (METADATA.get("metrics") or {}).get(model_name, {})
        return result
    except Exception as exc:
        logger.error("Prediction error: %s", exc)
        return {"status": "error", "message": str(exc), "predicted_price": None}


def validate_input(vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
    errors = []
    if not isinstance(vehicle_data, dict):
        return {"valid": False, "errors": ["Request body must be an object"]}

    for field in ("make", "model", "year", "engine", "mileage", "city"):
        if vehicle_data.get(field) in (None, ""):
            errors.append(f"Missing required field: {field}")

    year = pd.to_numeric(vehicle_data.get("year"), errors="coerce")
    engine = pd.to_numeric(vehicle_data.get("engine"), errors="coerce")
    mileage = pd.to_numeric(vehicle_data.get("mileage"), errors="coerce")

    if vehicle_data.get("year") not in (None, "") and (pd.isna(year) or year < 1990 or year > 2026):
        errors.append("Year must be between 1990 and 2026")
    if vehicle_data.get("engine") not in (None, "") and (pd.isna(engine) or engine <= 0 or engine > 5000):
        errors.append("Engine capacity must be between 1 and 5000 cc")
    if vehicle_data.get("mileage") not in (None, "") and (pd.isna(mileage) or mileage <= 0 or mileage > 500000):
        errors.append("Mileage must be between 1 and 500,000 km")

    return {"valid": len(errors) == 0, "errors": errors}


def is_ready() -> bool:
    return MODEL is not None and PREPROCESSOR is not None
