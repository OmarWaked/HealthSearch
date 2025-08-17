"""
HealthSearch - Healthcare Provider Search Platform

A Flask application that helps users find healthcare providers who accept their insurance plan.
Features real-time geocoding, provider generation, and interactive mapping.

Author: HealthSearch Team
Version: 1.0.0
"""

from flask import Flask, render_template, request, jsonify
import requests
import random
import math
import logging
from typing import Dict, List, Optional

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize Flask application
app = Flask(__name__)

# =============================================================================
# DATA MODELS
# =============================================================================

# Insurance provider data with comprehensive plan information
INSURANCE_PROVIDERS = {
    "bluecross": {
        "name": "Blue Cross Blue Shield",
        "plans": ["PPO", "HMO", "EPO", "POS"],
        "networkSize": "National",
        "description": "Nationwide coverage with extensive provider networks"
    },
    "aetna": {
        "name": "Aetna",
        "plans": ["PPO", "HMO", "HDHP", "EPO"],
        "networkSize": "National",
        "description": "Comprehensive health solutions for individuals and families"
    },
    "unitedhealth": {
        "name": "UnitedHealth",
        "plans": ["PPO", "HMO", "HDHP", "Medicare Advantage"],
        "networkSize": "National",
        "description": "Leading healthcare company with diverse plan options"
    },
    "cigna": {
        "name": "Cigna",
        "plans": ["PPO", "HMO", "EPO", "International"],
        "networkSize": "National",
        "description": "Global health service company with local expertise"
    },
    "kaiser": {
        "name": "Kaiser Permanente",
        "plans": ["HMO", "Medicare Advantage", "Medicaid"],
        "networkSize": "Regional",
        "description": "Integrated healthcare system with comprehensive coverage"
    },
    "humana": {
        "name": "Humana",
        "plans": ["PPO", "HMO", "Medicare Advantage", "Medicaid"],
        "networkSize": "National",
        "description": "Leading health and wellness company"
    }
}

# Major US regions with geographic boundaries for intelligent city generation
US_REGIONS = [
    {
        "name": "Northeast",
        "bounds": {"north": 47.0, "south": 35.0, "east": -66.0, "west": -80.0},
        "cities": [
            {"name": "New York", "state": "NY"},
            {"name": "Boston", "state": "MA"},
            {"name": "Philadelphia", "state": "PA"},
            {"name": "Washington", "state": "DC"},
            {"name": "Baltimore", "state": "MD"},
            {"name": "Pittsburgh", "state": "PA"},
            {"name": "Buffalo", "state": "NY"},
            {"name": "Rochester", "state": "NY"},
            {"name": "Albany", "state": "NY"},
            {"name": "Hartford", "state": "CT"}
        ]
    },
    {
        "name": "Southeast",
        "bounds": {"north": 37.0, "south": 25.0, "east": -75.0, "west": -95.0},
        "cities": [
            {"name": "Atlanta", "state": "GA"},
            {"name": "Miami", "state": "FL"},
            {"name": "Orlando", "state": "FL"},
            {"name": "Tampa", "state": "FL"},
            {"name": "Jacksonville", "state": "FL"},
            {"name": "Charlotte", "state": "NC"},
            {"name": "Raleigh", "state": "NC"},
            {"name": "Nashville", "state": "TN"},
            {"name": "Memphis", "state": "TN"},
            {"name": "New Orleans", "state": "LA"}
        ]
    },
    {
        "name": "Midwest",
        "bounds": {"north": 49.0, "south": 35.0, "east": -80.0, "west": -104.0},
        "cities": [
            {"name": "Chicago", "state": "IL"},
            {"name": "Detroit", "state": "MI"},
            {"name": "Minneapolis", "state": "MN"},
            {"name": "Milwaukee", "state": "WI"},
            {"name": "Indianapolis", "state": "IN"},
            {"name": "Columbus", "state": "OH"},
            {"name": "Cleveland", "state": "OH"},
            {"name": "Cincinnati", "state": "OH"},
            {"name": "Kansas City", "state": "MO"},
            {"name": "St. Louis", "state": "MO"}
        ]
    },
    {
        "name": "Southwest",
        "bounds": {"north": 37.0, "south": 26.0, "east": -95.0, "west": -109.0},
        "cities": [
            {"name": "Houston", "state": "TX"},
            {"name": "Dallas", "state": "TX"},
            {"name": "Austin", "state": "TX"},
            {"name": "San Antonio", "state": "TX"},
            {"name": "Fort Worth", "state": "TX"},
            {"name": "El Paso", "state": "TX"},
            {"name": "Phoenix", "state": "AZ"},
            {"name": "Tucson", "state": "AZ"},
            {"name": "Albuquerque", "state": "NM"},
            {"name": "Oklahoma City", "state": "OK"}
        ]
    },
    {
        "name": "West Coast",
        "bounds": {"north": 49.0, "south": 32.0, "east": -109.0, "west": -125.0},
        "cities": [
            {"name": "Los Angeles", "state": "CA"},
            {"name": "San Francisco", "state": "CA"},
            {"name": "San Diego", "state": "CA"},
            {"name": "Sacramento", "state": "CA"},
            {"name": "Seattle", "state": "WA"},
            {"name": "Portland", "state": "OR"},
            {"name": "San Jose", "state": "CA"},
            {"name": "Oakland", "state": "CA"},
            {"name": "Fresno", "state": "CA"},
            {"name": "Long Beach", "state": "CA"}
        ]
    },
    {
        "name": "Mountain",
        "bounds": {"north": 49.0, "south": 35.0, "east": -104.0, "west": -125.0},
        "cities": [
            {"name": "Denver", "state": "CO"},
            {"name": "Salt Lake City", "state": "UT"},
            {"name": "Las Vegas", "state": "NV"},
            {"name": "Boise", "state": "ID"},
            {"name": "Helena", "state": "MT"},
            {"name": "Cheyenne", "state": "WY"},
            {"name": "Billings", "state": "MT"},
            {"name": "Reno", "state": "NV"},
            {"name": "Spokane", "state": "WA"},
            {"name": "Missoula", "state": "MT"}
        ]
    }
]

# Fallback ZIP code coordinates for when geocoding API fails
ZIP_COORDINATES = {
    "10001": {"lat": 40.7505, "lng": -73.9934},  # NYC
    "20001": {"lat": 38.9072, "lng": -77.0369},  # DC
    "30001": {"lat": 33.7490, "lng": -84.3880},  # Atlanta
    "40001": {"lat": 38.2527, "lng": -85.7585},  # Louisville
    "50001": {"lat": 41.5868, "lng": -93.6250},  # Des Moines
    "60001": {"lat": 42.0334, "lng": -88.0834},  # Chicago area
    "70001": {"lat": 29.9511, "lng": -90.0715},  # New Orleans
    "80001": {"lat": 39.7392, "lng": -104.9903},  # Denver
    "90001": {"lat": 34.0522, "lng": -118.2437},  # LA
    "95001": {"lat": 37.3382, "lng": -121.8863},  # San Jose
    "98101": {"lat": 47.6136, "lng": -122.3226},  # Seattle
    "99999": {"lat": 39.8283, "lng": -98.5795}   # Center of US
}

# =============================================================================
# ROUTES
# =============================================================================

@app.route('/')
def index():
    """Main page route - renders the search interface"""
    return render_template('index.html')


@app.route('/api/insurance-providers')
def get_insurance_providers():
    """API endpoint to get all available insurance providers"""
    return jsonify(INSURANCE_PROVIDERS)


@app.route('/api/search-providers', methods=['POST'])
def search_providers():
    """
    API endpoint to search for healthcare providers
    
    Accepts POST request with search criteria and returns matching providers
    """
    try:
        # Extract and validate search parameters
        data = request.get_json()
        
        insurance_provider = data.get('insuranceProvider')
        plan_type = data.get('planType')
        location = data.get('location')
        radius_miles = float(data.get('radius', 10))
        provider_type = data.get('providerType', '')
        specialty = data.get('specialty', '')
        
        # Validate required fields
        if not insurance_provider or not plan_type:
            return jsonify({
                "error": "Insurance provider and plan type are required"
            }), 400
        
        if not location:
            return jsonify({
                "error": "Location is required"
            }), 400
        
        # Get coordinates for the specified location
        coordinates = get_coordinates_for_location(location)
        if not coordinates:
            return jsonify({
                "error": "Unable to find coordinates for the specified location"
            }), 400
        
        # Generate sample providers based on search criteria
        providers = generate_sample_providers(
            coordinates['lat'],
            coordinates['lng'],
            radius_miles,
            insurance_provider,
            plan_type,
            provider_type,
            specialty
        )
        
        # Return successful response with providers and coordinates
        return jsonify({
            "success": True,
            "providers": providers,
            "coordinates": coordinates,
            "total_count": len(providers)
        })
        
    except Exception as e:
        logger.error(f"Error searching providers: {str(e)}")
        return jsonify({
            "error": f"Error searching for providers: {str(e)}"
        }), 500


@app.route('/api/health')
def health_check():
    """Health check endpoint for monitoring and testing"""
    return jsonify({
        "status": "healthy",
        "message": "HealthSearch API is running",
        "version": "1.0.0"
    })

# =============================================================================
# CORE FUNCTIONS
# =============================================================================

def get_coordinates_for_location(location: str) -> Optional[Dict[str, float]]:
    """
    Get coordinates for a given location using OpenStreetMap Nominatim API
    
    Args:
        location (str): Location string (city, address, or ZIP code)
    
    Returns:
        Optional[Dict[str, float]]: Dictionary with 'lat' and 'lng' keys, or None if failed
    """
    try:
        # Use OpenStreetMap Nominatim API for real-time geocoding
        encoded_location = requests.utils.quote(location)
        url = f"https://nominatim.openstreetmap.org/search?format=json&q={encoded_location}&countrycodes=us&limit=1"
        
        # Make API request with timeout
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        if data and len(data) > 0:
            result = data[0]
            return {
                "lat": float(result['lat']),
                "lng": float(result['lon'])
            }
        else:
            logger.warning(f"No geocoding results found for: {location}")
            return None
            
    except Exception as e:
        logger.error(f"Geocoding error: {str(e)}")
        
        # Fallback: try to extract ZIP code and use simple lookup
        import re
        zip_match = re.search(r'\b(\d{5})\b', location)
        if zip_match:
            zip_code = zip_match.group(1)
            logger.info(f"Attempting ZIP code fallback for: {zip_code}")
            return get_coordinates_from_zip_code(zip_code)
        
        return None


def get_coordinates_from_zip_code(zip_code: str) -> Optional[Dict[str, float]]:
    """
    Get coordinates from ZIP code using fallback lookup
    
    Args:
        zip_code (str): 5-digit ZIP code
    
    Returns:
        Optional[Dict[str, float]]: Dictionary with 'lat' and 'lng' keys
    """
    # Check if exact match exists
    if zip_code in ZIP_COORDINATES:
        return ZIP_COORDINATES[zip_code]
    
    # Find closest ZIP code by calculating distance
    closest_zip = "99999"
    min_distance = float('inf')
    
    for zip_key, coords in ZIP_COORDINATES.items():
        distance = abs(int(zip_code) - int(zip_key))
        if distance < min_distance:
            min_distance = distance
            closest_zip = zip_key
    
    logger.info(f"Using closest ZIP code {closest_zip} for {zip_code}")
    return ZIP_COORDINATES[closest_zip]


def generate_sample_providers(
    lat: float, 
    lng: float, 
    radius_miles: float, 
    insurance_provider: str, 
    plan_type: str, 
    provider_type: str, 
    specialty: str
) -> List[Dict]:
    """
    Generate sample healthcare providers based on search criteria
    
    Args:
        lat (float): Center latitude
        lng (float): Center longitude
        radius_miles (float): Search radius in miles
        insurance_provider (str): Insurance provider key
        plan_type (str): Plan type (PPO, HMO, etc.)
        provider_type (str): Provider type (Primary Care, Specialist, etc.)
        specialty (str): Medical specialty (if applicable)
    
    Returns:
        List[Dict]: List of provider dictionaries
    """
    providers = []
    count = random.randint(15, 35)  # Generate 15-35 providers
    
    # Available provider types and specialties
    provider_types = [
        "Primary Care", "Specialist", "Hospital", 
        "Urgent Care", "Dental", "Vision"
    ]
    specialties = [
        "Cardiology", "Dermatology", "Orthopedics", "Pediatrics",
        "Internal Medicine", "Family Practice", "Obstetrics", 
        "Neurology", "Oncology"
    ]
    
    insurance_info = INSURANCE_PROVIDERS.get(insurance_provider, {})
    
    # Generate realistic city names based on the actual location
    city_names = generate_city_names_for_location(lat, lng)
    
    for i in range(count):
        # Generate random location within radius
        angle = random.uniform(0, 2 * math.pi)
        distance = random.uniform(0, radius_miles)
        
        # Convert miles to degrees (approximate)
        lat_offset = distance / 69.0 * math.cos(angle)
        lng_offset = distance / (69.0 * math.cos(math.radians(lat))) * math.sin(angle)
        
        provider_lat = lat + lat_offset
        provider_lng = lng + lng_offset
        
        # Determine provider type and specialty
        selected_provider_type = provider_type or random.choice(provider_types)
        selected_specialty = None
        if selected_provider_type == 'Specialist':
            selected_specialty = specialty if specialty else random.choice(specialties)
        
        # Determine if provider accepts the selected insurance
        accepts_insurance = random.random() > 0.2  # 80% chance of accepting insurance
        
        # Select a city from the generated list
        selected_city = random.choice(city_names)
        
        # Generate random phone number
        area_code = random.randint(200, 999)
        prefix = random.randint(200, 999)
        line_number = random.randint(1000, 9999)
        phone = f"({area_code}) {prefix}-{line_number}"
        
        # Generate random address
        street_numbers = random.randint(1000, 9000)
        street_names = [
            "Main St", "Oak Ave", "Pine Rd", "Elm St", 
            "Maple Dr", "Cedar Ln", "Birch Way"
        ]
        street_name = random.choice(street_names)
        address = f"{street_numbers} {street_name}"
        
        # Generate random ZIP code
        zip_code = str(random.randint(10000, 99999))
        
        # Generate rating
        rating = round(random.uniform(3.5, 5.0), 1)
        
        # Generate availability
        available_appointments = random.random() > 0.3
        next_available = None
        if available_appointments:
            next_available = random.choice([
                "Today", "Tomorrow", "This week", "Next week"
            ])
        
        # Generate languages
        languages = ["English"]
        if random.random() > 0.5:
            languages.append(random.choice(["Spanish", "French", "German"]))
        
        # Create provider object
        provider = {
            "id": i + 1,
            "name": f"Dr. {random.choice(['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Moore'])}",
            "type": selected_provider_type,
            "specialty": selected_specialty,
            "address": address,
            "city": selected_city["name"],
            "state": selected_city["state"],
            "zip": zip_code,
            "phone": phone,
            "rating": rating,
            "accepts_insurance": accepts_insurance,
            "insurance_provider": insurance_info.get("name", "Not Accepted") if accepts_insurance else "Not Accepted",
            "plan_types": [plan_type] if accepts_insurance else [],
            "distance": round(distance, 1),
            "lat": provider_lat,
            "lng": provider_lng,
            "available_appointments": available_appointments,
            "next_available": next_available,
            "languages": languages,
            "accepting_new_patients": random.random() > 0.4
        }
        
        providers.append(provider)
    
    # Sort by distance
    return sorted(providers, key=lambda x: x['distance'])


def generate_city_names_for_location(lat: float, lng: float) -> List[Dict[str, str]]:
    """
    Generate realistic city names based on actual coordinates
    
    Args:
        lat (float): Latitude coordinate
        lng (float): Longitude coordinate
    
    Returns:
        List[Dict[str, str]]: List of city dictionaries with name and state
    """
    # Find the region that contains the coordinates
    selected_region = US_REGIONS[0]
    for region in US_REGIONS:
        if (lat >= region["bounds"]["south"] and lat <= region["bounds"]["north"] and
            lng >= region["bounds"]["west"] and lng <= region["bounds"]["east"]):
            selected_region = region
            break
    
    # Add some smaller cities and suburbs to make it more realistic
    additional_cities = generate_suburban_cities(selected_region["cities"], lat, lng)
    return selected_region["cities"] + additional_cities


def generate_suburban_cities(main_cities: List[Dict[str, str]], center_lat: float, center_lng: float) -> List[Dict[str, str]]:
    """
    Generate suburban cities around the main cities
    
    Args:
        main_cities (List[Dict[str, str]]): List of main cities
        center_lat (float): Center latitude
        center_lng (float): Center longitude
    
    Returns:
        List[Dict[str, str]]: List of suburban city dictionaries
    """
    suburban_cities = []
    suburban_names = [
        "Springfield", "Franklin", "Clinton", "Salem", "Georgetown", "Madison",
        "Jackson", "Lincoln", "Jefferson", "Washington", "Arlington", "Riverside",
        "Fairview", "Greenwood", "Oakland", "Pineville", "Maplewood", "Cedar Park"
    ]
    
    states = ["CA", "TX", "NY", "FL", "IL", "PA", "OH", "GA", "NC", "MI"]
    
    # Generate 5-10 suburban cities
    for _ in range(random.randint(5, 10)):
        random_name = random.choice(suburban_names)
        random_state = random.choice(states)
        
        suburban_cities.append({
            "name": random_name,
            "state": random_state
        })
    
    return suburban_cities

# =============================================================================
# APPLICATION ENTRY POINT
# =============================================================================

if __name__ == '__main__':
    logger.info("Starting HealthSearch Flask application...")
    app.run(debug=True, host='0.0.0.0', port=5001)
