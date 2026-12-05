"""
Analytics Service for AutoWise AI
Provides market analytics from the dataset
"""
import pandas as pd
import numpy as np
import logging
from typing import Dict, Any, List, Optional
from pathlib import Path

from config import DATASET_PATH

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Service for generating market analytics from the dataset."""
    
    _instance = None
    _data = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._load_data()
        return cls._instance
    
    def _load_data(self):
        """Load and cache the dataset."""
        try:
            self._data = pd.read_csv(DATASET_PATH)
            logger.info(f"Dataset loaded: {len(self._data)} rows")
        except Exception as e:
            logger.error(f"Error loading dataset: {e}")
            self._data = None
    
    def is_ready(self) -> bool:
        """Check if analytics service is ready."""
        return self._data is not None
    
    def _clean_numeric_columns(self):
        """Clean numeric columns for analysis."""
        if self._data is None:
            return
        
        # Clean price
        self._data = self._data[self._data['price'].notna() & (self._data['price'] > 0)]
        
        # Clean year
        self._data = self._data[self._data['year'].notna() & 
                                (self._data['year'] >= 1990) & 
                                (self._data['year'] <= 2026)]
        
        # Clean engine
        self._data = self._data[self._data['engine'].notna() & 
                                (self._data['engine'] > 0) & 
                                (self._data['engine'] <= 5000)]
        
        # Clean mileage
        self._data = self._data[self._data['mileage'].notna() & 
                                (self._data['mileage'] > 0) & 
                                (self._data['mileage'] <= 500000)]
    
    def get_overview(self) -> Dict[str, Any]:
        """Get market overview statistics."""
        self._clean_numeric_columns()
        
        if self._data is None or len(self._data) == 0:
            return {'status': 'error', 'message': 'No data available'}
        
        return {
            'status': 'success',
            'total_listings': int(len(self._data)),
            'average_price': float(self._data['price'].mean()),
            'median_price': float(self._data['price'].median()),
            'min_price': float(self._data['price'].min()),
            'max_price': float(self._data['price'].max()),
            'average_mileage': float(self._data['mileage'].mean()),
            'average_year': float(self._data['year'].mean()),
            'price_percentiles': {
                'p25': float(self._data['price'].quantile(0.25)),
                'p75': float(self._data['price'].quantile(0.75)),
                'p90': float(self._data['price'].quantile(0.90)),
                'p95': float(self._data['price'].quantile(0.95))
            }
        }
    
    def get_price_distribution(self, bins: int = 20) -> Dict[str, Any]:
        """Get price distribution data."""
        self._clean_numeric_columns()
        
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        # Create price bins
        price_min = self._data['price'].min()
        price_max = self._data['price'].max()
        bin_edges = np.linspace(price_min, price_max, bins + 1)
        
        hist, _ = np.histogram(self._data['price'], bins=bin_edges)
        
        return {
            'status': 'success',
            'bins': [float(x) for x in bin_edges[:-1]],
            'counts': [int(x) for x in hist],
            'labels': [f"{int(bin_edges[i]/100000)/10:.1f}L - {int(bin_edges[i+1]/100000)/10:.1f}L" 
                      for i in range(len(hist))]
        }
    
    def get_brand_analysis(self) -> Dict[str, Any]:
        """Get brand-wise analysis."""
        self._clean_numeric_columns()
        
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        brand_stats = self._data.groupby('make').agg({
            'price': ['count', 'mean', 'median', 'min', 'max'],
            'mileage': 'mean'
        }).round(0)
        
        brand_stats.columns = ['count', 'avg_price', 'median_price', 'min_price', 'max_price', 'avg_mileage']
        brand_stats = brand_stats.sort_values('count', ascending=False).head(20)
        
        return {
            'status': 'success',
            'brands': [
                {
                    'make': make,
                    'count': int(row['count']),
                    'avg_price': float(row['avg_price']),
                    'median_price': float(row['median_price']),
                    'min_price': float(row['min_price']),
                    'max_price': float(row['max_price']),
                    'avg_mileage': float(row['avg_mileage'])
                }
                for make, row in brand_stats.iterrows()
            ]
        }
    
    def get_city_analysis(self) -> Dict[str, Any]:
        """Get city-wise analysis."""
        self._clean_numeric_columns()
        
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        city_stats = self._data.groupby('city').agg({
            'price': ['count', 'mean', 'median'],
            'mileage': 'mean'
        }).round(0)
        
        city_stats.columns = ['count', 'avg_price', 'median_price', 'avg_mileage']
        city_stats = city_stats.sort_values('count', ascending=False).head(20)
        
        return {
            'status': 'success',
            'cities': [
                {
                    'city': city,
                    'count': int(row['count']),
                    'avg_price': float(row['avg_price']),
                    'median_price': float(row['median_price']),
                    'avg_mileage': float(row['avg_mileage'])
                }
                for city, row in city_stats.iterrows()
            ]
        }
    
    def get_year_trends(self) -> Dict[str, Any]:
        """Get year-wise trends."""
        self._clean_numeric_columns()
        
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        year_stats = self._data.groupby('year').agg({
            'price': ['count', 'mean', 'median'],
            'mileage': 'mean'
        }).round(0)
        
        year_stats.columns = ['count', 'avg_price', 'median_price', 'avg_mileage']
        year_stats = year_stats.sort_index()
        
        return {
            'status': 'success',
            'years': [
                {
                    'year': int(year),
                    'count': int(row['count']),
                    'avg_price': float(row['avg_price']),
                    'median_price': float(row['median_price']),
                    'avg_mileage': float(row['avg_mileage'])
                }
                for year, row in year_stats.iterrows()
            ]
        }
    
    def get_engine_analysis(self) -> Dict[str, Any]:
        """Get engine capacity analysis."""
        self._clean_numeric_columns()
        
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        # Create engine capacity bins
        bins = [0, 800, 1300, 1800, 2500, 10000]
        labels = ['<800cc', '800-1300cc', '1300-1800cc', '1800-2500cc', '>2500cc']
        
        self._data['engine_category'] = pd.cut(
            self._data['engine'], bins=bins, labels=labels, include_lowest=True
        )
        
        engine_stats = self._data.groupby('engine_category').agg({
            'price': ['count', 'mean', 'median'],
            'mileage': 'mean'
        }).round(0)
        
        engine_stats.columns = ['count', 'avg_price', 'median_price', 'avg_mileage']
        
        return {
            'status': 'success',
            'engine_types': [
                {
                    'category': str(cat),
                    'count': int(row['count']),
                    'avg_price': float(row['avg_price']),
                    'median_price': float(row['median_price']),
                    'avg_mileage': float(row['avg_mileage'])
                }
                for cat, row in engine_stats.iterrows()
            ]
        }
    
    def get_filters(self) -> Dict[str, Any]:
        """Get filter options from the dataset."""
        if self._data is None:
            return {'status': 'error', 'message': 'No data available'}
        
        # Get unique values for filters
        makes = sorted(self._data['make'].dropna().unique().tolist())
        
        # Get models grouped by make
        models_by_make = {}
        for make in makes:
            models = sorted(self._data[self._data['make'] == make]['model'].dropna().unique().tolist())
            models_by_make[make] = models
        
        cities = sorted(self._data['city'].dropna().unique().tolist())
        years = sorted(self._data['year'].dropna().astype(int).unique().tolist())
        
        transmissions = sorted(self._data['transmission'].dropna().unique().tolist())
        fuels = sorted(self._data['fuel'].dropna().unique().tolist())
        bodies = sorted(self._data['body'].dropna().unique().tolist())
        registrations = sorted(self._data['registered'].dropna().unique().tolist())
        
        return {
            'status': 'success',
            'makes': makes,
            'models_by_make': models_by_make,
            'cities': cities,
            'years': years,
            'transmissions': transmissions,
            'fuels': fuels,
            'bodies': bodies,
            'registrations': registrations
        }
    
    def get_makes(self) -> List[str]:
        """Get list of all makes."""
        if self._data is None:
            return []
        return sorted(self._data['make'].dropna().unique().tolist())
    
    def get_models(self, make: str = None) -> List[str]:
        """Get list of models, optionally filtered by make."""
        if self._data is None:
            return []
        
        if make:
            models = self._data[self._data['make'] == make]['model'].dropna().unique()
        else:
            models = self._data['model'].dropna().unique()
        
        return sorted(models.tolist())
    
    def get_cities(self) -> List[str]:
        """Get list of all cities."""
        if self._data is None:
            return []
        return sorted(self._data['city'].dropna().unique().tolist())


# Singleton instance
analytics_service = AnalyticsService()


def get_analytics_service() -> AnalyticsService:
    """Get the analytics service instance."""
    return analytics_service