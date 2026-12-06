# AutoWise AI 2.0 — Technical Audit

Audit date: 2026-05-12  
Scope: existing repository before the 2.0 product transformation.  
Dataset file: `data/raw/pakistan_used_cars.csv` (77,878 rows, 14 columns).

## What already works

- Training pipeline in `ml/src/train.py` compares Ridge, Random Forest, XGBoost, and CatBoost.
- Saved artifacts: `ml/models/best_model.pkl` (XGBoost), `preprocessor.pkl`, `model_metadata.json`.
- Held-out metrics in metadata: XGBoost R² 0.9529, MAE 327,496 PKR, RMSE 821,739 PKR, MAPE 10.95%. R² is variance explained, not accuracy.
- `POST /api/predict` returns a real model prediction. Unknown makes are accepted because the one-hot encoder uses `handle_unknown='ignore'`.
- Catalogue dropdowns (`/api/vehicles/makes|models|cities|filters`) come from the CSV.
- Analytics, comparison, and insights endpoints respond.
- Frontend production build succeeds.
- Automated tests at audit time: 10 ML tests and 18 API tests passed against a running local API.
- MySQL is optional. On this machine the API starts with `database_available: false` (access denied for root with an empty password). History writes fail closed.

## Dataset facts (measured)

Columns: `addref`, `city`, `assembly`, `body`, `make`, `model`, `year`, `engine`, `transmission`, `fuel`, `color`, `registered`, `mileage`, `price`.

| Column | Missing | Distinct |
|---|---:|---:|
| addref | 0 | 77,878 (unique id) |
| city | 0 | 297 |
| assembly | 53,689 | 1 non-null value (`Imported`) |
| body | 8,904 | 21 |
| make | 0 | 68 |
| model | 0 | 435 |
| year | 4,779 | 33 |
| engine | 3 | 229 |
| transmission | 0 | 2 |
| fuel | 906 | 3 |
| color | 1,480 | 396 |
| registered | 0 | 121 |
| mileage | 0 | 9,345 |
| price | 583 | 2,323 |

No image column exists. There is no live marketplace feed.

Training population after documented rules: 69,521 rows. Rules: positive price at or below PKR 50,000,000, year 1990–2026, engine 1–5,000 cc, mileage 1–500,000 km, then duplicate drop on make/model/year/engine/mileage/price.

`addref` is an identifier and is not a model feature. `assembly` is too sparse to be a useful training feature and is not in the saved feature list.

## Classification

### Reuse

- Dataset file and training scripts.
- Saved XGBoost model, preprocessor, and metadata. Do not retrain without a measured reason.
- Existing prediction, filter, analytics, compare, insights, and history routes.
- Anonymous `session_id` history tables.
- Vite proxy and Flask app factory.

### Improve

- Analytics service. `_clean_numeric_columns()` reassigns `self._data`, so the raw frame is destroyed on the first call and a PKR 529,000,000 outlier stretches the price histogram into one unreadable bin.
- Insights copy. The year-gap figure is an unweighted average of yearly means, and the percentage is framed as “cheaper” even when the sign is a cross-sectional gap, not tracked depreciation.
- Prediction response. Add an error band taken from the stored test MAE, labelled as such.
- History UX when MySQL is down.
- CORS stays configurable; production docs must not recommend `*`.

### Refactor

- Feature engineering is implemented twice: `ml/src/feature_engineering.py` and `backend/app/ml_loader.py`. Inference must call the training module.
- Frontend shell, palette, and information architecture. Current UI is a dark sidebar utility app, not the light product specified for 2.0.

### Replace

- Page set. Overview, valuation, explorer, comparison, market, garage, history, reports, and settings replace the six v1 pages.
- API base URL default. Use same-origin `/api` so Nginx and the Vite proxy both work.

### Remove

- Nothing from the dataset or model artifacts.
- v1 page components after the new routes cover the same jobs.
- The nested invalid `nginx` service that was already removed from Compose in the previous pass.

## Gaps versus 2.0

| Requirement | Status at audit |
|---|---|
| Light product shell and new navigation | Missing |
| Explore cars with pagination | Missing. Filters only return distinct values. |
| Vehicle detail | Missing |
| Favourites without accounts | Missing |
| PDF valuation report | Missing |
| Settings | Missing |
| Residual-based price band | Missing |
| Shared train/inference features | Duplicated, currently aligned by copy |
| SQLAlchemy | Not used. Access is `mysql.connector`. Keep it; a second ORM would not improve this schema. |
| shadcn/ui | Not installed. Adopt Tailwind primitives in the same visual language instead of a partial Radix migration. |
| Framer Motion | Not installed |
| Docker images | Files exist. Not built in this environment during the audit. |
| Vehicle photos | Not in the data. Use a labelled placeholder. |

## Implementation sequence

1. Cache a documented analysis frame and add catalogue, dashboard, scatter, and PDF endpoints without removing current routes.
2. Point `ml_loader.py` at `ml/src/feature_engineering.py`.
3. Rebuild the React app on the light design system and the new routes.
4. Keep valuation history in MySQL when it is reachable, and in the browser when it is not.
5. Re-run ML tests, API tests, and the frontend production build.
