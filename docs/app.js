// Dashboard Kelompok 18. Semua angka dibaca dari data/*.json (dibuat 03_dashboard/build_dashboard_data.py)
const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const BULAN_PANJANG = {Jan: "Januari", Feb: "Februari", Mar: "Maret", Apr: "April", Mei: "Mei", Jun: "Juni", Jul: "Juli",
  Agu: "Agustus", Sep: "September", Okt: "Oktober", Nov: "November", Des: "Desember"};
const WARNA = {deep: "#1E4E66", mark: "#B0306A", shoal: "#6FA8B8", ochre: "#B07A1F", kelp: "#2F6B4F", grey: "#8A989F", ink: "#14212B"};
// skala YlGnBu, sama dengan peta φ di build_dashboard_data.py
const YLGNBU = ["#ffffd9","#edf8b1","#c7e9b4","#7fcdbb","#41b6c4","#1d91c0","#225ea8","#253494","#081d58"];
const fmt = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)) ? "–" :
  Number(x).toLocaleString("id-ID", {minimumFractionDigits: d, maximumFractionDigits: d});
const get = p => fetch(p, {cache: "no-cache"}).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
const PLOT = {displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d"]};
const GRID = "#dde4e6";
const LAY = (extra = {}) => Object.assign({
  margin: {l: 56, r: 12, t: 8, b: 44}, font: {family: "Atkinson Hyperlegible, sans-serif", size: 12, color: WARNA.ink},
  legend: {orientation: "h", y: -0.22}, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
  xaxis: {gridcolor: GRID}, yaxis: {gridcolor: GRID}}, extra);
const skala = (v, lo, hi) => YLGNBU[Math.round(Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * (YLGNBU.length - 1))];
const panjang = b => BULAN_PANJANG[b] || b;

Promise.all(["data/ringkasan.json","data/seri.json","data/peta_layer.json","data/garis.json","data/stasiun.json",
  "data/konstanta.json","data/prediksi_proposal.json","data/datasets.json"].map(get))
.then(([R, S, L, G, ST, C, P, D]) => {
  hero(R, S, L); ringkasan(R); peta(L, G, ST, C); stasiun(ST);
  prediksi(P, R, S); klaim(R, S); kalkulator(C, S); dataset(D);
}).catch(e => { document.getElementById("jawab").textContent =
  "Data gagal dimuat (" + e.message + "). Muat ulang halaman, atau periksa folder docs/data."; });

// daftar isi: tandai bagian yang sedang dibaca
const tocLinks = [...document.querySelectorAll("#toc a")];
const pengamat = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) tocLinks.forEach(a => a.classList.toggle("aktif", a.getAttribute("href") === "#" + e.target.id));
}), {rootMargin: "-35% 0px -60% 0px"});
document.querySelectorAll("main section").forEach(s => pengamat.observe(s));

// ---------------------------------------------------------------- pembuka
function hero(R, S, L) {
  document.getElementById("jawab").textContent =
    `Tidak sepanjang tahun. Perairan dangkal dekat pantai memang teraduk, tetapi bagian tengah dan timur yang lebih dalam ` +
    `berlapis hampir sepanjang tahun, paling kuat pada ${panjang(R.phi_maks_bulan)} dan ${panjang(R.phi_maks2_bulan)}.`;
  const lo = L.phi.vmin, hi = L.phi.vmax, rows = Object.entries(S.phi_kedalaman).reverse();
  let h = `<table aria-label="φ per bulan dan kelas kedalaman"><tr><th class="row"></th>${BULAN.map(b => `<th>${b}</th>`).join("")}</tr>`;
  rows.forEach(([k, v]) => {
    h += `<tr><th class="row">${k}</th>` + v.map((x, i) => {
      const gelap = (x - lo) / (hi - lo) > 0.45;
      return `<td style="background:${skala(x, lo, hi)};color:${gelap ? "#fff" : WARNA.ink}" title="${k}, ${BULAN[i]}: φ = ${fmt(x)} J/m³">${fmt(x, 0)}</td>`;
    }).join("") + "</tr>";
  });
  h += `</table><div class="kunci">φ (J/m³) ${lo}<span class="bar" style="background:linear-gradient(90deg,${YLGNBU.join(",")})"></span>${hi}</div>`;
  document.getElementById("strip").innerHTML = h;
}

// ---------------------------------------------------------------- ringkasan
function ringkasan(R) {
  document.getElementById("ringkasanTeks").innerHTML = `
  <p><b>Kapan paling buruk?</b> Lapisan paling kuat pada ${panjang(R.phi_maks_bulan)} dan ${panjang(R.phi_maks2_bulan)}, saat
  angin melemah di antara dua musim monsun dan matahari memanaskan permukaan. Air permukaan yang hangat dan tawar mengapung di
  atas air dasar. Bagian laut yang berlapis mencapai ${R.frac_berlapis_maks}% luas paparan, dan turun ke ${R.frac_berlapis_min}%
  saat angin monsun timur paling kencang.</p>
  <p><b>Di mana?</b> Di perairan yang dalamnya lebih dari 40 m, di bagian tengah dan timur Laut Jawa. Pada April, lapisan di
  bagian timur sekitar ${fmt(R.phi_timur_apr / R.phi_barat_apr, 0)} kali lebih kuat daripada di bagian barat.</p>
  <p><b>Kenapa ikan dasar bisa hilang?</b> Saat kolom air berlapis, air dekat dasar terputus dari permukaan sehingga pasokan
  oksigen ke dasar berkurang. Ikan demersal cenderung menjauhi air dasar yang miskin oksigen.</p>
  <p><b>Apa penyebabnya?</b> Pengaduk utama Laut Jawa adalah angin monsun, bukan pasang surut. Arus pasut umumnya lemah
  (median ${fmt(R.ueff_median, 2)} m/s) dan hanya mengaduk sekitar ${R.persen_teraduk_pasut}% luas, terutama di selat dan pantai
  dangkal. Sekitar separuh kekuatan lapisan berasal dari air bersalinitas rendah; sebagian dibawa dari Laut Cina Selatan lewat
  Selat Karimata (rata-rata ${fmt(Math.abs(R.karimata_Qv), 2)} Sv masuk ke Laut Jawa).</p>
  <p><b>Saran:</b> pantau oksigen dekat dasar di perairan tengah dan timur pada Maret–Mei dan Oktober–November. Pengukuran suhu,
  salinitas, dan oksigen modern di Laut Jawa hampir tidak ada; data in situ terbuka yang tersedia sebagian besar dari sebelum 1980.</p>`;
}

// ---------------------------------------------------------------- peta
function peta(L, G, ST, C) {
  const Lf = window.L;
  const map = Lf.map("map", {zoomSnap: 0.25}).setView([-5, 110.5], 6.75);
  Lf.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {attribution: "Peta dasar © Esri", maxZoom: 13}).addTo(map);
  const grid = Lf.layerGroup().addTo(map);
  const label = (ll, t) => Lf.marker(ll, {interactive: false, icon: Lf.divIcon({className: "graticule-label", html: t, iconSize: [44, 12]})}).addTo(grid);
  for (let lo = 106; lo <= 115; lo++) {
    Lf.polyline([[-8, lo], [-2, lo]], {color: "#7d8b91", weight: 0.5, opacity: 0.5, interactive: false}).addTo(grid);
    label([-7.75, lo], `${lo}° BT`);
  }
  for (let la = -7; la <= -3; la++) {
    Lf.polyline([[la, 105], [la, 116]], {color: "#7d8b91", weight: 0.5, opacity: 0.5, interactive: false}).addTo(grid);
    label([la, 105.25], `${-la}° LS`);
  }
  Lf.rectangle([[-7, 106], [-3, 115]], {color: WARNA.ink, weight: 1.4, dashArray: "6 5", fill: false, interactive: false}).addTo(map);
  let overlay = null;
  const front = Lf.geoJSON(G.front_hu3, {style: {color: WARNA.ink, weight: 1.5}});
  const garisCot = k => Lf.geoJSON(G[`cotidal_${k}`], {style: {color: WARNA.mark, weight: 1},
    onEachFeature: (f, l) => l.bindTooltip(`${k.toUpperCase()} fase ${f.properties.fase}°`)});
  const cot = {m2: garisCot("m2"), k1: garisCot("k1")};
  const amf = Lf.geoJSON(G.amfidromik, {pointToLayer: (f, ll) => Lf.circleMarker(ll, {radius: 6, color: WARNA.mark, fillColor: "#fff", fillOpacity: 1, weight: 2})
    .bindTooltip(`${f.properties.nama}: ${fmt(f.properties.amp_m, 3)} m`)});
  ST.forEach(s => Lf.circleMarker([s.lat, s.lon], {radius: 7, color: "#fff", weight: 2, fillColor: WARNA.mark, fillOpacity: 1})
    .bindPopup(`<b>${s.nama}</b><br>${fmt(-s.lat, 3)}° LS, ${fmt(s.lon, 3)}° BT<br>Sensor ${s.sensor}, data valid ${fmt(s.jam_valid_pct)}%<br>Formzahl ${fmt(s.formzahl, 2)}: ${s.tipe}`)
    .addTo(map));
  document.getElementById("kritisLbl").textContent = fmt(C.LOG_HU3_KRITIS, 1);
  const sel = document.getElementById("layerSel"), bln = document.getElementById("bulanSel"), chk = document.getElementById("frontChk");
  function draw() {
    const k = sel.value, lay = L[k], m = +bln.value;
    document.getElementById("bulanLbl").textContent = BULAN[m - 1];
    document.getElementById("bulanWrap").style.display = lay.bulan ? "" : "none";
    const src = lay.bulan ? lay.bulan[m - 1] : lay.statis;
    if (overlay) map.removeLayer(overlay);
    overlay = Lf.imageOverlay(src.file, src.bounds, {opacity: 0.88}).addTo(map);
    [cot.m2, cot.k1, amf, front].forEach(x => map.removeLayer(x));
    if (k === "m2_amp") { cot.m2.addTo(map); amf.addTo(map); }
    if (k === "k1_amp") { cot.k1.addTo(map); amf.addTo(map); }
    if (chk.checked) front.addTo(map);
    document.getElementById("legendImg").src = lay.legend;
    document.getElementById("layerSatuan").textContent = lay.satuan;
    document.getElementById("mapCaption").innerHTML = `<b>Gambar 2.</b> ${lay.judul}${lay.bulan ? `, ${panjang(BULAN[m - 1])}` : ""}.` +
      (chk.checked ? ` Garis hitam: front pasut, log₁₀(h/U³) = ${fmt(C.LOG_HU3_KRITIS, 1)}.` : "") +
      (k.endsWith("_amp") ? " Garis magenta: garis cotidal tiap 30°; lingkaran putih: amplitudo minimum." : "");
  }
  [sel, bln, chk].forEach(e => e.addEventListener("input", draw));
  map.on("mousemove", e => document.getElementById("coordLbl").textContent = `${fmt(-e.latlng.lat, 2)}° LS, ${fmt(e.latlng.lng, 2)}° BT`);
  draw();
}

// ---------------------------------------------------------------- stasiun
function stasiun(ST) {
  const sel = document.getElementById("stasiunSel");
  ST.forEach((s, i) => sel.add(new Option(s.nama, i)));
  const KONST = {O1: 0.9295, K1: 1.0027, M2: 1.9323, S2: 2.0};
  function draw() {
    const s = ST[+sel.value];
    document.getElementById("tsCaption").innerHTML = `<b>Gambar 3.</b> ${s.nama}, 2024, waktu UTC. Sensor ${s.sensor}, jam valid ` +
      `${fmt(s.jam_valid_pct)}%, Formzahl ${fmt(s.formzahl, 2)} (${s.tipe}). Geser bilah di bawah grafik untuk memperbesar periode.`;
    Plotly.react("tsPlot", [
      {x: s.waktu, y: s.obs, name: "Pengamatan per jam", line: {width: 1, color: WARNA.deep}},
      {x: s.waktu, y: s.pred, name: "Prediksi harmonik", line: {width: 1, color: WARNA.ochre}, visible: "legendonly"},
      {x: s.waktu, y: s.resid, name: "Residu", line: {width: 0.8, color: WARNA.grey}},
      {x: s.waktu, y: s.resid_lowpass, name: "Residu terfilter 25 jam", line: {width: 2, color: WARNA.mark}}
    ], LAY({yaxis: {title: "Muka laut relatif (m)", gridcolor: GRID}, xaxis: {rangeslider: {visible: true}, gridcolor: GRID}}), PLOT);
    Plotly.react("spekPlot", [{x: s.spektrum.cpd, y: s.spektrum.psd, line: {color: WARNA.deep}}],
      LAY({xaxis: {type: "log", title: "Frekuensi (siklus per hari)", gridcolor: GRID}, yaxis: {type: "log", title: "PSD (m²/cpd)", gridcolor: GRID},
        showlegend: false, shapes: Object.values(KONST).map(f => ({type: "line", x0: f, x1: f, yref: "paper", y0: 0, y1: 1, line: {dash: "dot", width: 1, color: WARNA.grey}})),
        annotations: Object.entries(KONST).map(([n, f], i) => ({x: Math.log10(f), y: 1 - 0.07 * i, yref: "paper", text: n, showarrow: false, font: {size: 10}}))}), PLOT);
    const v = Object.fromEntries(s.validasi.map(r => [r.konstituen, r]));
    let h = `<table class="data"><tr><th>Komponen</th><th>Amplitudo stasiun (m)</th><th>Fase (°)</th><th>Amplitudo TPXO (m)</th><th>Selisih fase (°)</th></tr>`;
    s.harmonik.filter(r => ["M2","S2","K1","O1","N2","K2","P1","Q1"].includes(r.konstituen)).forEach(r => {
      const x = v[r.konstituen];
      h += `<tr><td>${r.konstituen}</td><td class="num">${fmt(r.amplitudo_m, 3)} ± ${fmt(r.amp_ci95, 3)}</td><td class="num">${fmt(r.fase_deg_utc, 0)}</td>
        <td class="num">${x ? fmt(x.amp_tpxo_m, 3) : ""}</td><td class="num">${x ? fmt(x.selisih_fase_deg, 0) : ""}</td></tr>`;
    });
    document.getElementById("harmTabel").innerHTML = h + `</table><p class="hasil-label">Fase Greenwich (UTC). TPXO diambil di titik laut terdekat, ${fmt(s.validasi[0].jarak_km, 1)} km dari stasiun.</p>`;
  }
  sel.addEventListener("input", draw); draw();
}

// ---------------------------------------------------------------- prediksi vs hasil
function prediksi(P, R, S) {
  const kar = S.wilayah_sss_phiS, ek = S.ekman;
  const imax = a => a.indexOf(Math.max(...a.filter(x => x !== null)));
  const zos = ek.zos_glorys_koli_cm.map((_, i) => (ek.zos_glorys_koli_cm[i] + ek.zos_glorys_sema_cm[i] + ek.zos_glorys_sura_cm[i]) / 3);
  const H = {
    bulan_berlapis: `Puncak φ pada ${R.phi_maks_bulan} (${fmt(R.phi_maks)} J/m³) dan ${R.phi_maks2_bulan} (${fmt(R.phi_maks2)}). Pemanasan melebihi pengadukan pada ${R.bulan_panas_menang.join(", ")}.`,
    laju_phi: `Kenaikan φ di GLORYS paling cepat hanya +${fmt(R.dphi_glorys_maks)} J/m³ per bulan; budget 1-D dengan arus TPXO memberi +${fmt(R.dphi_pred_maks)}.`,
    phi_monsun: `φ rata-rata tidak pernah nol (terendah ${fmt(R.phi_min)} J/m³ pada ${R.phi_min_bulan}). Agustus: perairan 60–100 m ${fmt(R.phi_dalam_agu)} J/m³, perairan < 20 m ${fmt(R.phi_dangkal_agu)}.`,
    pasut_vs_angin: `Pasut ${fmt(R.pasut_rata)} vs angin ${fmt(R.angin_min)}–${fmt(R.angin_maks)} (×10⁻⁶ W/m³). Angin tetap menang, tetapi saat peralihan pasut mencapai ${R.rasio_pasut_angin_peralihan}% angin.`,
    ueff: `U_eff median ${fmt(R.ueff_median, 2)} m/s dari TPXO10-atlas-v2 (M2, S2, K1, O1), sekitar ${fmt(R.ueff_median / 0.1, 1)} kali prediksi.`,
    teraduk_pasut: `${R.persen_teraduk_pasut}% luas teraduk pasut (${R.persen_teraduk_25}–${R.persen_teraduk_30}% untuk batas 2,5–3,0), di selat dan pantai dangkal.`,
    phi_wilayah: `April: barat ${fmt(R.phi_barat_apr)}, timur ${fmt(R.phi_timur_apr)} J/m³; perairan 60–100 m ${fmt(R.phi_dalam_apr)} vs < 20 m ${fmt(R.phi_dangkal_apr)} J/m³.`,
    karimata: `φ salinitas di barat tertinggi ${fmt(Math.max(...kar.barat.phi_S))} J/m³ (${BULAN[imax(kar.barat.phi_S)]}), sesuai prediksi. Tetapi yang terbesar di timur: ${fmt(Math.max(...kar.timur.phi_S))} J/m³ (${BULAN[imax(kar.timur.phi_S)]}). Transpor Karimata GLORYS ${fmt(R.karimata_Qv, 2)} Sv; terukur −0,78 ± 0,12 Sv (Xu dkk., 2021).`,
    formzahl: `${R.persen_diurnal}% luas memiliki Formzahl > 1,5. Amplitudo M2 minimum (amfidromik) di ${fmt(-R.amf_m2_lat, 2)}° LS, ${fmt(R.amf_m2_lon, 2)}° BT.`,
    ekman: `Transpor terbesar ${fmt(Math.max(...ek.M_ke_selatan_m2s), 2)} m²/s ke selatan (${BULAN[imax(ek.M_ke_selatan_m2s)]}); lebih kecil karena dihitung dari angin bulanan. Muka laut GLORYS dekat stasiun tertinggi pada ${BULAN[imax(zos)]}.`
  };
  let h = `<table class="data"><tr><th>Hipotesis</th><th>Prediksi di proposal</th><th>Hasil dari data</th><th>Status</th></tr>`;
  P.butir.forEach(b => {
    const cls = b.status.startsWith("tidak") ? "tidak" : b.status;
    h += `<tr><td>${b.hipotesis}</td><td>${b.prediksi}</td><td>${H[b.hasil] || "–"}</td><td><span class="status ${cls}">${b.status}</span></td></tr>`;
  });
  document.getElementById("prediksiTabel").innerHTML = h + "</table>";
}

// ---------------------------------------------------------------- uji klaim
function klaim(R, S) {
  document.getElementById("putusan").innerHTML = `Klaim <b>benar sebagian</b>. Laut Jawa teraduk penuh hanya di perairan dangkal
    (&lt; 20 m: φ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Perairan 60–100 m berlapis sepanjang tahun
    (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), paling kuat pada ${panjang(R.phi_maks_bulan)} dan ${panjang(R.phi_maks2_bulan)}.`;
  const x = S.bulan, warnaH = [WARNA.shoal, "#3d86a0", WARNA.deep, WARNA.mark];
  Plotly.newPlot("bukti1", Object.entries(S.phi_kedalaman).map(([k, y], i) => ({x, y, name: k, mode: "lines+markers",
    line: {color: warnaH[i], width: 2}, marker: {size: 5}})), LAY({yaxis: {title: "φ (J/m³)", gridcolor: GRID}}), PLOT);
  const b = S.budget.domain;
  Plotly.newPlot("bukti2", [
    {x, y: b.pemanasan, name: "Pemanasan (+)", type: "bar", marker: {color: WARNA.ochre}},
    {x, y: b.angin.map(v => -v), name: "Angin (−)", type: "bar", marker: {color: WARNA.deep}},
    {x, y: b.pasut.map(v => -v), name: "Pasut (−)", type: "bar", marker: {color: WARNA.shoal}}],
    LAY({barmode: "relative", yaxis: {title: "10⁻⁶ W/m³", gridcolor: GRID, zerolinecolor: WARNA.ink}}), PLOT);
  Plotly.newPlot("bukti3", [
    {x, y: S.phi_clim.phi_T, name: "Suhu", type: "bar", marker: {color: WARNA.ochre}},
    {x, y: S.phi_clim.phi_S, name: "Salinitas", type: "bar", marker: {color: WARNA.deep}}],
    LAY({barmode: "stack", yaxis: {title: "φ rata-rata domain (J/m³)", gridcolor: GRID}}), PLOT);
  const sf = S.sst_front, avg = a => a.reduce((p, c) => p + c, 0) / a.length;
  document.getElementById("gagal").innerHTML = `<p><b>Lapisan tidak pernah hilang.</b> Budget 1-D memprediksi φ naik hingga +${fmt(R.dphi_pred_maks)} J/m³ per bulan saat
    peralihan dan habis saat monsun. GLORYS hanya berubah paling cepat +${fmt(R.dphi_glorys_maks)} J/m³ per bulan dan tidak pernah nol. Lapisan dijaga oleh air
    tawar dan aliran horizontal, dua proses yang tidak ada dalam teori satu dimensi.</p>
    <p><b>Front pasut tidak tampak di suhu permukaan.</b> Gradien SST rata-rata di pita front ${fmt(avg(sf.grad_pita_front), 2)} °C per 100 km, di sisi teraduk
    ${fmt(avg(sf.grad_sisi_teraduk), 2)}, di sisi berlapis ${fmt(avg(sf.grad_sisi_berlapis), 2)}. Kriteria Simpson–Hunter dikembangkan untuk laut lintang tengah yang
    lapisannya ditentukan suhu; di Laut Jawa lapisan banyak ditentukan salinitas.</p>
    <p style="margin:0"><b>Model tanpa pasut.</b> GLORYS12 tidak memuat forcing pasut, sehingga lapisan di dekat selat berarus kuat mungkin terlalu kuat.</p>`;
}

// ---------------------------------------------------------------- kalkulator
function kalkulator(C, S) {
  const id = k => document.getElementById(k), b = S.budget.domain;
  const set = (Q, W, U, h, dS, h1) => { id("cQ").value = Q; id("cW").value = W; id("cU").value = U; id("ch").value = h;
    id("cdS").value = dS; id("ch1").value = h1; calc(); };
  [["April (peralihan)", 3], ["Agustus (monsun timur)", 7], ["Januari (monsun barat)", 0]].forEach(([t, i]) => {
    const btn = document.createElement("button"); btn.type = "button"; btn.textContent = `Isi rata-rata ${t}`;
    btn.onclick = () => set(Math.round(b.Q[i]), +b.W[i].toFixed(1), +b.U_eff[i].toFixed(2), Math.round(b.h[i]), 0, 10);
    id("presets").appendChild(btn); });
  function calc() {
    const Q = +id("cQ").value, W = +id("cW").value, U = +id("cU").value, h = +id("ch").value, dS = +id("cdS").value, h1 = +id("ch1").value;
    const heat = C.ALPHA * C.G * Q / (2 * C.CP);
    const wind = C.DELTA_WIND * C.KS_WIND * C.RHO_A * (6 / Math.PI) * W ** 3 / h;
    const tide = C.EPS_TIDE * C.K_BED * C.RHO0 * (4 / (3 * Math.PI)) * U ** 3 / h;
    const bulan = (heat - wind - tide) * 30.44 * 86400;
    const phiFW = h1 > 0 && h1 < h ? C.G * C.RHO0 * C.BETA_S * dS * h1 * (h - h1) / (2 * h) : 0;
    const lhu3 = Math.log10(h / U ** 3);
    id("calcOut").innerHTML = `
      <div class="hasil-label">Perubahan φ dalam sebulan</div>
      <div class="hasil-besar" style="color:${bulan > 0 ? WARNA.mark : WARNA.deep}">${bulan >= 0 ? "+" : ""}${fmt(bulan, 1)} J/m³</div>
      <p style="margin:0 0 14px">${bulan > 0 ? "Pemanasan menang: kolom air cenderung <b>berlapis</b>." :
        "Pengadukan menang: kolom air cenderung <b>teraduk</b>. Nilai negatif berarti kemampuan mengaduk melebihi yang dibutuhkan; φ tidak bisa di bawah nol."}</p>
      <table class="data">
        <tr><td>Pemanasan, αgQ/(2c<sub>p</sub>)</td><td class="num">+${fmt(heat * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
        <tr><td>Pengadukan angin, δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h</td><td class="num">−${fmt(wind * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
        <tr><td>Pengadukan pasut, εkρ(4/3π)Û³/h</td><td class="num">−${fmt(tide * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
        <tr><td>φ dari lapisan tawar, gΔρh₁h₂/(2h)</td><td class="num">${fmt(phiFW, 1)} J/m³</td></tr>
        <tr><td>log₁₀(h/Û³)</td><td class="num">${fmt(lhu3, 2)}: ${lhu3 < C.LOG_HU3_KRITIS ? "teraduk oleh pasut" : "pasut tidak cukup mengaduk"}</td></tr>
      </table>`;
  }
  ["cQ","cW","cU","ch","cdS","ch1"].forEach(k => id(k).addEventListener("input", calc));
  set(Math.round(b.Q[3]), +b.W[3].toFixed(1), +b.U_eff[3].toFixed(2), Math.round(b.h[3]), 1, 10);
}

// ---------------------------------------------------------------- data
function dataset(D) {
  let h = `<table class="data"><tr><th>Kode</th><th>Produk</th><th>Versi atau resolusi</th><th>Domain</th><th>Periode</th><th>Diunduh</th></tr>`;
  D.forEach(d => h += `<tr><td>${d.kode}</td><td>${d.produk}</td><td>${d.versi}</td><td>${d.domain}</td><td>${d.periode}</td><td>${d.unduh}</td></tr>`);
  document.getElementById("datasetTabel").innerHTML = h + "</table>";
}
