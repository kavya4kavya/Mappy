// This constant holds your live AWS API endpoint.
const API_ENDPOINT = "https://9384feavf3.execute-api.ap-south-1.amazonaws.com";

// Translations now include a key for the map popup.
const translations = {
    en: {
        title: "Mappy | Welcome",
        subtitle: "Real-time tracking for public transport.",
        label: "Enter Your 3-Digit Stop Code",
        placeholder: "e.g., 189,301",
        button: "Find My Bus",
        toggleLang: "हिंदी",
        youAreAt: "You are at",
        chooseDirection: "Please choose your direction of travel:",
        goBack: "Go Back",
        loading: "Loading...",
        errorBanner: (errorMsg) => `Error: ${errorMsg}`,
        noRoutesFound: "No routes found for this stop.",
        noBusesFound: "No buses are currently approaching.",
        etaArrival: (eta) => `Arriving in approx. <b>${eta} min</b>`,
        showOnMap: "Show on Live Map",
        nextBus: "Next bus",
        followingBus: "Following bus",
        yourStop: "Your Stop:"
    },
    hi: {
        title: "मैपी | आपका स्वागत है",
        subtitle: "पब्लिक बसों की लाइव जानकारी अब आपके हाथ में।",
        label: "अपना 3 अंकों का स्टॉप कोड डालें",
        placeholder: "जैसे 189,301",
        button: "बस ढूँढें",
        toggleLang: "Change Language",
        youAreAt: "आप इस स्टॉप पर हैं:",
        chooseDirection: "किधर जाना है, चुनें:",
        goBack: "पीछे जाएँ",
        loading: "लोड हो रहा है...",
        errorBanner: (errorMsg) => `त्रुटि: ${errorMsg}`,
        noRoutesFound: "इस स्टॉप के लिए कोई मार्ग नहीं मिला।",
        noBusesFound: "अभी कोई बस नहीं आ रही है।",
        etaArrival: (eta) => `लगभग <b>${eta} मिनट</b> में आएगी`,
        showOnMap: "लाइव मैप पर देखें",
        nextBus: "अगली बस",
        followingBus: "बाद वाली बस",
        yourStop: "आपका स्टॉप:"
    }
};

let currentLanguage = localStorage.getItem('mappyLanguage') || 'en';

function setLanguage(lang) {
    currentLanguage = lang;
    localStorage.setItem('mappyLanguage', lang);
    const t = translations[lang];
    document.querySelectorAll('[data-translate]').forEach(el => { el.textContent = t[el.dataset.translate]; });
    document.querySelectorAll('[data-translate-placeholder]').forEach(el => { el.placeholder = t[el.dataset.translatePlaceholder]; });
    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) langBtn.textContent = t.toggleLang;
    if (document.querySelector('title[data-translate]')) { document.querySelector('title[data-translate]').textContent = t.title; }
}

function initPage() {
    setLanguage(currentLanguage);
    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) {
        langBtn.addEventListener('click', () => {
            const newLang = currentLanguage === 'en' ? 'hi' : 'en';
            setLanguage(newLang);
            // Re-render the current page's content with the new language
            if (document.getElementById('directions-list')) renderDirectionsPage();
            else if (document.getElementById('eta-list')) handleLitePage();
            else if (document.getElementById('map')) handleEtaPage();
        });
    }

    if (document.getElementById('search-form')) {
        handleIndexPage();
    } else if (document.getElementById('directions-list')) {
        renderDirectionsPage();
    } else if (document.getElementById('map')) {
        handleEtaPage();
    } else if (document.getElementById('eta-list')) {
        handleLitePage();
    }
}

document.addEventListener('DOMContentLoaded', initPage);

function handleIndexPage() {
    document.getElementById('search-form').addEventListener('submit', function(event) {
        event.preventDefault();
        const stopCode = document.getElementById('stop-code-input').value.trim();
        if (stopCode) window.location.href = `stop.html?stop_code=${stopCode}`;
    });
}

async function renderDirectionsPage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const stopInfoDiv = document.getElementById('stop-info');
    const directionsListDiv = document.getElementById('directions-list');
    const t = translations[currentLanguage];

    stopInfoDiv.innerHTML = `<p class="card-text">${t.loading}</p>`;
    directionsListDiv.innerHTML = '';

    try {
        const stopResponse = await fetch(`${API_ENDPOINT}/stop/${stopCode}`);
        if (!stopResponse.ok) throw new Error('Stop not found.');
        const stopData = await stopResponse.json();

        const routesResponse = await fetch(`${API_ENDPOINT}/routes/${stopCode}`);
        if (!routesResponse.ok) throw new Error('Could not load routes.');
        const routes = await routesResponse.json();

        // --- MODIFICATION: Choose name based on language ---
        const stopName = (currentLanguage === 'hi' && stopData.name_hi) ? stopData.name_hi : stopData.name;
        stopInfoDiv.innerHTML = `<p>${t.youAreAt}</p><h1 class="card-title h3 fw-bold">${stopName} (#${stopCode})</h1><p class="card-text mt-3">${t.chooseDirection}</p>`;
        
        if (routes.length === 0) {
            directionsListDiv.innerHTML = `<div class="alert alert-warning">${t.noRoutesFound}</div>`;
            return;
        }

        routes.forEach(route => {
            const link = document.createElement('a');
            link.href = `lite.html?stop_code=${stopCode}&direction_id=${route.direction_id}`;
            link.className = 'btn btn-primary btn-lg';
            // --- MODIFICATION: Choose route name based on language ---
            link.textContent = (currentLanguage === 'hi' && route.route_name_hi) ? route.route_name_hi : route.route_name;
            directionsListDiv.appendChild(link);
        });
    } catch (error) {
        stopInfoDiv.innerHTML = `<div class="alert alert-danger">${t.errorBanner(error.message)}</div>`;
    }
}

function handleLitePage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 30000;
    
    if (document.getElementById('go-back-link')) document.getElementById('go-back-link').href = `stop.html?stop_code=${stopCode}`;
    if (document.getElementById('show-on-map-link')) document.getElementById('show-on-map-link').href = `eta.html?stop_code=${stopCode}&direction_id=${directionId}`;

    async function fetchData() {
        const response = await fetch(`${API_ENDPOINT}/eta/${stopCode}/${directionId}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    }
    
    function renderETAs(data) {
        const t = translations[currentLanguage];
        const etaListDiv = document.getElementById('eta-list');
        const stopNameHeader = document.getElementById('stop-name-header');
        
        if (!etaListDiv) return;
        etaListDiv.innerHTML = ''; 

        if (stopNameHeader && data.user_stop) {
            // --- MODIFICATION: Choose stop name based on language ---
            const stopName = (currentLanguage === 'hi' && data.user_stop.name_hi) ? data.user_stop.name_hi : data.user_stop.name;
            stopNameHeader.textContent = stopName || `Stop #${stopCode}`;
        }

        if (!data.buses || data.buses.length === 0) {
            etaListDiv.innerHTML = `<div class="alert alert-warning">${t.noBusesFound}</div>`;
            return;
        }

        data.buses.slice(0, 2).forEach((busData, index) => {
            const busTitle = index === 0 ? t.nextBus : t.followingBus;
            const cardHTML = `<div class="card bus-card"><div class="card-body"><div class="d-flex justify-content-between align-items-center"><div><h5 class="card-title mb-0">${busTitle}: #${busData.bus_details.service_name}</h5></div><div class="text-end"><p class="card-text mb-0 h5">${t.etaArrival(busData.eta)}</p></div></div></div></div>`;
            etaListDiv.innerHTML += cardHTML;
        });
    }

    async function mainLoop() {
        try {
            const data = await fetchData();
            renderETAs(data);
            setInterval(async () => {
                try {
                    const latestData = await fetchData();
                    renderETAs(latestData);
                } catch (e) { console.error("Update failed:", e); }
            }, UPDATE_INTERVAL);
        } catch (error) {
            console.error("Initial load failed:", error);
            const etaListDiv = document.getElementById('eta-list');
            if(etaListDiv) etaListDiv.innerHTML = `<div class="alert alert-danger">${translations[currentLanguage].errorBanner(error.message)}</div>`;
        }
    }
    mainLoop();
}

function handleEtaPage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 15000;
    
    let stopMarker, routeLayer;
    let busMarkers = {}; 

    const map = L.map('map').setView([13.19, 77.70], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);

    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const stopIcon = L.icon({ iconUrl: './static/stop_icon.png', iconSize: [32, 32] });

    async function fetchData() {
        const response = await fetch(`${API_ENDPOINT}/eta/${stopCode}/${directionId}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    }

    function updateMapElements(data) {
        const t = translations[currentLanguage];
        const etaBanner = document.getElementById('eta-banner');

        if (!data.buses || data.buses.length === 0) {
            etaBanner.innerHTML = t.noBusesFound;
            Object.values(busMarkers).forEach(marker => map.removeLayer(marker));
            busMarkers = {};
            if (routeLayer) map.removeLayer(routeLayer);
            return;
        }
        
        const firstBus = data.buses[0];
        etaBanner.innerHTML = `<b>#${firstBus.bus_details.service_name}</b> arriving in <b>${firstBus.eta} min</b>`;
        
        const receivedBusIds = data.buses.map(b => b.bus_details.vehicle_id);
        Object.keys(busMarkers).forEach(busId => {
            if (!receivedBusIds.includes(busId)) {
                map.removeLayer(busMarkers[busId]);
                delete busMarkers[busId];
            }
        });

        data.buses.forEach(busData => {
            const busId = busData.bus_details.vehicle_id;
            const busLatLng = new L.LatLng(busData.bus_details.lat, busData.bus_details.lon);
            if (busMarkers[busId]) {
                busMarkers[busId].setLatLng(busLatLng);
            } else {
                busMarkers[busId] = L.marker(busLatLng, { icon: busIcon }).addTo(map);
            }
            busMarkers[busId].bindPopup(`<b>Bus #${busData.bus_details.service_name}</b><br>ETA: ${busData.eta} min`);
        });

        if (routeLayer) map.removeLayer(routeLayer);
        const stopLatLng = new L.LatLng(data.user_stop.lat, data.user_stop.lon);
        const firstBusLatLng = new L.LatLng(firstBus.bus_details.lat, firstBus.bus_details.lon);
        routeLayer = L.polyline([firstBusLatLng, stopLatLng], { color: 'blue', weight: 5, opacity: 0.8 }).addTo(map);
    }

    async function main() {
        try {
            const initialData = await fetchData();
            const t = translations[currentLanguage];
            const stopLatLng = new L.LatLng(initialData.user_stop.lat, initialData.user_stop.lon);
            
            // --- MODIFICATION: Choose stop name for popup based on language ---
            const stopName = (currentLanguage === 'hi' && initialData.user_stop.name_hi) ? initialData.user_stop.name_hi : initialData.user_stop.name;
            stopMarker = L.marker(stopLatLng, { icon: stopIcon }).addTo(map);
            stopMarker.bindPopup(`<b>${t.yourStop}</b><br>${stopName}`).openPopup();

            updateMapElements(initialData);

            if (initialData.buses && initialData.buses.length > 0) {
                map.fitBounds(L.featureGroup([stopMarker, busMarkers[initialData.buses[0].bus_details.vehicle_id]]).getBounds(), { padding: [50, 50] });
            }
           
            setInterval(async () => {
                try {
                    const latestData = await fetchData();
                    updateMapElements(latestData);
                } catch (e) { console.error("Live update failed:", e); }
            }, UPDATE_INTERVAL);
        } catch (error) {
            console.error("Initial load failed:", error);
            document.getElementById('eta-banner').innerHTML = translations[currentLanguage].errorBanner(error.message);
        }
    }
    main();
}