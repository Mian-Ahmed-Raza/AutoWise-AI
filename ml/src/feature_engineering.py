"""
Feature Engineering Module for AutoWise AI
Creates derived features and prepares data for ML training.
"""

import pandas as pd
import numpy as np
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# Reference year for vehicle age calculation
REFERENCE_YEAR = 2026


def create_vehicle_age(df: pd.DataFrame) -> pd.DataFrame:
    """Create vehicle age feature from year."""
    df = df.copy()
    df['vehicle_age'] = REFERENCE_YEAR - df['year']
    # Handle negative ages (future years would be 0 or negative)
    df['vehicle_age'] = df['vehicle_age'].clip(lower=0)
    return df


def create_mileage_per_year(df: pd.DataFrame) -> pd.DataFrame:
    """Create average mileage per year feature."""
    df = df.copy()
    df['mileage_per_year'] = df['mileage'] / df['vehicle_age'].replace(0, 1)
    # Cap extreme values
    df['mileage_per_year'] = df['mileage_per_year'].clip(upper=100000)
    return df


def create_engine_category(df: pd.DataFrame) -> pd.DataFrame:
    """Create engine capacity categories."""
    df = df.copy()
    conditions = [
        df['engine'] <= 800,
        (df['engine'] > 800) & (df['engine'] <= 1300),
        (df['engine'] > 1300) & (df['engine'] <= 1800),
        (df['engine'] > 1800) & (df['engine'] <= 2500),
        df['engine'] > 2500
    ]
    choices = ['<800cc', '800-1300cc', '1300-1800cc', '1800-2500cc', '>2500cc']
    df['engine_category'] = np.select(conditions, choices, default='Unknown')
    return df


def create_mileage_category(df: pd.DataFrame) -> pd.DataFrame:
    """Create mileage categories."""
    df = df.copy()
    conditions = [
        df['mileage'] <= 30000,
        (df['mileage'] > 30000) & (df['mileage'] <= 60000),
        (df['mileage'] > 60000) & (df['mileage'] <= 100000),
        (df['mileage'] > 100000) & (df['mileage'] <= 150000),
        df['mileage'] > 150000
    ]
    choices = ['Low (<30k)', '30k-60k', '60k-100k', '100k-150k', 'High (>150k)']
    df['mileage_category'] = np.select(conditions, choices, default='Unknown')
    return df


def create_age_category(df: pd.DataFrame) -> pd.DataFrame:
    """Create vehicle age categories."""
    df = df.copy()
    conditions = [
        df['vehicle_age'] <= 2,
        (df['vehicle_age'] > 2) & (df['vehicle_age'] <= 5),
        (df['vehicle_age'] > 5) & (df['vehicle_age'] <= 10),
        (df['vehicle_age'] > 10) & (df['vehicle_age'] <= 15),
        df['vehicle_age'] > 15
    ]
    choices = ['New (0-2 yrs)', 'Recent (2-5 yrs)', 'Medium (5-10 yrs)', 
               'Old (10-15 yrs)', 'Very Old (>15 yrs)']
    df['age_category'] = np.select(conditions, choices, default='Unknown')
    return df


def create_make_model_combination(df: pd.DataFrame) -> pd.DataFrame:
    """Create make-model combination feature."""
    df = df.copy()
    df['make_model'] = df['make'].astype(str) + '_' + df['model'].astype(str)
    return df


def create_city_tier(df: pd.DataFrame, city_stats: dict = None) -> pd.DataFrame:
    """
    Create city tier based on market activity.
    If city_stats is provided, use it for tier assignment.
    """
    df = df.copy()
    
    # Major cities with higher market activity
    major_cities = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Rawalpindi', 'Multan']
    secondary_cities = ['Peshawar', 'Gujranwala', 'Sialkot', 'Sukkur', 'Hyderabad', 'Quetta']
    
    conditions = [
        df['city'].isin(major_cities),
        df['city'].isin(secondary_cities),
        ~df['city'].isin(major_cities + secondary_cities)
    ]
    choices = ['Tier1', 'Tier2', 'Tier3']
    df['city_tier'] = np.select(conditions, choices, default='Unknown')
    
    return df


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Main feature engineering function."""
    logger.info("Starting feature engineering...")
    
    df = create_vehicle_age(df)
    df = create_mileage_per_year(df)
    df = create_engine_category(df)
    df = create_mileage_category(df)
    df = create_age_category(df)
    df = create_make_model_combination(df)
    df = create_city_tier(df)
    
    logger.info(f"Feature engineering complete. Features: {list(df.columns)}")
    return df


def get_numerical_features() -> list:
    """Return numerical features for training."""
    return ['year', 'engine', 'mileage', 'vehicle_age', 'mileage_per_year']


def get_categorical_features() -> list:
    """Return categorical features for training."""
    return ['make', 'model', 'transmission', 'fuel', 'body', 'city', 
            'registered', 'engine_category', 'mileage_category', 'age_category',
            'city_tier', 'make_model']


def get_all_features() -> list:
    """Return all features for training."""
    return get_numerical_features() + get_categorical_features()


if __name__ == "__main__":
    # Quick test
    from data_preprocessing import load_data, preprocess_data
    
    df = load_data()
    df_clean = preprocess_data(df)
    df_features = engineer_features(df_clean)
    print(f"Dataset with features: {df_features.shape}")
    print(f"\nNew columns: {df_features.columns.tolist()}")
    print(f"\nVehicle age stats:\n{df_features['vehicle_age'].describe()}")
    print(f"\nEngine category distribution:\n{df_features['engine_category'].value_counts()}")