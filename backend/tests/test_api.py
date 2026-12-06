"""
Backend API Tests for AutoWise AI
Tests all Flask API endpoints.
"""
import pytest
import requests
import json
from typing import Dict, Any

# Base URL for local testing
BASE_URL = "http://localhost:5000/api"


class TestHealthEndpoint:
    """Test system health endpoint."""
    
    def test_health_check(self):
        """Test health endpoint returns correct status."""
        resp = requests.get(f"{BASE_URL}/health")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'healthy'
        assert 'ml_model_loaded' in data
        assert 'analytics_ready' in data
    
    def test_metadata(self):
        """Test metadata endpoint."""
        resp = requests.get(f"{BASE_URL}/metadata")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['name'] == 'AutoWise AI API'
        assert data['version'] == '2.0.0'


class TestVehicleEndpoints:
    """Test vehicle data endpoints."""
    
    def test_get_makes(self):
        """Test makes endpoint."""
        resp = requests.get(f"{BASE_URL}/vehicles/makes")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'makes' in data
        assert 'Toyota' in data['makes']
        assert 'Honda' in data['makes']
        assert 'Suzuki' in data['makes']
    
    def test_get_models(self):
        """Test models endpoint with make filter."""
        resp = requests.get(f"{BASE_URL}/vehicles/models?make=Toyota")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'models' in data
        assert 'Corolla' in data['models']
    
    def test_get_cities(self):
        """Test cities endpoint."""
        resp = requests.get(f"{BASE_URL}/vehicles/cities")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'cities' in data
        assert 'Lahore' in data['cities']
        assert 'Karachi' in data['cities']
    
    def test_get_filters(self):
        """Test filters endpoint."""
        resp = requests.get(f"{BASE_URL}/vehicles/filters")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'makes' in data
        assert 'cities' in data
        assert 'years' in data


class TestPredictionEndpoint:
    """Test prediction endpoint."""
    
    def test_predict_valid_vehicle(self):
        """Test prediction with valid data."""
        payload = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2020,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore',
            'transmission': 'Automatic',
            'fuel': 'Petrol',
            'body': 'Sedan',
            'registered': 'Lahore'
        }
        
        resp = requests.post(f"{BASE_URL}/predict", json=payload)
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert data['predicted_price'] > 0
        assert data['currency'] == 'PKR'
        assert 'model_name' in data
        assert data['model_name'] == 'XGBoost'
    
    def test_predict_unknown_brand(self):
        """Test prediction with unknown brand."""
        payload = {
            'make': 'UnknownBrand',
            'model': 'UnknownModel',
            'year': 2022,
            'engine': 1500,
            'mileage': 30000,
            'city': 'Lahore'
        }
        
        resp = requests.post(f"{BASE_URL}/predict", json=payload)
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert data['predicted_price'] > 0
    
    def test_predict_missing_fields(self):
        """Test prediction with missing required fields."""
        payload = {
            'make': 'Toyota'
            # Missing required fields
        }
        
        resp = requests.post(f"{BASE_URL}/predict", json=payload)
        
        assert resp.status_code == 400
        data = resp.json()
        assert data['status'] == 'error'
    
    def test_predict_invalid_year(self):
        """Test prediction with invalid year."""
        payload = {
            'make': 'Toyota',
            'model': 'Corolla',
            'year': 2050,
            'engine': 1300,
            'mileage': 50000,
            'city': 'Lahore'
        }
        
        resp = requests.post(f"{BASE_URL}/predict", json=payload)
        
        assert resp.status_code == 400


class TestAnalyticsEndpoints:
    """Test analytics endpoints."""
    
    def test_analytics_overview(self):
        """Test overview endpoint."""
        resp = requests.get(f"{BASE_URL}/analytics/overview")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'total_listings' in data
        assert 'average_price' in data
        assert 'median_price' in data
    
    def test_analytics_brands(self):
        """Test brands endpoint."""
        resp = requests.get(f"{BASE_URL}/analytics/brands")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'brands' in data
        assert len(data['brands']) > 0
    
    def test_analytics_cities(self):
        """Test cities endpoint."""
        resp = requests.get(f"{BASE_URL}/analytics/cities")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'cities' in data
    
    def test_analytics_trends(self):
        """Test trends endpoint."""
        resp = requests.get(f"{BASE_URL}/analytics/trends")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'years' in data
    
    def test_analytics_engine(self):
        """Test engine endpoint."""
        resp = requests.get(f"{BASE_URL}/analytics/engine")
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'engine_types' in data


class TestComparisonEndpoint:
    """Test comparison endpoint."""
    
    def test_compare_vehicles(self):
        """Test vehicle comparison."""
        payload = {
            'vehicles': [
                {
                    'make': 'Toyota',
                    'model': 'Corolla',
                    'year': 2020,
                    'engine': 1300,
                    'mileage': 50000,
                    'city': 'Lahore'
                },
                {
                    'make': 'Honda',
                    'model': 'Civic',
                    'year': 2020,
                    'engine': 1500,
                    'mileage': 50000,
                    'city': 'Karachi'
                }
            ]
        }
        
        resp = requests.post(f"{BASE_URL}/compare", json=payload)
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'comparison' in data
        assert len(data['comparison']) == 2
    
    def test_compare_single_vehicle(self):
        """Test comparison with single vehicle."""
        payload = {
            'vehicles': [
                {
                    'make': 'Toyota',
                    'model': 'Corolla',
                    'year': 2020,
                    'engine': 1300,
                    'mileage': 50000,
                    'city': 'Lahore'
                }
            ]
        }
        
        resp = requests.post(f"{BASE_URL}/compare", json=payload)
        
        assert resp.status_code == 400


class TestInsightsEndpoint:
    """Test insights endpoint."""
    
    def test_get_insights(self):
        """Test insights endpoint."""
        resp = requests.post(f"{BASE_URL}/insights", json={})
        
        assert resp.status_code == 200
        data = resp.json()
        assert data['status'] == 'success'
        assert 'insights' in data
        assert len(data['insights']) > 0


class TestCatalogueAndReports:
    """Catalogue pagination and PDF generation."""

    def test_vehicle_search_pagination(self):
        resp = requests.get(f"{BASE_URL}/vehicles", params={"make": "Toyota", "page": 1, "page_size": 2})
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "success"
        assert data["page_size"] == 2
        assert len(data["results"]) <= 2
        assert data["total"] > 2

    def test_vehicle_detail_and_missing(self):
        listing = requests.get(f"{BASE_URL}/vehicles", params={"page_size": 1}).json()["results"][0]
        found = requests.get(f"{BASE_URL}/vehicles/{listing['id']}")
        assert found.status_code == 200
        assert found.json()["vehicle"]["id"] == listing["id"]
        missing = requests.get(f"{BASE_URL}/vehicles/999999999")
        assert missing.status_code == 404

    def test_valuation_pdf(self):
        resp = requests.post(
            f"{BASE_URL}/reports/valuation",
            json={
                "report_id": "pytest",
                "predicted_price": 2500000,
                "price_low": 2100000,
                "price_high": 2900000,
                "vehicle": {"make": "Suzuki", "model": "Alto", "year": 2019, "city": "Lahore", "mileage": 40000, "engine": 660},
            },
        )
        assert resp.status_code == 200
        assert resp.headers["Content-Type"].startswith("application/pdf")
        assert resp.content.startswith(b"%PDF")

    def test_dashboard_summary(self):
        resp = requests.get(f"{BASE_URL}/dashboard/summary")
        assert resp.status_code == 200
        data = resp.json()
        assert data["manufacturer_count"] > 0
        assert data["median_price"] > 0