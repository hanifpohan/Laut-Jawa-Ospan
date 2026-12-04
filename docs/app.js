// Dashboard Kelompok 18 · semua angka dibaca dari data/*.json (dibuat 03_dashboard/build_dashboard_data.py)
const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const fmt = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)) ? "–" :
  Number(x).toLocaleString("id-ID", {minimumFractionDigits: d, maximumFractionDigits: d});
const get = p => fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
const PLOT = {displaylogo: false, responsive: true};
const LAY = (extra = {}) => Object.assign({margin: {l: 55, r: 15, t: 10, b: 40}, font: {size: 12},
  legend: {orientation: "h", y: -0.2}, paper_bgcolor: "#fff", plot_bgcolor: "#fff"}, extra);

Promise.all(["data/ringkasan.json","data/seri.json","data/peta_layer.json","data/garis.json","data/stasiun.json",
  "data/konstanta.json","data/prediksi_proposal.json","data/datasets.json"].map(get))
.then(([R, S, L, G, ST, C, P, D]) => {
  panelRingkasan(R, S);
  panelPeta(L, G, ST, C);
  panelStasiun(ST);
  panelPrediksi(P, R, S);
  panelKlaim(R, S);
  panelKalkulator(C, R, S);
  panelData(D);
}).catch(e => { document.getElementById("ringkasan").textContent = "Gagal memuat data: " + e.message; });

// ---------------------------------------------------------------- 1
function panelRingkasan(R, S) {
  const kar = S.wilayah_sss_phiS;
  document.getElementById("ringkasan").innerHTML = `
  <p><b>Jawaban singkat: klaim "Laut Jawa selalu teraduk penuh" hanya benar sebagian.</b>
  Perairan dangkal dekat pantai (kurang dari 20 m) hampir selalu teraduk. Bagian tengah dan timur yang lebih dalam
  berlapis hampir sepanjang tahun, paling kuat pada masa peralihan monsun.</p>
  <p><b>Kapan paling buruk?</b> Lapisan paling kuat pada <b>${R.phi_maks_bulan}</b> dan <b>${R.phi_maks2_bulan}</b>.
  Pada bulan-bulan itu angin melemah dan matahari memanaskan permukaan, sehingga air permukaan yang hangat dan tawar
  "mengapung" di atas air dasar. Bagian laut yang berlapis mencapai ${R.frac_berlapis_maks}% luas paparan, dan
  terendah ${R.frac_berlapis_min}% saat angin monsun timur paling kencang.</p>
  <p><b>Di mana?</b> Paling kuat di perairan berkedalaman lebih dari 40 m di bagian tengah–timur Laut Jawa.
  Pada April, lapisan di bagian timur sekitar ${fmt(R.phi_timur_apr / R.phi_barat_apr, 0)} kali lebih kuat daripada di barat.</p>
  <p><b>Kenapa ikan dasar bisa hilang?</b> Saat kolom air berlapis, air dekat dasar terputus dari permukaan sehingga
  pasokan oksigen ke dasar berkurang. Ikan demersal cenderung menghindari air dasar yang miskin oksigen.</p>
  <p><b>Penyebab fisisnya:</b> angin monsun adalah pengaduk utama, bukan pasang surut. Arus pasut di sebagian besar
  Laut Jawa lemah (median ${fmt(R.ueff_median, 2)} m/s) dan hanya mengaduk sekitar ${R.persen_teraduk_pasut}% luas,
  terutama di selat dan pantai dangkal. Sekitar separuh kekuatan lapisan berasal dari air bersalinitas rendah, sebagian
  dibawa dari Laut Cina Selatan lewat Selat Karimata (${fmt(R.karimata_Qv, 2)} Sv rata-rata ke Laut Jawa).</p>
  <p><b>Saran:</b> pantau oksigen dekat dasar di perairan tengah–timur pada Maret–Mei dan Oktober–November.</p>`;
}

// ---------------------------------------------------------------- 2
function panelPeta(L, G, ST, C) {
  const map = window.L.map("map", {zoomSnap: 0.25}).setView([-5, 110.5], 6.75);
  const Lf = window.L;
  Lf.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    {attribution: "© OpenStreetMap, © CARTO", maxZoom: 12}).addTo(map);
  // grid lintang-bujur
  const grid = Lf.layerGroup().addTo(map);
  for (let lo = 105; lo <= 116; lo++) {
    Lf.polyline([[-8, lo], [-2, lo]], {color: "#888", weight: 0.5, opacity: 0.6}).addTo(grid);
    Lf.marker([-2.05, lo], {icon: Lf.divIcon({className: "graticule-label", html: `${lo}°BT`})}).addTo(grid);
  }
  for (let la = -8; la <= -2; la++) {
    Lf.polyline([[la, 105], [la, 116]], {color: "#888", weight: 0.5, opacity: 0.6}).addTo(grid);
    Lf.marker([la, 105.05], {icon: Lf.divIcon({className: "graticule-label", html: `${-la}°LS`})}).addTo(grid);
  }
  Lf.rectangle([[-7, 106], [-3, 115]], {color: "#222", weight: 1.5, dashArray: "6 4", fill: false}).addTo(map);
  let overlay = null;
  const front = Lf.geoJSON(G.front_hu3, {style: {color: "#000", weight: 1.6}});
  const cot = {m2: Lf.geoJSON(G.cotidal_m2, {style: {color: "#c62828", weight: 1},
                 onEachFeature: (f, l) => l.bindTooltip(`M2 fase ${f.properties.fase}°`)}),
               k1: Lf.geoJSON(G.cotidal_k1, {style: {color: "#c62828", weight: 1},
                 onEachFeature: (f, l) => l.bindTooltip(`K1 fase ${f.properties.fase}°`)})};
  const amf = Lf.geoJSON(G.amfidromik, {pointToLayer: (f, ll) => Lf.circleMarker(ll, {radius: 6, color: "#c62828", fillOpacity: 1})
    .bindTooltip(`${f.properties.nama}: ${fmt(f.properties.amp_m, 3)} m`)});
  ST.forEach(s => Lf.circleMarker([s.lat, s.lon], {radius: 7, color: "#fff", weight: 2, fillColor: "#d32f2f", fillOpacity: 1})
    .bindPopup(`<b>${s.nama}</b><br>${s.lat.toFixed(3)}° LS, ${s.lon.toFixed(3)}° BT<br>Sensor: ${s.sensor} · data valid ${s.jam_valid_pct}%<br>Formzahl ${fmt(s.formzahl, 2)} (${s.tipe})`)
    .addTo(map));
  document.getElementById("kritisLbl").textContent = fmt(C.LOG_HU3_KRITIS, 1);
  const sel = document.getElementById("layerSel"), bln = document.getElementById("bulanSel"),
        chk = document.getElementById("frontChk");
  function draw() {
    const k = sel.value, lay = L[k], m = +bln.value;
    document.getElementById("bulanLbl").textContent = BULAN[m - 1];
    document.getElementById("bulanWrap").style.display = lay.bulan ? "" : "none";
    const src = lay.bulan ? lay.bulan[m - 1] : lay.statis;
    if (overlay) map.removeLayer(overlay);
    overlay = Lf.imageOverlay(src.file, src.bounds, {opacity: 0.85}).addTo(map);
    [cot.m2, cot.k1, amf, front].forEach(x => map.removeLayer(x));
    if (k === "m2_amp") { cot.m2.addTo(map); amf.addTo(map); }
    if (k === "k1_amp") { cot.k1.addTo(map); amf.addTo(map); }
    if (chk.checked) front.addTo(map);
    document.getElementById("layerJudul").textContent = lay.judul + (lay.bulan ? ` · ${BULAN[m - 1]}` : "");
    document.getElementById("legendImg").src = lay.legend;
    document.getElementById("layerSatuan").textContent = lay.satuan;
  }
  [sel, bln, chk].forEach(e => e.addEventListener("input", draw));
  map.on("mousemove", e => document.getElementById("coordLbl").textContent =
    `${fmt(-e.latlng.lat, 2)}° LS, ${fmt(e.latlng.lng, 2)}° BT`);
  draw();
}

// ---------------------------------------------------------------- 3
function panelStasiun(ST) {
  const sel = document.getElementById("stasiunSel");
  ST.forEach((s, i) => sel.add(new Option(s.nama, i)));
  const KONST = {O1: 0.9295, K1: 1.0027, M2: 1.9323, S2: 2.0};
  function draw() {
    const s = ST[+sel.value];
    document.getElementById("stasiunInfo").textContent =
      `Sensor ${s.sensor} · jam valid ${s.jam_valid_pct}% · Formzahl ${fmt(s.formzahl, 2)} (${s.tipe}) · sumber: IOC/VLIZ, stasiun BIG–GFZ`;
    Plotly.react("tsPlot", [
      {x: s.waktu, y: s.obs, name: "Pengamatan (rata-rata per jam, setelah buang spike)", line: {width: 1, color: "#1f77b4"}},
      {x: s.waktu, y: s.pred, name: "Prediksi harmonik (UTide)", line: {width: 1, color: "#ff7f0e"}, visible: "legendonly"},
      {x: s.waktu, y: s.resid, name: "Residu (pengamatan − harmonik)", line: {width: 0.8, color: "#999"}},
      {x: s.waktu, y: s.resid_lowpass, name: "Residu terfilter 25 jam", line: {width: 2, color: "#d62728"}}
    ], LAY({yaxis: {title: "Muka laut relatif (m)"}, xaxis: {rangeslider: {visible: true}, title: "Waktu (UTC), 2024"}}), PLOT);
    Plotly.react("spekPlot", [{x: s.spektrum.cpd, y: s.spektrum.psd, line: {color: "#1f77b4"}, name: "PSD"}],
      LAY({xaxis: {type: "log", title: "Frekuensi (siklus per hari)"}, yaxis: {type: "log", title: "PSD (m²/cpd)"},
           showlegend: false, shapes: Object.values(KONST).map(f => ({type: "line", x0: f, x1: f, yref: "paper", y0: 0, y1: 1, line: {dash: "dot", width: 1, color: "#999"}})),
           annotations: Object.entries(KONST).map(([n, f], i) => ({x: Math.log10(f), y: 1 - 0.07 * i, yref: "paper", text: n, showarrow: false, font: {size: 10}}))}), PLOT);
    const v = Object.fromEntries(s.validasi.map(r => [r.konstituen, r]));
    let h = `<table><tr><th>Konst.</th><th>Amp. stasiun (m)</th><th>Fase stasiun (°)</th><th>Amp. TPXO (m)</th><th>Selisih fase (°)</th><th>Selisih vektor (m)</th></tr>`;
    s.harmonik.filter(r => ["M2","S2","K1","O1","N2","K2","P1","Q1"].includes(r.konstituen)).forEach(r => {
      const x = v[r.konstituen];
      h += `<tr><td>${r.konstituen}</td><td class="num">${fmt(r.amplitudo_m, 3)} ± ${fmt(r.amp_ci95, 3)}</td><td class="num">${fmt(r.fase_deg_utc, 0)}</td>
        <td class="num">${x ? fmt(x.amp_tpxo_m, 3) : ""}</td><td class="num">${x ? fmt(x.selisih_fase_deg, 0) : ""}</td><td class="num">${x ? fmt(x.selisih_vektor_m, 3) : ""}</td></tr>`;
    });
    document.getElementById("harmTabel").innerHTML = h + `</table><p class="note">Fase Greenwich (UTC). TPXO diambil di titik laut terdekat (${fmt(s.validasi[0].jarak_km, 1)} km).</p>`;
  }
  sel.addEventListener("input", draw); draw();
}

// ---------------------------------------------------------------- 4
function panelPrediksi(P, R, S) {
  const kar = S.wilayah_sss_phiS, ek = S.ekman;
  const imax = a => a.indexOf(Math.max(...a.filter(x => x !== null)));
  const zos = ek.zos_glorys_koli_cm.map((_, i) => (ek.zos_glorys_koli_cm[i] + ek.zos_glorys_sema_cm[i] + ek.zos_glorys_sura_cm[i]) / 3);
  const H = {
    bulan_berlapis: `Puncak φ: ${R.phi_maks_bulan} (${fmt(R.phi_maks)} J/m³) dan ${R.phi_maks2_bulan} (${fmt(R.phi_maks2)}). Pemanasan > pengadukan pada ${R.bulan_panas_menang.join(", ")}.`,
    laju_phi: `Kenaikan φ GLORYS paling cepat hanya +${fmt(R.dphi_glorys_maks)} J/m³/bulan; budget 1-D dengan arus TPXO memberi +${fmt(R.dphi_pred_maks)}.`,
    phi_monsun: `φ rata-rata tidak pernah nol (minimum ${fmt(R.phi_min)} J/m³ di ${R.phi_min_bulan}). Agustus: perairan 60–100 m ${fmt(R.phi_dalam_agu)} J/m³, perairan < 20 m ${fmt(R.phi_dangkal_agu)}.`,
    pasut_vs_angin: `Pasut ${fmt(R.pasut_rata)}×10⁻⁶ W/m³ vs angin ${fmt(R.angin_min)}–${fmt(R.angin_maks)}×10⁻⁶. Angin tetap menang, tetapi saat peralihan pasut mencapai ${R.rasio_pasut_angin_peralihan}% angin (bukan dua orde lebih kecil).`,
    ueff: `U_eff median ${fmt(R.ueff_median, 2)} m/s dari TPXO10-atlas-v2 (M2+S2+K1+O1), sekitar ${fmt(R.ueff_median / 0.1, 1)} kali prediksi.`,
    teraduk_pasut: `${R.persen_teraduk_pasut}% luas teraduk pasut (${R.persen_teraduk_25}–${R.persen_teraduk_30}% untuk batas 2,5–3,0), di selat dan pantai dangkal.`,
    phi_wilayah: `April: barat ${fmt(R.phi_barat_apr)}, timur ${fmt(R.phi_timur_apr)} J/m³; perairan 60–100 m ${fmt(R.phi_dalam_apr)} vs < 20 m ${fmt(R.phi_dangkal_apr)} J/m³.`,
    karimata: `φ_S barat tertinggi ${fmt(Math.max(...kar.barat.phi_S))} J/m³ (${BULAN[imax(kar.barat.phi_S)]}), sesuai prediksi. Tetapi φ_S terbesar di timur: ${fmt(Math.max(...kar.timur.phi_S))} J/m³ (${BULAN[imax(kar.timur.phi_S)]}). Transpor Karimata GLORYS ${fmt(R.karimata_Qv, 2)} Sv (terukur Xu dkk. 2021: −0,78 ± 0,12 Sv).`,
    formzahl: `${R.persen_diurnal}% luas Formzahl > 1,5. Amfidromik M2 di ${fmt(-R.amf_m2_lat, 2)}° LS, ${fmt(R.amf_m2_lon, 2)}° BT.`,
    ekman: `Transpor maks ${fmt(Math.max(...ek.M_ke_selatan_m2s), 2)} m²/s ke selatan (${BULAN[imax(ek.M_ke_selatan_m2s)]}; dari angin bulanan sehingga lebih kecil). Muka laut GLORYS dekat stasiun tertinggi pada ${BULAN[imax(zos)]}.`
  };
  let h = `<table><tr><th>Hipotesis</th><th>Prediksi (proposal)</th><th>Hasil dari data</th><th>Status</th></tr>`;
  P.butir.forEach(b => {
    const cls = b.status.startsWith("tidak") ? "tidak" : b.status;
    h += `<tr><td>${b.hipotesis}</td><td>${b.prediksi}</td><td>${H[b.hasil] || "–"}</td><td><span class="tag ${cls}">${b.status}</span></td></tr>`;
  });
  document.getElementById("prediksiTabel").innerHTML = h + "</table>";
}

// ---------------------------------------------------------------- 5
function panelKlaim(R, S) {
  document.getElementById("putusan").innerHTML = `<b>Putusan: BENAR SEBAGIAN.</b> Laut Jawa teraduk penuh hanya di perairan dangkal
    (&lt; 20 m: φ ≈ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Perairan 60–100 m berlapis sepanjang tahun
    (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), paling kuat pada ${R.phi_maks_bulan} dan ${R.phi_maks2_bulan}.`;
  const x = S.bulan;
  Plotly.newPlot("bukti1", Object.entries(S.phi_kedalaman).map(([k, y]) => ({x, y, name: k, mode: "lines+markers"})),
    LAY({yaxis: {title: "φ (J/m³)"}}), PLOT);
  const b = S.budget.domain;
  Plotly.newPlot("bukti2", [
    {x, y: b.pemanasan, name: "Pemanasan (+)", type: "bar", marker: {color: "#e6550d"}},
    {x, y: b.angin.map(v => -v), name: "Angin (−)", type: "bar", marker: {color: "#3182bd"}},
    {x, y: b.pasut.map(v => -v), name: "Pasut (−)", type: "bar", marker: {color: "#31a354"}}],
    LAY({barmode: "relative", yaxis: {title: "10⁻⁶ W/m³"}}), PLOT);
  Plotly.newPlot("bukti3", [
    {x, y: S.phi_clim.phi_T, name: "kontribusi suhu", type: "bar", marker: {color: "#fdae6b"}},
    {x, y: S.phi_clim.phi_S, name: "kontribusi salinitas", type: "bar", marker: {color: "#6baed6"}}],
    LAY({barmode: "stack", yaxis: {title: "φ rata-rata domain (J/m³)"}}), PLOT);
  const sf = S.sst_front, avg = a => a.reduce((p, c) => p + c, 0) / a.length;
  document.getElementById("gagal").innerHTML = `<b>Di mana teori sederhana gagal (B4-d).</b>
    (1) Budget 1-D memprediksi φ naik hingga +${fmt(R.dphi_pred_maks)} J/m³/bulan saat peralihan dan turun ke nol saat monsun,
    tetapi GLORYS hanya berubah paling cepat +${fmt(R.dphi_glorys_maks)} J/m³/bulan dan tidak pernah nol: lapisan dijaga air tawar dan adveksi,
    yang tidak ada di teori 1-D. (2) Front h/U³ hampir tidak terlihat di SST: gradien rata-rata di pita front ${fmt(avg(sf.grad_pita_front), 2)} °C/100 km,
    sisi teraduk ${fmt(avg(sf.grad_sisi_teraduk), 2)}, sisi berlapis ${fmt(avg(sf.grad_sisi_berlapis), 2)}. Kriteria Simpson–Hunter dikembangkan untuk laut
    lintang tengah dengan stratifikasi suhu; di Laut Jawa stratifikasi banyak dikendalikan salinitas. (3) GLORYS12 tidak memuat forcing pasut.`;
}

// ---------------------------------------------------------------- 6
function panelKalkulator(C, R, S) {
  const id = k => document.getElementById(k), b = S.budget.domain;
  const set = (Q, W, U, h, dS, h1) => { id("cQ").value = Q; id("cW").value = W; id("cU").value = U; id("ch").value = h; id("cdS").value = dS; id("ch1").value = h1; calc(); };
  const pre = [
    [`Rata-rata ${BULAN[3]} (peralihan)`, 3], [`Rata-rata ${BULAN[7]} (monsun timur)`, 7], [`Rata-rata ${BULAN[0]} (monsun barat)`, 0]];
  pre.forEach(([t, i]) => { const btn = document.createElement("button"); btn.textContent = t;
    btn.onclick = () => set(Math.round(b.Q[i]), +b.W[i].toFixed(1), +b.U_eff[i].toFixed(2), Math.round(b.h[i]), 0, 10);
    id("presets").appendChild(btn); });
  function calc() {
    const Q = +id("cQ").value, W = +id("cW").value, U = +id("cU").value, h = +id("ch").value, dS = +id("cdS").value, h1 = +id("ch1").value;
    const heat = C.ALPHA * C.G * Q / (2 * C.CP);
    const wind = C.DELTA_WIND * C.KS_WIND * C.RHO_A * (6 / Math.PI) * W ** 3 / h;
    const tide = C.EPS_TIDE * C.K_BED * C.RHO0 * (4 / (3 * Math.PI)) * U ** 3 / h;
    const net = heat - wind - tide, bulan = net * 30.44 * 86400;
    const phiFW = h1 > 0 && h1 < h ? C.G * C.RHO0 * C.BETA_S * dS * h1 * (h - h1) / (2 * h) : 0;
    const lhu3 = Math.log10(h / U ** 3);
    const v = bulan > 0 ? "Kolom cenderung <b>berlapis</b> (pemanasan menang)" : "Kolom cenderung <b>teraduk</b> (pengadukan menang)";
    id("calcOut").innerHTML = `<table>
      <tr><td>Suku pemanasan αgQ/(2c<sub>p</sub>)</td><td class="num">${fmt(heat * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
      <tr><td>Suku angin δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h</td><td class="num">−${fmt(wind * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
      <tr><td>Suku pasut εkρ(4/3π)Û³/h</td><td class="num">−${fmt(tide * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
      <tr><td>Perubahan φ per bulan</td><td class="num big">${bulan >= 0 ? "+" : ""}${fmt(bulan, 1)} J/m³</td></tr>
      <tr><td>φ dari lapisan tawar (g Δρ h₁h₂ / 2h)</td><td class="num">${fmt(phiFW, 1)} J/m³</td></tr>
      <tr><td>log₁₀(h/Û³)</td><td class="num">${fmt(lhu3, 2)} → ${lhu3 < C.LOG_HU3_KRITIS ? "teraduk pasut" : "tidak teraduk pasut"}</td></tr>
    </table><p>${v}. Δφ negatif berarti kapasitas pengadukan melebihi yang dibutuhkan; φ tidak bisa di bawah nol.</p>`;
  }
  ["cQ","cW","cU","ch","cdS","ch1"].forEach(k => id(k).addEventListener("input", calc));
  set(Math.round(b.Q[3]), +b.W[3].toFixed(1), +b.U_eff[3].toFixed(2), Math.round(b.h[3]), 1, 10);
}

// ---------------------------------------------------------------- 8
function panelData(D) {
  let h = `<table><tr><th>Kode</th><th>Produk & ID</th><th>Versi / resolusi</th><th>Domain</th><th>Periode</th><th>Unduh</th></tr>`;
  D.forEach(d => h += `<tr><td>${d.kode}</td><td>${d.produk}</td><td>${d.versi}</td><td>${d.domain}</td><td>${d.periode}</td><td>${d.unduh}</td></tr>`);
  document.getElementById("datasetTabel").innerHTML = h + "</table>";
}
