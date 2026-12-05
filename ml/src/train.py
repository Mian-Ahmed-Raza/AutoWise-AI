"""
Model Training Module for AutoWise AI
Trains and compares multiple ML models for price prediction.
"""

import pandas as pd
import numpy as np
import joblib
import logging
from pathlib import Path
from datetime import datetime
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler, LabelEncoder, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import Ridge
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

import sys
sys.path.append(str(Path(__file__).parent))

from data_preprocessing import load_data, preprocess_data, get_feature_columns, get_target_column
from feature_engineering import engineer_features, get_numerical_features, get_categorical_features

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Output paths
MODEL_DIR = Path(__file__).parent.parent / "models"
REPORT_DIR = Path(__file__).parent.parent / "reports"

# Ensure directories exist
MODEL_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def prepare_features(df: pd.DataFrame):
    """Prepare features and target for training."""
    # Engineer features first
    df = engineer_features(df)
    
    # Select features
    numerical_features = get_numerical_features()
    categorical_features = get_categorical_features()
    
    # Filter to only available features
    numerical_features = [f for f in numerical_features if f in df.columns]
    categorical_features = [f for f in categorical_features if f in df.columns]
    
    X = df[numerical_features + categorical_features]
    y = df[get_target_column()]
    
    return X, y, numerical_features, categorical_features


def create_preprocessing_pipeline(numerical_features: list, categorical_features: list):
    """Create a preprocessing pipeline with column transformer."""
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', StandardScaler(), numerical_features),
            ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_features)
        ]
    )
    return preprocessor


def train_linear_regression(X_train, X_test, y_train, y_test, preprocessor):
    """Train and evaluate Ridge Regression."""
    logger.info("Training Ridge Regression...")
    
    pipeline = Pipeline([
        ('preprocessor', preprocessor),
        ('regressor', Ridge(alpha=1.0))
    ])
    
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    
    metrics = evaluate_model(y_test, y_pred)
    logger.info(f"Ridge Regression - R²: {metrics['r2']:.4f}, MAE: {metrics['mae']:,.0f}")
    
    return pipeline, metrics


def train_random_forest(X_train, X_test, y_train, y_test, preprocessor):
    """Train and evaluate Random Forest."""
    logger.info("Training Random Forest...")
    
    pipeline = Pipeline([
        ('preprocessor', preprocessor),
        ('regressor', RandomForestRegressor(
            n_estimators=100,
            max_depth=15,
            min_samples_split=5,
            min_samples_leaf=2,
            n_jobs=-1,
            random_state=42
        ))
    ])
    
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    
    metrics = evaluate_model(y_test, y_pred)
    logger.info(f"Random Forest - R²: {metrics['r2']:.4f}, MAE: {metrics['mae']:,.0f}")
    
    return pipeline, metrics


def train_xgboost(X_train, X_test, y_train, y_test, preprocessor):
    """Train and evaluate XGBoost."""
    try:
        from xgboost import XGBRegressor
        from sklearn.base import BaseEstimator, RegressorMixin
        
        logger.info("Training XGBoost...")
        
        # XGBoost needs native handling, so we'll fit the preprocessor separately
        X_train_processed = preprocessor.fit_transform(X_train)
        X_test_processed = preprocessor.transform(X_test)
        
        model = XGBRegressor(
            n_estimators=200,
            max_depth=8,
            learning_rate=0.1,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            n_jobs=-1
        )
        
        model.fit(X_train_processed, y_train)
        y_pred = model.predict(X_test_processed)
        
        metrics = evaluate_model(y_test, y_pred)
        logger.info(f"XGBoost - R²: {metrics['r2']:.4f}, MAE: {metrics['mae']:,.0f}")
        
        # Return the raw model and preprocessor separately for pickling
        return (model, preprocessor), metrics
        
    except ImportError:
        logger.warning("XGBoost not installed. Skipping...")
        return None, None


def train_catboost(X_train, X_test, y_train, y_test, preprocessor):
    """Train and evaluate CatBoost."""
    try:
        from catboost import CatBoostRegressor
        
        logger.info("Training CatBoost...")
        
        # CatBoost can handle categorical features directly
        # We'll use the processed features for now
        X_train_processed = preprocessor.fit_transform(X_train)
        X_test_processed = preprocessor.transform(X_test)
        
        model = CatBoostRegressor(
            iterations=200,
            depth=8,
            learning_rate=0.1,
            random_state=42,
            verbose=0
        )
        
        model.fit(X_train_processed, y_train)
        y_pred = model.predict(X_test_processed)
        
        metrics = evaluate_model(y_test, y_pred)
        logger.info(f"CatBoost - R²: {metrics['r2']:.4f}, MAE: {metrics['mae']:,.0f}")
        
        # Return the raw model and preprocessor separately for pickling
        return (model, preprocessor), metrics
        
    except ImportError:
        logger.warning("CatBoost not installed. Skipping...")
        return None, None


def evaluate_model(y_true, y_pred) -> dict:
    """Calculate and return evaluation metrics."""
    mae = mean_absolute_error(y_true, y_pred)
    rmse = np.sqrt(mean_squared_error(y_true, y_pred))
    r2 = r2_score(y_true, y_pred)
    
    # MAPE with handling for zero/near-zero values
    mask = y_true > 0
    if mask.sum() > 0:
        mape = np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100
    else:
        mape = 0
    
    return {
        'mae': mae,
        'rmse': rmse,
        'r2': r2,
        'mape': mape
    }


def compare_models(results: dict) -> str:
    """Compare model results and return the best model name."""
    best_model = None
    best_r2 = -float('inf')
    
    for model_name, metrics in results.items():
        if metrics and metrics['r2'] > best_r2:
            best_r2 = metrics['r2']
            best_model = model_name
    
    return best_model


def save_model(model_data, model_name: str):
    """Save the trained model."""
    # Handle tuple format (model, preprocessor) for XGBoost/CatBoost
    if isinstance(model_data, tuple):
        model, preprocessor = model_data
        # Save model and preprocessor separately
        model_path = MODEL_DIR / "best_model.pkl"
        preprocessor_path = MODEL_DIR / "preprocessor.pkl"
        joblib.dump(model, model_path)
        joblib.dump(preprocessor, preprocessor_path)
        logger.info(f"Model saved to {model_path}")
        logger.info(f"Preprocessor saved to {preprocessor_path}")
    else:
        # Save as pipeline for sklearn models
        model_path = MODEL_DIR / "best_model.pkl"
        joblib.dump(model_data, model_path)
        logger.info(f"Model saved to {model_path}")


def save_model_metadata(results: dict, best_model: str, feature_names: dict):
    """Save model metadata."""
    import json
    
    metadata = {
        'training_date': datetime.now().isoformat(),
        'best_model': best_model,
        'metrics': {k: v for k, v in results.items() if v},
        'numerical_features': feature_names.get('numerical', []),
        'categorical_features': feature_names.get('categorical', []),
        'reference_year': 2026
    }
    
    metadata_path = MODEL_DIR / "model_metadata.json"
    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=2)
    
    logger.info(f"Metadata saved to {metadata_path}")


def train_models():
    """Main training function."""
    logger.info("=" * 50)
    logger.info("Starting model training...")
    logger.info("=" * 50)
    
    # Load and preprocess data
    logger.info("Loading and preprocessing data...")
    df = load_data()
    df = preprocess_data(df)
    logger.info(f"Preprocessed dataset: {len(df)} rows")
    
    # Prepare features
    X, y, numerical_features, categorical_features = prepare_features(df)
    logger.info(f"Features: {len(numerical_features)} numerical, {len(categorical_features)} categorical")
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    logger.info(f"Train size: {len(X_train)}, Test size: {len(X_test)}")
    
    # Create preprocessor
    preprocessor = create_preprocessing_pipeline(numerical_features, categorical_features)
    
    # Train and evaluate models
    results = {}
    
    # Ridge Regression
    pipeline_lr, metrics_lr = train_linear_regression(X_train, X_test, y_train, y_test, preprocessor)
    results['Ridge Regression'] = metrics_lr
    
    # Random Forest
    pipeline_rf, metrics_rf = train_random_forest(X_train, X_test, y_train, y_test, preprocessor)
    results['Random Forest'] = metrics_rf
    
    # XGBoost
    pipeline_xgb, metrics_xgb = train_xgboost(X_train, X_test, y_train, y_test, preprocessor)
    if metrics_xgb:
        results['XGBoost'] = metrics_xgb
    
    # CatBoost
    pipeline_cb, metrics_cb = train_catboost(X_train, X_test, y_train, y_test, preprocessor)
    if metrics_cb:
        results['CatBoost'] = metrics_cb
    
    # Compare models
    best_model_name = compare_models(results)
    logger.info(f"\n{'=' * 50}")
    logger.info(f"Best Model: {best_model_name}")
    logger.info(f"{'=' * 50}")
    
    # Print comparison
    print("\n" + "=" * 70)
    print("MODEL COMPARISON RESULTS")
    print("=" * 70)
    print(f"{'Model':<20} {'R²':>10} {'MAE (PKR)':>15} {'RMSE (PKR)':>15} {'MAPE (%)':>10}")
    print("-" * 70)
    for model_name, metrics in results.items():
        if metrics:
            print(f"{model_name:<20} {metrics['r2']:>10.4f} {metrics['mae']:>15,.0f} {metrics['rmse']:>15,.0f} {metrics['mape']:>10.2f}")
    print("=" * 70)
    
    # Select best model pipeline
    if best_model_name == 'Ridge Regression':
        best_pipeline = pipeline_lr
    elif best_model_name == 'Random Forest':
        best_pipeline = pipeline_rf
    elif best_model_name == 'XGBoost' and pipeline_xgb:
        best_pipeline = pipeline_xgb
    elif best_model_name == 'CatBoost' and pipeline_cb:
        best_pipeline = pipeline_cb
    else:
        # Default to Random Forest if available
        best_pipeline = pipeline_rf
    
    # Save best model
    save_model(best_pipeline, best_model_name)
    
    # Save metadata
    save_model_metadata(results, best_model_name, {
        'numerical': numerical_features,
        'categorical': categorical_features
    })
    
    # Generate report
    generate_training_report(results, best_model_name, len(df))
    
    logger.info("Training complete!")
    return best_pipeline, results


def generate_training_report(results: dict, best_model: str, total_samples: int):
    """Generate a training report."""
    report_path = REPORT_DIR / "model_comparison.md"
    
    with open(report_path, 'w') as f:
        f.write("# Model Training Results - AutoWise AI\n\n")
        f.write(f"**Training Date:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
        f.write(f"**Total Samples:** {total_samples:,}\n\n")
        f.write(f"**Best Model:** {best_model}\n\n")
        
        f.write("## Model Comparison\n\n")
        f.write("| Model | R² Score | MAE (PKR) | RMSE (PKR) | MAPE (%) |\n")
        f.write("|-------|----------|-----------|------------|----------|\n")
        
        for model_name, metrics in results.items():
            if metrics:
                f.write(f"| {model_name} | {metrics['r2']:.4f} | {metrics['mae']:,.0f} | {metrics['rmse']:,.0f} | {metrics['mape']:.2f} |\n")
        
        f.write("\n## Metrics Explanation\n\n")
        f.write("- **R² Score**: Proportion of variance explained by the model (0-1, higher is better)\n")
        f.write("- **MAE**: Mean Absolute Error in PKR (lower is better)\n")
        f.write("- **RMSE**: Root Mean Squared Error in PKR (lower is better)\n")
        f.write("- **MAPE**: Mean Absolute Percentage Error (lower is better)\n")
    
    logger.info(f"Training report saved to {report_path}")


if __name__ == "__main__":
    train_models()