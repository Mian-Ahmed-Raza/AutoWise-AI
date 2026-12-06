# Deployment

Docker is not installed on the machine used for this implementation, so the images were not built here. The files below are what a machine with Docker should run. Do not treat them as a verified deployment.

## Local, without Docker

From the repository root:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt -r backend/requirements.txt -r ml/requirements.txt
```

The trained files are already in `ml/models/`. Retrain only if you intend to replace them:

```powershell
python ml/src/train.py
```

That takes several minutes and overwrites `best_model.pkl`, `preprocessor.pkl`, and `model_metadata.json`.

Start the API:

```powershell
python backend/run.py
```

It listens on port 5000. MySQL is optional. If the connection fails, prediction, catalogue, analytics, and PDF generation still work. History writes do not.

For MySQL, create a user and set:

```text
MYSQL_HOST
MYSQL_PORT
MYSQL_USER
MYSQL_PASSWORD
MYSQL_DATABASE
```

`database/schema.sql` matches the tables the API creates on startup. The database name must be letters, digits, and underscores only.

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server proxies `/api` to port 5000.

Production assets:

```powershell
cd frontend
npm run build
```

Serve `frontend/dist` behind the Nginx config in `nginx.conf`, or use `npm run preview` for a local check.

## Tests

With the API already running:

```powershell
python -m pytest ml/tests/test_ml.py backend/tests/test_api.py -q
```

## Docker Compose

Requirements: Docker Engine with Compose v2.

```powershell
docker compose up --build
```

- API: port 5000
- Site: port 8080, with Nginx proxying `/api/` to the backend container
- MySQL: port 3306, volume `mysql_data`

Set `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, and `MYSQL_PASSWORD` in the shell or a `.env` file before running Compose. The Compose file has local defaults so a demo can boot, but those defaults are not production credentials.

Copy `.env.example` and set `CORS_ORIGINS` to the public site origin if the browser will call the API on a different host. Same-origin Nginx proxying does not need a wildcard.

Model files are baked into the backend image from `ml/models/` and also mounted at runtime. Both must exist before the build.

## Artifact size

`best_model.pkl` is about 1.2 MB and is kept in the repository so a clone can predict without retraining. `.gitignore` allows `*.pkl` for that reason. Do not commit `.env`.
