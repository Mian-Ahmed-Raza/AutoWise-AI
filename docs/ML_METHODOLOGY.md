# Machine learning methodology

## Question

Estimate the listed price, in PKR, of a used car from the PakWheels extract.

## Data

Source file: `data/raw/pakistan_used_cars.csv`.

- Raw rows: 77,878
- Columns: 14
- Target: `price`
- Identifier excluded from features: `addref`
- `assembly` is missing on 53,689 rows and is not a model feature

Training rules in `ml/src/data_preprocessing.py`:

- Drop missing or non-positive prices, and prices above PKR 50,000,000
- Keep years from 1990 through 2026
- Keep engine capacity from 1 to 5,000 cc
- Keep mileage from 1 to 500,000 km
- Fill remaining categorical gaps with `Unknown`
- Drop duplicate rows on make, model, year, engine, mileage, and price

The training run on 5 December 2026 kept 69,521 rows. The 80/20 split uses `random_state=42` (55,616 train, 13,905 test).

## Features

Built by `ml/src/feature_engineering.py` and reused at inference:

Numeric: `year`, `engine`, `mileage`, `vehicle_age`, `mileage_per_year`.

Categorical: `make`, `model`, `transmission`, `fuel`, `body`, `city`, `registered`, `engine_category`, `mileage_category`, `age_category`, `city_tier`, `make_model`.

`vehicle_age` is `2026 - year`. That reference year is fixed so a saved model does not change meaning when the calendar changes. It is not learned from the target.

No feature is built from `price`. City tier is a fixed city list, not a target encoding.

Numeric columns are standardised. Categorical columns are one-hot encoded with unknown categories ignored.

## Models

The same split was used for Ridge, Random Forest, XGBoost, and CatBoost. Hyperparameters are the fixed values in `ml/src/train.py`. There was no nested search.

Held-out results, from `ml/models/model_metadata.json`:

| Model | R² | MAE (PKR) | RMSE (PKR) | MAPE (%) |
|---|---:|---:|---:|---:|
| XGBoost | 0.9529 | 327,496 | 821,739 | 10.95 |
| CatBoost | 0.9462 | 400,839 | 878,551 | 13.71 |
| Random Forest | 0.9425 | 333,399 | 908,585 | 10.57 |
| Ridge | 0.7449 | 886,987 | 1,912,833 | 41.43 |

R² is the share of test-set price variance the model accounts for. It is not a percentage of predictions that are correct.

XGBoost was saved because it had the highest test R² and the lowest test MAE. The saved files are `best_model.pkl` and `preprocessor.pkl`.

The API’s price band is `prediction ± test MAE`. That states the model’s average absolute miss on the test set. It is not a confidence interval, and it is not a percentage wrapped around the price.

## Inference

`backend/app/ml_loader.py` imports the training feature module, builds one row, transforms it with the saved preprocessor, and calls the saved model. A prediction made for a 2020 Toyota Corolla, 1,300 cc, 50,000 km, Lahore, automatic petrol sedan returned PKR 4,526,094 after this wiring change, the same figure as before the duplication was removed.

## What the model cannot know

Condition, accident history, service records, number of owners, and negotiation are not in the file. Two cars with the same inputs receive the same estimate.
