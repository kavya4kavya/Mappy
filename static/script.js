// This constant holds your live AWS API endpoint.
// IMPORTANT: Replace this with the Invoke URL for your GramYatra-API.
const API_ENDPOINT = "https://9384feavf3.execute-api.ap-south-1.amazonaws.com";

// --- Logic for the homepage (index.html) ---
if (document.getElementById('search-form')) {
    const searchForm = document.getElementById('search-form');
    searchForm.addEventListener('submit', function(event) {
        event.preventDefault();
        const stopCodeInput = document.getElementById('stop-code-input');
        const stopCode = stopCodeInput.value.trim();
        if (stopCode) {
            window.location.href = `stop.html?stop_code=${stopCode}`;
        }
    });
}

// --- Logic for the direction selection page (stop.html) ---
if (document.getElementById('directions-list')) {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    
    const stopInfoDiv = document.getElementById('stop-info');
    const directionsListDiv = document.getElementById('directions-list');
    
    const stopData = {
        "101": { "name": "Abbigere", "directions": { "D1": "Towards Yelahanka", "D2": "Towards Majestic" }},
        "102": { "name": "Shettihalli", "directions": { "D1": "Towards Yelahanka", "D2": "Towards Majestic" }},
        "103": { "name": "Gangamma Circle", "directions": { "D1": "Towards Yelahanka", "D2": "Towards Majestic" }}
    };

    const currentStop = stopData[stopCode] || { name: "Unknown Stop", directions: {} };
    
    stopInfoDiv.innerHTML = `
        <p class="text-muted">You are at</p>
        <h1 class="card-title h3 fw-bold">${currentStop.name} (Stop #${stopCode})</h1>
        <p class="card-text mt-3">Please choose your direction of travel:</p>
    `;

    for (const [dirId, dirName] of Object.entries(currentStop.directions)) {
        const link = document.createElement('a');
        link.href = `eta.html?stop_code=${stopCode}&direction_id=${dirId}`;
        link.className = 'btn btn-outline-primary btn-lg';
        link.textContent = dirName;
        directionsListDiv.appendChild(link);
    }
}

// --- Logic for the map page (eta.html) ---
if (document.getElementById('map')) {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 15000;

    const map = L.map('map').setView([13.06, 77.52], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© OpenStreetMap'
    }).addTo(map);

    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const stopIcon = L.icon({ iconUrl: './static/stop_icon.png', iconSize: [32, 32] });

    let busMarker = L.marker([0, 0], { icon: busIcon }); // Create bus marker but don't add to map yet
    let stopMarker = L.marker([0, 0], { icon: stopIcon }).addTo(map);

    async function initialLoad() {
        try {
            const response = await fetch(`${API_ENDPOINT}/${stopCode}/${directionId}`);
            if (!response.ok) { throw new Error(`HTTP error! status: ${response.status}`); }
            const data = await response.json();

            if (data.error) {
                document.getElementById('eta-banner').innerHTML = `<span style="color:red;">Error: ${data.error}</span>`;
                return;
            }
            
            busMarker.addTo(map); // Add the bus marker to the map now that we have data
            updateMapData(data); // Call a new function to update the map
            
            setInterval(updateBusLocation, UPDATE_INTERVAL);
        } catch (error) {
            console.error("Initial load failed:", error);
            document.getElementById('eta-banner').innerHTML = `<span style="color:red;">Failed to load data. Check console.</span>`;
        }
    }

    async function updateBusLocation() {
        try {
             const response = await fetch(`${API_ENDPOINT}/${stopCode}/${directionId}`);
             if (!response.ok) return;
             const data = await response.json();
             if (data.error) return;

             updateMapData(data);
             
        } catch (error) {
            console.error("Failed to update location:", error);
        }
    }

    function updateMapData(data) {
        document.getElementById('eta-banner').innerHTML = `Bus <b>#${data.bus.service_name}</b> will arrive in approx. <b>${data.eta} minutes</b>.`;

        const busLatLng = new L.LatLng(data.bus.lat, data.bus.lon);
        const stopLatLng = new L.LatLng(data.user_stop.lat, data.user_stop.lon);
        
        busMarker.setLatLng(busLatLng); // Use the simple, reliable setLatLng
        busMarker.bindPopup(`<b>Bus #${data.bus.service_name}</b><br>Status: ${data.bus.status}`);
        
        stopMarker.setLatLng(stopLatLng).bindPopup(`<b>Your Stop:</b><br>${data.user_stop.name}`).openPopup();
        
        // This part can be improved to not redraw the route every time, but is fine for a prototype
        L.geoJSON(data.route.geometry, { style: { color: 'blue', weight: 5, opacity: 0.8 } }).addTo(map);
        map.fitBounds([busLatLng, stopLatLng], { padding: [50, 50] });
    }

    initialLoad();
}