// HealthSearch - Provider Search Application

// Global variables
let map;
let markers = [];
let currentLocation = null;
let providers = [];
let selectedProvider = null;

// Insurance provider data
const INSURANCE_PROVIDERS = {
    bluecross: {
        name: "Blue Cross Blue Shield",
        plans: ["PPO", "HMO", "EPO", "POS"],
        networkSize: "National",
        description: "Nationwide coverage with extensive provider networks"
    },
    aetna: {
        name: "Aetna",
        plans: ["PPO", "HMO", "HDHP", "EPO"],
        networkSize: "National",
        description: "Comprehensive health solutions for individuals and families"
    },
    unitedhealth: {
        name: "UnitedHealth",
        plans: ["PPO", "HMO", "HDHP", "Medicare Advantage"],
        networkSize: "National",
        description: "Leading healthcare company with diverse plan options"
    },
    cigna: {
        name: "Cigna",
        plans: ["PPO", "HMO", "EPO", "International"],
        networkSize: "National",
        description: "Global health service company with local expertise"
    },
    kaiser: {
        name: "Kaiser Permanente",
        plans: ["HMO", "Medicare Advantage", "Medicaid"],
        networkSize: "Regional",
        description: "Integrated healthcare system with comprehensive coverage"
    },
    humana: {
        name: "Humana",
        plans: ["PPO", "HMO", "Medicare Advantage", "Medicaid"],
        networkSize: "National",
        description: "Leading health and wellness company"
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 HealthSearch Provider Search initializing...');
    
    initializeMap();
    initializeEventListeners();
    initializeSmoothScrolling();
    
    console.log('✅ HealthSearch Provider Search initialized successfully!');
});

// Initialize Leaflet map
function initializeMap() {
    if (typeof L === 'undefined') {
        console.error('Leaflet not loaded');
        return;
    }
    
    // Initialize map centered on US
    map = L.map('providerMap').setView([39.8283, -98.5795], 4);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    console.log('🗺️ Map initialized');
}

// Initialize event listeners
function initializeEventListeners() {
    // Provider type change handler
    const providerTypeSelect = document.getElementById('providerType');
    if (providerTypeSelect) {
        providerTypeSelect.addEventListener('change', function() {
            const specialtyGroup = document.getElementById('specialtyGroup');
            if (this.value === 'Specialist') {
                specialtyGroup.style.display = 'block';
            } else {
                specialtyGroup.style.display = 'none';
                document.getElementById('specialty').value = '';
            }
        });
    }
    
    // Use my location button
    const useMyLocationBtn = document.getElementById('useMyLocation');
    if (useMyLocationBtn) {
        useMyLocationBtn.addEventListener('click', getUserLocation);
    }
    
    // Search providers button
    const searchProvidersBtn = document.getElementById('searchProviders');
    if (searchProvidersBtn) {
        searchProvidersBtn.addEventListener('click', searchProviders);
    }
    
    // Enter key in location input
    const locationInput = document.getElementById('locationInput');
    if (locationInput) {
        locationInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchProviders();
            }
        });
    }
    
    // Toggle view button
    const toggleViewBtn = document.getElementById('toggleView');
    if (toggleViewBtn) {
        toggleViewBtn.addEventListener('click', toggleView);
    }
}

// Initialize smooth scrolling for navigation
function initializeSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Get user's current location
function getUserLocation() {
    if (navigator.geolocation) {
        const locationInput = document.getElementById('locationInput');
        if (locationInput) {
            locationInput.value = 'Getting your location...';
        }
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                currentLocation = { lat, lng };
                
                // Update map view
                if (map) {
                    map.setView([lat, lng], 12);
                    
                    // Add user location marker
                    L.marker([lat, lng], {
                        icon: L.divIcon({
                            className: 'user-location-marker',
                            html: '<i class="fas fa-crosshairs" style="color: #2563eb; font-size: 20px;"></i>',
                            iconSize: [20, 20]
                        })
                    })
                    .addTo(map)
                    .bindPopup('Your Location')
                    .openPopup();
                }
                
                // Update location input
                if (locationInput) {
                    locationInput.value = 'Your Current Location';
                }
                
                // Auto-search for providers
                searchProviders();
            },
            function(error) {
                console.error('Error getting location:', error);
                if (locationInput) {
                    locationInput.value = '';
                    locationInput.placeholder = 'Unable to get location. Please enter manually.';
                }
                alert('Unable to get your location. Please enter an address manually.');
            }
        );
    } else {
        alert('Geolocation is not supported by this browser.');
    }
}

// Search for healthcare providers
function searchProviders() {
    const insuranceProvider = document.getElementById('insuranceProvider');
    const planType = document.getElementById('planType');
    const locationInput = document.getElementById('locationInput');
    const radius = document.getElementById('searchRadius');
    const providerType = document.getElementById('providerType');
    const specialty = document.getElementById('specialty');
    
    // Validate required fields
    if (!insuranceProvider.value || !planType.value) {
        alert('Please select your insurance provider and plan type.');
        return;
    }
    
    if (!locationInput.value && !currentLocation) {
        alert('Please enter a location or use your current location.');
        return;
    }
    
    // Show loading state
    showLoadingState();
    
    // Get coordinates for the location
    getCoordinatesForLocation(locationInput.value || 'current')
        .then(coordinates => {
            if (!coordinates) {
                showErrorMessage('Unable to find coordinates for the specified location. Please try a different address or city.');
                hideLoadingState();
                return;
            }
            
            // Update map view
            if (map) {
                map.setView([coordinates.lat, coordinates.lng], 12);
            }
            
            // Generate sample providers based on coordinates
            providers = generateSampleProviders(
                coordinates.lat, 
                coordinates.lng, 
                parseFloat(radius.value), 
                insuranceProvider.value,
                planType.value,
                providerType.value,
                specialty.value
            );
            
            // Display results
            displayProviders(providers);
            updateMap(providers, coordinates.lat, coordinates.lng);
            hideLoadingState();
            
        })
        .catch(error => {
            console.error('Error searching providers:', error);
            showErrorMessage('Error searching for providers: ' + error.message);
            hideLoadingState();
        });
}

// Real geocoding function using OpenStreetMap Nominatim API
async function getCoordinatesForLocation(location) {
    try {
        // If using current location
        if (location === 'current' && currentLocation) {
            return currentLocation;
        }
        
        // Use OpenStreetMap Nominatim API for geocoding
        const encodedLocation = encodeURIComponent(location);
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodedLocation}&countrycodes=us&limit=1`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Geocoding API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data && data.length > 0) {
            const result = data[0];
            return {
                lat: parseFloat(result.lat),
                lng: parseFloat(result.lon)
            };
        } else {
            console.warn('No geocoding results found for:', location);
            return null;
        }
        
    } catch (error) {
        console.error('Geocoding error:', error);
        
        // Fallback: try to extract ZIP code and use a simple lookup
        const zipMatch = location.match(/\b(\d{5})\b/);
        if (zipMatch) {
            const zipCode = zipMatch[1];
            console.log('Attempting ZIP code fallback for:', zipCode);
            return getCoordinatesFromZipCode(zipCode);
        }
        
        throw error;
    }
}

// Fallback ZIP code coordinate lookup
function getCoordinatesFromZipCode(zipCode) {
    // This is a fallback for when the geocoding API fails
    // In production, you'd want to use a more comprehensive ZIP code database
    const zipCoordinates = {
        // Major US ZIP codes with approximate coordinates
        "10001": { lat: 40.7505, lng: -73.9934 }, // NYC
        "20001": { lat: 38.9072, lng: -77.0369 }, // DC
        "30001": { lat: 33.7490, lng: -84.3880 }, // Atlanta
        "40001": { lat: 38.2527, lng: -85.7585 }, // Louisville
        "50001": { lat: 41.5868, lng: -93.6250 }, // Des Moines
        "60001": { lat: 42.0334, lng: -88.0834 }, // Chicago area
        "70001": { lat: 29.9511, lng: -90.0715 }, // New Orleans
        "80001": { lat: 39.7392, lng: -104.9903 }, // Denver
        "90001": { lat: 34.0522, lng: -118.2437 }, // LA
        "95001": { lat: 37.3382, lng: -121.8863 }, // San Jose
        "98101": { lat: 47.6136, lng: -122.3226 }, // Seattle
        "99999": { lat: 39.8283, lng: -98.5795 }  // Center of US
    };
    
    // Find the closest ZIP code if exact match not found
    if (zipCoordinates[zipCode]) {
        return zipCoordinates[zipCode];
    }
    
    // Find closest ZIP code by calculating distance
    let closestZip = "99999";
    let minDistance = Infinity;
    
    for (const [zip, coords] of Object.entries(zipCoordinates)) {
        const distance = Math.sqrt(
            Math.pow(parseInt(zipCode) - parseInt(zip), 2)
        );
        if (distance < minDistance) {
            minDistance = distance;
            closestZip = zip;
        }
    }
    
    console.log(`Using closest ZIP code ${closestZip} for ${zipCode}`);
    return zipCoordinates[closestZip];
}

// Generate sample providers based on search criteria
function generateSampleProviders(lat, lng, radiusMiles, insuranceProvider, planType, providerType, specialty) {
    const providers = [];
    const count = Math.floor(Math.random() * 20) + 15; // 15-35 providers
    
    const providerTypes = ["Primary Care", "Specialist", "Hospital", "Urgent Care", "Dental", "Vision"];
    const specialties = ["Cardiology", "Dermatology", "Orthopedics", "Pediatrics", "Internal Medicine", "Family Practice", "Obstetrics", "Neurology", "Oncology"];
    
    const insuranceInfo = INSURANCE_PROVIDERS[insuranceProvider];
    
    // Generate realistic city names based on the actual location
    const cityNames = generateCityNamesForLocation(lat, lng);
    
    for (let i = 0; i < count; i++) {
        // Generate random location within radius
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * radiusMiles;
        
        // Convert miles to degrees (approximate)
        const latOffset = distance / 69.0 * Math.cos(angle);
        const lngOffset = distance / (69.0 * Math.cos(lat * Math.PI / 180)) * Math.sin(angle);
        
        const providerLat = lat + latOffset;
        const providerLng = lng + lngOffset;
        
        const selectedProviderType = providerType || providerTypes[Math.floor(Math.random() * providerTypes.length)];
        const selectedSpecialty = (selectedProviderType === 'Specialist' && specialty) ? 
            specialty : 
            (selectedProviderType === 'Specialist' ? specialties[Math.floor(Math.random() * specialties.length)] : null);
        
        // Determine if provider accepts the selected insurance
        const acceptsInsurance = Math.random() > 0.2; // 80% chance of accepting insurance
        
        // Select a city from the generated list
        const randomCityIndex = Math.floor(Math.random() * cityNames.length);
        const selectedCity = cityNames[randomCityIndex];
        
        providers.push({
            id: i + 1,
            name: `Dr. ${['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Moore'][Math.floor(Math.random() * 10)]}`,
            type: selectedProviderType,
            specialty: selectedSpecialty,
            address: `${Math.floor(Math.random() * 9000) + 1000} ${['Main St', 'Oak Ave', 'Pine Rd', 'Elm St', 'Maple Dr', 'Cedar Ln', 'Birch Way'][Math.floor(Math.random() * 7)]}`,
            city: selectedCity.name,
            state: selectedCity.state,
            zip: `${Math.floor(Math.random() * 9000) + 10000}`,
            phone: `(${Math.floor(Math.random() * 800) + 200}) ${Math.floor(Math.random() * 800) + 200}-${Math.floor(Math.random() * 9000) + 1000}`,
            rating: Math.round((Math.random() * 1.5 + 3.5) * 10) / 10,
            accepts_insurance: acceptsInsurance,
            insurance_provider: acceptsInsurance ? insuranceInfo.name : 'Not Accepted',
            plan_types: acceptsInsurance ? [planType] : [],
            distance: Math.round(distance * 10) / 10,
            lat: providerLat,
            lng: providerLng,
            available_appointments: Math.random() > 0.3,
            next_available: Math.random() > 0.3 ? ['Today', 'Tomorrow', 'This week', 'Next week'][Math.floor(Math.random() * 4)] : null,
            languages: ['English', 'Spanish', 'French', 'German'][Math.floor(Math.random() * 4)],
            accepting_new_patients: Math.random() > 0.4
        });
    }
    
    return providers.sort((a, b) => a.distance - b.distance);
}

// Generate realistic city names based on actual coordinates
function generateCityNamesForLocation(lat, lng) {
    // Define major US regions with their approximate boundaries
    const regions = [
        {
            name: "Northeast",
            bounds: { north: 47.0, south: 35.0, east: -66.0, west: -80.0 },
            cities: [
                { name: "New York", state: "NY" }, { name: "Boston", state: "MA" },
                { name: "Philadelphia", state: "PA" }, { name: "Washington", state: "DC" },
                { name: "Baltimore", state: "MD" }, { name: "Pittsburgh", state: "PA" },
                { name: "Buffalo", state: "NY" }, { name: "Rochester", state: "NY" },
                { name: "Albany", state: "NY" }, { name: "Hartford", state: "CT" }
            ]
        },
        {
            name: "Southeast",
            bounds: { north: 37.0, south: 25.0, east: -75.0, west: -95.0 },
            cities: [
                { name: "Atlanta", state: "GA" }, { name: "Miami", state: "FL" },
                { name: "Orlando", state: "FL" }, { name: "Tampa", state: "FL" },
                { name: "Jacksonville", state: "FL" }, { name: "Charlotte", state: "NC" },
                { name: "Raleigh", state: "NC" }, { name: "Nashville", state: "TN" },
                { name: "Memphis", state: "TN" }, { name: "New Orleans", state: "LA" }
            ]
        },
        {
            name: "Midwest",
            bounds: { north: 49.0, south: 35.0, east: -80.0, west: -104.0 },
            cities: [
                { name: "Chicago", state: "IL" }, { name: "Detroit", state: "MI" },
                { name: "Minneapolis", state: "MN" }, { name: "Milwaukee", state: "WI" },
                { name: "Indianapolis", state: "IN" }, { name: "Columbus", state: "OH" },
                { name: "Cleveland", state: "OH" }, { name: "Cincinnati", state: "OH" },
                { name: "Kansas City", state: "MO" }, { name: "St. Louis", state: "MO" }
            ]
        },
        {
            name: "Southwest",
            bounds: { north: 37.0, south: 26.0, east: -95.0, west: -109.0 },
            cities: [
                { name: "Houston", state: "TX" }, { name: "Dallas", state: "TX" },
                { name: "Austin", state: "TX" }, { name: "San Antonio", state: "TX" },
                { name: "Fort Worth", state: "TX" }, { name: "El Paso", state: "TX" },
                { name: "Phoenix", state: "AZ" }, { name: "Tucson", state: "AZ" },
                { name: "Albuquerque", state: "NM" }, { name: "Oklahoma City", state: "OK" }
            ]
        },
        {
            name: "West Coast",
            bounds: { north: 49.0, south: 32.0, east: -109.0, west: -125.0 },
            cities: [
                { name: "Los Angeles", state: "CA" }, { name: "San Francisco", state: "CA" },
                { name: "San Diego", state: "CA" }, { name: "Sacramento", state: "CA" },
                { name: "Seattle", state: "WA" }, { name: "Portland", state: "OR" },
                { name: "San Jose", state: "CA" }, { name: "Oakland", state: "CA" },
                { name: "Fresno", state: "CA" }, { name: "Long Beach", state: "CA" }
            ]
        },
        {
            name: "Mountain",
            bounds: { north: 49.0, south: 35.0, east: -104.0, west: -125.0 },
            cities: [
                { name: "Denver", state: "CO" }, { name: "Salt Lake City", state: "UT" },
                { name: "Las Vegas", state: "NV" }, { name: "Boise", state: "ID" },
                { name: "Helena", state: "MT" }, { name: "Cheyenne", state: "WY" },
                { name: "Billings", state: "MT" }, { name: "Reno", state: "NV" },
                { name: "Spokane", state: "WA" }, { name: "Missoula", state: "MT" }
            ]
        }
    ];
    
    // Find the region that contains the coordinates
    let selectedRegion = regions[0];
    for (const region of regions) {
        if (lat >= region.bounds.south && lat <= region.bounds.north &&
            lng >= region.bounds.west && lng <= region.bounds.east) {
            selectedRegion = region;
            break;
        }
    }
    
    // Add some smaller cities and suburbs to make it more realistic
    const additionalCities = generateSuburbanCities(selectedRegion.cities, lat, lng);
    return [...selectedRegion.cities, ...additionalCities];
}

// Generate suburban cities around the main cities
function generateSuburbanCities(mainCities, centerLat, centerLng) {
    const suburbanCities = [];
    const suburbanNames = [
        "Springfield", "Franklin", "Clinton", "Salem", "Georgetown", "Madison",
        "Jackson", "Lincoln", "Jefferson", "Washington", "Arlington", "Riverside",
        "Fairview", "Greenwood", "Oakland", "Pineville", "Maplewood", "Cedar Park"
    ];
    
    const states = ["CA", "TX", "NY", "FL", "IL", "PA", "OH", "GA", "NC", "MI"];
    
    // Generate 5-10 suburban cities
    for (let i = 0; i < Math.floor(Math.random() * 6) + 5; i++) {
        const randomName = suburbanNames[Math.floor(Math.random() * suburbanNames.length)];
        const randomState = states[Math.floor(Math.random() * states.length)];
        
        suburbanCities.push({
            name: randomName,
            state: randomState
        });
    }
    
    return suburbanCities;
}

// Display providers in the list
function displayProviders(providers) {
    const providerList = document.getElementById('providerList');
    const providerCount = document.getElementById('providerCount');
    
    if (!providerList || !providerCount) return;
    
    providerCount.textContent = providers.length;
    
    if (providers.length === 0) {
        providerList.innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
                <p>No providers found matching your criteria</p>
                <p class="small">Try adjusting your filters or search radius</p>
            </div>
        `;
        return;
    }
    
    providerList.innerHTML = providers.map((provider, index) => `
        <div class="provider-item" data-provider-id="${provider.id}">
            <div class="provider-header">
                <h6 class="provider-name">${provider.name}</h6>
                <span class="provider-type">${provider.type}</span>
            </div>
            
            ${provider.specialty ? `<p class="text-muted small mb-2">${provider.specialty}</p>` : ''}
            
            <div class="provider-details">
                <div class="provider-detail">
                    <span class="provider-detail-label">Address:</span>
                    <span class="provider-detail-value">${provider.address}, ${provider.city}, ${provider.state} ${provider.zip}</span>
                </div>
                <div class="provider-detail">
                    <span class="provider-detail-label">Phone:</span>
                    <span class="provider-detail-value">${provider.phone}</span>
                </div>
                <div class="provider-detail">
                    <span class="provider-detail-label">Rating:</span>
                    <span class="provider-detail-value">
                        ${'★'.repeat(Math.floor(provider.rating))}${'☆'.repeat(5 - Math.floor(provider.rating))} ${provider.rating}
                    </span>
                </div>
                <div class="provider-detail">
                    <span class="provider-detail-label">Distance:</span>
                    <span class="provider-detail-value">${provider.distance} miles</span>
                </div>
                <div class="provider-detail">
                    <span class="provider-detail-label">Insurance:</span>
                    <span class="provider-detail-value ${provider.accepts_insurance ? 'text-success' : 'text-danger'}">
                        ${provider.accepts_insurance ? '✓ Accepted' : '✗ Not Accepted'}
                    </span>
                </div>
                ${provider.accepts_insurance ? `
                <div class="provider-detail">
                    <span class="provider-detail-label">Plan Types:</span>
                    <span class="provider-detail-value">${provider.plan_types.join(', ')}</span>
                </div>
                ` : ''}
                <div class="provider-detail">
                    <span class="provider-detail-label">Appointments:</span>
                    <span class="provider-detail-value">
                        ${provider.available_appointments ? 
                            `<span class="text-success">Available: ${provider.next_available}</span>` : 
                            '<span class="text-muted">No availability</span>'
                        }
                    </span>
                </div>
                <div class="provider-detail">
                    <span class="provider-detail-label">New Patients:</span>
                    <span class="provider-detail-value">
                        ${provider.accepting_new_patients ? 
                            '<span class="text-success">✓ Accepting</span>' : 
                            '<span class="text-muted">Not accepting</span>'
                        }
                    </span>
                </div>
            </div>
            
            <div class="provider-actions">
                <button class="btn btn-outline-primary btn-sm" onclick="viewProviderDetails(${index})">
                    <i class="fas fa-info-circle me-1"></i>Details
                </button>
                <button class="btn btn-primary btn-sm" onclick="selectProvider(${index})">
                    <i class="fas fa-check me-1"></i>Select
                </button>
            </div>
        </div>
    `).join('');
    
    // Add click handlers to provider items
    document.querySelectorAll('.provider-item').forEach((item, index) => {
        item.addEventListener('click', () => {
            const provider = providers[index];
            if (map) {
                map.setView([provider.lat, provider.lng], 15);
                
                // Highlight marker
                markers.forEach(marker => marker.setIcon(L.Icon.Default()));
                if (markers[index]) {
                    markers[index].setIcon(L.Icon.Red());
                }
            }
        });
    });
}

// Update map with providers
function updateMap(providers, centerLat, centerLng) {
    if (!map) return;
    
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    // Add provider markers
    providers.forEach((provider, index) => {
        const marker = L.marker([provider.lat, provider.lng])
            .addTo(map)
            .bindPopup(`
                <div class="text-center">
                    <h6>${provider.name}</h6>
                    <p class="mb-1">${provider.type}</p>
                    ${provider.specialty ? `<p class="mb-1">${provider.specialty}</p>` : ''}
                    <p class="mb-1">${provider.address}</p>
                    <p class="mb-1">${provider.city}, ${provider.state} ${provider.zip}</p>
                    <p class="mb-1">${provider.phone}</p>
                    <p class="mb-1">
                        <span class="text-warning">${'★'.repeat(Math.floor(provider.rating))}</span>
                        ${provider.rating} • ${provider.distance} miles
                    </p>
                    <p class="mb-0">
                        <span class="${provider.accepts_insurance ? 'text-success' : 'text-danger'}">
                            ${provider.accepts_insurance ? '✓ Insurance Accepted' : '✗ Insurance Not Accepted'}
                        </span>
                    </p>
                </div>
            `);
        
        markers.push(marker);
    });
    
    // Fit map to show all markers
    if (providers.length > 0) {
        const group = new L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Toggle between map and list view
function toggleView() {
    const mapContainer = document.querySelector('.map-container');
    const resultsList = document.querySelector('.results-list');
    
    if (mapContainer.style.display === 'none') {
        mapContainer.style.display = 'block';
        resultsList.style.display = 'block';
    } else {
        mapContainer.style.display = 'none';
        resultsList.style.display = 'block';
    }
}

// View provider details
function viewProviderDetails(providerIndex) {
    const provider = providers[providerIndex];
    alert(`Provider Details:\n\nName: ${provider.name}\nType: ${provider.type}\nSpecialty: ${provider.specialty || 'N/A'}\nAddress: ${provider.address}, ${provider.city}, ${provider.state} ${provider.zip}\nPhone: ${provider.phone}\nRating: ${provider.rating}/5\nInsurance: ${provider.accepts_insurance ? 'Accepted' : 'Not Accepted'}\nDistance: ${provider.distance} miles\nAppointments: ${provider.available_appointments ? 'Available' : 'Not Available'}\nNew Patients: ${provider.accepting_new_patients ? 'Accepting' : 'Not Accepting'}`);
}

// Select a provider
function selectProvider(providerIndex) {
    const provider = providers[providerIndex];
    selectedProvider = provider;
    
    // Update UI to show selection
    document.querySelectorAll('.provider-item').forEach(item => {
        item.classList.remove('selected');
    });
    
    const selectedItem = document.querySelector(`[data-provider-id="${provider.id}"]`);
    if (selectedItem) {
        selectedItem.classList.add('selected');
    }
    
    alert(`Provider selected: ${provider.name}\n\nIn a real application, this would:\n- Save your selection\n- Show appointment booking options\n- Provide directions and contact information\n- Allow you to save to favorites`);
}

// Show loading state
function showLoadingState() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) {
        loadingState.style.display = 'block';
    }
}

// Hide loading state
function hideLoadingState() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) {
        loadingState.style.display = 'none';
    }
}

// Show error message
function showErrorMessage(message) {
    const providerList = document.getElementById('providerList');
    if (providerList) {
        providerList.innerHTML = `
            <div class="text-center text-danger py-4">
                <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
                <h5>Error</h5>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    Try Again
                </button>
            </div>
        `;
    }
}

// Make functions globally available
window.viewProviderDetails = viewProviderDetails;
window.selectProvider = selectProvider;
