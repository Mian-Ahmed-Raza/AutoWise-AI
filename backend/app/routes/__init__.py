"""
API Routes for AutoWise AI
"""
from flask import Blueprint, request, jsonify
import logging

from app.services.prediction_service import get_prediction_service
from app.services.analytics_service import get_analytics_service
from app.models.database import database, init_database

logger = logging.getLogger(__name__)

api_bp = Blueprint('api', __name__)


# ==================== System Endpoints ====================

@api_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    pred_service = get_prediction_service()
    analytics_service = get_analytics_service()
    
    return jsonify({
        'status': 'healthy',
        'service': 'AutoWise AI API',
        'version': '2.0.0',
        'ml_model_loaded': pred_service.is_ready(),
        'analytics_ready': analytics_service.is_ready(),
        'database_available': database.get_connection() is not None
    })


@api_bp.route('/metadata', methods=['GET'])
def metadata():
    """Get API metadata."""
    from app.ml_loader import METADATA
    
    metadata_info = {
        'name': 'AutoWise AI API',
        'version': '2.0.0',
        'description': 'AI-powered Pakistani used-car price prediction and market analytics',
    }
    
    # Add model metadata if available
    if METADATA:
        metadata_info['model'] = METADATA.get('best_model')
        metadata_info['model_metrics'] = METADATA.get('metrics')
    
    return jsonify(metadata_info)


# ==================== Vehicle Data Endpoints ====================

@api_bp.route('/vehicles/makes', methods=['GET'])
def get_makes():
    """Get list of vehicle makes."""
    analytics_service = get_analytics_service()
    makes = analytics_service.get_makes()
    return jsonify({'status': 'success', 'makes': makes})


@api_bp.route('/vehicles/models', methods=['GET'])
def get_models():
    """Get list of vehicle models, optionally filtered by make."""
    make = request.args.get('make')
    analytics_service = get_analytics_service()
    models = analytics_service.get_models(make)
    return jsonify({'status': 'success', 'models': models})


@api_bp.route('/vehicles/cities', methods=['GET'])
def get_cities():
    """Get list of cities."""
    analytics_service = get_analytics_service()
    cities = analytics_service.get_cities()
    return jsonify({'status': 'success', 'cities': cities})


@api_bp.route('/vehicles/filters', methods=['GET'])
def get_filters():
    """Get all filter options."""
    analytics_service = get_analytics_service()
    filters = analytics_service.get_filters()
    return jsonify(filters)


# ==================== Prediction Endpoints ====================

@api_bp.route('/predict', methods=['POST'])
def predict():
    """Predict vehicle price."""
    data = request.get_json()
    
    if not data:
        return jsonify({'status': 'error', 'message': 'No data provided'}), 400
    
    pred_service = get_prediction_service()
    
    # Validate input
    validation = pred_service.validate_input(data)
    if not validation['valid']:
        return jsonify({
            'status': 'error',
            'message': 'Validation failed',
            'errors': validation['errors']
        }), 400
    
    # Make prediction
    result = pred_service.predict(data)
    if result.get('status') == 'success':
        analytics = get_analytics_service()
        result['market'] = analytics.market_context(data.get('make'), data.get('model'))
        similar = analytics.search_vehicles({
            'make': data.get('make') or '',
            'model': data.get('model') or '',
            'sort': 'year_desc',
            'page': 1,
            'page_size': 4,
        })
        result['similar'] = similar.get('results', [])
    
    # Save to history if session_id is provided
    session_id = data.get('session_id')
    if session_id and result.get('status') == 'success':
        _save_prediction_history(session_id, data, result.get('predicted_price'))
    
    return jsonify(result)


def _save_prediction_history(session_id, vehicle_data, predicted_price):
    """Save prediction to database history."""
    query = """
        INSERT INTO prediction_history 
        (session_id, make, model, year, engine, mileage, transmission, fuel, body, city, registered, predicted_price)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    
    params = (
        session_id,
        vehicle_data.get('make'),
        vehicle_data.get('model'),
        int(vehicle_data.get('year', 0)),
        int(vehicle_data.get('engine', 0)),
        int(vehicle_data.get('mileage', 0)),
        vehicle_data.get('transmission'),
        vehicle_data.get('fuel'),
        vehicle_data.get('body'),
        vehicle_data.get('city'),
        vehicle_data.get('registered'),
        predicted_price
    )
    
    database.execute_insert(query, params)


# ==================== Analytics Endpoints ====================

@api_bp.route('/analytics/overview', methods=['GET'])
def analytics_overview():
    """Get market overview statistics."""
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_overview())


@api_bp.route('/analytics/prices', methods=['GET'])
def analytics_prices():
    """Get price distribution."""
    bins = request.args.get('bins', 20, type=int)
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_price_distribution(bins))


@api_bp.route('/analytics/brands', methods=['GET'])
def analytics_brands():
    """Get brand-wise analysis."""
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_brand_analysis())


@api_bp.route('/analytics/cities', methods=['GET'])
def analytics_cities():
    """Get city-wise analysis."""
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_city_analysis())


@api_bp.route('/analytics/trends', methods=['GET'])
def analytics_trends():
    """Get year-wise trends."""
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_year_trends())


@api_bp.route('/analytics/engine', methods=['GET'])
def analytics_engine():
    """Get engine capacity analysis."""
    analytics_service = get_analytics_service()
    return jsonify(analytics_service.get_engine_analysis())


# ==================== Comparison Endpoints ====================

@api_bp.route('/compare', methods=['POST'])
def compare_vehicles():
    """Compare multiple vehicles."""
    data = request.get_json()
    
    if not data or 'vehicles' not in data:
        return jsonify({'status': 'error', 'message': 'No vehicles provided'}), 400
    
    vehicles = data['vehicles']
    if len(vehicles) < 2:
        return jsonify({'status': 'error', 'message': 'At least 2 vehicles required'}), 400
    
    if len(vehicles) > 5:
        return jsonify({'status': 'error', 'message': 'Maximum 5 vehicles allowed'}), 400
    
    pred_service = get_prediction_service()
    analytics_service = get_analytics_service()
    
    results = []
    for vehicle in vehicles:
        # Validate
        validation = pred_service.validate_input(vehicle)
        if not validation['valid']:
            results.append({
                'vehicle': vehicle,
                'status': 'error',
                'errors': validation['errors']
            })
            continue
        
        # Predict
        prediction = pred_service.predict(vehicle)
        
        # Get market stats for this make/model
        make = vehicle.get('make')
        model = vehicle.get('model')
        
        market_data = analytics_service.market_context(make, model) if make else None
        
        results.append({
            'vehicle': vehicle,
            'prediction': prediction,
            'market_data': market_data
        })
    
    return jsonify({
        'status': 'success',
        'comparison': results
    })


# ==================== Insights Endpoints ====================

@api_bp.route('/insights', methods=['POST'])
def get_insights():
    """Get market insights based on vehicle data."""
    data = request.get_json() or {}
    
    analytics_service = get_analytics_service()
    
    insights = []
    
    # Get brand analysis
    brand_data = analytics_service.get_brand_analysis()
    if brand_data.get('status') == 'success' and brand_data.get('brands'):
        brands = brand_data['brands']
        
        # Most popular brands
        top_brands = sorted(brands, key=lambda x: x['count'], reverse=True)[:5]
        insights.append({
            'type': 'popular_brands',
            'title': 'Most Popular Brands',
            'description': f"The most listed brands are: {', '.join([b['make'] for b in top_brands])}",
            'data': top_brands
        })
        
        # Premium brands
        premium_brands = sorted(brands, key=lambda x: x['avg_price'], reverse=True)[:5]
        insights.append({
            'type': 'premium_brands',
            'title': 'Premium Brands',
            'description': f"Highest average prices: {', '.join([b['make'] for b in premium_brands])}",
            'data': premium_brands
        })
        
        # Affordable brands
        affordable_brands = sorted(brands, key=lambda x: x['avg_price'])[:5]
        insights.append({
            'type': 'affordable_brands',
            'title': 'Most Affordable Brands',
            'description': f"Lowest average prices: {', '.join([b['make'] for b in affordable_brands])}",
            'data': affordable_brands
        })
    
    # Get city analysis
    city_data = analytics_service.get_city_analysis()
    if city_data.get('status') == 'success' and city_data.get('cities'):
        cities = city_data['cities']
        
        # Cities with most listings
        top_cities = sorted(cities, key=lambda x: x['count'], reverse=True)[:5]
        insights.append({
            'type': 'top_cities',
            'title': 'Cities with Most Listings',
            'description': f"Most active markets: {', '.join([c['city'] for c in top_cities])}",
            'data': top_cities
        })
        
        # Affordable cities
        affordable_cities = sorted(cities, key=lambda x: x['avg_price'])[:5]
        insights.append({
            'type': 'affordable_cities',
            'title': 'Cities with Lower Prices',
            'description': f"Most affordable markets: {', '.join([c['city'] for c in affordable_cities])}",
            'data': affordable_cities
        })
    
    # Get year trends
    year_data = analytics_service.get_year_trends()
    if year_data.get('status') == 'success' and year_data.get('years'):
        years = year_data['years']
        
        # Recent years average
        recent_years = [y for y in years if y['year'] >= 2020]
        if recent_years:
            avg_recent = sum(y['avg_price'] for y in recent_years) / len(recent_years)
            
            old_years = [y for y in years if y['year'] <= 2015]
            if old_years:
                avg_old = sum(y['avg_price'] for y in old_years) / len(old_years)
                
                # Unweighted mean of yearly average listing prices. This is not
                # the depreciation path of one vehicle.
                gap = ((avg_recent - avg_old) / avg_recent) * 100 if avg_recent else 0
                
                insights.append({
                    'type': 'depreciation',
                    'title': 'Listing prices by age group',
                    'description': (
                        f"The unweighted mean of yearly average prices for 2015 and older "
                        f"is {gap:.1f}% below the same figure for 2020 and newer. "
                        f"These are different cars listed at one time, not one car tracked over years."
                    ),
                    'data': {
                        'avg_price_2020_plus': avg_recent,
                        'avg_price_2015_and_older': avg_old,
                        'depreciation_percent': gap
                    }
                })
    
    # Get overview
    overview = analytics_service.get_overview()
    if overview.get('status') == 'success':
        insights.append({
            'type': 'market_overview',
            'title': 'Market Overview',
            'description': f"Total {overview['total_listings']:,} listings with average price of PKR {overview['average_price']:,.0f}",
            'data': overview
        })
    
    return jsonify({
        'status': 'success',
        'insights': insights
    })


# ==================== History Endpoints ====================

@api_bp.route('/history', methods=['GET'])
def get_history():
    """Get prediction history for a session."""
    session_id = request.args.get('session_id')
    
    if not session_id:
        return jsonify({'status': 'error', 'message': 'session_id required'}), 400
    
    # Ensure session exists
    database.execute_insert(
        "INSERT IGNORE INTO anonymous_sessions (session_id) VALUES (%s)",
        (session_id,)
    )
    
    results = database.execute_query(
        "SELECT * FROM prediction_history WHERE session_id = %s ORDER BY created_at DESC LIMIT 50",
        (session_id,)
    )
    
    if results is None:
        return jsonify({'status': 'error', 'message': 'Database unavailable'}), 503
    
    return jsonify({
        'status': 'success',
        'history': results
    })


@api_bp.route('/history', methods=['POST'])
def add_to_history():
    """Add a prediction to history."""
    data = request.get_json()
    
    if not data:
        return jsonify({'status': 'error', 'message': 'No data provided'}), 400
    
    session_id = data.get('session_id')
    if not session_id:
        return jsonify({'status': 'error', 'message': 'session_id required'}), 400
    
    # Ensure session exists
    database.execute_insert(
        "INSERT IGNORE INTO anonymous_sessions (session_id) VALUES (%s)",
        (session_id,)
    )
    
    # Add prediction
    query = """
        INSERT INTO prediction_history 
        (session_id, make, model, year, engine, mileage, transmission, fuel, body, city, registered, predicted_price)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    
    params = (
        session_id,
        data.get('make'),
        data.get('model'),
        int(data.get('year', 0)),
        int(data.get('engine', 0)),
        int(data.get('mileage', 0)),
        data.get('transmission'),
        data.get('fuel'),
        data.get('body'),
        data.get('city'),
        data.get('registered'),
        data.get('predicted_price')
    )
    
    result = database.execute_insert(query, params)
    
    if result is None:
        return jsonify({'status': 'error', 'message': 'Failed to save'}), 500
    
    return jsonify({
        'status': 'success',
        'id': result
    })


@api_bp.route('/history', methods=['DELETE'])
def clear_history():
    """Clear prediction history for a session."""
    session_id = request.args.get('session_id')
    
    if not session_id:
        return jsonify({'status': 'error', 'message': 'session_id required'}), 400
    
    success = database.execute_update(
        "DELETE FROM prediction_history WHERE session_id = %s",
        (session_id,)
    )
    
    if not success:
        return jsonify({'status': 'error', 'message': 'Failed to clear history'}), 500
    
    return jsonify({'status': 'success', 'message': 'History cleared'})


# ==================== Catalogue, dashboard, reports ====================

@api_bp.route('/system/info', methods=['GET'])
def system_info():
    """Product and dataset metadata for the settings page."""
    overview = get_analytics_service().get_overview()
    return jsonify({
        'status': 'success',
        'name': 'AutoWise AI',
        'version': '2.0.0',
        'dataset': 'PakWheels used-car listings',
        'analysis': overview.get('exclusions'),
        'counts': {
            'listings': overview.get('total_listings'),
            'manufacturers': overview.get('manufacturer_count'),
            'models': overview.get('model_count'),
            'cities': overview.get('city_count'),
        },
        'limitations': [
            'Figures describe historical listings in this dataset, not a live market.',
            'The model estimates a listing price. It does not inspect the car.',
            'Favourites stay in this browser. Valuation history is stored in MySQL when the database is available, and also kept in this browser.',
        ],
    })


@api_bp.route('/dashboard/summary', methods=['GET'])
def dashboard_summary():
    return jsonify(get_analytics_service().get_overview())


@api_bp.route('/dashboard/charts', methods=['GET'])
def dashboard_charts():
    return jsonify(get_analytics_service().get_dashboard_charts())


@api_bp.route('/vehicles', methods=['GET'])
def search_vehicles():
    params = {
        'q': request.args.get('q', ''),
        'make': request.args.get('make', ''),
        'model': request.args.get('model', ''),
        'city': request.args.get('city', ''),
        'fuel': request.args.get('fuel', ''),
        'transmission': request.args.get('transmission', ''),
        'year_min': request.args.get('year_min', ''),
        'year_max': request.args.get('year_max', ''),
        'price_min': request.args.get('price_min', ''),
        'price_max': request.args.get('price_max', ''),
        'mileage_min': request.args.get('mileage_min', ''),
        'mileage_max': request.args.get('mileage_max', ''),
        'engine_min': request.args.get('engine_min', ''),
        'engine_max': request.args.get('engine_max', ''),
        'sort': request.args.get('sort', 'price_asc'),
        'page': request.args.get('page', 1),
        'page_size': request.args.get('page_size', 12),
    }
    try:
        return jsonify(get_analytics_service().search_vehicles(params))
    except (TypeError, ValueError):
        return jsonify({'status': 'error', 'message': 'Invalid filter value'}), 400


@api_bp.route('/vehicles/<int:vehicle_id>', methods=['GET'])
def vehicle_detail(vehicle_id):
    result = get_analytics_service().get_vehicle(vehicle_id)
    status = 200 if result.get('status') == 'success' else 404
    return jsonify(result), status


@api_bp.route('/analytics/scatter', methods=['GET'])
def analytics_scatter():
    sample = request.args.get('sample', 400, type=int)
    return jsonify(get_analytics_service().get_scatter(sample))


@api_bp.route('/reports/valuation', methods=['POST'])
def valuation_report():
    """Return a PDF built from the supplied prediction. Nothing is stored."""
    from app.services.report_service import build_valuation_pdf

    data = request.get_json(silent=True) or {}
    if data.get('predicted_price') in (None, ''):
        return jsonify({'status': 'error', 'message': 'predicted_price is required'}), 400
    try:
        pdf = build_valuation_pdf(data)
    except Exception as exc:
        logger.exception("PDF generation failed")
        return jsonify({'status': 'error', 'message': 'Could not build the report'}), 500
    from flask import Response
    report_id = str(data.get('report_id') or 'valuation')
    safe_name = ''.join(ch for ch in report_id if ch.isalnum() or ch in '-_')[:40] or 'valuation'
    return Response(
        pdf,
        mimetype='application/pdf',
        headers={'Content-Disposition': f'attachment; filename="{safe_name}.pdf"'},
    )


# ==================== Error Handlers ====================

@api_bp.errorhandler(404)
def not_found(e):
    return jsonify({'status': 'error', 'message': 'Endpoint not found'}), 404


@api_bp.errorhandler(500)
def server_error(e):
    return jsonify({'status': 'error', 'message': 'Internal server error'}), 500