// ========== TAB SWITCHING ==========
function showTab(tabId) {
    document.querySelectorAll(".tab").forEach(t => t.style.display = "none");
    document.getElementById(tabId).style.display = "block";
    document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
    event.target.classList.add("active");
}

// ========== MARKET PRICES ==========
fetch("price.json")
    .then(res => { if (!res.ok) throw new Error("Not found"); return res.json(); })
    .then(data => {
        const ul = document.getElementById("marketPrices");
        ul.innerHTML = "";
        data.prices.forEach(p => {
            const li = document.createElement("li");
            li.textContent = `${p.crop}: ₹${p.price}/quintal`;
            ul.appendChild(li);
        });
    })
    .catch(() => {
        const ul = document.getElementById("marketPrices");
        ul.innerHTML = "<li style='color:green'>📊 Showing latest demo prices (offline mode)</li>";
        const demoData = [
            { crop: "Wheat", price: 2200 },
            { crop: "Rice", price: 3100 },
            { crop: "Tomato", price: 1800 }
        ];
        demoData.forEach(p => {
            const li = document.createElement("li");
            li.textContent = `${p.crop}: ₹${p.price}/quintal`;
            ul.appendChild(li);
        });
    });

// ========== MARKETPLACE ==========
let customerLoc = null;
let farmers = [
    { name: "Ravi Kumar", crop: "Wheat", qty: 100, price: 25, contact: "9876543210", lat: 28.7041, lon: 77.1025 }, // Delhi
    { name: "Sita Devi", crop: "Rice", qty: 80, price: 32, contact: "9123456780", lat: 12.9716, lon: 77.5946 },   // Bengaluru
    { name: "Mahesh", crop: "Tomato", qty: 200, price: 18, contact: "9988776655", lat: 17.3850, lon: 78.4867 }    // Hyderabad
];

// Get location
function setMyLocation(fromMap = false) {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            customerLoc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
            document.getElementById("userLocText").textContent =
                `Your location: (${customerLoc.lat.toFixed(2)}, ${customerLoc.lon.toFixed(2)})`;
            renderCrops();
            if (fromMap) initMap();
        }, () => alert("⚠️ Location denied"));
    } else alert("❌ Browser doesn’t support geolocation");
}

// Demo Mode
function toggleDemo() {
    const demo = document.getElementById("demoMode").checked;
    if (demo) {
        customerLoc = { lat: 12.9716, lon: 77.5946 }; // Bengaluru
        document.getElementById("userLocText").textContent =
            "📍 Demo location set: Bengaluru (12.97, 77.59)";
        renderCrops();
        if (map) initMap();
    } else {
        customerLoc = null;
        document.getElementById("userLocText").textContent = "Your location: not set";
        renderCrops();
    }
}

// Distance calc
function calcDist(lat1, lon1, lat2, lon2) {
    const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
}

// Render farmers
function renderCrops() {
    const list = document.getElementById("cropList");
    const search = document.getElementById("cropSearch").value.toLowerCase();
    list.innerHTML = "";
    let shown = 0;
    farmers.filter(f => f.crop.toLowerCase().includes(search)).forEach(f => {
        shown++;
        let dist = "";
        if (customerLoc) dist = `<p class="small">📍 ${calcDist(customerLoc.lat, customerLoc.lon, f.lat, f.lon)} km away</p>`;
        const div = document.createElement("div");
        div.className = "card";
        div.innerHTML = `
      <h3>${f.crop} (${f.qty} kg)</h3>
      <p>👨‍🌾 ${f.name}</p>
      <p>💰 ₹${f.price}/kg</p>
      ${dist}
      <button class="primary" onclick="alert('Contact ${f.name}: ${f.contact}')">Contact</button>
    `;
        list.appendChild(div);
    });
    document.getElementById("noCrops").style.display = shown ? "none" : "block";
}

// Add farmer listing
function addCrop() {
    const n = document.getElementById("inName").value.trim();
    const q = parseFloat(document.getElementById("inQty").value);
    const p = parseFloat(document.getElementById("inPrice").value);
    const c = document.getElementById("inContact").value.trim();
    const lat = parseFloat(document.getElementById("inLat").value);
    const lon = parseFloat(document.getElementById("inLon").value);
    if (!n || isNaN(q) || isNaN(p) || !c || isNaN(lat) || isNaN(lon)) { alert("Fill all fields correctly"); return; }
    farmers.push({ name: "You", crop: n, qty: q, price: p, contact: c, lat, lon });
    ["inName", "inQty", "inPrice", "inContact", "inLat", "inLon"].forEach(id => document.getElementById(id).value = "");
    renderCrops();
    if (map) initMap();
}

// ========== MAP ==========
let map = null, radiusCircle = null;
function initMap() {
    if (!customerLoc) { alert("Set your location first"); return; }
    if (!map) {
        map = L.map('map').setView([customerLoc.lat, customerLoc.lon], 6);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    }
    // Clear previous overlays
    map.eachLayer(l => {
        if (l instanceof L.Marker || l instanceof L.Circle) map.removeLayer(l);
    });

    // User marker
    L.marker([customerLoc.lat, customerLoc.lon], {
        icon: L.icon({ iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149071.png", iconSize: [32, 32] })
    }).addTo(map).bindPopup("📍 You are here");

    // Radius circle
    const r = document.getElementById("radiusRange").value;
    radiusCircle = L.circle([customerLoc.lat, customerLoc.lon], {
        radius: r * 1000, color: "green", fillOpacity: 0.1
    }).addTo(map);

    // Farmer pins
    farmers.forEach(f => {
        const dist = calcDist(customerLoc.lat, customerLoc.lon, f.lat, f.lon);
        const marker = L.marker([f.lat, f.lon]).addTo(map);
        marker.bindPopup(`<b>${f.crop}</b> by ${f.name}<br/>💰 ₹${f.price}/kg<br/>📞 ${f.contact}<br/>📍 ${dist} km away`);
        if (dist > r) { map.removeLayer(marker); } // hide if out of radius
    });
}

function updateRadius() {
    document.getElementById("radiusLabel").textContent = document.getElementById("radiusRange").value + " km";
    if (map) initMap();
}

// ========== SHOP ==========
const shopItems = [
    { name: "Urea Fertilizer", cat: "Fertilizer", price: 600 },
    { name: "Neem Pesticide", cat: "Pesticide", price: 300 },
    { name: "Organic Compost", cat: "Fertilizer", price: 450 },
    { name: "Hybrid Tomato Seeds", cat: "Seeds", price: 120 },
    { name: "Hand Sprayer", cat: "Tools", price: 1500 }
];
function renderShop() {
    const list = document.getElementById("shopList");
    const search = document.getElementById("shopSearch").value.toLowerCase();
    const cat = document.getElementById("shopCat").value;
    list.innerHTML = "";
    shopItems.filter(i => (cat === "All" || i.cat === cat) && i.name.toLowerCase().includes(search)).forEach(i => {
        const div = document.createElement("div");
        div.className = "card";
        div.innerHTML = `<h3>${i.name}</h3><p>${i.cat}</p><p>💰 ₹${i.price}</p>
    <button class="primary" onclick="buyItem('${i.name}',${i.price})">Buy</button>`;
        list.appendChild(div);
    });
}
function buyItem(name, price) { alert(`🛒 Confirmed purchase: ${name} for ₹${price}`); }

// ========== FORUM ==========
let forumQ = [
    { q: "How to control pests in wheat?", replies: ["Use neem-based spray", "Try pheromone traps"] },
    { q: "Best fertilizer for rice?", replies: ["Urea with zinc supplement"] }
];
function renderForum() {
    const list = document.getElementById("forumList");
    list.innerHTML = "";
    forumQ.forEach((f, i) => {
        const div = document.createElement("div");
        div.className = "card";
        div.innerHTML = `<h3>${f.q}</h3>
      ${f.replies.map(r => `<p class='answer'>${r}</p>`).join("")}
      <div class="row">
        <input id="reply${i}" placeholder="Reply…"/>
        <button class="primary" onclick="addReply(${i})">Reply</button>
      </div>`;
        list.appendChild(div);
    });
}
function ask(e) {
    e.preventDefault();
    const q = document.getElementById("askInput").value.trim();
    if (q) { forumQ.push({ q, replies: [] }); document.getElementById("askInput").value = ""; renderForum(); }
}
function addReply(i) {
    const inp = document.getElementById("reply" + i);
    if (inp.value.trim()) { forumQ[i].replies.push(inp.value.trim()); inp.value = ""; renderForum(); }
}

// ========== KNOWLEDGE HUB ==========
const knowledge = [
    { title: "Govt Scheme – PM-KISAN", link: "https://pmkisan.gov.in/", desc: "Financial support of ₹6000/year for farmers." },
    { title: "Fertilizer Use Guide", link: "https://icar.org.in", desc: "ICAR guide to balanced fertilizer application." },
    { title: "YouTube – Organic Farming", link: "https://www.youtube.com/results?search_query=organic+farming", desc: "Step by step videos on organic methods." },
    { title: "Water Saving Techniques", link: "https://www.fao.org/3/i1684e/i1684e.pdf", desc: "Use drip irrigation & mulching for 50% water savings." }
];
function renderKnowledge() {
    const list = document.getElementById("knowledgeList");
    list.innerHTML = "";
    knowledge.forEach(k => {
        const div = document.createElement("div");
        div.className = "card";
        div.innerHTML = `<h3>${k.title}</h3><p>${k.desc}</p>
    <a href="${k.link}" target="_blank"><button class="primary">Read More</button></a>`;
        list.appendChild(div);
    });
    // Example historical + real-time data
    const priceData = {
        Wheat: [2000, 2100, 2200, 2150, 2250], // prices over years
        Rice: [3000, 3050, 3100, 3200, 3150],
        Tomato: [1500, 1700, 1800, 1800, 1900],
        Onion: [2200, 2300, 2500, 2400, 2450]
    };

    const years = ["2019", "2020", "2021", "2022", "2023"];

    const ctx = document.getElementById('marketChart').getContext('2d');
    const marketChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: Object.keys(priceData).map((crop, i) => ({
                label: crop,
                data: priceData[crop],
                borderColor: ['#16a34a', '#22c55e', '#f59e0b', '#ef4444'][i],
                backgroundColor: 'transparent',
                tension: 0.3,
                fill: false
            }))
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top' },
                title: { display: true, text: 'Crop Price Trends (₹ per quintal)' }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    title: { display: true, text: 'Price (₹)' }
                },
                x: {
                    title: { display: true, text: 'Year' }
                }
            }
        }
    });

}

// INIT
renderCrops();
renderShop();
renderForum();
renderKnowledge();
