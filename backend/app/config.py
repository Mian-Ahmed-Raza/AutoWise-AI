"""
Configuration for AutoWise AI Backend
"""
import os
from pathlib import Path

# Base paths
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR.parent / "data" / "raw"
ML_MODEL_DIR = BASE_DIR.parent / "ml" / "models"

# Flask configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'autowise-ai-secret-key-change-in-production')
DEBUG = os.environ.get('FLASK_DEBUG', 'True').lower() == 'true'

# Database configuration
DB_CONFIG = {
    'host': os.environ.get('MYSQL_HOST', 'localhost'),
    'port': int(os.environ.get('MYSQL_PORT', 3306)),
    'user': os.environ.get('MYSQL_USER', 'root'),
    'password': os.environ.get('MYSQL_PASSWORD', ''),
    'database': os.environ.get('MYSQL_DATABASE', 'autowise_ai'),
    'charset': 'utf8mb4'
}

# CORS configuration. Comma-separated origins. Do not use * in production.
CORS_ORIGINS = os.environ.get(
    'CORS_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080',
)

# CSV Dataset path
DATASET_PATH = str(DATA_DIR / "pakistan_used_cars.csv")

# ML Model paths
MODEL_PATH = str(ML_MODEL_DIR / "best_model.pkl")
PREPROCESSOR_PATH = str(ML_MODEL_DIR / "preprocessor.pkl")
METADATA_PATH = str(ML_MODEL_DIR / "model_metadata.json")

# API configuration
API_PREFIX = '/api'