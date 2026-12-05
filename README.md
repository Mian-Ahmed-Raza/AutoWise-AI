# AutoWise AI

AI-powered Pakistani Used-Car Price Prediction and Market Analytics Platform

![AutoWise AI](https://via.placeholder.com/1200x400/1e293b/0ea5e9?text=AutoWise+AI)

## Overview

AutoWise AI is a comprehensive full-stack web application that provides:

- **Accurate Price Predictions**: ML-powered price estimation using XGBoost (R² = 0.953)
- **Market Analytics**: Real-time insights with interactive charts
- **Vehicle Comparison**: Compare 2-5 vehicles side-by-side
- **Intelligent Insights**: Data-driven market analysis
- **Prediction History**: Anonymous session-based history

## Quick Start

### Prerequisites

- Python 3.12+
- Node.js 18+
- MySQL 8.0 (optional - works without database)

### Local Development Setup

1. **Clone the repository**

2. **Set up Python environment**
   ```bash
   # Create virtual environment
   python -m venv venv
   
   # Activate (Windows)
   venv\Scripts\activate
   # Activate (Linux/Mac)
   source venv/bin/activate
   
   # Install dependencies
   pip install -r requirements.txt
   pip install -r backend/requirements.txt
   pip install -r ml/requirements.txt
   ```

3. **Train the ML model** (if model files don't exist)
   ```bash
   python ml/src/train.py
   ```
   
   This will train XGBoost, Random Forest, CatBoost, and Ridge Regression models, then save the best one (XGBoost).

4. **Start the backend**
   ```bash
   python backend/run.py
   ```
   
   Backend runs at: http://localhost:5000

5. **Set up and run the frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   
   Frontend runs at: http://localhost:5173

### Production Build

```bash
cd frontend
npm install
npm run build
```

The built files are in `frontend/dist/`

## Docker Deployment

### Using Docker Compose

1. **Configure environment** (optional - defaults work for local)
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

2. **Build and run**
   ```bash
   docker-compose up -d
   ```

3. **Access the application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:5000

### Manual Docker Build

```bash
# Build backend
docker build -f Dockerfile.backend -t autowise-backend .

# Build frontend
cd frontend && docker build -t autowise-frontend .

# Run containers
docker run -p 5000:5000 autowise-backend
docker run -p 8080:80 autowise-frontend
```

## API Documentation

### System Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/metadata` | GET | API metadata and model info |

### Vehicle Data

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/vehicles/makes` | GET | List all makes |
| `/api/vehicles/models?make=Toyota` | GET | List models for make |
| `/api/vehicles/cities` | GET | List all cities |
| `/api/vehicles/filters` | GET | All filter options |

### Prediction

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/predict` | POST | Predict vehicle price |

Example:
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "make": "Toyota",
    "model": "Corolla",
    "year": 2020,
    "engine": 1300,
    "mileage": 50000,
    "city": "Lahore",
    "transmission": "Automatic",
    "fuel": "Petrol",
    "body": "Sedan"
  }'
```

### Analytics

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/analytics/overview` | GET | Market overview stats |
| `/api/analytics/prices` | GET | Price distribution |
| `/api/analytics/brands` | GET | Brand analysis |
| `/api/analytics/cities` | GET | City analysis |
| `/api/analytics/trends` | GET | Year trends |
| `/api/analytics/engine` | GET | Engine analysis |

### Comparison & Insights

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/compare` | POST | Compare vehicles |
| `/api/insights` | POST | Get market insights |

### History

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/history?session_id=xxx` | GET | Get prediction history |
| `/api/history` | POST | Add to history |
| `/api/history?session_id=xxx` | DELETE | Clear history |

## Running Tests

```bash
# ML inference tests
python -m pytest ml/tests/test_ml.py -v

# API endpoint tests (requires running backend)
python -m pytest backend/tests/test_api.py -v

# Frontend build test
cd frontend && npm run build
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `FLASK_DEBUG` | True | Flask debug mode |
| `SECRET_KEY` | - | Flask secret key |
| `PORT` | 5000 | Backend port |
| `MYSQL_HOST` | localhost | Database host |
| `MYSQL_PORT` | 3306 | Database port |
| `MYSQL_USER` | root | Database user |
| `MYSQL_PASSWORD` | - | Database password |
| `MYSQL_DATABASE` | autowise_ai | Database name |
| `CORS_ORIGINS` | * | CORS allowed origins |

## Technology Stack

### Frontend
- React 18 + Vite
- Tailwind CSS
- React Router
- Recharts
- Axios
- Lucide React

### Backend
- Python 3.12
- Flask + Flask-CORS
- MySQL (optional)

### Machine Learning
- XGBoost (Best: R² = 0.953)
- Scikit-learn
- Pandas + NumPy
- Joblib

## Project Structure

```
AutoWise-AI/
├── frontend/               # React application
│   ├── src/
│   │   ├── components/    # Layout components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── App.jsx        # Main app
│   ├── dist/              # Production build
│   └── Dockerfile         # Frontend container
├── backend/               # Flask API
│   ├── app/
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Business logic
│   │   ├── models/        # Database
│   │   ├── ml_loader.py   # ML loader
│   │   └── config.py      # Configuration
│   ├── tests/             # API tests
│   └── run.py             # Entry point
├── ml/                    # Machine learning
│   ├── src/               # ML source code
│   ├── models/            # Trained models
│   ├── tests/             # ML tests
│   └── reports/           # Training reports
├── data/
│   └── raw/               # Dataset
├── database/
│   └── schema.sql         # Database schema
├── docker-compose.yml     # Docker orchestration
├── nginx.conf             # Nginx config
├── Dockerfile.backend     # Backend container
└── requirements.txt       # Python deps
```

## Model Performance

| Model | R² Score | MAE (PKR) | RMSE (PKR) | MAPE (%) |
|-------|----------|-----------|------------|----------|
| **XGBoost** | **0.9529** | 327,496 | 821,739 | 10.95 |
| CatBoost | 0.9462 | 400,839 | 878,551 | 13.71 |
| Random Forest | 0.9425 | 333,399 | 908,585 | 10.57 |
| Ridge Regression | 0.7449 | 886,987 | 1,912,833 | 41.43 |

**Best Model**: XGBoost with R² = 0.9529

## Dataset

- **Source**: PakWheels listings
- **Records**: ~72,000+ cleaned records
- **Features**: 14 columns
- **Target**: Price (PKR)

## Disclaimer

Model outputs are experimental estimates based on available data and should not be treated as official vehicle valuations or financial advice. Actual market prices may vary.

## License

This project is for educational purposes.

---

**AutoWise AI** - Empowering Pakistani car buyers with data-driven insights