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
    
    // Simulate API call delay
    setTimeout(() => {
        try {
            let lat, lng;
            
            if (currentLocation) {
                lat = currentLocation.lat;
                lng = currentLocation.lng;
            } else {
                // Simple geocoding for demo
                const address = locationInput.value.toLowerCase();
                const coords = geocodeAddress(address);
                lat = coords.lat;
                lng = coords.lng;
                
                // Update map view
                if (map) {
                    map.setView([lat, lng], 12);
                }
            }
            
            // Generate sample providers based on insurance and filters
            providers = generateSampleProviders(
                lat, 
                lng, 
                parseFloat(radius.value), 
                insuranceProvider.value,
                planType.value,
                providerType.value,
                specialty.value
            );
            
            // Display results
            displayProviders(providers);
            updateMap(providers, lat, lng);
            
        } catch (error) {
            console.error('Error searching providers:', error);
            showErrorMessage('Error searching for providers: ' + error.message);
        } finally {
            hideLoadingState();
        }
    }, 1500);
}

// Simple geocoding for demo
function geocodeAddress(address) {
    const sampleLocations = {
        "new york": { lat: 40.7128, lng: -74.0060 },
        "los angeles": { lat: 34.0522, lng: -118.2437 },
        "chicago": { lat: 41.8781, lng: -87.6298 },
        "houston": { lat: 29.7604, lng: -95.3698 },
        "phoenix": { lat: 33.4484, lng: -112.0740 },
        "philadelphia": { lat: 39.9526, lng: -75.1652 },
        "san antonio": { lat: 29.4241, lng: -98.4936 },
        "san diego": { lat: 32.7157, lng: -117.1611 },
        "dallas": { lat: 32.7767, lng: -96.7970 },
        "san jose": { lat: 37.3382, lng: -121.8863 }
    };
    
    for (const [city, coords] of Object.entries(sampleLocations)) {
        if (address.includes(city)) {
            return coords;
        }
    }
    
    // Default to NYC if no match
    return { lat: 40.7128, lng: -74.0060 };
}

// Generate sample providers based on search criteria
function generateSampleProviders(lat, lng, radiusMiles, insuranceProvider, planType, providerType, specialty) {
    const providers = [];
    const count = Math.floor(Math.random() * 20) + 15; // 15-35 providers
    
    const providerTypes = ["Primary Care", "Specialist", "Hospital", "Urgent Care", "Dental", "Vision"];
    const specialties = ["Cardiology", "Dermatology", "Orthopedics", "Pediatrics", "Internal Medicine", "Family Practice", "Obstetrics", "Neurology", "Oncology"];
    
    const insuranceInfo = INSURANCE_PROVIDERS[insuranceProvider];
    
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
        
        providers.push({
            id: i + 1,
            name: `Dr. ${['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Moore'][Math.floor(Math.random() * 10)]}`,
            type: selectedProviderType,
            specialty: selectedSpecialty,
            address: `${Math.floor(Math.random() * 9000) + 1000} ${['Main St', 'Oak Ave', 'Pine Rd', 'Elm St', 'Maple Dr', 'Cedar Ln', 'Birch Way'][Math.floor(Math.random() * 7)]}`,
            city: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'][Math.floor(Math.random() * 10)],
            state: ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'FL', 'OH', 'GA', 'NC'][Math.floor(Math.random() * 10)],
            zip: `${Math.floor(Math.random() * 90000) + 10000}`,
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
        const markerColor = provider.accepts_insurance ? 'green' : 'red';
        const markerIcon = L.Icon.Default();
        
        const marker = L.marker([provider.lat, provider.lng], { icon: markerIcon })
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
