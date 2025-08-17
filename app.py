from flask import Flask, render_template, request, jsonify
import json
import random
from datetime import datetime

app = Flask(__name__)

# Sample insurance data
INSURANCE_PROVIDERS = {
    "Blue Cross Blue Shield": {
        "plans": ["PPO", "HMO", "EPO", "POS"],
        "logo": "bcbs-logo.png",
        "description": "Nationwide coverage with extensive provider networks"
    },
    "Aetna": {
        "plans": ["PPO", "HMO", "HDHP", "EPO"],
        "logo": "aetna-logo.png", 
        "description": "Comprehensive health solutions for individuals and families"
    },
    "UnitedHealth": {
        "plans": ["PPO", "HMO", "HDHP", "Medicare Advantage"],
        "logo": "unitedhealth-logo.png",
        "description": "Leading healthcare company with diverse plan options"
    },
    "Cigna": {
        "plans": ["PPO", "HMO", "EPO", "International"],
        "logo": "cigna-logo.png",
        "description": "Global health service company with local expertise"
    },
    "Kaiser Permanente": {
        "plans": ["HMO", "Medicare Advantage", "Medicaid"],
        "logo": "kaiser-logo.png",
        "description": "Integrated healthcare system with comprehensive coverage"
    }
}

# Sample provider data (in real app, this would come from a database/API)
def generate_sample_providers(lat, lng, radius_miles, insurance_type):
    providers = []
    for i in range(random.randint(15, 30)):
        # Generate random location within radius
        import math
        angle = random.uniform(0, 2 * math.pi)
        distance = random.uniform(0, radius_miles)
        
        # Convert miles to degrees (approximate)
        lat_offset = distance / 69.0 * math.cos(angle)
        lng_offset = distance / (69.0 * math.cos(math.radians(lat))) * math.sin(angle)
        
        provider_lat = lat + lat_offset
        provider_lng = lng + lng_offset
        
        provider_types = ["Primary Care", "Specialist", "Hospital", "Urgent Care", "Dental", "Vision"]
        specialties = ["Cardiology", "Dermatology", "Orthopedics", "Pediatrics", "Internal Medicine", "Family Practice"]
        
        providers.append({
            "id": i + 1,
            "name": f"Dr. {random.choice(['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'])}",
            "type": random.choice(provider_types),
            "specialty": random.choice(specialties) if random.choice(provider_types) == "Specialist" else None,
            "address": f"{random.randint(100, 9999)} {random.choice(['Main St', 'Oak Ave', 'Pine Rd', 'Elm St', 'Maple Dr'])}",
            "city": random.choice(["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego"]),
            "state": random.choice(["NY", "CA", "IL", "TX", "AZ", "PA", "FL", "OH"]),
            "zip": f"{random.randint(10000, 99999)}",
            "phone": f"({random.randint(200, 999)}) {random.randint(200, 999)}-{random.randint(1000, 9999)}",
            "rating": round(random.uniform(3.5, 5.0), 1),
            "accepts_insurance": insurance_type,
            "distance": round(distance, 1),
            "lat": provider_lat,
            "lng": provider_lng,
            "available_appointments": random.choice([True, False]),
            "next_available": random.choice(["Today", "Tomorrow", "This week", "Next week"]) if random.choice([True, False]) else None
        })
    
    return sorted(providers, key=lambda x: x["distance"])

@app.route('/')
def index():
    return render_template('index.html', insurance_providers=INSURANCE_PROVIDERS)

@app.route('/select_insurance')
def select_insurance():
    return render_template('select_insurance.html', insurance_providers=INSURANCE_PROVIDERS)

@app.route('/search_providers')
def search_providers():
    return render_template('search_providers.html')

@app.route('/api/providers')
def get_providers():
    try:
        lat = float(request.args.get('lat', 40.7128))  # Default to NYC
        lng = float(request.args.get('lng', -74.0060))
        radius = float(request.args.get('radius', 10))
        insurance_type = request.args.get('insurance_type', 'PPO')
        provider_type = request.args.get('provider_type', '')
        specialty = request.args.get('specialty', '')
        min_rating = float(request.args.get('min_rating', 0))
        
        providers = generate_sample_providers(lat, lng, radius, insurance_type)
        
        # Apply filters
        if provider_type:
            providers = [p for p in providers if p['type'] == provider_type]
        
        if specialty:
            providers = [p for p in providers if p['specialty'] == specialty]
        
        if min_rating > 0:
            providers = [p for p in providers if p['rating'] >= min_rating]
        
        return jsonify({
            "success": True,
            "providers": providers,
            "total": len(providers)
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

@app.route('/api/geocode')
def geocode_address():
    # In a real app, this would call a geocoding service like Google Maps API
    # For demo purposes, we'll return some sample coordinates
    address = request.args.get('address', '')
    
    # Sample geocoding results for demo
    sample_locations = {
        "new york": {"lat": 40.7128, "lng": -74.0060},
        "los angeles": {"lat": 34.0522, "lng": -118.2437},
        "chicago": {"lat": 41.8781, "lng": -87.6298},
        "houston": {"lat": 29.7604, "lng": -95.3698},
        "phoenix": {"lat": 33.4484, "lng": -112.0740}
    }
    
    for city, coords in sample_locations.items():
        if city in address.lower():
            return jsonify({
                "success": True,
                "lat": coords["lat"],
                "lng": coords["lng"]
            })
    
    # Default to NYC if no match
    return jsonify({
        "success": True,
        "lat": 40.7128,
        "lng": -74.0060
    })

if __name__ == '__main__':
    app.run(debug=True)
