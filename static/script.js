// This constant holds your live AWS API endpoint.
const API_ENDPOINT = "https://9384feavf3.execute-api.ap-south-1.amazonaws.com";

const translations = {
    en: {
        title: "Mappy | Welcome", 
        subtitle: "Real-time tracking for public transport.", 
        label: "Enter Your 3-Digit Stop Code", 
        placeholder: "e.g., 101, 102, or 103", 
        button: "Find My Bus", toggleLang: "हिंदी", 
        youAreAt: "You are at", 
        chooseDirection: "Please choose your direction of travel:", 
        goBack: "Go Back", loading: "Loading ETA...", 
        errorBanner: (errorMsg) => `<span style="color:red;">Error: ${errorMsg}</span>`, 
        failedToLoad: "Failed to load data. Check console.", 
        stopNameAbbigere: "Abbigere", 
        stopNameShettihalli: "Shettihalli", 
        stopNameGangamma: "Gangamma Circle", 
        dirYelahanka: "Towards Yelahanka", 
        dirMajestic: "Towards Majestic", 
        dirKrPuram: "Towards KR Puram",
        unknownStop: "Unknown Stop", etaArrival: (eta) => `Arriving in approx. <b>${eta} min</b>`, 
        delayOnTime: `<span style="color: #1a7f37;">(On Time)</span>`, delayLate: (delay) => `<span style="color: #c9372c;">(${delay} min late)</span>`, delayEarly: (delay) => `<span style="color: #0066cc;">(${delay} min early)</span>`,
        showOnMap: "Show on Live Map", 
        nextBus: "Next bus", followingBus: "Following bus"
    },
    hi: {
        title: "मैपी | आपका स्वागत है", 
        subtitle: "पब्लिक बसों की लाइव जानकारी अब आपके हाथ में।", 
        label: "अपना 3 अंकों का स्टॉप कोड डालें", 
        placeholder: "जैसे 101, 102 या 103", 
        button: "बस ढूँढें", 
        toggleLang: "Change Language", 
        youAreAt: "आप इस स्टॉप पर हैं:", 
        chooseDirection: "किधर जाना है, चुनें:", 
        goBack: "पीछे जाएँ", 
        loading: "बस का समय लोड हो रहा है...", errorBanner: (errorMsg) => `<span style="color:red;">त्रुटि: ${errorMsg}</span>`, 
        failedToLoad: "डेटा लोड करने में विफल। कंसोल जांचें।", 
        stopNameAbbigere: "अब्बिगॆर॥", 
        stopNameShettihalli: "शॆट्टिहळळि", 
        stopNameGangamma: "गंगम्मा सर्कल", 
        dirYelahanka: "येलहंका की ओर", 
        dirMajestic: "मैजेस्टिक की ओर", 
        dirKrPuram: "केआर पुरम की ओर",
        unknownStop: "अज्ञात स्टॉप", etaArrival: (eta) => `लगभग <b>${eta} मिनट</b> में आएगी`, delayOnTime: `<span style="color: #1a7f37;">(समय पर)</span>`, delayLate: (delay) => `<span style="color: #c9372c;">(${delay} मिनट देर)</span>`, delayEarly: (delay) => `<span style="color: #0066cc;">(${delay} मिनट जल्दी)</span>`,
        showOnMap: "लाइव मैप पर देखें", 
        nextBus: "अगली बस", 
        followingBus: "बाद वाली बस"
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
            if (document.getElementById('directions-list')) {
                renderDynamicContent();
            } else if (document.getElementById('eta-list')) {
                handleLitePage();
            }
        });
    }

    if (document.getElementById('search-form')) {
        handleIndexPage();
    } else if (document.getElementById('directions-list')) {
        renderDynamicContent();
    } else if (document.getElementById('map')) {
        handleEtaPage();
    } else if (document.getElementById('eta-list')) {
        handleLitePage();
    }
}

function handleIndexPage() {
    document.getElementById('search-form').addEventListener('submit', function(event) {
        event.preventDefault();
        const stopCode = document.getElementById('stop-code-input').value.trim();
        if (stopCode) window.location.href = `stop.html?stop_code=${stopCode}`;
    });
}

function renderDynamicContent() {
    // This function now correctly maps D2 to "Towards KR Puram"

    if (!document.getElementById('directions-list')) return;

    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const stopInfoDiv = document.getElementById('stop-info');
    const directionsListDiv = document.getElementById('directions-list');
    const t = translations[currentLanguage];

    // --- MODIFICATION START ---
    // The direction keys for D2 have been updated for all stops.
    const stopData = {
        "101": { "nameKey": "stopNameAbbigere", "directions": { "D1": "dirYelahanka", "D2": "dirKrPuram" } },
        "102": { "nameKey": "stopNameShettihalli", "directions": { "D1": "dirYelahanka", "D2": "dirKrPuram" } },
        "103": { "nameKey": "stopNameGangamma", "directions": { "D1": "dirYelahanka", "D2": "dirKrPuram" } }
    };
    const currentStop = stopData[stopCode] || { nameKey: "unknownStop", directions: {} };
    const stopName = t[currentStop.nameKey] || currentStop.nameKey;
    stopInfoDiv.innerHTML = `<p>${t.youAreAt}</p><h1 class="card-title h3 fw-bold">${stopName} (Stop #${stopCode})</h1><p class="card-text mt-3">${t.chooseDirection}</p>`;
    directionsListDiv.innerHTML = '';
    for (const [dirId, dirKey] of Object.entries(currentStop.directions)) {
        const dirName = t[dirKey] || dirKey;
        const link = document.createElement('a');
        link.href = `lite.html?stop_code=${stopCode}&direction_id=${dirId}`;
        link.className = 'btn btn-primary btn-lg';
        link.textContent = dirName;
        directionsListDiv.appendChild(link);
    }
}

function handleLitePage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 30000;
    
    const stopNameHeader = document.getElementById('stop-name-header');
    const goBackLink = document.getElementById('go-back-link');
    const showOnMapLink = document.getElementById('show-on-map-link');
    
    if (goBackLink) goBackLink.href = `stop.html?stop_code=${stopCode}`;
    if (showOnMapLink) showOnMapLink.href = `eta.html?stop_code=${stopCode}&direction_id=${directionId}`;

    const stopData = {
        "101": { "nameKey": "stopNameAbbigere" },
        "102": { "nameKey": "stopNameShettihalli" },
        "103": { "nameKey": "stopNameGangamma" }
    };
    const currentStop = stopData[stopCode] || { nameKey: "unknownStop" };
    if (stopNameHeader) stopNameHeader.textContent = translations[currentLanguage][currentStop.nameKey] || currentStop.nameKey;

    async function fetchData() {
        const response = await fetch(`${API_ENDPOINT}/${stopCode}/${directionId}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    }
    
    function renderETAs(data) {
        const t = translations[currentLanguage];
        const etaListDiv = document.getElementById('eta-list');
        if (!etaListDiv) return;
        etaListDiv.innerHTML = ''; 

        if (!data.buses || data.buses.length === 0) {
            etaListDiv.innerHTML = `<div class="alert alert-warning">No buses are currently approaching.</div>`;
            return;
        }

        data.buses.slice(0, 2).forEach((busData, index) => {
            let delayText = '';
            let statusClass = 'bus-ontime';
            if (typeof busData.delay === 'number') {
                if (busData.delay > 1) { delayText = t.delayLate(busData.delay); statusClass = 'bus-late'; } 
                else if (busData.delay < -1) { delayText = t.delayEarly(Math.abs(busData.delay)); statusClass = 'bus-early'; } 
                else { delayText = t.delayOnTime; }
            }
            const busTitle = index === 0 ? t.nextBus : t.followingBus;
            const cardHTML = `<div class="card bus-card ${statusClass}"><div class="card-body"><div class="d-flex justify-content-between align-items-center"><div><h5 class="card-title mb-0">${busTitle}: #${busData.bus_details.service_name}</h5></div><div class="text-end"><p class="card-text mb-0 h5">${t.etaArrival(busData.eta)}</p><small class="text-muted">${delayText}</small></div></div></div></div>`;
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

// --- THIS IS THE CORRECTED FUNCTION ---
// --- THIS IS THE FINAL, CORRECTED FUNCTION ---
function handleEtaPage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 15000;
    
    let stopMarker, routeLayer;
    let busMarkers = {}; 

    const map = L.map('map').setView([13.06, 77.52], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);

    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const busIcon2 = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [32, 32], className: 'following-bus-icon' }); 
    const stopIcon = L.icon({ iconUrl: './static/stop_icon.png', iconSize: [32, 32] });

    async function fetchData() {
        const response = await fetch(`${API_ENDPOINT}/${stopCode}/${directionId}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    }

    function updateMapElements(data) {
        const t = translations[currentLanguage];
        const etaBanner = document.getElementById('eta-banner');

        if (!data.buses || data.buses.length === 0) {
            etaBanner.innerHTML = "No buses are currently approaching.";
            for (const busId in busMarkers) {
                map.removeLayer(busMarkers[busId]);
            }
            busMarkers = {};
            if (routeLayer) {
                map.removeLayer(routeLayer);
            }
            return;
        }
        
        const firstBus = data.buses[0];
        const secondBus = data.buses[1];
        
        let bannerHTML = `<b>#${firstBus.bus_details.service_name}</b> arriving in <b>${firstBus.eta} min</b>`;
        if (secondBus) {
            bannerHTML += `<br><span class="small text-muted">Next bus #${secondBus.bus_details.service_name} in <b>${secondBus.eta} min</b></span>`;
        }
        etaBanner.innerHTML = bannerHTML;
        
        const receivedBusIds = data.buses.slice(0, 2).map(b => b.bus_details.vehicle_id);

        for (const busId in busMarkers) {
            if (!receivedBusIds.includes(busId)) {
                map.removeLayer(busMarkers[busId]);
                delete busMarkers[busId];
            }
        }

        data.buses.slice(0, 2).forEach((busData, index) => {
            const busId = busData.bus_details.vehicle_id;
            const busLatLng = new L.LatLng(busData.bus_details.lat, busData.bus_details.lon);
            if (busMarkers[busId]) {
                busMarkers[busId].setLatLng(busLatLng);
            } else {
                const icon = index === 0 ? busIcon : busIcon2;
                busMarkers[busId] = L.marker(busLatLng, { icon: icon, zIndexOffset: index === 0 ? 1000 : 900 }).addTo(map);
            }
            busMarkers[busId].bindPopup(`<b>Bus #${busData.bus_details.service_name}</b><br>ETA: ${busData.eta} min`);
        });

        if (routeLayer) map.removeLayer(routeLayer);
        
        const routeGeoJSON = data.route.geometry;
        const stopLatLng = new L.LatLng(data.user_stop.lat, data.user_stop.lon);
        if (routeGeoJSON && routeGeoJSON.coordinates && routeGeoJSON.coordinates.length > 1) {
            const firstBusLatLng = new L.LatLng(firstBus.bus_details.lat, firstBus.bus_details.lon);
            
            // --- THIS IS THE DEFINITIVE FIX FOR THE BLUE LINE ---
            // 1. Create a simple line directly from the bus to the stop.
            const lineCoordinates = [
                [firstBusLatLng.lng, firstBusLatLng.lat],
                [stopLatLng.lng, stopLatLng.lat]
            ];
            
            // 2. Draw this simple, direct line on the map.
            routeLayer = L.polyline(lineCoordinates.map(c => [c[1], c[0]]), { // Lat, Lng order for Polyline
                color: 'blue',
                weight: 5,
                opacity: 0.8
            }).addTo(map);
            // --- END OF FIX ---
        }
    }

    async function main() {
        try {
            const initialData = await fetchData();
            const stopLatLng = new L.LatLng(initialData.user_stop.lat, initialData.user_stop.lon);
            stopMarker = L.marker(stopLatLng, { icon: stopIcon }).addTo(map);
            stopMarker.bindPopup(`<b>Your Stop:</b><br>${initialData.user_stop.name}`).openPopup();

            updateMapElements(initialData);

            if (routeLayer) {
                // Adjust map view to show the new direct line
                map.fitBounds(L.polyline([
                    [initialData.buses[0].bus_details.lat, initialData.buses[0].bus_details.lon],
                    [initialData.user_stop.lat, initialData.user_stop.lon]
                ]).getBounds(), { padding: [50, 50] });
            }
            
            setInterval(async () => {
                try {
                    const latestData = await fetchData();
                    updateMapElements(latestData);
                } catch (e) {
                    console.error("Live update failed:", e);
                }
            }, UPDATE_INTERVAL);

        } catch (error) {
            console.error("Initial load failed:", error);
            document.getElementById('eta-banner').innerHTML = translations[currentLanguage].errorBanner(error.message);
        }
    }
    
    main();
}

document.addEventListener('DOMContentLoaded', initPage);