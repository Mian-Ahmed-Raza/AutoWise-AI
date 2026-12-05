# Dataset Audit — AutoWise AI

**Dataset:** `data/raw/pakistan_used_cars.csv`  
**Audit date:** 2026-12-05  
**Status:** Initial profiling completed; cleaning and validation are still required.

## Dataset overview

- Rows: 77,878
- Columns: 14
- File size: approximately 7.57 MB
- Duplicate `addref` values: 0

### Columns

`addref`, `city`, `assembly`, `body`, `make`, `model`, `year`, `engine`, `transmission`, `fuel`, `color`, `registered`, `mileage`, `price`.

## Missing values

| Column | Missing rows |
|---|---:|
| assembly | 53,689 |
| body | 8,904 |
| price | 583 |
| year | 4,779 |
| color | 1,480 |
| fuel | 906 |
| engine | 3 |
| Other columns | 0 |

## Initial numeric checks

| Column | Minimum | Maximum |
|---|---:|---:|
| year | 0 | 2,022 |
| engine | 0 | 15,000 |
| mileage | 1 | 1,000,000 |
| price (PKR) | 0 | 529,000,000 |

Price distribution:
- 25th percentile: PKR 1,420,000
- Median: PKR 2,680,000
- 75th percentile: PKR 4,500,000
- 95th percentile: PKR 9,500,000

## Findings and required checks

1. `addref` is unique for every row and should be excluded from model features because it is an identifier.
2. `price` is the prediction target. Rows with missing or non-positive prices need to be excluded from supervised training and counted in the cleaning report.
3. `year`, `engine`, and `mileage` contain suspicious boundary values. Validate them before deciding whether to remove or correct records.
4. `assembly` is missing in 53,689 rows and has only one non-empty value in this dataset. Assess whether it provides useful information; it may need to be dropped.
5. Missing values in `body`, `fuel`, `color`, and `year` need a consistent preprocessing strategy. Do not impute the target `price`.
6. The maximum listed price (PKR 529 million) is far above the 95th percentile. Inspect extreme prices and other outliers before applying any filtering.
7. Standardize categorical text values (trim whitespace and normalize inconsistent capitalization) before encoding.

## Next steps

- Inspect value distributions and invalid records in detail.
- Define transparent cleaning rules and report how many rows each rule affects.
- Build preprocessing and model training as a reusable pipeline to prevent train/test leakage.
- Compare Ridge Regression, Random Forest, XGBoost, and CatBoost using the same train/validation split and MAE, RMSE, and R².
- Select the final model based on validation performance, then save and test the complete preprocessing-plus-model pipeline.

**Important:** These are initial profiling results, not final cleaning decisions or model results.
