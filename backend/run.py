"""
AutoWise AI Backend Entry Point
"""
import os
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app import create_app
from app.models.database import init_database

# Create the Flask application
app = create_app()

# Initialize database on startup
with app.app_context():
    try:
        init_database()
        print("Database initialized successfully")
    except Exception as e:
        print(f"Warning: Database initialization failed: {e}")
        print("The application will run but history features require MySQL")


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'True').lower() == 'true'
    
    print(f"\n{'=' * 50}")
    print("AutoWise AI Backend Server")
    print(f"{'=' * 50}")
    print(f"Server running on http://localhost:{port}")
    print(f"API available at http://localhost:{port}/api")
    print(f"Health check: http://localhost:{port}/api/health")
    print(f"{'=' * 50}\n")
    
    app.run(host='0.0.0.0', port=port, debug=debug)