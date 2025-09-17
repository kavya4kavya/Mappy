// This script will power your entire admin dashboard.
const API_ENDPOINT = "https://9384feavf3.execute-api.ap-south-1.amazonaws.com/admin";
const UPDATE_INTERVAL = 15000;

let map;
let busMarkers = {};
let allBusesData = [];
const secretKey = sessionStorage.getItem('mappyAdminKey');

document.addEventListener('DOMContentLoaded', () => {
    if (!secretKey) {
        window.location.href = 'login.html';
        return;
    }

    map = L.map('map').setView([13.06, 77.52], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(map);

    document.getElementById('logout-btn').addEventListener('click', () => {
        sessionStorage.removeItem('mappyAdminKey');
        window.location.href = 'login.html';
    });

    fetchAllBuses();
    setInterval(fetchAllBuses, UPDATE_INTERVAL);
});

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
    buses.sort((a, b) => a.vehicle_id.localeCompare(b.vehicle_id)); // Sort by registration number

    buses.forEach(bus => {
        const busItem = document.createElement('div');
        busItem.className = 'card mb-2 bus-list-item';
        if (bus.vehicle_id === selectedBusId) {
            busItem.classList.add('selected');
        }
        busItem.setAttribute('data-bus-id', bus.vehicle_id);
        const statusColor = bus.status === 'Delayed' ? 'text-danger' : 'text-success';
        
        busItem.innerHTML = `
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h5 class="card-title mb-1">${bus.vehicle_id}</h5>
                        <p class="card-text small text-muted mb-0">
                            Service: <strong>${bus.service_name}</strong> | Route: <strong>${bus.route_id}</strong>
                        </p>
                    </div>
                    <div class="text-end">
                        <p class="card-text small ${statusColor} mb-0">${bus.status}</p>
                        <button class="btn btn-sm btn-outline-primary mt-1 assign-route-btn" data-bus-id="${bus.vehicle_id}">Edit Assignment</button>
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
        item.addEventListener('click', () => {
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
    for (const markerId in busMarkers) {
        map.removeLayer(busMarkers[markerId]);
    }
    busMarkers = {};
    const busLatLng = [bus.lat, bus.lon];
    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const marker = L.marker(busLatLng, { icon: busIcon }).addTo(map);
    marker.bindPopup(`<b>${bus.service_name} (${bus.vehicle_id})</b><br>Status: ${bus.status}`).openPopup();
    busMarkers[busId] = marker;
    map.flyTo(busLatLng, 15);
}

// --- THIS IS THE UPGRADED MODAL LOGIC ---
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
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'getAllRoutes', secret_key: secretKey })
        });
        if (!response.ok) throw new Error('Could not fetch routes.');
        const routes = await response.json();
        
        routeSelect.innerHTML = '';
        routes.forEach(route => {
            const option = document.createElement('option');
            option.value = route.route_id;
            option.textContent = route.route_id;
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
                action: 'updateBusAssignment', // Calling our new backend function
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
        fetchAllBuses(); // Refresh the list to show updated data

    } catch (error) {
        modalError.textContent = error.message;
        modalError.classList.remove('d-none');
    } finally {
        saveBtn.innerHTML = originalText;
        saveBtn.disabled = false;
    }
}