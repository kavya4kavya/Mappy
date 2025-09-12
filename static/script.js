// This constant holds your live AWS API endpoint.
// IMPORTANT: Replace with your actual Invoke URL.
const API_ENDPOINT = "https://9384feavf3.execute-api.ap-south-1.amazonaws.com";

// --- Translations Object ---
const translations = {
    en: {
        title: "Mappy | Welcome",
        subtitle: "Real-time tracking for public transport.",
        label: "Enter Your 3-Digit Stop Code",
        placeholder: "e.g., 101, 102, or 103",
        button: "Find My Bus",
        toggleLang: "हिंदी",
        youAreAt: "You are at",
        chooseDirection: "Please choose your direction of travel:",
        goBack: "Go Back",
        loading: "Loading ETA...",
        etaBanner: (busId, eta) => `Bus <b>#${busId}</b> will arrive in approx. <b>${eta} minutes</b>.`,
        errorBanner: (errorMsg) => `<span style="color:red;">Error: ${errorMsg}</span>`,
        failedToLoad: "Failed to load data. Check console.",
        // --- NEW TRANSLATIONS FOR STOPS AND DIRECTIONS ---
        stopNameAbbigere: "Abbigere",
        stopNameShettihalli: "Shettihalli",
        stopNameGangamma: "Gangamma Circle",
        dirYelahanka: "Towards Yelahanka",
        dirMajestic: "Towards Majestic",
        unknownStop: "Unknown Stop"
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
        loading: "बस का समय लोड हो रहा है...",
        etaBanner: (busId, eta) => `बस <b>#${busId}</b> करीब <b>${eta} मिनट</b> में पहुँचने वाली है।`,
        errorBanner: (errorMsg) => `<span style="color:red;">त्रुटि: ${errorMsg}</span>`,
        failedToLoad: "डेटा लोड करने में विफल। कंसोल जांचें।",
        // --- NEW TRANSLATIONS FOR STOPS AND DIRECTIONS ---
        stopNameAbbigere: "अब्बिगॆरॆ",
        stopNameShettihalli: "शॆट्टिहळ्ळि",
        stopNameGangamma: "गंगम्मा सर्कल",
        dirYelahanka: "येलहंका की ओर",
        dirMajestic: "मैजेस्टिक की ओर",
        unknownStop: "अज्ञात स्टॉप"
    }
};

let currentLanguage = localStorage.getItem('mappyLanguage') || 'en';

// --- Function to apply translations to the page ---
function setLanguage(lang) {
    currentLanguage = lang;
    localStorage.setItem('mappyLanguage', lang);
    const t = translations[lang];

    document.querySelectorAll('[data-translate]').forEach(el => {
        el.textContent = t[el.dataset.translate];
    });
    document.querySelectorAll('[data-translate-placeholder]').forEach(el => {
        el.placeholder = t[el.dataset.translatePlaceholder];
    });
    
    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) langBtn.textContent = t.toggleLang;

    if (document.querySelector('title[data-translate]')) {
        document.querySelector('title[data-translate]').textContent = t.title;
    }
}

// --- Main function that runs for all pages ---
function initPage() {
    setLanguage(currentLanguage);

    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) {
        langBtn.addEventListener('click', () => {
            const newLang = currentLanguage === 'en' ? 'hi' : 'en';
            setLanguage(newLang);
            // Re-render dynamic content after language change
            renderDynamicContent();
        });
    }

    // Run the specific logic for the current page
    if (document.getElementById('search-form')) handleIndexPage();
    else if (document.getElementById('directions-list')) renderDynamicContent();
    else if (document.getElementById('map')) handleEtaPage();
}

// --- Page-specific logic ---
function handleIndexPage() {
    document.getElementById('search-form').addEventListener('submit', function(event) {
        event.preventDefault();
        const stopCodeInput = document.getElementById('stop-code-input');
        const stopCode = stopCodeInput.value.trim();
        if (stopCode) window.location.href = `stop.html?stop_code=${stopCode}`;
    });
}

function renderDynamicContent() {
    // This function handles rendering for the stop.html page
    if (!document.getElementById('directions-list')) return;

    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const stopInfoDiv = document.getElementById('stop-info');
    const directionsListDiv = document.getElementById('directions-list');
    const t = translations[currentLanguage];

    // UPDATED: Now uses translation keys instead of hardcoded strings
    const stopData = {
        "101": { "nameKey": "stopNameAbbigere", "directions": { "D1": "dirYelahanka", "D2": "dirMajestic" }},
        "102": { "nameKey": "stopNameShettihalli", "directions": { "D1": "dirYelahanka", "D2": "dirMajestic" }},
        "103": { "nameKey": "stopNameGangamma", "directions": { "D1": "dirYelahanka", "D2": "dirMajestic" }}
    };
    
    const currentStop = stopData[stopCode] || { nameKey: "unknownStop", directions: {} };
    const stopName = t[currentStop.nameKey] || currentStop.nameKey; // Get translated name
    
    stopInfoDiv.innerHTML = `<p>${t.youAreAt}</p><h1 class="card-title h3 fw-bold">${stopName} (Stop #${stopCode})</h1><p class="card-text mt-3">${t.chooseDirection}</p>`;
    
    directionsListDiv.innerHTML = '';
    for (const [dirId, dirKey] of Object.entries(currentStop.directions)) {
        const dirName = t[dirKey] || dirKey; // Get translated direction
        const link = document.createElement('a');
        link.href = `eta.html?stop_code=${stopCode}&direction_id=${dirId}`;
        link.className = 'btn btn-outline-primary btn-lg';
        link.textContent = dirName;
        directionsListDiv.appendChild(link);
    }
}

function handleEtaPage() {
    const params = new URLSearchParams(window.location.search);
    const stopCode = params.get('stop_code');
    const directionId = params.get('direction_id');
    const UPDATE_INTERVAL = 15000;
    let busMarker;

    const map = L.map('map').setView([13.06, 77.52], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);

    const busIcon = L.icon({ iconUrl: './static/bus_icon.png', iconSize: [38, 38] });
    const stopIcon = L.icon({ iconUrl: './static/stop_icon.png', iconSize: [32, 32] });
    
    let stopMarker = L.marker([0, 0], { icon: stopIcon }).addTo(map);

    async function fetchData() {
        const response = await fetch(`${API_ENDPOINT}/${stopCode}/${directionId}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    }
    
    function updateMap(data) {
        const t = translations[currentLanguage];
        document.getElementById('eta-banner').innerHTML = t.etaBanner(data.bus.service_name, data.eta);

        const busLatLng = new L.LatLng(data.bus.lat, data.bus.lon);
        const stopLatLng = new L.LatLng(data.user_stop.lat, data.user_stop.lon);
        
        if (!busMarker) {
            busMarker = L.marker(busLatLng, { icon: busIcon }).addTo(map);
            busMarker.bindPopup(`<b>Bus #${data.bus.service_name}</b><br>Status: ${data.bus.status}`);
            L.geoJSON(data.route.geometry, { style: { color: 'blue', weight: 5, opacity: 0.8 } }).addTo(map);
        }

        busMarker.setLatLng(busLatLng);
        stopMarker.setLatLng(stopLatLng).bindPopup(`<b>Your Stop:</b><br>${data.user_stop.name}`).openPopup();
        map.fitBounds([busLatLng, stopLatLng], { padding: [50, 50] });
    }

    async function mainLoop() {
        try {
            const data = await fetchData();
            if (data.error) {
                document.getElementById('eta-banner').innerHTML = translations[currentLanguage].errorBanner(data.error);
                return;
            }
            updateMap(data);
            setInterval(async () => {
                try {
                    const latestData = await fetchData();
                    if (!latestData.error) updateMap(latestData);
                } catch (e) { console.error("Update failed:", e); }
            }, UPDATE_INTERVAL);
        } catch (error) {
            console.error("Initial load failed:", error);
            document.getElementById('eta-banner').innerHTML = translations[currentLanguage].errorBanner(translations[currentLanguage].failedToLoad);
        }
    }
    mainLoop();
}

// Initialize the correct logic for the current page
document.addEventListener('DOMContentLoaded', initPage);