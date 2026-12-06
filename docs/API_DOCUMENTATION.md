# API

Base path: `/api`. Responses are JSON unless the PDF route is called.

## System

| Method | Path | Response |
|---|---|---|
| GET | `/health` | `status`, `ml_model_loaded`, `analytics_ready`, `database_available` |
| GET | `/metadata` | API name, version, selected model, held-out metrics |
| GET | `/system/info` | Dataset counts and product limitations |

## Dashboard

| Method | Path | Response |
|---|---|---|
| GET | `/dashboard/summary` | Listing counts, mean, median, min, max, exclusion counts |
| GET | `/dashboard/charts` | Price bins, manufacturers, cities, years, models, budget buckets |

Price bins stop at the 99th percentile. The summary still reports the minimum and maximum inside the analysis rules.

## Vehicles

| Method | Path | Notes |
|---|---|---|
| GET | `/vehicles/makes` | Distinct manufacturers from the raw file |
| GET | `/vehicles/models?make=` | Models for one manufacturer |
| GET | `/vehicles/cities` | Cities |
| GET | `/vehicles/filters` | Makes, models by make, cities, years, fuels, bodies, transmissions, registrations |
| GET | `/vehicles` | Paginated analysis-set listings |
| GET | `/vehicles/{id}` | One listing plus up to four nearby listings. `id` is `addref`. |

`GET /vehicles` accepts `q`, `make`, `model`, `city`, `fuel`, `transmission`, `year_min`, `year_max`, `price_min`, `price_max`, `mileage_min`, `mileage_max`, `engine_min`, `engine_max`, `sort`, `page`, `page_size`.

`page_size` is capped at 48. Sort values: `price_asc`, `price_desc`, `year_asc`, `year_desc`, `mileage_asc`, `mileage_desc`.

A result object contains `id`, `make`, `model`, `year`, `engine`, `mileage`, `price`, `city`, `transmission`, `fuel`, `body`, `color`, `registered`, `assembly`. Missing text is `null`. There is no image field.

## Valuation

`POST /predict`

Required body: `make`, `model`, `year`, `engine`, `mileage`, `city`.

Optional: `transmission`, `fuel`, `body`, `registered`, `session_id`.

Success body includes:

- `predicted_price`, `currency`
- `price_low`, `price_high`, `range_method` (`held_out_test_mae`)
- `model_name`, `model_metrics`
- `market` for the same model when at least five analysis rows exist, otherwise the manufacturer
- `similar` sample listings

Invalid input returns HTTP 400.

If `session_id` is present and MySQL accepts the write, the estimate is inserted into `prediction_history`.

## Comparison

`POST /compare` with `{ "vehicles": [ ... ] }`. Two to five vehicles. Each vehicle is predicted with the same validation as `/predict`. `market_data` is the dataset median and count for that model.

The UI sends at most three.

## Analytics

| Method | Path |
|---|---|
| GET | `/analytics/overview` |
| GET | `/analytics/prices` |
| GET | `/analytics/brands` |
| GET | `/analytics/cities` |
| GET | `/analytics/trends` |
| GET | `/analytics/engine` |
| GET | `/analytics/scatter?sample=400` |
| POST | `/insights` |

`/insights` returns short statements computed from the analysis frame. The year comparison is an unweighted average of yearly means. It is not tracked depreciation.

## History

| Method | Path |
|---|---|
| GET | `/history?session_id=` |
| POST | `/history` |
| DELETE | `/history?session_id=` |

These return an error when MySQL is unavailable. The browser keeps its own copy.

## Reports

`POST /reports/valuation` returns `application/pdf`.

Body: `predicted_price` is required. Optional `price_low`, `price_high`, `vehicle`, `market`, `similar`, `report_id`.

The file is generated and not stored. `GET /reports/{id}` is not implemented.
