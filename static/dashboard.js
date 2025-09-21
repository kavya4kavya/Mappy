// This script will power your entire admin dashboard.
const API_ENDPOINT = "https://e1ccgl096d.execute-api.ap-south-1.amazonaws.com/admin";
const UPDATE_INTERVAL = 15000;

let map;
let busMarkers = {};
let allBusesData = [];
const secretKey = sessionStorage.getItem('mappyAdminKey');

// NEW: A variable to store a mapping of Route ID -> Route Name
let routeIdToNameMap = {};

document.addEventListener('DOMContentLoaded', async () => {
    if (!secretKey) {
        window.location.href = 'login.html';
        return;
    }

    map = L.map('map').setView([13.19, 77.70], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(map);

    document.getElementById('logout-btn').addEventListener('click', () => {
        sessionStorage.removeItem('mappyAdminKey');
        window.location.href = 'login.html';
    });

    // Fetch the route names first so we can display them
    await fetchAllRoutesOnce();
    
    // Now fetch the buses
    fetchAllBuses();
    setInterval(fetchAllBuses, UPDATE_INTERVAL);
});

// NEW: This function runs once to get all route names
async function fetchAllRoutesOnce() {
    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'getAllRoutes', secret_key: secretKey })
        });
        if (!response.ok) return;
        const routes = await response.json();
        // Create a simple lookup object: { "R1": "Yelahanka", "R2": "KR Puram" }
        routes.forEach(route => {
            routeIdToNameMap[route.route_id] = route.route_name;
        });
    } catch (error) {
        console.error("Could not pre-fetch routes:", error);
    }
}

async function fetchAllBuses() {
    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'getAllBuses', secret_key: secretKey })
        });
        if (!response.ok) {
            const errorData = await response.json();
            if (response.status === 403) { sessionStorage.removeItem('mappyAdminKey'); window.location.href = 'login.html'; }
            throw new Error(errorData.error || 'Failed to fetch bus data.');
        }
        allBusesData = await response.json();
        renderBusList(allBusesData);
    } catch (error) {
        console.error("Error fetching buses:", error);
        document.getElementById('bus-list-container').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
}

function renderBusList(buses) {
    const container = document.getElementById('bus-list-container');
    const selectedBusId = document.querySelector('.bus-list-item.selected')?.getAttribute('data-bus-id');
    container.innerHTML = '';
    if (buses.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No buses found in the fleet.</p>';
        return;
    }
    buses.sort((a, b) => (a.service_name || '').localeCompare(b.service_name || ''));

    buses.forEach(bus => {
        const busItem = document.createElement('div');
        busItem.className = 'card mb-2 bus-list-item';
        if (bus.vehicle_id === selectedBusId) {
            busItem.classList.add('selected');
        }
        busItem.setAttribute('data-bus-id', bus.vehicle_id);
        
        // --- MODIFICATION --- Use the map to get the friendly name
        const routeName = routeIdToNameMap[bus.route_id] || bus.route_id;

        busItem.innerHTML = `
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h5 class="card-title mb-1">Service: ${bus.service_name}</h5>
                        <p class="card-text small text-muted mb-0">
                            Reg: <strong>${bus.vehicle_id}</strong> | Route: <strong>${routeName}</strong>
                        </p>
                    </div>
                    <div class="text-end">
                        <button class="btn btn-sm btn-outline-primary mt-1 assign-route-btn" data-bus-id="${bus.vehicle_id}">Edit</button>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(busItem);
    });
    addEventListeners();
}

function addEventListeners() {
    document.querySelectorAll('.bus-list-item').forEach(item => {
        item.addEventListener('click', (event) => {
            if (event.target.classList.contains('assign-route-btn')) return;
            document.querySelectorAll('.bus-list-item').forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            const busId = item.getAttribute('data-bus-id');
            showBusOnMap(busId);
        });
    });
    document.querySelectorAll('.assign-route-btn').forEach(button => {
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            const busId = button.getAttribute('data-bus-id');
            openAssignModal(busId);
        });
    });
}

function showBusOnMap(busId) {
    const bus = allBusesData.find(b => b.vehicle_id === busId);
    if (!bus) return;
    Object.values(busMarkers).forEach(marker => map.removeLayer(marker));
    busMarkers = {};

    const busLatLng = [bus.lat, bus.lon];
    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const marker = L.marker(busLatLng, { icon: busIcon }).addTo(map);

    // --- MODIFICATION --- Use the map to get the friendly name for the popup
    const routeName = routeIdToNameMap[bus.route_id] || bus.route_id;
    marker.bindPopup(`<b>${bus.service_name} (${bus.vehicle_id})</b><br>Route: ${routeName}`).openPopup();
    
    busMarkers[busId] = marker;
    map.flyTo(busLatLng, 15);
}

async function openAssignModal(busId) {
    const modalElement = document.getElementById('assignRouteModal');
    const modal = new bootstrap.Modal(modalElement);
    const bus = allBusesData.find(b => b.vehicle_id === busId);

    document.getElementById('modal-bus-id').textContent = bus.vehicle_id;
    const serviceNameInput = document.getElementById('service-name-input');
    const routeSelect = document.getElementById('route-select');
    
    serviceNameInput.value = bus.service_name;
    routeSelect.innerHTML = '<option>Loading routes...</option>';
    
    try {
        // The getAllRoutes call doesn't need to change, it's already correct.
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'getAllRoutes', secret_key: secretKey })
        });
        if (!response.ok) throw new Error('Could not fetch routes.');
        const routes = await response.json();
        
        routeSelect.innerHTML = '';
        routes.sort((a,b) => (a.route_name || '').localeCompare(b.route_name || ''));
        
        routes.forEach(route => {
            const option = document.createElement('option');
            option.value = route.route_id;
            option.textContent = `${route.route_name} (${route.route_id})`;
            if(route.route_id === bus.route_id) {
                option.selected = true;
            }
            routeSelect.appendChild(option);
        });

    } catch (error) {
        routeSelect.innerHTML = `<option>${error.message}</option>`;
    }
    
    const saveBtn = document.getElementById('save-route-btn');
    saveBtn.onclick = () => saveBusAssignment(busId, serviceNameInput.value, routeSelect.value, modal);

    modal.show();
}

async function saveBusAssignment(busId, newServiceName, newRouteId, modal) {
    const saveBtn = document.getElementById('save-route-btn');
    const modalError = document.getElementById('modal-error');
    const originalText = saveBtn.innerHTML;
    saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Saving...';
    saveBtn.disabled = true;
    modalError.classList.add('d-none');

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'updateBusAssignment',
                vehicle_id: busId,
                new_service_name: newServiceName,
                new_route_id: newRouteId,
                secret_key: secretKey
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Update failed.');
        }

        modal.hide();
        await fetchAllBuses();
        showBusOnMap(busId);

    } catch (error) {
        modalError.textContent = error.message;
        modalError.classList.remove('d-none');
    } finally {
        saveBtn.innerHTML = originalText;
        saveBtn.disabled = false;
    }
}