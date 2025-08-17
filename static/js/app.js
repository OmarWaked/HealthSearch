/**
 * HealthSearch - Frontend JavaScript for Python Backend
 * 
 * A clean, modern JavaScript application that communicates with the Python Flask backend
 * to provide healthcare provider search functionality with interactive mapping.
 * 
 * @author HealthSearch Team
 * @version 1.0.0
 */

// =============================================================================
// GLOBAL VARIABLES
// =============================================================================

let map;                    // Leaflet map instance
let markers = [];           // Array of map markers
let currentLocation = null; // User's current location
let providers = [];         // Search results
let selectedProvider = null; // Currently selected provider

// =============================================================================
// INITIALIZATION
// =============================================================================

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 HealthSearch Frontend initializing...');
    
    initializeMap();
    initializeEventListeners();
    initializeSmoothScrolling();
    
    console.log('✅ HealthSearch Frontend initialized successfully!');
});

/**
 * Initialize Leaflet map with OpenStreetMap tiles
 */
function initializeMap() {
    if (typeof L === 'undefined') {
        console.error('Leaflet not loaded');
        return;
    }
    
    // Initialize map centered on United States
    map = L.map('providerMap').setView([39.8283, -98.5795], 4);
    
    // Add OpenStreetMap tiles with attribution
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    console.log('🗺️ Map initialized');
}

/**
 * Initialize all event listeners for user interactions
 */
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
    
    // Search form submission
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            searchProviders();
        });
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

/**
 * Initialize smooth scrolling for navigation links
 */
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

// =============================================================================
// LOCATION SERVICES
// =============================================================================

/**
 * Get user's current location using browser geolocation API
 */
function getUserLocation() {
    if (navigator.geolocation) {
        const locationInput = document.getElementById('locationInput');
        if (locationInput) {
            locationInput.value = 'Getting your location...';
        }
        
        navigator.geolocation.getCurrentPosition(
            // Success callback
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                currentLocation = { lat, lng };
                
                // Update map view to user location
                if (map) {
                    map.setView([lat, lng], 12);
                    
                    // Add user location marker with custom icon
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
                
                // Auto-search for providers at user location
                searchProviders();
            },
            // Error callback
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

// =============================================================================
// PROVIDER SEARCH
// =============================================================================

/**
 * Search for healthcare providers using Python backend API
 */
async function searchProviders() {
    // Get form elements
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
    
    try {
        // Prepare search data for API
        const searchData = {
            insuranceProvider: insuranceProvider.value,
            planType: planType.value,
            location: locationInput.value || 'current',
            radius: parseFloat(radius.value),
            providerType: providerType.value || '',
            specialty: specialty.value || ''
        };
        
        // If using current location, send coordinates
        if (currentLocation && !locationInput.value) {
            searchData.location = `${currentLocation.lat},${currentLocation.lng}`;
        }
        
        // Call Python backend API
        const response = await fetch('/api/search-providers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(searchData)
        });
        
        // Handle API response
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            providers = result.providers;
            
            // Update map view with coordinates from backend
            if (result.coordinates && map) {
                map.setView([result.coordinates.lat, result.coordinates.lng], 12);
            }
            
            // Display results
            displayProviders(providers);
            updateMap(providers, result.coordinates.lat, result.coordinates.lng);
            
            console.log(`✅ Found ${providers.length} providers`);
        } else {
            throw new Error(result.error || 'Unknown error occurred');
        }
        
    } catch (error) {
        console.error('Error searching providers:', error);
        showErrorMessage('Error searching for providers: ' + error.message);
    } finally {
        hideLoadingState();
    }
}

// =============================================================================
// RESULTS DISPLAY
// =============================================================================

/**
 * Display providers in the results list
 * @param {Array} providers - Array of provider objects
 */
function displayProviders(providers) {
    const providerList = document.getElementById('providerList');
    const providerCount = document.getElementById('providerCount');
    
    if (!providerList || !providerCount) return;
    
    // Update provider count
    providerCount.textContent = providers.length;
    
    // Handle empty results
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
    
    // Generate HTML for each provider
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
    
    // Add click handlers to provider items for map interaction
    document.querySelectorAll('.provider-item').forEach((item, index) => {
        item.addEventListener('click', () => {
            const provider = providers[index];
            if (map) {
                // Center map on selected provider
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

// =============================================================================
// MAP MANAGEMENT
// =============================================================================

/**
 * Update map with provider markers
 * @param {Array} providers - Array of provider objects
 * @param {number} centerLat - Center latitude
 * @param {number} centerLng - Center longitude
 */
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

// =============================================================================
// UI INTERACTIONS
// =============================================================================

/**
 * Toggle between map and list view
 */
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

/**
 * View detailed information about a provider
 * @param {number} providerIndex - Index of provider in the providers array
 */
function viewProviderDetails(providerIndex) {
    const provider = providers[providerIndex];
    alert(`Provider Details:\n\nName: ${provider.name}\nType: ${provider.type}\nSpecialty: ${provider.specialty || 'N/A'}\nAddress: ${provider.address}, ${provider.city}, ${provider.state} ${provider.zip}\nPhone: ${provider.phone}\nRating: ${provider.rating}/5\nInsurance: ${provider.accepts_insurance ? 'Accepted' : 'Not Accepted'}\nDistance: ${provider.distance} miles\nAppointments: ${provider.available_appointments ? 'Available' : 'Not Available'}\nNew Patients: ${provider.accepting_new_patients ? 'Accepting' : 'Not Accepting'}`);
}

/**
 * Select a provider for further action
 * @param {number} providerIndex - Index of provider in the providers array
 */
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

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Show loading state during API calls
 */
function showLoadingState() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) {
        loadingState.style.display = 'block';
    }
}

/**
 * Hide loading state after API calls complete
 */
function hideLoadingState() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) {
        loadingState.style.display = 'none';
    }
}

/**
 * Show error message when API calls fail
 * @param {string} message - Error message to display
 */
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

// =============================================================================
// GLOBAL FUNCTION EXPORTS
// =============================================================================

// Make functions globally available for HTML onclick handlers
window.viewProviderDetails = viewProviderDetails;
window.selectProvider = selectProvider;
