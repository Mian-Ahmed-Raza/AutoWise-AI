"""
Flask application factory for AutoWise AI
"""
from flask import Flask
from flask_cors import CORS
import logging
import os
import sys
from pathlib import Path

# Add app directory to path for config
sys.path.insert(0, str(Path(__file__).parent))

# Import config directly
from config import CORS_ORIGINS, DEBUG, SECRET_KEY


def create_app():
    """Create and configure the Flask application."""
    app = Flask(__name__)
    
    # Configuration
    app.config['SECRET_KEY'] = SECRET_KEY
    app.config['DEBUG'] = DEBUG
    
    # CORS
    raw_origins = CORS_ORIGINS.strip()
    origins = '*' if raw_origins == '*' else [item.strip() for item in raw_origins.split(',') if item.strip()]
    CORS(app, resources={
        r"/api/*": {
            "origins": origins,
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })
    
    # Logging
    logging.basicConfig(level=logging.INFO)
    
    # Register blueprints
    from app.routes import api_bp
    app.register_blueprint(api_bp, url_prefix='/api')
    
    return app