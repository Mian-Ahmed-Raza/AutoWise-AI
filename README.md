# AutoWise AI 2.0

Your intelligent automotive companion for Pakistan’s used-car listings.

AutoWise estimates a listing price with a saved XGBoost model, lets you browse the PakWheels extract, compare up to three vehicles, and read dataset statistics. It is not a live marketplace and it does not include an assistant or user accounts.

## Features

- Overview of the cleaned listing set: counts, median and mean price, distribution, cities, and budget buckets
- Valuation form driven by the trained model, with a test-MAE error band and similar listings
- Searchable catalogue with pagination and a detail page
- Side-by-side comparison without a made-up winner
- Market charts for manufacturers, cities, years, mileage, and engine size
- Favourites kept in the browser
- Valuation history in MySQL when it is available, and in the browser otherwise
- One-page PDF report generated from the estimate you just made
- Settings for number format and a plain statement of the data limits

## Stack

React 18, Vite, Tailwind CSS, Recharts, Framer Motion, and Axios.

Flask, pandas, scikit-learn, XGBoost, and Joblib. MySQL is optional and is accessed with `mysql-connector`. The interface does not use SQLAlchemy.

## Dataset and model

`data/raw/pakistan_used_cars.csv` has 77,878 rows and 14 columns. Training kept 69,521 rows. The target is `price`.

Held-out XGBoost result: R² 0.9529, MAE PKR 327,496, RMSE PKR 821,739, MAPE 10.95%. R² is variance explained, not accuracy. The full comparison is in `docs/ML_METHODOLOGY.md`.

Training and the API both call `ml/src/feature_engineering.py`.

## Run it locally

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt -r backend/requirements.txt -r ml/requirements.txt
python backend/run.py
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The API is http://localhost:5000/api/health.

Model files in `ml/models/` are already trained. Run `python ml/src/train.py` only when you want to replace them.

Copy `.env.example` if you want MySQL or a non-default port. The API still starts when MySQL refuses the connection; history writes then fail and the browser copy is used.

## Tests and build

These were run in this workspace:

- `python -m pytest ml/tests/test_ml.py backend/tests/test_api.py -q` — 28 passed
- Additional catalogue and PDF tests — 4 passed
- `npm run build` in `frontend` — succeeded

Docker is not installed here, so `docker compose up --build` was not executed. The Compose file, backend Dockerfile, and Nginx config are in the repository and described in `docs/DEPLOYMENT.md`.

## Documentation

- `docs/AUTOWISE_V2_AUDIT.md` — what was reused and what changed
- `docs/ARCHITECTURE.md`
- `docs/API_DOCUMENTATION.md`
- `docs/ML_METHODOLOGY.md`
- `docs/DEPLOYMENT.md`
- `docs/USER_GUIDE.md`

## Limits

The estimate ignores condition, ownership, and accidents because those columns do not exist. Listing prices are not sale prices. Generic car marks are not photographs. Favourites do not follow you to another browser. Do not deploy with `CORS_ORIGINS=*`.

Screenshots are not included because this pass did not capture a browser session.
