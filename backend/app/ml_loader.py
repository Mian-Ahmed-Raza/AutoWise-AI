"""
Standalone ML loader for AutoWise AI backend
Loads the trained model and preprocessor without complex imports
"""
import pandas as pd
import numpy as np
import joblib
import logging
import json
from pathlib import Path
from typing import Dict, Any, List

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Paths - go up to project root (backend/app/ml_loader.py -> backend/ -> project root)
BASE_DIR = Path(__file__).parent.parent.parent
ML_MODEL_DIR = BASE_DIR / "ml" / "models"
MODEL_PATH = ML_MODEL_DIR / "best_model.pkl"
PREPROCESSOR_PATH = ML_MODEL_DIR / "preprocessor.pkl"
METADATA_PATH = ML_MODEL_DIR / "model_metadata.json"
DATA_PATH = BASE_DIR / "data" / "raw" / "pakistan_used_cars.csv"

# Reference year for vehicle age
REFERENCE_YEAR = 2026


def load_model():
    """Load the trained ML model and preprocessor."""
    model = None
    preprocessor = None
    metadata = None
    
    try:
        if MODEL_PATH.exists():
            model = joblib.load(MODEL_PATH)
            logger.info(f"Model loaded from {MODEL_PATH}")
        
        if PREPROCESSOR_PATH.exists():
            preprocessor = joblib.load(PREPROCESSOR_PATH)
            logger.info(f"Preprocessor loaded from {PREPROCESSOR_PATH}")
        
        if METADATA_PATH.exists():
            with open(METADATA_PATH, 'r') as f:
                metadata = json.load(f)
            logger.info("Metadata loaded")
    except Exception as e:
        logger.error(f"Error loading ML model: {e}")
    
    return model, preprocessor, metadata


# Global model loading
MODEL, PREPROCESSOR, METADATA = load_model()


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create features from raw data."""
    df = df.copy()
    
    # Vehicle age
    df['vehicle_age'] = REFERENCE_YEAR - df['year']
    df['vehicle_age'] = df['vehicle_age'].clip(lower=0)
    
    # Mileage per year
    df['mileage_per_year'] = df['mileage'] / df['vehicle_age'].replace(0, 1)
    df['mileage_per_year'] = df['mileage_per_year'].clip(upper=100000)
    
    # Engine category
    conditions = [
        df['engine'] <= 800,
        (df['engine'] > 800) & (df['engine'] <= 1300),
        (df['engine'] > 1300) & (df['engine'] <= 1800),
        (df['engine'] > 1800) & (df['engine'] <= 2500),
        df['engine'] > 2500
    ]
    choices = ['<800cc', '800-1300cc', '1300-1800cc', '1800-2500cc', '>2500cc']
    df['engine_category'] = np.select(conditions, choices, default='Unknown')
    
    # Mileage category
    conditions = [
        df['mileage'] <= 30000,
        (df['mileage'] > 30000) & (df['mileage'] <= 60000),
        (df['mileage'] > 60000) & (df['mileage'] <= 100000),
        (df['mileage'] > 100000) & (df['mileage'] <= 150000),
        df['mileage'] > 150000
    ]
    choices = ['Low (<30k)', '30k-60k', '60k-100k', '100k-150k', 'High (>150k)']
    df['mileage_category'] = np.select(conditions, choices, default='Unknown')
    
    # Age category
    conditions = [
        df['vehicle_age'] <= 2,
        (df['vehicle_age'] > 2) & (df['vehicle_age'] <= 5),
        (df['vehicle_age'] > 5) & (df['vehicle_age'] <= 10),
        (df['vehicle_age'] > 10) & (df['vehicle_age'] <= 15),
        df['vehicle_age'] > 15
    ]
    choices = ['New (0-2 yrs)', 'Recent (2-5 yrs)', 'Medium (5-10 yrs)', 
               'Old (10-15 yrs)', 'Very Old (>15 yrs)']
    df['age_category'] = np.select(conditions, choices, default='Unknown')
    
    # Make model combination
    df['make_model'] = df['make'].astype(str) + '_' + df['model'].astype(str)
    
    # City tier
    major_cities = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Rawalpindi', 'Multan']
    secondary_cities = ['Peshawar', 'Gujranwala', 'Sialkot', 'Sukkur', 'Hyderabad', 'Quetta']
    conditions = [
        df['city'].isin(major_cities),
        df['city'].isin(secondary_cities),
        ~df['city'].isin(major_cities + secondary_cities)
    ]
    choices = ['Tier1', 'Tier2', 'Tier3']
    df['city_tier'] = np.select(conditions, choices, default='Unknown')
    
    return df


def get_numerical_features() -> List[str]:
    """Get numerical feature names."""
    return ['year', 'engine', 'mileage', 'vehicle_age', 'mileage_per_year']


def get_categorical_features() -> List[str]:
    """Get categorical feature names."""
    return ['make', 'model', 'transmission', 'fuel', 'body', 'city', 
            'registered', 'engine_category', 'mileage_category', 'age_category',
            'city_tier', 'make_model']


def prepare_input(vehicle_data: Dict[str, Any]) -> pd.DataFrame:
    """Prepare input data for prediction."""
    df = pd.DataFrame([vehicle_data])
    df = engineer_features(df)
    
    numerical_features = get_numerical_features()
    categorical_features = get_categorical_features()
    all_features = numerical_features + categorical_features
    
    # Add missing features with default values
    for feature in all_features:
        if feature not in df.columns:
            df[feature] = 'Unknown' if feature in categorical_features else 0
    
    # Return only the features that exist
    available_features = [f for f in all_features if f in df.columns]
    return df[available_features]


def predict(vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
    """Predict vehicle price."""
    global MODEL, PREPROCESSOR, METADATA
    
    if MODEL is None:
        return {
            'status': 'error',
            'message': 'ML model not loaded',
            'predicted_price': None
        }
    
    try:
        X = prepare_input(vehicle_data)
        
        if PREPROCESSOR is not None:
            X_processed = PREPROCESSOR.transform(X)
            prediction = MODEL.predict(X_processed)[0]
        else:
            prediction = MODEL.predict(X)[0]
        
        prediction = max(float(prediction), 0)
        
        result = {
            'status': 'success',
            'predicted_price': round(prediction, 2),
            'currency': 'PKR',
            'input': vehicle_data
        }
        
        if METADATA:
            result['model_name'] = METADATA.get('best_model', 'Unknown')
            result['model_metrics'] = METADATA.get('metrics', {}).get(
                METADATA.get('best_model', ''), {}
            )
        
        return result
        
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return {
            'status': 'error',
            'message': str(e),
            'predicted_price': None
        }


def validate_input(vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input data."""
    errors = []
    required_fields = ['make', 'model', 'year', 'engine', 'mileage', 'city']
    
    for field in required_fields:
        if field not in vehicle_data or not vehicle_data[field]:
            errors.append(f"Missing required field: {field}")
    
    if 'year' in vehicle_data:
        try:
            year = int(vehicle_data['year'])
            if year < 1990 or year > 2026:
                errors.append(f"Year must be between 1990 and 2026")
        except (ValueError, TypeError):
            errors.append("Year must be a valid number")
    
    if 'engine' in vehicle_data:
        try:
            engine = int(vehicle_data['engine'])
            if engine <= 0 or engine > 5000:
                errors.append(f"Engine capacity must be between 1 and 5000 cc")
        except (ValueError, TypeError):
            errors.append("Engine must be a valid number")
    
    if 'mileage' in vehicle_data:
        try:
            mileage = int(vehicle_data['mileage'])
            if mileage <= 0 or mileage > 500000:
                errors.append(f"Mileage must be between 1 and 500,000 km")
        except (ValueError, TypeError):
            errors.append("Mileage must be a valid number")
    
    return {'valid': len(errors) == 0, 'errors': errors}


def is_ready() -> bool:
    """Check if ML model is loaded."""
    return MODEL is not None