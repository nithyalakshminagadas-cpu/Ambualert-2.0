// ==========================================
// AMBUALERT 3.0 - TAMIL NADU
// Academic emergency assistance prototype
// ==========================================

const districts = [
  { name: "Ariyalur", lat: 11.1401, lng: 79.0786 },
  { name: "Chengalpattu", lat: 12.6819, lng: 79.9888 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
  { name: "Cuddalore", lat: 11.7480, lng: 79.7714 },
  { name: "Dharmapuri", lat: 12.1277, lng: 78.1579 },
  { name: "Dindigul", lat: 10.3673, lng: 77.9803 },
  { name: "Erode", lat: 11.3410, lng: 77.7172 },
  { name: "Kallakurichi", lat: 11.7380, lng: 78.9639 },
  { name: "Kancheepuram", lat: 12.8342, lng: 79.7036 },
  { name: "Kanniyakumari", lat: 8.0883, lng: 77.5385 },
  { name: "Karur", lat: 10.9601, lng: 78.0766 },
  { name: "Krishnagiri", lat: 12.5186, lng: 78.2137 },
  { name: "Madurai", lat: 9.9252, lng: 78.1198 },
  { name: "Mayiladuthurai", lat: 11.1035, lng: 79.6550 },
  { name: "Nagapattinam", lat: 10.7672, lng: 79.8449 },
  { name: "Namakkal", lat: 11.2189, lng: 78.1677 },
  { name: "Nilgiris", lat: 11.4102, lng: 76.6950 },
  { name: "Perambalur", lat: 11.2324, lng: 78.8801 },
  { name: "Pudukkottai", lat: 10.3797, lng: 78.8208 },
  { name: "Ramanathapuram", lat: 9.3639, lng: 78.8395 },
  { name: "Ranipet", lat: 12.9249, lng: 79.3333 },
  { name: "Salem", lat: 11.6643, lng: 78.1460 },
  { name: "Sivaganga", lat: 9.8433, lng: 78.4809 },
  { name: "Tenkasi", lat: 8.9590, lng: 77.3152 },
  { name: "Thanjavur", lat: 10.7870, lng: 79.1378 },
  { name: "Theni", lat: 10.0104, lng: 77.4977 },
  { name: "Thoothukudi", lat: 8.7642, lng: 78.1348 },
  { name: "Tiruchirappalli", lat: 10.7905, lng: 78.7047 },
  { name: "Tirunelveli", lat: 8.7139, lng: 77.7567 },
  { name: "Tirupathur", lat: 12.4967, lng: 78.5730 },
  { name: "Tiruppur", lat: 11.1085, lng: 77.3411 },
  { name: "Tiruvallur", lat: 13.1439, lng: 79.9089 },
  { name: "Tiruvannamalai", lat: 12.2253, lng: 79.0747 },
  { name: "Tiruvarur", lat: 10.7661, lng: 79.6344 },
  { name: "Vellore", lat: 12.9165, lng: 79.1325 },
  { name: "Viluppuram", lat: 11.9401, lng: 79.4861 },
  { name: "Virudhunagar", lat: 9.5680, lng: 77.9624 }
];

// DOM elements
const districtSelect = document.getElementById("districtSelect");
const hospitalSearch = document.getElementById("hospitalSearch");
const typeFilter = document.getElementById("typeFilter");
const searchBtn = document.getElementById("searchBtn");
const gpsBtn = document.getElementById("gpsBtn");
const hospitalList = document.getElementById("hospitalList");
const resultCount = document.getElementById("resultCount");
const hospitalCount = document.getElementById("hospitalCount");
const mapStatus = document.getElementById("mapStatus");
const languageBtn = document.getElementById("languageBtn");

let hospitals = [];
let hospitalMarkers = [];
let userMarker = null;
let currentLanguage = "en";

// ==========================================
// MAP INITIALIZATION
// ==========================================

const map = L.map("map").setView([10.7905, 78.7047], 7);

L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }
).addTo(map);

// ==========================================
// LOAD DISTRICTS
// ==========================================

function loadDistricts() {
  districts.forEach((district) => {
    const option = document.createElement("option");

    option.value = district.name;
    option.textContent = district.name;

    districtSelect.appendChild(option);
  });
}

loadDistricts();

// ==========================================
// CLEAR MAP MARKERS
// ==========================================

function clearHospitalMarkers() {
  hospitalMarkers.forEach((marker) => {
    map.removeLayer(marker);
  });

  hospitalMarkers = [];
}

// ==========================================
// EMPTY STATE
// ==========================================

function showMessage(title, message) {
  hospitalList.innerHTML = `
    <div class="empty-state">
      <span>⌖</span>
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(message)}</p>
    </div>
  `;
}

// ==========================================
// SAFE HTML TEXT
// ==========================================

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, function (char) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[char];
  });
}

// ==========================================
// HOSPITAL SEARCH
// OpenStreetMap Overpass API
// ==========================================

async function searchHospitals() {
  const districtName = districtSelect.value;

  if (!districtName) {
    alert("Please select a district first.");
    return;
  }

  const district = districts.find(
    item => item.name === districtName
  );

  if (!district) {
    alert("District information is unavailable.");
    return;
  }

  searchBtn.disabled = true;
  searchBtn.textContent = "Searching...";

  mapStatus.textContent = "Searching OpenStreetMap data...";

  showMessage(
    "Searching locations",
    "Please wait while healthcare locations are retrieved."
  );

  clearHospitalMarkers();
  hospitals = [];

  try {
    const query = `
      [out:json][timeout:35];
      (
        node["amenity"~"^(hospital|clinic|doctors)$"]
          (around:30000,${district.lat},${district.lng});

        way["amenity"~"^(hospital|clinic|doctors)$"]
          (around:30000,${district.lat},${district.lng});

        relation["amenity"~"^(hospital|clinic|doctors)$"]
          (around:30000,${district.lat},${district.lng});
      );
      out center tags;
    `;

    const response = await fetch(
      "https://overpass-api.de/api/interpreter",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: "data=" + encodeURIComponent(query)
      }
    );

    if (!response.ok) {
      throw new Error("Map data service is temporarily unavailable.");
    }

    const data = await response.json();

    hospitals = data.elements
      .map(element => {
        const tags = element.tags || {};

        const lat = element.lat ?? element.center?.lat;
        const lng = element.lon ?? element.center?.lon;

        if (
          typeof lat !== "number" ||
          typeof lng !== "number"
        ) {
          return null;
        }

        return {
          id: element.id,
          name: tags.name || tags["name:en"] || "Unnamed healthcare location",
          type: tags.amenity || "healthcare",
          lat,
          lng,
          address: [
            tags["addr:street"],
            tags["addr:suburb"],
            tags["addr:city"]
          ].filter(Boolean).join(", "),
          phone: tags.phone || tags["contact:phone"] || "",
          website: tags.website || tags["contact:website"] || ""
        };
      })
      .filter(Boolean);

    renderHospitals();

    map.setView([district.lat, district.lng], 10);

    mapStatus.textContent =
      "Showing mapped healthcare locations near " + districtName;

  } catch (error) {
    console.error(error);

    showMessage(
      "Unable to load locations",
      "The map data service may be busy. Please try again later."
    );

    mapStatus.textContent = "Location search unavailable";

    alert(
      "Hospital data could not be loaded. Please check your internet connection and try again."
    );

  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = "Search";
  }
}

// ==========================================
// DISPLAY HOSPITALS
// ==========================================

function renderHospitals() {
  clearHospitalMarkers();

  const keyword = hospitalSearch.value.trim().toLowerCase();
  const selectedType = typeFilter.value;

  const filtered = hospitals.filter(hospital => {
    const matchesName =
      hospital.name.toLowerCase().includes(keyword);

    const matchesType =
      selectedType === "all" ||
      hospital.type === selectedType;

    return matchesName && matchesType;
  });

  resultCount.textContent = filtered.length + " results";
  hospitalCount.textContent = filtered.length;

  if (filtered.length === 0) {
    showMessage(
      "No locations found",
      "Try another search name or change the hospital type filter."
    );

    return;
  }

  hospitalList.innerHTML = "";

  const markerGroup = [];

  filtered.forEach(hospital => {
    const marker = L.marker([
      hospital.lat,
      hospital.lng
    ]).addTo(map);

    marker.bindPopup(`
      <strong>${escapeHTML(hospital.name)}</strong>
      <br>
      ${escapeHTML(hospital.type)}
    `);

    hospitalMarkers.push(marker);
    markerGroup.push(marker);

    const item = document.createElement("article");
    item.className = "hospital-item";

    const addressText = hospital.address || "Address not listed";

    const phoneHTML = hospital.phone
      ? `<p>Phone: ${escapeHTML(hospital.phone)}</p>`
      : "";

    const websiteHTML = hospital.website
      ? `<a href="${safeWebsite(hospital.website)}" target="_blank" rel="noopener noreferrer">Website</a>`
      : "";

    const mapsURL =
      `https://www.google.com/maps/search/?api=1&query=${hospital.lat},${hospital.lng}`;

    item.innerHTML = `
      <h4>${escapeHTML(hospital.name)}</h4>

      <p>Type: ${escapeHTML(hospital.type)}</p>

      <p>${escapeHTML(addressText)}</p>

      ${phoneHTML}

      <div class="item-actions">
        <button type="button" class="locate-btn">View on Map</button>

        <a
          href="${mapsURL}"
          target="_blank"
          rel="noopener noreferrer"
        >Directions</a>

        ${websiteHTML}
      </div>
    `;

    item.querySelector(".locate-btn").addEventListener("click", () => {
      map.setView([hospital.lat, hospital.lng], 16);
      marker.openPopup();
    });

    hospitalList.appendChild(item);
  });

  if (markerGroup.length > 0) {
    const group = L.featureGroup(markerGroup);
    map.fitBounds(group.getBounds().pad(0.15));
  }
}

// ==========================================
// WEBSITE URL VALIDATION
// ==========================================

function safeWebsite(url) {
  try {
    const parsed = new URL(url);

    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:"
    ) {
      return escapeHTML(parsed.href);
    }
  } catch (error) {
    return "#";
  }

  return "#";
}

// ==========================================
// SEARCH BUTTON
// ==========================================

searchBtn.addEventListener("click", searchHospitals);

// ==========================================
// FILTERS
// ==========================================

hospitalSearch.addEventListener("input", renderHospitals);
typeFilter.addEventListener("change", renderHospitals);

// ==========================================
// GPS LOCATION
// ==========================================

gpsBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("GPS is not supported by this browser.");
    return;
  }

  gpsBtn.disabled = true;
  gpsBtn.textContent = "Getting location...";

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      if (userMarker) {
        map.removeLayer(userMarker);
      }

      userMarker = L.marker([lat, lng]).addTo(map);

      userMarker.bindPopup(
        "<strong>Your approximate location</strong>"
      ).openPopup();

      map.setView([lat, lng], 14);

      gpsBtn.disabled = false;
      gpsBtn.textContent = "◎ Use My Location";
    },

    error => {
      console.error(error);

      alert(
        "Unable to get your location. Allow location permission and try again."
      );

      gpsBtn.disabled = false;
      gpsBtn.textContent = "◎ Use My Location";
    },

    {
      enableHighAccuracy: true,
      timeout: 15000
    }
  );
});

// ==========================================
// LANGUAGE SWITCH
// English / Tamil
// ==========================================

const translations = {
  en: {
    heroTitle: 'Emergency Help,<br><span>One Click Away.</span>',
    heroText:
      "Find nearby hospitals across Tamil Nadu and explore emergency healthcare locations through one simple platform.",
    gps: "◎ Use My Location",
    find: "Find Hospitals ↓",
    language: "தமிழ்"
  },

  ta: {
    heroTitle: 'அவசர உதவி,<br><span>ஒரே கிளிக்கில்.</span>',
    heroText:
      "தமிழ்நாடு முழுவதும் மருத்துவமனைகளைத் தேடி அவற்றின் இருப்பிடங்களைப் பார்க்கலாம்.",
    gps: "◎ எனது இருப்பிடம்",
    find: "மருத்துவமனைகள் ↓",
    language: "English"
  }
};

languageBtn.addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "ta" : "en";

  const text = translations[currentLanguage];

  document.getElementById("heroTitle").innerHTML =
    text.heroTitle;

  document.getElementById("heroText").textContent =
    text.heroText;

  gpsBtn.textContent = text.gps;
  languageBtn.textContent = text.language;

  document.querySelector(".secondary-btn").textContent =
    text.find;
});

// ==========================================
// INITIAL SETTINGS
// ==========================================

document.getElementById("districtCount").textContent =
  districts.length;

showMessage(
  "Welcome to AmbuAlert",
  "Select a district to discover healthcare locations."
);

console.log("AmbuAlert 3.0 initialized successfully.");
console.log("Districts loaded:", districts.length);
// ==========================================
// AMBULANCE DIRECTORY - OFFICIAL DISTRICT DATA
// Source: TNHSP / EMRI March 2026 report
// ==========================================

const ambulanceDistrictData = [
  { district: "Ariyalur", als: 4, bls: 15, nls: 1, total: 20, bikes: 0 },
  { district: "Chengalpattu", als: 22, bls: 44, nls: 1, total: 68, bikes: 2 },
  { district: "Chennai", als: 18, bls: 47, nls: 4, total: 70, bikes: 13 },
  { district: "Coimbatore", als: 11, bls: 52, nls: 2, total: 66, bikes: 4 },
  { district: "Cuddalore", als: 11, bls: 43, nls: 2, total: 56, bikes: 1 },
  { district: "Dharmapuri", als: 6, bls: 21, nls: 2, total: 29, bikes: 0 },
  { district: "Dindigul", als: 7, bls: 29, nls: 2, total: 38, bikes: 1 },
  { district: "Erode", als: 8, bls: 37, nls: 2, total: 47, bikes: 1 },
  { district: "Kallakurichi", als: 5, bls: 24, nls: 2, total: 31, bikes: 0 },
  { district: "Kancheepuram", als: 11, bls: 24, nls: 1, total: 36, bikes: 0 },
  { district: "Kanniyakumari", als: 4, bls: 13, nls: 1, total: 18, bikes: 0 },
  { district: "Karur", als: 4, bls: 14, nls: 1, total: 19, bikes: 0 },
  { district: "Krishnagiri", als: 6, bls: 30, nls: 3, total: 39, bikes: 1 },
  { district: "Madurai", als: 11, bls: 32, nls: 2, total: 46, bikes: 2 },
  { district: "Mayiladuthurai", als: 4, bls: 11, nls: 1, total: 16, bikes: 0 },
  { district: "Nagapattinam", als: 4, bls: 13, nls: 1, total: 18, bikes: 0 },
  { district: "Namakkal", als: 8, bls: 18, nls: 2, total: 28, bikes: 0 },
  { district: "Nilgiris", als: 9, bls: 30, nls: 2, total: 41, bikes: 0 },
  { district: "Perambalur", als: 5, bls: 11, nls: 1, total: 17, bikes: 0 },
  { district: "Pudukkottai", als: 9, bls: 27, nls: 2, total: 38, bikes: 1 },
  { district: "Ramanathapuram", als: 6, bls: 23, nls: 2, total: 31, bikes: 0 },
  { district: "Ranipet", als: 4, bls: 15, nls: 1, total: 20, bikes: 0 },
  { district: "Salem", als: 7, bls: 43, nls: 2, total: 52, bikes: 2 },
  { district: "Sivaganga", als: 7, bls: 23, nls: 2, total: 32, bikes: 1 },
  { district: "Tenkasi", als: 6, bls: 14, nls: 1, total: 21, bikes: 0 },
  { district: "Thanjavur", als: 9, bls: 26, nls: 2, total: 37, bikes: 2 },
  { district: "Theni", als: 6, bls: 18, nls: 2, total: 26, bikes: 1 },
  { district: "Thiruvallur", als: 12, bls: 60, nls: 2, total: 74, bikes: 2 },
  { district: "Thiruvannamalai", als: 12, bls: 36, nls: 2, total: 50, bikes: 1 },
  { district: "Thiruvarur", als: 5, bls: 16, nls: 1, total: 22, bikes: 0 },
  { district: "Thoothukudi", als: 8, bls: 16, nls: 2, total: 26, bikes: 0 },
  { district: "Tiruchirappalli", als: 13, bls: 31, nls: 2, total: 46, bikes: 1 },
  { district: "Tirunelveli", als: 6, bls: 15, nls: 1, total: 22, bikes: 1 },
  { district: "Tirupattur", als: 7, bls: 20, nls: 2, total: 29, bikes: 0 },
  { district: "Tiruppur", als: 10, bls: 21, nls: 2, total: 33, bikes: 1 },
  { district: "Vellore", als: 6, bls: 19, nls: 1, total: 26, bikes: 1 },
  { district: "Villupuram", als: 8, bls: 30, nls: 1, total: 39, bikes: 2 },
  { district: "Virudhunagar", als: 8, bls: 16, nls: 2, total: 26, bikes: 0 }
];

const ambulanceTableBody =
  document.getElementById("ambulanceTableBody");

const ambulanceDistrictSearch =
  document.getElementById("ambulanceDistrictSearch");

const ambulanceTypeFilter =
  document.getElementById("ambulanceTypeFilter");

function displayAmbulanceDirectory() {
  if (!ambulanceTableBody) return;

  const searchText =
    ambulanceDistrictSearch.value.trim().toLowerCase();

  const selectedType =
    ambulanceTypeFilter.value;

  const filteredData = ambulanceDistrictData.filter(item => {
    const matchesDistrict =
      item.district.toLowerCase().includes(searchText);

    let matchesType = true;

    if (selectedType === "als") matchesType = item.als > 0;
    if (selectedType === "bls") matchesType = item.bls > 0;
    if (selectedType === "nls") matchesType = item.nls > 0;

    return matchesDistrict && matchesType;
  });

  ambulanceTableBody.innerHTML = "";

  if (filteredData.length === 0) {
    ambulanceTableBody.innerHTML = `
      <tr>
        <td colspan="6">No district found.</td>
      </tr>
    `;
    return;
  }

  filteredData.forEach(item => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${item.district}</td>
      <td>${item.als}</td>
      <td>${item.bls}</td>
      <td>${item.nls}</td>
      <td>${item.total}</td>
      <td>${item.bikes || "—"}</td>
    `;

    ambulanceTableBody.appendChild(row);
  });
}

if (ambulanceDistrictSearch) {
  ambulanceDistrictSearch.addEventListener(
    "input",
    displayAmbulanceDirectory
  );
}

if (ambulanceTypeFilter) {
  ambulanceTypeFilter.addEventListener(
    "change",
    displayAmbulanceDirectory
  );
}

displayAmbulanceDirectory();

console.log(
  "AmbuAlert ambulance directory loaded:",
  ambulanceDistrictData.length,
  "districts"
);
