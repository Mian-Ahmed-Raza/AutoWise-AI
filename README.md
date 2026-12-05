# AutoWise AI

AI-powered Pakistani Used-Car Price Prediction and Market Analytics Platform

![AutoWise AI Banner](https://via.placeholder.com/1200x400/1e293b/0ea5e9?text=AutoWise+AI)

## Project Overview

AutoWise AI is a comprehensive web application that helps users understand the Pakistani used-car market through:

- **Accurate Price Predictions**: Machine learning-powered price estimation using XGBoost
- **Market Analytics**: Real-time insights into market trends, brand analysis, and city-wise statistics
- **Vehicle Comparison**: Side-by-side comparison of multiple vehicles
- **Intelligent Insights**: Data-driven recommendations and market analysis
- **Prediction History**: Anonymous session-based history tracking

## Features

### 1. Dashboard
- Total vehicle listings overview
- Average and median price statistics
- Price distribution visualization
- Top brands and cities analysis

### 2. AI Price Predictor
- Make/model selection with dependent dropdowns
- Year, engine capacity, mileage inputs
- City and registration details
- Real-time price prediction using XGBoost model
- Prediction saved to history automatically

### 3. Market Analytics
- Brand-wise price analysis
- City-wise market trends
- Year-over-year price trends
- Engine capacity distribution

### 4. Vehicle Comparison
- Compare 2-5 vehicles side-by-side
- Predicted prices with difference indicators
- Market statistics for each vehicle

### 5. Intelligent Insights
- Most popular brands
- Premium vs affordable brands
- City market analysis
- Depreciation analysis

### 6. Prediction History
- Anonymous session-based storage
- View previous predictions
- Clear history option

## Technology Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Recharts** - Charts and visualizations
- **Axios** - HTTP client
- **React Hot Toast** - Notifications
- **Lucide React** - Icons

### Backend
- **Python 3.12** - Runtime
- **Flask** - Web framework
- **Flask-CORS** - Cross-origin support
- **SQLAlchemy** - Database ORM (via mysql-connector)

### Machine Learning
- **Pandas** - Data manipulation
- **NumPy** - Numerical computing
- **Scikit-learn** - ML preprocessing
- **XGBoost** - Gradient boosting (Best model: R² = 0.953)
- **Joblib** - Model serialization

### Database
- **MySQL 8.0** - Primary data store
- Stores prediction history and anonymous sessions

## Dataset

- **Source**: PakWheels listings
- **Records**: ~72,000+ cleaned records
- **Features**: 14 columns including make, model, year, engine, mileage, price, etc.
- **Target**: Price (PKR)

## Model Performance

| Model | R² Score | MAE (PKR) | RMSE (PKR) | MAPE (%) |
|-------|----------|-----------|------------|----------|
| XGBoost | **0.9529** | 327,496 | 821,739 | 10.95 |
| CatBoost | 0.9462 | 400,839 | 878,551 | 13.71 |
| Random Forest | 0.9425 | 333,399 | 908,585 | 10.57 |
| Ridge Regression | 0.7449 | 886,987 | 1,912,833 | 41.43 |

**Best Model**: XGBoost with R² = 0.9529

## Installation

### Prerequisites
- Python 3.12+
- Node.js 18+
- MySQL 8.0 (optional - works without database)

### Backend Setup

```bash
# Navigate to project directory
cd AutoWise-AI

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt
pip install -r backend/requirements.txt

# Train ML model (if not already trained)
python ml/src/train.py

# Run backend
python backend/run.py
```

The backend will start on `http://localhost:5000`

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will start on `http://localhost:5173`

### Production Build

```bash
# Build frontend
npm run build

# The built files will be in frontend/dist/
```

## API Documentation

### System Endpoints
- `GET /api/health` - Health check
- `GET /api/metadata` - API metadata

### Vehicle Data
- `GET /api/vehicles/makes` - List all makes
- `GET /api/vehicles/models?make=Toyota` - List models for a make
- `GET /api/vehicles/cities` - List all cities
- `GET /api/vehicles/filters` - Get all filter options

### Prediction
- `POST /api/predict` - Predict vehicle price

### Analytics
- `GET /api/analytics/overview` - Market overview
- `GET /api/analytics/prices` - Price distribution
- `GET /api/analytics/brands` - Brand analysis
- `GET /api/analytics/cities` - City analysis
- `GET /api/analytics/trends` - Year trends
- `GET /api/analytics/engine` - Engine analysis

### Comparison & Insights
- `POST /api/compare` - Compare vehicles
- `POST /api/insights` - Get market insights

### History
- `GET /api/history?session_id=xxx` - Get prediction history
- `POST /api/history` - Add to history
- `DELETE /api/history?session_id=xxx` - Clear history

## Environment Variables

Create a `.env` file in the project root:

```env
# Flask
FLASK_DEBUG=True
SECRET_KEY=your-secret-key
PORT=5000

# Database (optional)
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=autowise_ai

# CORS
CORS_ORIGINS=*
```

## Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Access the application
# Frontend: http://localhost:8080
# Backend: http://localhost:5000
```

## Project Structure

```
AutoWise-AI/
├── frontend/               # React application
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── App.jsx        # Main app
│   └── dist/              # Production build
├── backend/               # Flask API
│   ├── app/
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── models/        # Database models
│   │   └── ml_loader.py   # ML model loader
│   └── run.py             # Entry point
├── ml/                    # Machine learning
│   ├── src/               # ML source code
│   │   ├── data_preprocessing.py
│   │   ├── feature_engineering.py
│   │   ├── train.py
│   │   └── predict.py
│   └── models/            # Trained models
├── data/
│   └── raw/               # Original dataset
├── database/
│   └── schema.sql         # Database schema
└── docs/                  # Documentation
```

## Screenshots

> Note: Screenshots will be added during deployment

## Future Enhancements

- [ ] User authentication system
- [ ] Price alerts and notifications
- [ ] Depreciation tracking over time
- [ ] Export predictions as PDF
- [ ] Mobile app integration
- [ ] Dealer dashboard
- [ ] Advanced filtering and search

## Team

Developed as a two-student university project.

## License

This project is for educational purposes.

## Disclaimer

Model outputs are experimental estimates based on available data and should not be treated as official vehicle valuations or financial advice. Actual market prices may vary based on condition, negotiation, and other factors.

---

**AutoWise AI** - Empowering Pakistani car buyers with data-driven insights