# Architecture

AutoWise AI 2.0 is a single Flask API and a React application. There is no chatbot and no user account system.

```text
Browser
  → React (Vite dev server or Nginx)
  → /api
  → Flask
       → ml/src/feature_engineering.py + saved XGBoost preprocessor/model
       → pandas cache of data/raw/pakistan_used_cars.csv
       → MySQL (optional) for anonymous valuation history
```

## Frontend

`frontend/src/components/layout/AppShell.jsx` is the shell: sidebar, header, and routed content.

Pages:

| Route | Role |
|---|---|
| `/` | Dataset KPIs and charts |
| `/valuation` | ML estimate |
| `/explore`, `/explore/:id` | Paginated listings and one listing |
| `/compare` | Up to three estimates |
| `/market` | Charts and written insights |
| `/garage` | Browser favourites |
| `/history` | Valuations for this browser, or MySQL when reachable |
| `/reports` | PDF download of a stored valuation |
| `/settings` | Number format and dataset notes |

The API client uses `/api` unless `VITE_API_URL` is set. In development, Vite proxies `/api` to port 5000. In Docker, Nginx does the same.

Favourites, the local valuation list, comparison picks, and the compact-number preference live in `localStorage`. They are not accounts.

## Backend

`backend/run.py` creates the Flask app and tries to create the MySQL tables. A refused database connection does not stop the API.

`backend/app/ml_loader.py` loads `ml/models/best_model.pkl` and `preprocessor.pkl`. It does not reimplement feature engineering. It imports `ml/src/feature_engineering.py`.

`AnalyticsService` keeps two frames:

- raw rows, used for dropdowns so a make is not hidden just because some of its rows failed a numeric check
- an analysis frame, used for prices, charts, search, and similar listings

The analysis rules match training, except duplicate listings are kept. Training drops duplicates so repeated listings do not overweight the fit. The analysis frame reports how many rows each rule removed.

Catalogue search filters that frame in memory and returns one page. The browser never receives the whole CSV.

PDF reports are built on request with `fpdf2` and are not stored.

## Database

MySQL tables are created by `backend/app/models/database.py` and described in `database/schema.sql`. Access uses `mysql-connector`, not SQLAlchemy. The schema is small enough that a second ORM would only duplicate the SQL.

History rows are keyed by an anonymous `session_id` created in the browser. Anyone who has that id can read that session’s rows. There is no login to prevent that.

## What is intentionally absent

- Authentication
- A conversational assistant
- Live marketplace inventory
- Vehicle photographs
- Server-side favourite storage
