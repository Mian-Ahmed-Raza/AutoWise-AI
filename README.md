# AutoWise AI

AI-powered Pakistani used-car price prediction and market analytics platform.

## Project overview

AutoWise AI aims to help users explore the Pakistani used-car market through machine-learning-based price estimates and market insights. Predictions and depreciation figures will be estimates, not guaranteed valuations.

## Planned features

- Used-car price prediction
- Market analytics dashboard
- Car comparison
- Asking-price versus estimated-price insights
- Budget-based recommendations
- Estimated depreciation analysis
- Anonymous prediction history (no account registration)

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, Tailwind CSS |
| Charts and routing | Recharts, React Router |
| API communication | Axios |
| Backend | Python, Flask, Flask-CORS |
| Machine learning | Pandas, NumPy, scikit-learn; boosting model to be evaluated |
| Database | MySQL |

## Architecture

React frontend → Flask REST API → ML prediction services and MySQL database.

## Repository structure

```text
AutoWise-AI/
├── frontend/          # React application
├── backend/           # Flask REST API
├── ml/                # Data analysis and model development
│   ├── notebooks/
│   ├── src/
│   ├── models/
│   └── reports/
├── data/
│   └── raw/           # Original source dataset only
├── database/          # SQL schema and database documentation
├── docs/              # Project and technical documentation
├── requirements.txt   # Python dependencies
└── README.md
```

## Getting started

Setup instructions will be added as the frontend and backend applications are initialized.

### Backend (planned)

From the repository root, create and activate a Python virtual environment, install the dependencies, then run the Flask application. Exact commands will be documented when the backend entry point is implemented.

### Frontend (planned)

The React/Vite application will be run from the `frontend/` directory using npm scripts.

## Dataset

The project will use the original Pakistani used-car dataset supplied by the project team. Raw source data will be kept separate from cleaned and engineered datasets. Do not commit secrets or private user information.

## Development roadmap

1. Repository and application foundation
2. Dataset inspection and data-quality assessment
3. Data preprocessing and exploratory analysis
4. Model training, evaluation, and selection
5. Flask prediction API and database integration
6. React interface and analytics dashboard
7. Integration, testing, and error handling
8. Deployment and final documentation

## Team

Developed as a two-student university project. Team roles and contributions will be documented during development.

## Disclaimer

Model outputs are experimental estimates based on available data and should not be treated as official vehicle valuations or financial advice.
