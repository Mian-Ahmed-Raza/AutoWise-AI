"""
Prediction Service for AutoWise AI
Handles ML model loading and predictions - uses ml_loader
"""
import logging
from typing import Dict, Any

from config import MODEL_PATH, PREPROCESSOR_PATH, METADATA_PATH
from app.ml_loader import predict as ml_predict, validate_input, is_ready

logger = logging.getLogger(__name__)


class PredictionService:
    """Service for making price predictions using the trained ML model."""
    
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def is_ready(self) -> bool:
        """Check if the prediction service is ready."""
        return is_ready()
    
    def predict(self, vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict the price of a vehicle.
        
        Args:
            vehicle_data: Dictionary with vehicle information
            
        Returns:
            Dictionary with prediction results
        """
        return ml_predict(vehicle_data)
    
    def validate_input(self, vehicle_data: Dict[str, Any]) -> Dict[str, Any]:
        """Validate input data for prediction."""
        return validate_input(vehicle_data)


# Singleton instance
prediction_service = PredictionService()


def get_prediction_service() -> PredictionService:
    """Get the prediction service instance."""
    return prediction_service