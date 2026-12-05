"""
Prediction Module for AutoWise AI
Provides prediction functionality using the trained model.
"""

import pandas as pd
import numpy as np
import joblib
import logging
from pathlib import Path
from typing import Dict, List, Optional, Any

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Model directory
MODEL_DIR = Path(__file__).parent.parent / "models"


class PricePredictor:
    """Predict used car prices using the trained model."""
    
    def __init__(self, model_path: str = None):
        """Initialize the predictor with a trained model."""
        self.model = None
        self.preprocessor = None
        self.metadata = None
        self.load_model(model_path)
    
    def load_model(self, model_path: str = None):
        """Load the trained model and metadata."""
        if model_path is None:
            model_path = MODEL_DIR / "best_model.pkl"
        
        logger.info(f"Loading model from {model_path}")
        
        try:
            self.model = joblib.load(model_path)
            
            # Try to load preprocessor separately
            preprocessor_path = MODEL_DIR / "preprocessor.pkl"
            if preprocessor_path.exists():
                self.preprocessor = joblib.load(preprocessor_path)
                logger.info("Model and preprocessor loaded successfully")
            else:
                logger.info("Model loaded successfully (no separate preprocessor)")
        except FileNotFoundError as e:
            logger.error(f"Model not found at {model_path}")
            raise FileNotFoundError(f"Trained model not found. Please train the model first.")
        
        # Load metadata
        metadata_path = MODEL_DIR / "model_metadata.json"
        if metadata_path.exists():
            import json
            with open(metadata_path, 'r') as f:
                self.metadata = json.load(f)
            logger.info("Model metadata loaded")
    
    def prepare_input(self, vehicle_data: Dict[str, Any]) -> pd.DataFrame:
        """
        Prepare input data for prediction.
        Converts raw input into the format expected by the model.
        """
        # Import feature engineering functions
        import sys
        sys.path.append(str(Path(__file__).parent))
        from feature_engineering import (
            engineer_features, get_numerical_features, get_categorical_features
        )
        
        # Create a DataFrame from input
        df = pd.DataFrame([vehicle_data])
        
        # Engineer features
        df = engineer_features(df)
        
        # Get feature columns
        numerical_features = get_numerical_features()
        categorical_features = get_categorical_features()
        
        # Filter to available features
        all_features = numerical_features + categorical_features
        available_features = [f for f in all_features if f in df.columns]
        
        # Ensure all required features exist
        for feature in available_features:
            if feature not in df.columns:
                df[feature] = 0  # Default value for missing features
        
        return df[available_features]
    
    def predict(self, vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict the price of a vehicle.
        
        Args:
            vehicle_data: Dictionary containing vehicle information
            
        Returns:
            Dictionary with prediction results
        """
        if self.model is None:
            raise ValueError("Model not loaded. Please load the model first.")
        
        try:
            # Prepare input
            X = self.prepare_input(vehicle_data)
            
            # Make prediction - handle both pipeline and tuple formats
            if self.preprocessor is not None:
                X_processed = self.preprocessor.transform(X)
                prediction = self.model.predict(X_processed)[0]
            else:
                prediction = self.model.predict(X)[0]
            
            # Ensure prediction is positive
            prediction = max(prediction, 0)
            
            result = {
                'predicted_price': float(prediction),
                'currency': 'PKR',
                'input': vehicle_data,
                'status': 'success'
            }
            
            # Add model info if available
            if self.metadata:
                result['model_name'] = self.metadata.get('best_model', 'Unknown')
            
            return result
            
        except Exception as e:
            logger.error(f"Prediction error: {str(e)}")
            return {
                'status': 'error',
                'message': str(e),
                'input': vehicle_data
            }
    
    def predict_batch(self, vehicles: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Predict prices for multiple vehicles."""
        results = []
        for vehicle in vehicles:
            results.append(self.predict(vehicle))
        return results
    
    def get_feature_importance(self) -> Optional[Dict[str, float]]:
        """Get feature importance if available from the model."""
        # This depends on the model type
        # For now, return None - can be enhanced later
        return None
    
    def validate_input(self, vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Validate input data and return validation results.
        
        Returns:
            Dictionary with 'valid' boolean and 'errors' list
        """
        errors = []
        
        required_fields = ['make', 'model', 'year', 'engine', 'mileage', 'city']
        
        for field in required_fields:
            if field not in vehicle_data or not vehicle_data[field]:
                errors.append(f"Missing required field: {field}")
        
        # Validate numeric fields
        if 'year' in vehicle_data:
            try:
                year = int(vehicle_data['year'])
                if year < 1990 or year > 2026:
                    errors.append(f"Year must be between 1990 and 2026, got {year}")
            except (ValueError, TypeError):
                errors.append("Year must be a valid number")
        
        if 'engine' in vehicle_data:
            try:
                engine = int(vehicle_data['engine'])
                if engine <= 0 or engine > 5000:
                    errors.append(f"Engine capacity must be between 1 and 5000 cc, got {engine}")
            except (ValueError, TypeError):
                errors.append("Engine must be a valid number")
        
        if 'mileage' in vehicle_data:
            try:
                mileage = int(vehicle_data['mileage'])
                if mileage <= 0 or mileage > 500000:
                    errors.append(f"Mileage must be between 1 and 500,000 km, got {mileage}")
            except (ValueError, TypeError):
                errors.append("Mileage must be a valid number")
        
        return {
            'valid': len(errors) == 0,
            'errors': errors
        }


def get_predictor() -> PricePredictor:
    """Get a configured PricePredictor instance."""
    return PricePredictor()


if __name__ == "__main__":
    # Test prediction
    predictor = PricePredictor()
    
    # Test vehicle
    test_vehicle = {
        'make': 'Toyota',
        'model': 'Corolla',
        'year': 2020,
        'engine': 1300,
        'transmission': 'Automatic',
        'fuel': 'Petrol',
        'body': 'Sedan',
        'city': 'Lahore',
        'mileage': 50000,
        'registered': 'Lahore'
    }
    
    result = predictor.predict(test_vehicle)
    print(f"\nPrediction Result: {result}")
    
    # Validate input
    validation = predictor.validate_input(test_vehicle)
    print(f"\nValidation: {validation}")