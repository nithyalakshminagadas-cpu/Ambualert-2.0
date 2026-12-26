
// ==========================================
// AMBUALERT 2.0 - MAIN JAVASCRIPT
// ==========================================

const $ = (id) => document.getElementById(id);

let language = "en";
let mainMap = null;
let smallMap = null;
let userMarker = null;
let markers = [];
let satelliteVisible = true;
let buildingsVisible = true;

// Chennai is only the initial DEMO map centre.
// It is not the visitor's actual location.

const defaultCenter = [80.2707, 13.0827];

// DEMONSTRATION AMBULANCE RECORDS

const ambulances = [
  {id:"AMB-01", type:"Advanced Life Support", location:"T Nagar", status:"Available", lng:80.2337, lat:13.0418},
  {id:"AMB-02", type:"Basic Life Support", location:"Egmore", status:"En Route", lng:80.2619, lat:13.0782},
  {id:"AMB-03", type:"Advanced Life Support", location:"Adyar", status:"Available", lng:80.2575, lat:13.0067},
  {id:"AMB-04", type:"Basic Life Support", location:"Anna Nagar", status:"Available", lng:80.2091, lat:13.0850},
  {id:"AMB-05", type:"Patient Transport", location:"Velachery", status:"Maintenance", lng:80.2209, lat:12.9750},
  {id:"AMB-06", type:"Advanced Life Support", location:"Guindy", status:"En Route", lng:80.2206, lat:13.0067},
  {id:"AMB-07", type:"Basic Life Support", location:"Mylapore", status:"Available", lng:80.2674, lat:13.0339},
  {id:"AMB-08", type:"Patient Transport", location:"Perambur", status:"Available", lng:80.2444, lat:13.1162}
];

// DEMONSTRATION HOSPITAL RECORDS
// Verify actual facility details before operational use.

const hospitals = [
  {name:"Government General Hospital", area:"Park Town, Chennai", lng:80.2755, lat:13.0835},
  {name:"Government Royapettah Hospital", area:"Royapettah, Chennai", lng:80.2670, lat:13.0525},
  {name:"Government Kilpauk Medical College", area:"Kilpauk, Chennai", lng:80.2420, lat:13.0830},
  {name:"Adyar Cancer Institute", area:"Adyar, Chennai", lng:80.2370, lat:13.0060},
  {name:"Government Hospital Saidapet", area:"Saidapet, Chennai", lng:80.2240, lat:13.0210},
  {name:"Rajiv Gandhi Government Hospital", area:"Park Town, Chennai", lng:80.2750, lat:13.0820}
];

// ==========================================
// NOTIFICATION
// ==========================================

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// ==========================================
// PAGE NAVIGATION
// ==========================================

function openPage(page) {

  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.remove("active");
  });

  const section = $(page);

  if (!section) return;

  section.classList.add("active");

  const nav = document.querySelector(
    `.nav[data-page="${page}"]`
  );

  if (nav) {
    nav.classList.add("active");
  }

  $("pageHeading").textContent =
    nav?.querySelector("span")?.textContent || page;

  $("sidebar").classList.remove("open");

  setTimeout(() => {
    if (mainMap) mainMap.resize();
    if (smallMap) smallMap.resize();
  }, 150);
}

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.goto);
  });
});

$("menuBtn").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

// ==========================================
// LANGUAGE SYSTEM
// ==========================================

function changeLanguage() {

  language = language === "en" ? "ta" : "en";

  document.documentElement.lang = language;

  document.querySelectorAll("[data-en][data-ta]").forEach(element => {

    element.textContent =
      element.getAttribute(`data-${language}`);

  });

  $("languageBtn").textContent =
    language === "en" ? "தமிழ்" : "English";

  notify(
    language === "ta"
      ? "தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது"
      : "English language selected"
  );
}

$("languageBtn").addEventListener("click", changeLanguage);
$("settingsLanguage").addEventListener("click", changeLanguage);

// ==========================================
// MAP STYLE
// ==========================================

function createMapStyle() {

  return {
    version: 8,

    sources: {

      satellite: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        ],
        tileSize: 256,
        attribution: "Satellite imagery © Esri"
      },

      openfreemap: {
        type: "vector",
        url: "https://tiles.openfreemap.org/planet"
      }

    },

    layers: [

      {
        id: "satellite-layer",
        type: "raster",
        source: "satellite"
      },

      {
        id: "3d-buildings",
        type: "fill-extrusion",
        source: "openfreemap",
        "source-layer": "building",
        minzoom: 13,

        paint: {

          "fill-extrusion-color": "#71899d",

          "fill-extrusion-height": [
            "coalesce",
            ["get", "render_height"],
            0
          ],

          "fill-extrusion-base": [
            "coalesce",
            ["get", "render_min_height"],
            0
          ],

          "fill-extrusion-opacity": 0.8
        }
      }

    ]
  };
}

// ==========================================
// MARKER DESIGN
// ==========================================

function createMarker(type) {

  const element = document.createElement("div");

  element.className =
    "custom-marker " +
    (type === "ambulance"
      ? "marker-ambulance"
      : "marker-hospital");

  element.textContent =
    type === "ambulance" ? "✚" : "＋";

  return element;
}

function popup(title, description) {

  return `
    <div style="font-weight:bold;margin-bottom:5px">
      ${title}
    </div>
    <div style="font-size:11px">
      ${description}
    </div>
  `;
}

// ==========================================
// ADD MAP MARKERS
// ==========================================

function addMapMarkers(map) {

  ambulances.forEach(ambulance => {

    const marker = new maplibregl.Marker({
      element: createMarker("ambulance")
    })
      .setLngLat([
        ambulance.lng,
        ambulance.lat
      ])
      .setPopup(
        new maplibregl.Popup().setHTML(
          popup(
            ambulance.id,
            `${ambulance.location} · ${ambulance.status} · Demo`
          )
        )
      )
      .addTo(map);

    markers.push({
      marker,
      type: "ambulance"
    });

  });

  hospitals.forEach(hospital => {

    const marker = new maplibregl.Marker({
      element: createMarker("hospital")
    })
      .setLngLat([
        hospital.lng,
        hospital.lat
      ])
      .setPopup(
        new maplibregl.Popup().setHTML(
          popup(
            hospital.name,
            hospital.area + " · Sample listing"
          )
        )
      )
      .addTo(map);

    markers.push({
      marker,
      type: "hospital"
    });

  });

}

// ==========================================
// INITIALIZE MAPS
// ==========================================

function initializeMap(container, zoom, pitch) {

  const map = new maplibregl.Map({

    container: container,

    style: createMapStyle(),

    center: defaultCenter,

    zoom: zoom,

    pitch: pitch,

    bearing: -12,

    antialias: true

  });

  map.addControl(
    new maplibregl.NavigationControl({
      visualizePitch: true
    }),
    "top-right"
  );

  map.on("load", () => {
    addMapMarkers(map);
  });

  map.on("error", event => {
    console.warn("Map loading issue:", event.error);
  });

  return map;
}

smallMap = initializeMap("smallMap", 10.7, 35);
mainMap = initializeMap("mainMap", 11.2, 55);

// ==========================================
// USER GPS LOCATION
// ==========================================

function getUserLocation() {

  if (!navigator.geolocation) {

    notify("Your browser does not support GPS location.");

    return;
  }

  notify("Waiting for location permission...");

  navigator.geolocation.getCurrentPosition(

    position => {

      const longitude = position.coords.longitude;
      const latitude = position.coords.latitude;

      const location = [
        longitude,
        latitude
      ];

      if (userMarker) {
        userMarker.remove();
      }

      const element = document.createElement("div");
      element.className = "user-marker";

      userMarker = new maplibregl.Marker({
        element: element
      })
        .setLngLat(location)
        .setPopup(
          new maplibregl.Popup().setHTML(
            popup("Your Location", "Browser location permission granted")
          )
        )
        .addTo(mainMap);

      openPage("map");

      mainMap.flyTo({
        center: location,
        zoom: 15,
        pitch: 55,
        speed: 1.2
      });

      smallMap.flyTo({
        center: location,
        zoom: 12
      });

      notify("Your location was detected.");

    },

    error => {

      const messages = {
        1: "Location permission denied. Check browser settings.",
        2: "Location is currently unavailable.",
        3: "Location request timed out. Try again."
      };

      notify(
        messages[error.code] ||
        "Unable to access your location."
      );

    },

    {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 10000
    }

  );

}

$("locationBtn").addEventListener("click", getUserLocation);
$("gpsBtn").addEventListener("click", getUserLocation);
$("settingsGPS").addEventListener("click", getUserLocation);

// ==========================================
// SATELLITE TOGGLE
// ==========================================

$("satelliteBtn").addEventListener("click", () => {

  satelliteVisible = !satelliteVisible;

  const visibility =
    satelliteVisible ? "visible" : "none";

  if (mainMap.getLayer("satellite-layer")) {
    mainMap.setLayoutProperty(
      "satellite-layer",
      "visibility",
      visibility
    );
  }

  if (smallMap.getLayer("satellite-layer")) {
    smallMap.setLayoutProperty(
      "satellite-layer",
      "visibility",
      visibility
    );
  }

  $("satelliteBtn").classList.toggle("active", satelliteVisible);

});

// ==========================================
// 3D BUILDINGS TOGGLE
// ==========================================

$("buildingBtn").addEventListener("click", () => {

  buildingsVisible = !buildingsVisible;

  [mainMap, smallMap].forEach(map => {

    if (map.getLayer("3d-buildings")) {

      map.setLayoutProperty(
        "3d-buildings",
        "visibility",
        buildingsVisible ? "visible" : "none"
      );

      map.easeTo({
        pitch: buildingsVisible ? 55 : 0,
        duration: 700
      });

    }

  });

  $("buildingBtn").classList.toggle("active", buildingsVisible);

});

// ==========================================
// MAP FILTERS
// ==========================================

function filterMarkers(type) {

  markers.forEach(item => {

    const visible =
      type === "all" || item.type === type;

    item.marker.getElement().style.display =
      visible ? "grid" : "none";

  });

  document.querySelectorAll(".filter").forEach(btn => {
    if (btn.dataset.filter) {
      btn.classList.toggle(
        "active",
        btn.dataset.filter === type
      );
    }
  });

}

$("allMarkers").dataset.filter = "all";
$("ambulanceMarkers").dataset.filter = "ambulance";
$("hospitalMarkers").dataset.filter = "hospital";

$("allMarkers").addEventListener("click", () => filterMarkers("all"));
$("ambulanceMarkers").addEventListener("click", () => filterMarkers("ambulance"));
$("hospitalMarkers").addEventListener("click", () => filterMarkers("hospital"));

// ==========================================
// AMBULANCE TABLE
// ==========================================

function displayAmbulances(search = "") {

  const table = $("ambulanceTable");

  const filtered = ambulances.filter(ambulance => {

    const text = (
      ambulance.id +
      ambulance.type +
      ambulance.location +
      ambulance.status
    ).toLowerCase();

    return text.includes(search.toLowerCase());

  });

  table.innerHTML = filtered.map(ambulance => {

    let color =
      ambulance.status === "Available"
        ? "#51d6a1"
        : ambulance.status === "En Route"
          ? "#ffbd76"
          : "#a4afbd";

    return `
      <tr>
        <td>${ambulance.id}</td>
        <td>${ambulance.type}</td>
        <td>${ambulance.location}</td>
        <td style="color:${color}">
          ● ${ambulance.status}
        </td>
      </tr>
    `;

  }).join("");

  if (!filtered.length) {
    table.innerHTML = "<tr><td colspan='4'>No matching units found.</td></tr>";
  }

}

displayAmbulances();

$("searchAmbulance").addEventListener("input", event => {
  displayAmbulances(event.target.value);
});

// ==========================================
// HOSPITAL DIRECTORY
// ==========================================

function displayHospitals() {

  const container = $("hospitalList");

  container.innerHTML = hospitals.map((hospital, index) => {

    return `
      <div class="hospital-card">

        <h3>🏥 ${hospital.name}</h3>

        <p>${hospital.area}</p>

        <small>Sample facility listing</small>

        <button
          class="primary-btn"
          onclick="showHospital(${index})">
          View Location ↗
        </button>

      </div>
    `;

  }).join("");

}

displayHospitals();

window.showHospital = function(index) {

  const hospital = hospitals[index];

  openPage("map");

  setTimeout(() => {

    mainMap.flyTo({
      center: [hospital.lng, hospital.lat],
      zoom: 15,
      pitch: 50,
      speed: 1.2
    });

  }, 250);

};

// ==========================================
// CHARTS
// ==========================================

function createChart(canvasId, labels, values) {

  const canvas = $(canvasId);

  if (!canvas || !window.Chart) return;

  new Chart(canvas, {

    type: "line",

    data: {

      labels: labels,

      datasets: [{

        label: "Sample emergency activity",

        data: values,

        borderColor: "#42d9e9",

        backgroundColor: "rgba(66,217,233,0.12)",

        fill: true,

        tension: 0.4,

        pointRadius: 3

      }]

    },

    options: {

      responsive: true,

      maintainAspectRatio: false,

      plugins: {
        legend: {
          labels: {
            color: "#9aabc0"
          }
        }
      },

      scales: {

        x: {
          ticks: {
            color: "#9aabc0"
          },
          grid: {
            color: "#26354a"
          }
        },

        y: {
          ticks: {
            color: "#9aabc0"
          },
          grid: {
            color: "#26354a"
          },
          beginAtZero: true
        }

      }

    }

  });

}

createChart(
  "responseChart",
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  [12, 19, 14, 23, 18, 26, 21]
);

createChart(
  "weeklyChart",
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  [12, 19, 14, 23, 18, 26, 21]
);

// ==========================================
// INITIALIZATION
// ==========================================

console.log("AmbuAlert 2.0 initialized.");
console.log("Current mode: DEMONSTRATION");
console.log("Live ambulance tracking is not connected.");
