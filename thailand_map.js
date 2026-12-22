// Geographically accurate Thailand SVG Map (Mainland + Phuket + Samui) & 77 Provincial Coordinates
// Projection: Equirectangular with cos(13 deg) longitude scaling -> viewBox 0 0 320 540

const TH_BOUNDS = {
  minLng: 97.15,
  maxLng: 105.85,
  minLat: 5.45,
  maxLat: 20.65,
  width: 320,
  height: 540,
  padX: 16,
  padY: 16,
};

function projectGeo(lng, lat) {
  const usableW = TH_BOUNDS.width - TH_BOUNDS.padX * 2;
  const usableH = TH_BOUNDS.height - TH_BOUNDS.padY * 2;
  const x = TH_BOUNDS.padX + ((lng - TH_BOUNDS.minLng) / (TH_BOUNDS.maxLng - TH_BOUNDS.minLng)) * usableW;
  const y = TH_BOUNDS.padY + ((TH_BOUNDS.maxLat - lat) / (TH_BOUNDS.maxLat - TH_BOUNDS.minLat)) * usableH;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

// High-detail real-world [lng, lat] border & coastline of Thailand (clockwise from Mae Sai)
const THAILAND_MAINLAND_GEO = [
  // Far North (Chiang Rai -> Phayao -> Nan -> Uttaradit)
  [99.88, 20.46], [100.09, 20.35], [100.44, 20.22], [100.52, 19.80],
  [100.62, 19.62], [101.20, 19.55], [101.35, 19.15], [101.18, 18.65],
  [101.02, 18.20], [101.08, 17.65],
  // Upper Isan / Mekong River (Loei -> Nong Khai -> Bueng Kan -> Nakhon Phanom -> Mukdahan -> Ubon)
  [101.38, 17.55], [101.68, 17.85], [102.15, 18.22], [102.65, 17.92],
  [103.22, 18.25], [103.82, 18.42], [104.22, 18.18], [104.78, 17.42],
  [104.76, 16.65], [104.98, 16.08], [105.52, 15.62], [105.63, 15.12],
  [105.45, 14.34],
  // Lower Isan / Cambodian Border (Ubon -> Sisaket -> Surin -> Buriram -> Sa Kaeo -> Chanthaburi -> Trat)
  [104.92, 14.36], [104.22, 14.42], [103.52, 14.36], [102.85, 14.12],
  [102.58, 13.72], [102.38, 13.22], [102.72, 12.65], [102.91, 11.65],
  // Eastern Gulf Coast (Trat -> Chanthaburi -> Rayong -> Chonburi -> Bangkok Bight)
  [102.72, 11.88], [102.42, 12.18], [101.95, 12.48], [101.38, 12.62],
  [100.90, 12.66], [100.88, 13.15], [100.96, 13.46], [100.60, 13.52],
  [100.28, 13.50], [100.02, 13.28],
  // Upper Southern Peninsula East Coast (Phetchaburi -> Prachuap -> Chumphon -> Surat -> Nakhon Si -> Songkhla -> Narathiwat)
  [100.06, 12.82], [99.98, 12.25], [99.78, 11.78], [99.48, 11.12],
  [99.28, 10.55], [99.18, 9.95], [99.25, 9.25], [99.62, 9.28],
  [99.92, 9.15], [100.12, 8.55], [100.28, 7.95], [100.46, 7.35],
  [100.62, 7.12], [101.28, 6.88], [101.68, 6.68], [102.08, 6.24],
  // Malaysian Border (Narathiwat -> Yala -> Songkhla -> Satun)
  [101.90, 5.78], [101.45, 5.75], [101.15, 5.61], [100.96, 6.08],
  [100.65, 6.45], [100.25, 6.52], [100.08, 6.42],
  // Andaman Sea Coast (Satun -> Trang -> Krabi -> Phang Nga -> Ranong)
  [99.88, 6.85], [99.55, 7.25], [99.30, 7.65], [98.90, 8.02],
  [98.58, 8.22], [98.26, 8.20], [98.24, 8.85], [98.42, 9.45],
  [98.60, 9.98], [98.78, 10.45],
  // Western Myanmar Border (Chumphon -> Prachuap -> Phetchaburi -> Ratchaburi -> Kanchanaburi -> Tak -> Mae Hong Son -> Chiang Mai -> Chiang Rai)
  [98.98, 10.95], [99.32, 11.75], [99.22, 12.55], [99.18, 13.35],
  [98.65, 14.25], [98.24, 15.18], [98.72, 15.95], [98.52, 16.65],
  [98.12, 17.55], [97.72, 18.08], [97.45, 18.68], [97.78, 19.35],
  [98.18, 19.72], [98.78, 19.82], [99.22, 20.12], [99.88, 20.46]
];

const PHUKET_ISLAND_GEO = [
  [98.30, 8.15], [98.42, 8.10], [98.41, 7.82], [98.31, 7.77], [98.27, 7.98], [98.30, 8.15]
];

const SAMUI_ISLAND_GEO = [
  [99.95, 9.57], [100.08, 9.55], [100.06, 9.43], [99.94, 9.46], [99.95, 9.57]
];

// Real-world [lat, lng] for all 77 Thai provinces (matched by province_id from /api/meta)
const PROVINCE_GEO = {
  // ภาคเหนือ
  "chiang-rai": [19.9105, 99.8406],
  "mae-hong-son": [19.3020, 97.9654],
  "chiang-mai": [18.7883, 98.9853],
  "phayao": [19.1665, 99.9019],
  "nan": [18.7756, 100.7730],
  "lamphun": [18.5745, 99.0087],
  "lampang": [18.2888, 99.4909],
  "phrae": [18.1446, 100.1403],
  "uttaradit": [17.6201, 100.0993],
  "tak": [16.8840, 99.1258],
  "sukhothai": [17.0056, 99.8264],
  "phitsanulok": [16.8211, 100.2659],
  "kamphaeng-phet": [16.4828, 99.5227],
  "phichit": [16.4429, 100.3488],
  "phetchabun": [16.4190, 101.1560],
  "nakhon-sawan": [15.7047, 100.1372],
  "uthai-thani": [15.3835, 100.0246],

  // ภาคตะวันออกเฉียงเหนือ
  "loei": [17.4860, 101.7223],
  "nong-khai": [17.8783, 102.7420],
  "bueng-kan": [18.3609, 103.6464],
  "nong-bua-lamphu": [17.2218, 102.4260],
  "udon-thani": [17.4138, 102.7872],
  "sakon-nakhon": [17.1546, 104.1348],
  "nakhon-phanom": [17.3920, 104.7696],
  "chaiyaphum": [15.8068, 102.0315],
  "khon-kaen": [16.4322, 102.8236],
  "kalasin": [16.4314, 103.5059],
  "mukdahan": [16.5425, 104.7209],
  "maha-sarakham": [16.1851, 103.3026],
  "roi-et": [16.0538, 103.6520],
  "yasothon": [15.7926, 104.1453],
  "amnat-charoen": [15.8657, 104.6258],
  "nakhon-ratchasima": [14.9799, 102.0978],
  "buriram": [14.9930, 103.1029],
  "surin": [14.8829, 103.4937],
  "sisaket": [15.1186, 104.3220],
  "ubon-ratchathani": [15.2287, 104.8564],

  // ภาคกลาง & ตะวันตก
  "chai-nat": [15.1852, 100.1251],
  "lopburi": [14.7995, 100.6534],
  "sing-buri": [14.8936, 100.3967],
  "ang-thong": [14.5896, 100.4551],
  "saraburi": [14.5289, 100.9101],
  "ayutthaya": [14.3532, 100.5689],
  "suphan-buri": [14.4745, 100.1177],
  "kanchanaburi": [14.0228, 99.5328],
  "nakhon-pathom": [13.8199, 100.0622],
  "nonthaburi": [13.8621, 100.5144],
  "pathum-thani": [14.0208, 100.5250],
  "bangkok": [13.7563, 100.5018],
  "samut-prakan": [13.5991, 100.5998],
  "samut-sakhon": [13.5475, 100.2744],
  "samut-songkhram": [13.4098, 100.0023],
  "ratchaburi": [13.5283, 99.8134],
  "phetchaburi": [13.1119, 99.9398],
  "prachuap-khiri-khan": [11.8124, 99.7973],

  // ภาคตะวันออก
  "nakhon-nayok": [14.2069, 101.2131],
  "prachinburi": [14.0509, 101.3727],
  "sa-kaeo": [13.8240, 102.0646],
  "chachoengsao": [13.6904, 101.0780],
  "chonburi": [13.3611, 100.9847],
  "rayong": [12.6833, 101.2374],
  "chanthaburi": [12.6113, 102.1039],
  "trat": [12.2428, 102.5175],

  // ภาคใต้
  "chumphon": [10.4930, 99.1800],
  "ranong": [9.9529, 98.6085],
  "surat-thani": [9.1382, 99.3217],
  "phang-nga": [8.4501, 98.5255],
  "phuket": [7.8804, 98.3923],
  "krabi": [8.0863, 98.9063],
  "nakhon-si-thammarat": [8.4304, 99.9631],
  "trang": [7.5563, 99.6114],
  "phatthalung": [7.6167, 100.0740],
  "satun": [6.6238, 100.0674],
  "songkhla": [7.1898, 100.5954],
  "pattani": [6.8695, 101.2505],
  "yala": [6.5411, 101.2804],
  "narathiwat": [6.4255, 101.8253],
};

function geoPolyToSvgPath(coords) {
  return coords.map((pt, idx) => {
    const [x, y] = projectGeo(pt[0], pt[1]);
    return `${idx === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ") + " Z";
}

function renderRealisticThailandMap(svgEl, tooltipEl, provinces, selectedProvinceId, onSelect) {
  svgEl.setAttribute("viewBox", `0 0 ${TH_BOUNDS.width} ${TH_BOUNDS.height}`);

  const mainlandPath = geoPolyToSvgPath(THAILAND_MAINLAND_GEO);
  const phuketPath = geoPolyToSvgPath(PHUKET_ISLAND_GEO);
  const samuiPath = geoPolyToSvgPath(SAMUI_ISLAND_GEO);

  // Subtle decorative graticule & sea labels
  const [gulfX, gulfY] = projectGeo(101.4, 10.6);
  const [andaX, andaY] = projectGeo(97.55, 8.4);

  // Region reference labels (very subtle)
  const regionLabels = [
    { text: "ภาคเหนือ", lng: 99.4, lat: 18.9 },
    { text: "ภาคอีสาน", lng: 103.5, lat: 16.5 },
    { text: "ภาคกลาง", lng: 100.4, lat: 14.6 },
    { text: "ตะวันออก", lng: 101.9, lat: 13.1 },
    { text: "ภาคใต้", lng: 99.7, lat: 8.6 },
  ].map(r => {
    const [rx, ry] = projectGeo(r.lng, r.lat);
    return `<text x="${rx}" y="${ry}" text-anchor="middle" font-size="9" font-weight="600" fill="#9BB5D9" pointer-events="none">${r.text}</text>`;
  }).join("");

  // Province markers sorted so pilot & selected render on top
  const sortedProvs = [...provinces].sort((a, b) => {
    const score = p => (p.id === selectedProvinceId ? 3 : (p.pilot ? 2 : 1));
    return score(a) - score(b);
  });

  let selectedCallout = "";
  let markersHtml = "";

  sortedProvs.forEach(p => {
    const coords = PROVINCE_GEO[p.id];
    if (!coords) return;
    const [cx, cy] = projectGeo(coords[1], coords[0]); // [lng, lat]
    const isSel = p.id === selectedProvinceId;
    const isPilot = Boolean(p.pilot);
    const r = isSel ? 6.8 : (isPilot ? 5.2 : 3.6);
    const cls = ["prov-dot", isPilot ? "pilot" : "", isSel ? "selected" : ""].filter(Boolean).join(" ");

    if (isSel) {
      markersHtml += `<circle class="prov-pulse" cx="${cx}" cy="${cy}" r="11.5"></circle>`;
      // Callout label pill positioned neatly without clipping
      const labelW = Math.max(66, p.name.length * 7.2 + 18);
      const lx = cx > 210 ? cx - labelW - 10 : cx + 10;
      const ly = Math.max(18, Math.min(TH_BOUNDS.height - 26, cy - 11));
      selectedCallout = `
        <g pointer-events="none">
          <rect x="${lx}" y="${ly}" width="${labelW}" height="22" rx="6" fill="#02449B" stroke="#FFFFFF" stroke-width="1.5" />
          <text x="${lx + labelW / 2}" y="${ly + 14.5}" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="700" font-family="Prompt, Sarabun, sans-serif">${p.name}</text>
        </g>
      `;
    }

    markersHtml += `<circle class="${cls}" data-id="${p.id}" cx="${cx}" cy="${cy}" r="${r}"></circle>`;
  });

  svgEl.innerHTML = `
    <defs>
      <linearGradient id="landGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="100%" stop-color="#F2F7FE" />
      </linearGradient>
    </defs>
    <path class="thailand-land" fill="url(#landGrad)" d="${mainlandPath}" />
    <path class="thailand-land" fill="url(#landGrad)" d="${phuketPath}" />
    <path class="thailand-land" fill="url(#landGrad)" d="${samuiPath}" />
    <text class="sea-label" x="${gulfX}" y="${gulfY}" text-anchor="middle">อ่าวไทย</text>
    <text class="sea-label" x="${andaX}" y="${andaY}" text-anchor="start">ทะเลอันดามัน</text>
    ${regionLabels}
    ${markersHtml}
    ${selectedCallout}
  `;

  svgEl.querySelectorAll(".prov-dot").forEach(dot => {
    const pid = dot.dataset.id;
    const prov = provinces.find(x => x.id === pid);
    if (!prov) return;
    dot.addEventListener("mouseenter", (e) => {
      tooltipEl.style.display = "block";
      tooltipEl.textContent = `จ.${prov.name} (${prov.region}) · ${prov.operator_count} ราย${prov.pilot ? " ⭐ นำร่อง" : ""}`;
      const rect = svgEl.parentElement.getBoundingClientRect();
      tooltipEl.style.left = `${Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left - 55))}px`;
      tooltipEl.style.top = `${Math.max(6, e.clientY - rect.top - 36)}px`;
    });
    dot.addEventListener("mouseleave", () => {
      tooltipEl.style.display = "none";
    });
    dot.addEventListener("click", () => onSelect(pid));
  });
}
