"""
Data Preprocessing Module for AutoWise AI
Handles data loading, cleaning, and preprocessing for ML pipeline.
"""

import pandas as pd
import numpy as np
from pathlib import Path
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Dataset path
DATA_PATH = Path(__file__).parent.parent.parent / "data" / "raw" / "pakistan_used_cars.csv"


def load_data(filepath: str = None) -> pd.DataFrame:
    """Load the dataset from CSV file."""
    path = filepath or str(DATA_PATH)
    logger.info(f"Loading data from {path}")
    df = pd.read_csv(path)
    logger.info(f"Loaded {len(df)} rows with {len(df.columns)} columns")
    return df


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean the dataset:
    - Remove rows with missing or invalid prices
    - Remove rows with invalid years (0, future years, too old)
    - Remove rows with invalid engine capacity (0 or extremely high)
    - Remove rows with invalid mileage (0 or extremely high)
    - Handle missing values appropriately
    """
    df = df.copy()
    initial_count = len(df)
    
    # Remove rows with missing price
    df = df.dropna(subset=['price'])
    df = df[df['price'] > 0]  # Remove zero or negative prices
    
    # Remove extreme price outliers (> 50 million PKR - these are likely errors)
    df = df[df['price'] <= 50_000_000]
    logger.info(f"After price cleaning: {len(df)} rows (removed {initial_count - len(df)})")
    
    # Clean year - remove invalid years
    year_count_before = len(df)
    df = df.dropna(subset=['year'])
    current_year = 2026
    df = df[(df['year'] >= 1990) & (df['year'] <= current_year)]
    logger.info(f"After year cleaning: {len(df)} rows (removed {year_count_before - len(df)})")
    
    # Clean engine capacity
    engine_count_before = len(df)
    df = df.dropna(subset=['engine'])
    df = df[(df['engine'] > 0) & (df['engine'] <= 5000)]  # Reasonable engine range
    logger.info(f"After engine cleaning: {len(df)} rows (removed {engine_count_before - len(df)})")
    
    # Clean mileage
    mileage_count_before = len(df)
    df = df.dropna(subset=['mileage'])
    df = df[(df['mileage'] > 0) & (df['mileage'] <= 500000)]  # Max 500k km
    logger.info(f"After mileage cleaning: {len(df)} rows (removed {mileage_count_before - len(df)})")
    
    return df


def handle_missing_values(df: pd.DataFrame) -> pd.DataFrame:
    """Handle missing values in the dataset."""
    df = df.copy()
    
    # For categorical columns, fill with 'Unknown'
    categorical_cols = ['assembly', 'body', 'fuel', 'color', 'registered', 'city']
    for col in categorical_cols:
        if col in df.columns:
            df[col] = df[col].fillna('Unknown')
    
    # For numeric columns, we already handled critical ones in clean_data
    # Make is required - drop rows without make
    df = df.dropna(subset=['make'])
    
    # Model can be filled with 'Unknown'
    if 'model' in df.columns:
        df['model'] = df['model'].fillna('Unknown')
    
    return df


def remove_duplicates(df: pd.DataFrame) -> pd.DataFrame:
    """Remove duplicate records based on key features."""
    df = df.copy()
    initial_count = len(df)
    
    # Remove duplicates based on key features
    df = df.drop_duplicates(subset=['make', 'model', 'year', 'engine', 'mileage', 'price'])
    
    logger.info(f"Removed {initial_count - len(df)} duplicate rows")
    return df


def preprocess_data(df: pd.DataFrame) -> pd.DataFrame:
    """Main preprocessing function."""
    logger.info("Starting data preprocessing...")
    
    # Load and clean
    df = clean_data(df)
    df = handle_missing_values(df)
    df = remove_duplicates(df)
    
    # Standardize text columns
    text_cols = ['city', 'assembly', 'body', 'make', 'model', 'fuel', 'color', 'registered']
    for col in text_cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip()
    
    logger.info(f"Preprocessing complete. Final dataset: {len(df)} rows")
    return df


def get_feature_columns() -> list:
    """Return the list of features to use for training."""
    return ['make', 'model', 'year', 'engine', 'transmission', 'fuel', 
            'body', 'city', 'mileage', 'registered']


def get_target_column() -> str:
    """Return the target column name."""
    return 'price'


if __name__ == "__main__":
    # Quick test
    df = load_data()
    df_clean = preprocess_data(df)
    print(f"Clean dataset shape: {df_clean.shape}")
    print(f"\nColumn dtypes:\n{df_clean.dtypes}")
    print(f"\nMissing values:\n{df_clean.isnull().sum()}")
    print(f"\nPrice statistics:\n{df_clean['price'].describe()}")