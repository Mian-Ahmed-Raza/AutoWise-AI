"""
ML Inference Tests for AutoWise AI
Tests the ML model loading and prediction pipeline.
"""
import pytest
import sys
from pathlib import Path

# Add paths
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
sys.path.insert(0, str(Path(__file__).parent.parent.parent / "backend" / "app"))

from ml_loader import predict, validate_input, is_ready, prepare_input, engineer_features
import pandas as pd


class TestMLLoader:
    """Test ML model loading and inference."""
    
    def test_model_loaded(self):
        """Verify model is loaded."""
        assert is_ready() is True, "ML model should be loaded"
    
    def test_predict_valid_vehicle(self):
        """Test prediction with valid vehicle data."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore',
            'transmission': 'Automatic',
            'fuel': 'Petrol',
            'body': 'Sedan',
            'registered': 'Lahore'
        }
        
        result = predict(vehicle)
        
        assert result['status'] == 'success'
        assert result['predicted_price'] > 0
        assert result['currency'] == 'PKR'
        # Reasonable price range: 1L to 2Cr PKR
        assert 100000 <= result['predicted_price'] <= 20000000
    
    def test_predict_unknown_brand(self):
        """Test prediction with unknown brand/model."""
        vehicle = {
            'make': 'UnknownBrand',
            'model': 'UnknownModel',
            'year': 2022,
            'engine': 1500,
            'mileage': 30000,
            'city': 'Lahore'
        }
        
        result = predict(vehicle)
        
        assert result['status'] == 'success'
        assert result['predicted_price'] > 0
    
    def test_predict_with_minimal_data(self):
        """Test prediction with only required fields."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore'
        }
        
        result = predict(vehicle)
        
        assert result['status'] == 'success'
        assert result['predicted_price'] > 0
    
    def test_validate_input_valid(self):
        """Test validation with valid input."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore'
        }
        
        result = validate_input(vehicle)
        
        assert result['valid'] is True
        assert len(result['errors']) == 0
    
    def test_validate_input_missing_fields(self):
        """Test validation with missing fields."""
        vehicle = {
            'make': 'Toyota',
            'year': 2020
        }
        
        result = validate_input(vehicle)
        
        assert result['valid'] is False
        assert len(result['errors']) > 0
    
    def test_validate_input_invalid_year(self):
        """Test validation with invalid year."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2050,  # Future year
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore'
        }
        
        result = validate_input(vehicle)
        
        assert result['valid'] is False
    
    def test_validate_input_invalid_mileage(self):
        """Test validation with invalid mileage."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 1000000,  # Too high
            'city': 'Lahore'
        }
        
        result = validate_input(vehicle)
        
        assert result['valid'] is False
    
    def test_feature_engineering(self):
        """Test feature engineering creates correct features."""
        df = pd.DataFrame([{
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'make': 'Toyota',
            'model': 'Corolla',
            'city': 'Lahore'
        }])
        
        result = engineer_features(df)
        
        assert 'vehicle_age' in result.columns
        assert 'mileage_per_year' in result.columns
        assert 'engine_category' in result.columns
        assert 'make_model' in result.columns
        assert result['vehicle_age'].iloc[0] == 6  # 2026 - 2020
        assert result['engine_category'].iloc[0] == '800-1300cc'
    
    def test_prepare_input(self):
        """Test input preparation returns correct columns."""
        vehicle = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore',
            'transmission': 'Automatic',
            'fuel': 'Petrol',
            'body': 'Sedan',
            'registered': 'Lahore'
        }
        
        X = prepare_input(vehicle)
        
        # Check required columns exist
        assert 'year' in X.columns
        assert 'engine' in X.columns
        assert 'mileage' in X.columns
        assert 'vehicle_age' in X.columns
        assert 'make_model' in X.columns


if __name__ == '__main__':
    pytest.main([__file__, '-v'])