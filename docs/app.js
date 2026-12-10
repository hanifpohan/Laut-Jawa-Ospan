// Dashboard Kelompok 18. Semua angka dibaca dari data/*.json (dibuat 03_dashboard/build_dashboard_data.py).
// Teks dwibahasa ada di i18n.js.
const W = {deep: "#0A4AA6", navy: "#062A63", mark: "#D9960B", shoal: "#8DB2E8", ochre: "#B07A1F", kelp: "#2F6B4F", grey: "#8A97A8", ink: "#0B1B33"};
// Foto berlisensi bebas dari Wikimedia Commons (dicek 9 Des 2026), dimuat langsung dari Commons.
const FOTO = [
  {file: "Fishermen_Karimun_Jawa.JPG", a: "Midori", l: "CC BY 3.0"},
  {file: "Drying_seeweed_Karimun_Jawa.JPG", a: "Midori", l: "CC BY 3.0"},
  {file: "Kapal_feri_karimunjawa_ocean_park.jpg", a: "Elicefa", l: "CC BY-SA 4.0"}];
// Kota dan pulau untuk orientasi; koordinat stasiun dari metadata, lainnya perkiraan.
const TIM = [["Hanifian Dhabith Alifathaya", "12923039"], ["Adhitama Ramadhya Kamal", "12923050"], ["Muhammad Syahwal Nasstia", "12923065"],
  ["Partogi Yoshafat Hamonangan", "12923071"], ["Hanif Alghiffari Pohan", "12923116"]];
const KOTA = [["Jakarta", -6.107, 106.891], ["Kepulauan Seribu", -5.75, 106.61], ["Indramayu", -6.33, 108.33], ["Cirebon", -6.734, 108.585],
  ["Tegal", -6.85, 109.14], ["Pekalongan", -6.86, 109.68], ["Semarang", -6.948, 110.420], ["Jepara", -6.59, 110.66], ["Karimunjawa", -5.84, 110.43],
  ["Rembang", -6.70, 111.34], ["Tuban", -6.89, 112.05], ["Surabaya", -7.200, 112.741], ["Bawean", -5.78, 112.66], ["Sumenep", -7.02, 113.87],
  ["Masalembu", -5.55, 114.43], ["Belitung", -2.74, 107.64], ["Kuala Jelai", -2.978, 110.741], ["Kumai", -2.74, 111.72],
  ["Teluk Segintung", -3.346, 112.374], ["Banjarmasin", -3.32, 114.59], ["Pelaihari", -4.012, 115.009], ["Marabatuan", -4.363, 115.811]];
const KELAS_WARNA = ["#edf8b1", "#7fcdbb", "#1d91c0", "#253494"];
const GRID = "#dde4e6";
const PLOT = {displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d"]};
const S0 = {lang: "id", D: null, tab: "beranda", bulan: 4, lapisan: "phi", titik: null, teknisDigambar: false, tourStep: 0};

const simpanLokal = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const bacaLokal = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const t = k => T[S0.lang][k];
const fmt = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)) ? "–" :
  Number(x).toLocaleString(S0.lang === "id" ? "id-ID" : "en-GB", {minimumFractionDigits: d, maximumFractionDigits: d});
const get = p => fetch(p, {cache: "no-cache"}).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
const $ = id => document.getElementById(id);
const LAY = (extra = {}) => Object.assign({margin: {l: 56, r: 12, t: 8, b: 44},
  font: {family: "Atkinson Hyperlegible, sans-serif", size: 12, color: W.ink}, legend: {orientation: "h", y: -0.22},
  paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", xaxis: {gridcolor: GRID}, yaxis: {gridcolor: GRID}}, extra);
const kelas = (phi, C) => phi === null ? null : phi < C.PHI_KELAS[0] ? 0 : phi < C.PHI_KELAS[1] ? 1 : phi < C.PHI_KELAS[2] ? 2 : 3;

// ---------------------------------------------------------------- muat data
Promise.all(["ringkasan","seri","peta_layer","garis","stasiun","konstanta","prediksi_proposal","datasets","titik","srgi","lagkorelasi","skenario"].map(n => get(`data/${n}.json`)))
.then(([R, S, L, G, ST, C, P, D, TT, SR, LK, SK]) => {
  R._rasio = Math.round(R.phi_timur_apr / R.phi_barat_apr);
  S0.D = {R, S, L, G, ST, C, P, D, TT, SR, LK, SK};
  const qs = new URLSearchParams(location.search);
  S0.lang = qs.get("lang") === "en" || (!qs.get("lang") && bacaLokal("lang") === "en") ? "en" : "id";
  siapkanPeta(); siapkanSimulasi(); siapkanTab(); gantiBahasa(S0.lang);
}).catch(e => { document.querySelector("main").insertAdjacentHTML("afterbegin",
  `<p class="wrap">Data gagal dimuat (${e.message}). Muat ulang halaman. / Data failed to load; please reload.</p>`); });

// ---------------------------------------------------------------- bahasa
function gantiBahasa(lang) {
  S0.lang = lang; simpanLokal("lang", lang); document.documentElement.lang = lang;
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = t(el.dataset.i18n); if (typeof v === "string") el.textContent = v; });
  document.title = t("judul");
  $("cariInput").placeholder = t("cari_ph"); $("putarBtn").textContent = S0.putar ? t("jeda") : t("putar");
  renderBeranda(); renderFaq(); renderLapisan(); gambarPeta(); renderKartu(); renderSimulasi();
  S0.teknisDigambar = false; if (S0.tab === "teknis") renderTeknis();
}
document.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => gantiBahasa(b.dataset.lang)));

// ---------------------------------------------------------------- tab
function siapkanTab() {
  const buka = () => {
    const [nama, q] = location.hash.replace("#", "").split("?");
    const tab = ["beranda","peta","faq","simulasi","teknis"].includes(nama) ? nama : "beranda";
    S0.tab = tab;
    document.querySelectorAll(".tab").forEach(s => s.hidden = s.id !== `tab-${tab}`);
    document.querySelectorAll(".tabs a").forEach(a => a.setAttribute("aria-selected", a.dataset.tab === tab));
    if (tab === "peta") {
      setTimeout(() => S0.map.invalidateSize(), 50);
      const p = new URLSearchParams(q || "");
      if (p.get("lat") && p.get("lon")) pilihTitik(+p.get("lat"), +p.get("lon"), false);
      if (!bacaLokal("tourSelesai")) tampilTour(0);
    }
    if (tab === "teknis") renderTeknis();
    window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", buka); buka();
}

// ---------------------------------------------------------------- beranda
function renderBeranda() {
  const {R, S, C} = S0.D;
  const Wn = S.budget.domain.W, bl = t("bulan"), amax = ix => ix.reduce((p, c) => Wn[c] > Wn[p] ? c : p), amin = ix => ix.reduce((p, c) => Wn[c] < Wn[p] ? c : p);
  $("latar").textContent = t("latar")(R, {timur: bl[amax([4, 5, 6, 7, 8, 9])], barat: bl[amax([10, 11, 0, 1, 2, 3])], p1: bl[amin([2, 3, 4])], p2: bl[amin([8, 9, 10])]});
  $("jawab").textContent = t("jawab")(R);
  $("stripCap").textContent = t("strip_cap");
  const rows = Object.values(S.phi_kedalaman).map((v, i) => [t("kedalaman")[i], v]).reverse();
  let h = `<table aria-label="${t("strip_cap")}"><tr><th class="row">${S0.lang === "id" ? "Kedalaman dasar laut" : "Seabed depth"}</th>${t("bln").map(b => `<th>${b}</th>`).join("")}</tr>`;
  rows.forEach(([k, v]) => {
    h += `<tr><th class="row">${k}</th>` + v.map((x, i) => {
      const c = kelas(x, C);
      return `<td style="background:${KELAS_WARNA[c]}" title="${k}, ${t("bulan")[i]}: ${t("kelas")[c]} (φ = ${fmt(x)} J/m³)"></td>`;
    }).join("") + "</tr>";
  });
  h += `</table><div class="kunci">${t("kelas").map((n, i) => `<span><i style="background:${KELAS_WARNA[i]}"></i>${n}</span>`).join("")}</div>`;
  $("strip").innerHTML = h;
  $("ringkasan").innerHTML = t("ringkasan")(R);
  $("tim").innerHTML = TIM.map(([n, nim]) => `<li><img src="img/tim/${nim}.jpg" alt="${n}" width="120" height="120" loading="lazy"><b>${n}</b><span>${nim}</span></li>`).join("");
  $("diagram").innerHTML = svgDiagram(t("diagram")); $("diagramCap").textContent = t("diagram_cap");
  const nb = s => t("bulan")[T.id.bln.indexOf(s)];
  $("peran").innerHTML = t("peran")(R, S0.D.SR, x => fmt(x, 1), nb).map(([j, isi], i) => `<article>
    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/${FOTO[i].file}?width=640" alt="${j}" loading="lazy">
    <div class="isi"><h3>${j}</h3><p>${isi}</p><small><a href="https://commons.wikimedia.org/wiki/File:${FOTO[i].file}" target="_blank" rel="noopener">${t("foto_kredit")(FOTO[i].a, FOTO[i].l)}</a></small></div></article>`).join("");
}
function svgDiagram(d) {
  const ikan = (x, y, s = 1, w = "#fff") => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="13" ry="5.5" fill="${w}"/><path d="M11 0 L20 -6 L20 6 Z" fill="${w}"/><circle cx="-7" cy="-1" r="1.3" fill="#0B1B33"/></g>`;
  const panah = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.5" marker-end="url(#${c === "#fff" ? "ujung" : "ujungB"})"/>`;
  const ombak = (x0, y) => `<path d="M${x0} ${y} q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#fff" stroke-width="2"/>`;
  const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.f || 13}" font-weight="${o.b ? 700 : 400}" fill="${o.c || "#0B1B33"}" text-anchor="${o.a || "start"}">${s}</text>`;
  const isi = `<defs><marker id="ujung" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#fff"/></marker>
    <marker id="ujungB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#0A4AA6"/></marker>
    <linearGradient id="gAduk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E93DA"/><stop offset="1" stop-color="#4C80C9"/></linearGradient></defs>
  ${tx(195, 22, d.teraduk, {f: 20, b: 1, a: "middle", c: "#0A4AA6"})}
  <rect x="0" y="80" width="390" height="200" fill="url(#gAduk)"/>${ombak(0, 80)}
  <rect x="0" y="280" width="390" height="22" fill="#D8C9A3"/>${tx(10, 296, d.dasar, {f: 11, c: "#5b4a2a"})}
  ${panah(20, 52, 90, 52, "#0A4AA6")}${panah(40, 64, 110, 64, "#0A4AA6")}${tx(122, 62, d.angin, {b: 1})}
  <path d="M110 135 a40 40 0 1 1 -2 0" fill="none" stroke="#fff" stroke-width="2.5" marker-end="url(#ujung)"/>
  <path d="M280 135 a40 40 0 1 0 2 0" fill="none" stroke="#fff" stroke-width="2.5" marker-end="url(#ujung)"/>
  ${tx(195, 112, d.campur, {c: "#fff", b: 1, a: "middle"})}
  <line x1="140" y1="264" x2="230" y2="264" stroke="#fff" stroke-width="2.5" marker-start="url(#ujung)" marker-end="url(#ujung)"/>${tx(240, 268, d.pasut, {c: "#fff", f: 12})}
  ${ikan(40, 262)}${ikan(85, 252, .8)}${tx(195, 240, d.oksi, {c: "#fff", f: 12, a: "middle"})}
  ${tx(195, 326, d.kapan1, {f: 12, a: "middle", c: "#46546B"})}

  ${tx(605, 22, d.berlapis, {f: 20, b: 1, a: "middle", c: "#062A63"})}
  <circle cx="440" cy="52" r="15" fill="#F2B84B"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(g => `<line x1="${440 + 20 * Math.cos(g * Math.PI / 180)}" y1="${52 + 20 * Math.sin(g * Math.PI / 180)}" x2="${440 + 27 * Math.cos(g * Math.PI / 180)}" y2="${52 + 27 * Math.sin(g * Math.PI / 180)}" stroke="#F2B84B" stroke-width="2"/>`).join("")}
  ${tx(472, 50, d.matahari, {b: 1})}
  ${[600, 616, 632, 648].map((x, i) => `<line x1="${x}" y1="${36 + (i % 2) * 8}" x2="${x - 4}" y2="${48 + (i % 2) * 8}" stroke="#0A4AA6" stroke-width="2"/>`).join("")}${tx(660, 54, d.tawar, {f: 12})}
  <rect x="410" y="80" width="390" height="80" fill="#A9C8F0"/><rect x="410" y="160" width="390" height="120" fill="#1F4F99"/>
  <line x1="410" y1="160" x2="800" y2="160" stroke="#062A63" stroke-width="2" stroke-dasharray="7 5"/>
  ${tx(420, 108, d.atas, {b: 1})}${tx(790, 154, d.batas, {f: 12, a: "end", c: "#062A63"})}
  ${tx(420, 190, d.bawah, {c: "#fff", b: 1})}${tx(790, 266, d.kurang, {c: "#fff", f: 12, a: "end"})}
  <rect x="410" y="280" width="390" height="22" fill="#D8C9A3"/>${tx(420, 296, d.dasar, {f: 11, c: "#5b4a2a"})}
  ${ikan(700, 140)}${ikan(745, 126, .8)}<line x1="700" y1="250" x2="700" y2="168" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#ujung)"/>
  ${tx(605, 326, d.kapan2, {f: 12, a: "middle", c: "#46546B"})}`;
  return `<svg viewBox="0 0 390 340" role="img" aria-label="${d.teraduk}: ${d.campur}">${isi}</svg><svg viewBox="410 0 390 340" role="img" aria-label="${d.berlapis}: ${d.kurang}">${isi}</svg>`;
}

// ---------------------------------------------------------------- tanya-jawab
function renderFaq() {
  const {R} = S0.D;
  $("faqList").innerHTML = t("faq")(R).map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("");
  $("glosarium").innerHTML = t("glosarium").map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}

// ---------------------------------------------------------------- peta
function siapkanPeta() {
  const {L, G, ST, C} = S0.D, Lf = window.L;
  const map = Lf.map("map", {zoomSnap: 0.25}).setView([-5, 110.5], 6.75);
  S0.map = map;
  Lf.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {attribution: "© Esri", maxZoom: 13}).addTo(map);
  const grid = Lf.layerGroup().addTo(map);
  const label = (ll, h) => Lf.marker(ll, {interactive: false, icon: Lf.divIcon({className: "graticule-label", html: h, iconSize: [44, 12]})}).addTo(grid);
  S0.gratLabel = [];
  for (let lo = 106; lo <= 115; lo++) { Lf.polyline([[-8, lo], [-2, lo]], {color: "#7d8b91", weight: .5, opacity: .5, interactive: false}).addTo(grid); S0.gratLabel.push([label([-7.75, lo], ""), "lon", lo]); }
  for (let la = -7; la <= -3; la++) { Lf.polyline([[la, 105], [la, 116]], {color: "#7d8b91", weight: .5, opacity: .5, interactive: false}).addTo(grid); S0.gratLabel.push([label([la, 106.15], ""), "lat", la]); }
  map.createPane("pudar"); map.getPane("pudar").style.zIndex = 450; map.getPane("pudar").style.pointerEvents = "none";
  Lf.polygon([[[-8.5, 104.5], [-8.5, 116.5], [-1.5, 116.5], [-1.5, 104.5]], [[-7, 106], [-7, 115], [-3, 115], [-3, 106]]],
    {pane: "pudar", stroke: false, fillColor: "#F3F7FD", fillOpacity: .6, interactive: false}).addTo(map);
  Lf.rectangle([[-7, 106], [-3, 115]], {color: W.ink, weight: 1.4, dashArray: "6 5", fill: false, interactive: false}).addTo(map);
  S0.front = Lf.geoJSON(G.front_hu3, {style: {color: W.ink, weight: 1.5}, interactive: false});
  const cot = k => Lf.geoJSON(G[`cotidal_${k}`], {style: {color: W.mark, weight: 1}, interactive: false});
  S0.cot = {m2: cot("m2"), k1: cot("k1")};
  S0.stasiun = ST.map(s => Lf.circleMarker([s.lat, s.lon], {radius: 6, color: W.navy, weight: 2, fillColor: W.mark, fillOpacity: 1, bubblingMouseEvents: true})
    .bindTooltip(s.nama).addTo(map));
  S0.D.SR.forEach(s => Lf.circleMarker([s.lat, s.lon], {radius: 6, color: W.navy, weight: 2.5, fillColor: "#fff", fillOpacity: 1})
    .bindTooltip(`${s.nama} (SRGI)`).addTo(map));
  S0.penanda = null;
  KOTA.forEach(([n, la, lo]) => Lf.marker([la, lo], {interactive: false, keyboard: false,
    icon: Lf.divIcon({className: "kota-label", html: n, iconSize: null, iconAnchor: [3, 6]})}).addTo(map));
  $("kotaList").innerHTML = KOTA.map(k => `<option value="${k[0]}">`).join("");
  $("cariInput").addEventListener("change", e => {
    const k = KOTA.find(x => x[0].toLowerCase() === e.target.value.trim().toLowerCase()); if (!k) return;
    const [la, lo] = lautTerdekat(k[1], k[2]); map.flyTo([la, lo], 8.5, {duration: .8}); pilihTitik(la, lo, true); });
  $("putarBtn").addEventListener("click", () => {
    if (S0.putar) { clearInterval(S0.putar); S0.putar = null; }
    else S0.putar = setInterval(() => { S0.bulan = S0.bulan % 12 + 1; $("bulanSel").value = S0.bulan; gambarPeta(); renderKartu(); }, 1300);
    $("putarBtn").textContent = S0.putar ? t("jeda") : t("putar"); });
  map.on("click", e => pilihTitik(e.latlng.lat, e.latlng.lng, true));
  $("bulanSel").addEventListener("input", e => { if (S0.putar) $("putarBtn").click(); S0.bulan = +e.target.value; gambarPeta(); renderKartu(); });
  $("frontChk").addEventListener("change", gambarPeta);
  $("tourBtn").addEventListener("click", () => tampilTour(0));
  $("tourLanjut").addEventListener("click", () => S0.tourStep < 2 ? tampilTour(S0.tourStep + 1) : tutupTour());
  $("tourLewati").addEventListener("click", tutupTour);
}
function renderLapisan() {
  const urut = ["phi", "hu3", "ueff", "formzahl", "k1_amp", "m2_amp", "sss", "net"];
  $("lapisanList").innerHTML = `<legend>${t("pilih_lapisan")}</legend>` + urut.map(k =>
    `<label><input type="radio" name="lapisan" value="${k}" ${k === S0.lapisan ? "checked" : ""}> ${t("lapisan")[k][0]}</label>`).join("");
  $("lapisanList").querySelectorAll("input").forEach(r => r.addEventListener("change", e => { S0.lapisan = e.target.value; gambarPeta(); }));
  S0.gratLabel && S0.gratLabel.forEach(([m, jenis, v]) => m.setIcon(window.L.divIcon({className: "graticule-label", iconSize: [44, 12],
    html: jenis === "lon" ? (S0.lang === "id" ? `${v}° BT` : `${v}° E`) : (S0.lang === "id" ? `${-v}° LS` : `${-v}° S`)})));
}
function gambarPeta() {
  if (!S0.map) return;
  const {L, C} = S0.D, Lf = window.L, k = S0.lapisan, lay = L[k], m = S0.bulan;
  $("bulanLbl").textContent = t("bln")[m - 1];
  $("bulanWrap").style.opacity = lay.bulan ? 1 : .45;
  $("bulanSel").title = lay.bulan ? "" : (S0.lang === "id" ? "Lapisan ini tidak berubah per bulan" : "This view does not change by month");
  const src = lay.bulan ? lay.bulan[m - 1] : lay.statis;
  if (S0.overlay) S0.map.removeLayer(S0.overlay);
  S0.overlay = Lf.imageOverlay(src.file, src.bounds, {opacity: .88}).addTo(S0.map);
  [S0.cot.m2, S0.cot.k1, S0.front].forEach(x => S0.map.removeLayer(x));
  if (k === "m2_amp") S0.cot.m2.addTo(S0.map);
  if (k === "k1_amp") S0.cot.k1.addTo(S0.map);
  if ($("frontChk").checked || k === "hu3") S0.front.addTo(S0.map);
  $("artiTeks").textContent = t("lapisan")[k][1];
  $("legendImg").src = lay.legend; $("legendImg").alt = t("lapisan")[k][0];
}
function tampilTour(i) {
  S0.tourStep = i; const [j, isi] = t("tour")[i];
  $("tour").hidden = false; $("tourJudul").textContent = j; $("tourTeks").textContent = isi;
  $("tourLanjut").textContent = i < 2 ? t("tour_lanjut") : t("tour_selesai"); $("tourLewati").textContent = t("tour_lewati");
}
function tutupTour() { $("tour").hidden = true; simpanLokal("tourSelesai", "1"); }

// titik
function lautTerdekat(lat, lon) {
  const {TT} = S0.D; let best = [lat, lon], d = Infinity;
  TT.lat.forEach((la, i) => TT.lon.forEach((lo, j) => { if (!TT.laut[i][j] || TT.ueff[i][j] === null || TT.phi[i][3][j] === null) return;
    const e = (la - lat) ** 2 + ((lo - lon) * Math.cos(lat * Math.PI / 180)) ** 2; if (e < d) { d = e; best = [la, lo]; } }));
  return best;
}
function indeksTerdekat(arr, v) { let b = 0, d = Infinity; arr.forEach((x, i) => { const e = Math.abs(x - v); if (e < d) { d = e; b = i; } }); return b; }
function pilihTitik(lat, lon, perbaruiUrl) {
  const {TT} = S0.D;
  const i = indeksTerdekat(TT.lat, lat), j = indeksTerdekat(TT.lon, lon);
  S0.titik = {lat, lon, i, j, laut: !!(TT.laut[i] && TT.laut[i][j])};
  if (S0.penanda) S0.map.removeLayer(S0.penanda);
  S0.penanda = window.L.circleMarker([lat, lon], {radius: 9, color: W.mark, weight: 4, fillColor: W.navy, fillOpacity: 1, interactive: false}).addTo(S0.map);
  if (perbaruiUrl) history.replaceState(null, "", `#peta?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`);
  if (!$("tour").hidden && S0.tourStep === 2) tutupTour();
  renderKartu();
}
function dataTitik() {
  const {TT, C} = S0.D, p = S0.titik; if (!p || !p.laut) return null;
  const {i, j} = p, m = S0.bulan - 1;
  const phi = TT.phi[i].map(r => r[j]), phiS = TT.phiS[i].map(r => r[j]), sss = TT.sss[i].map(r => r[j]);
  const h = TT.h[i][j], u = TT.ueff[i][j], fz = TT.formzahl[i][j];
  const k = phi.map(x => kelas(x, C));
  return {phi, phiS, sss, h, u, fz, k, m,
    Q: TT.Qmap[i].map(r => r[j]), Wn: TT.Wmap[i].map(r => r[j]),
    kelasNama: t("kelas")[k[m]], kelasArti: t("kelas_arti")[k[m]], warna: KELAS_WARNA[k[m]],
    bulanBerlapis: k.map((c, b) => c >= 2 ? t("bln")[b] : null).filter(Boolean).join(", "),
    pasutAduk: h && u ? Math.log10(h / u ** 3) < C.LOG_HU3_KRITIS : false,
    tipe: fz === null ? "–" : t("tipe")[fz <= .25 ? 0 : fz <= 1.5 ? 1 : fz <= 3 ? 2 : 3],
    porsiGaram: phi[m] > 5 && phiS[m] !== null ? Math.max(0, Math.round(100 * phiS[m] / phi[m])) : null};
}
function renderKartu() {
  if (!S0.D) return;
  const el = $("kartu"), p = S0.titik;
  if (!p) { el.innerHTML = `<p class="kecil">${t("kartu_kosong")}</p>`; return; }
  if (!p.laut) { el.innerHTML = `<p class="kecil">${t("kartu_darat")}</p>`; return; }
  const d = dataTitik(), bln = t("bulan")[d.m];
  const isi = {...d, latTxt: t("lintang")(p.lat), lonTxt: t("bujur")(p.lon), h: fmt(d.h, 0), u: fmt(d.u, 2), sss: fmt(d.sss[d.m], 1)};
  const maks = Math.max(80, ...d.phi.filter(x => x !== null));
  const luar = p.lat < -7 || p.lat > -3 || p.lon < 106 || p.lon > 115;
  el.innerHTML = (luar ? `<p class="kecil" style="color:#B3261E">${t("kartu_luar")}</p>` : "") + t("kartu")(isi, bln) +
    `<p class="kecil" style="margin-top:14px">${t("grafik_titik")}</p>
     <div class="mini">${d.phi.map((x, b) => `<div class="${b === d.m ? "aktif" : ""}" style="height:${Math.max(3, 100 * (x || 0) / maks)}%;background:${KELAS_WARNA[d.k[b]]}" title="${t("bulan")[b]}: ${t("kelas")[d.k[b]]}"></div>`).join("")}</div>
     <div class="mini-lbl">${t("bln").map(b => `<span>${b[0]}</span>`).join("")}</div>
     <div class="aksi">
       <button type="button" class="btn utama kecil" id="btnSim">${t("sim_titik")}</button>
       <button type="button" class="btn kecil" id="btnCsv">${t("unduh_csv")}</button>
       <button type="button" class="btn kecil" id="btnLink">${t("salin_link")}</button>
       <button type="button" class="btn kecil" id="btnCetak">${t("cetak")}</button>
     </div>`;
  $("btnSim").onclick = () => { isiSimulasi(d.Q[d.m], d.Wn[d.m], d.u, d.h, 0); location.hash = "#simulasi"; };
  $("btnCsv").onclick = () => unduhCsv(p, d);
  $("btnCetak").onclick = () => window.print();
  $("btnLink").onclick = async e => { const url = location.href.split("#")[0] + `#peta?lat=${p.lat.toFixed(3)}&lon=${p.lon.toFixed(3)}`;
    try { await navigator.clipboard.writeText(url); e.target.textContent = t("tersalin"); } catch (err) { prompt(t("salin_link"), url); } };
}
function unduhCsv(p, d) {
  const id = S0.lang === "id";
  const baris = [
    `# ${id ? "Lokasi" : "Location"}: ${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}; ${id ? "kedalaman" : "depth"} ${fmt(d.h, 0)} m; U_eff ${d.u?.toFixed(3)} m/s; Formzahl ${d.fz?.toFixed(2)}`,
    `# ${id ? "Sumber: GLORYS12, ERA5, GEBCO 2026, TPXO10-atlas-v2; klimatologi 2015-2024; Kelompok 18 OSPAN ITB" : "Sources: GLORYS12, ERA5, GEBCO 2026, TPXO10-atlas-v2; 2015-2024 climatology; Group 18 OSPAN ITB"}`,
    id ? "bulan,phi_J_m3,kategori,phi_salinitas_J_m3,salinitas_permukaan_psu,fluks_panas_W_m2,angin_m_s" : "month,phi_J_m3,category,phi_salinity_J_m3,surface_salinity_psu,heat_flux_W_m2,wind_m_s"];
  d.phi.forEach((x, b) => baris.push([t("bulan")[b], x, t("kelas")[d.k[b]], d.phiS[b], d.sss[b], d.Q[b], d.Wn[b]].join(",")));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([baris.join("\n")], {type: "text/csv"}));
  a.download = `laut_jawa_${p.lat.toFixed(2)}_${p.lon.toFixed(2)}.csv`; a.click(); URL.revokeObjectURL(a.href);
}

// ---------------------------------------------------------------- simulasi (panel 6)
const SLIDER = {Q: [-20, 150, 1, "W/m²"], W: [1, 9, 0.1, "m/s"], U: [0, 0.6, 0.01, "m/s"], h: [5, 100, 1, "m"], dS: [0, 3, 0.1, "psu"]};
S0.sim = {Q: 50, W: 3.3, U: 0.24, h: 36, dS: 0};
function siapkanSimulasi() {
  const b = S0.D.S.budget.domain;
  S0.sim = {Q: Math.round(b.Q[3]), W: +b.W[3].toFixed(1), U: +b.U_eff[3].toFixed(2), h: Math.round(b.h[3]), dS: 0};
}
function isiSimulasi(Q, Wv, U, h, dS) { S0.sim = {Q: Math.round(Q), W: +(+Wv).toFixed(1), U: +(+U).toFixed(2), h: Math.round(h), dS}; renderSimulasi(); }
function renderSimulasi() {
  if (!S0.D) return;
  $("simInputs").innerHTML = Object.entries(SLIDER).map(([k, [lo, hi, st, sat]]) => `
    <div class="slider"><div class="atas"><label for="s_${k}">${t("sim_label")[k]}</label><output id="o_${k}">${fmt(S0.sim[k], st < 1 ? (st < .1 ? 2 : 1) : 0)} ${sat}</output></div>
    <input type="range" id="s_${k}" min="${lo}" max="${hi}" step="${st}" value="${S0.sim[k]}"><div class="petunjuk">${t("sim_hint")[k]}</div></div>`).join("");
  Object.keys(SLIDER).forEach(k => $(`s_${k}`).addEventListener("input", e => {
    S0.sim[k] = +e.target.value; const st = SLIDER[k][2];
    $(`o_${k}`).textContent = `${fmt(S0.sim[k], st < 1 ? (st < .1 ? 2 : 1) : 0)} ${SLIDER[k][3]}`; hitungSimulasi(); }));
  const b = S0.D.S.budget.domain, nb = t("bulan");
  const pres = [[nb[3], 3], [nb[7], 7], [nb[0], 0]];
  $("presetBtns").innerHTML = pres.map(([n, i]) => `<button type="button" class="btn kecil" data-p="${i}">${n}</button>`).join("") +
    (S0.titik && S0.titik.laut ? `<button type="button" class="btn kecil" data-p="titik">${t("sim_preset_titik")}</button>` : "");
  $("presetBtns").querySelectorAll("button").forEach(x => x.onclick = () => {
    if (x.dataset.p === "titik") { const d = dataTitik(); isiSimulasi(d.Q[d.m], d.Wn[d.m], d.u, d.h, 0); }
    else { const i = +x.dataset.p; isiSimulasi(b.Q[i], b.W[i], b.U_eff[i], b.h[i], 0); } });
  $("gaugeKiri").textContent = t("sim_ujung")[0]; $("gaugeKanan").textContent = t("sim_ujung")[1];
  hitungSimulasi();
}
function hitungSimulasi() {
  const C = S0.D.C, {Q, W: Wv, U, h, dS} = S0.sim, h1 = Math.min(10, h / 2);
  const heat = C.ALPHA * C.G * Q / (2 * C.CP);
  const wind = C.DELTA_WIND * C.KS_WIND * C.RHO_A * (6 / Math.PI) * Wv ** 3 / h;
  const tide = C.EPS_TIDE * C.K_BED * C.RHO0 * (4 / (3 * Math.PI)) * U ** 3 / h;
  const dphi = (heat - wind - tide) * 30.44 * 86400;
  const phiFW = C.G * C.RHO0 * C.BETA_S * dS * h1 * (h - h1) / (2 * h);
  const total = dphi + phiFW, naik = total > 0;
  $("gaugeMark").style.left = `${Math.max(0, Math.min(100, 50 + total / 1.2))}%`;
  $("simHasil").innerHTML = t("sim_hasil")(naik);
  const lhu3 = U > 0 ? Math.log10(h / U ** 3) : Infinity;
  $("simPasut").textContent = t("sim_pasut")(lhu3 < C.LOG_HU3_KRITIS);
  const id = S0.lang === "id";
  $("simRinci").innerHTML = `<table class="data">
    <tr><td>${id ? "Pemanasan" : "Heating"}, αgQ/(2c<sub>p</sub>)</td><td class="num">+${fmt(heat * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Pengadukan angin" : "Wind mixing"}, δk<sub>s</sub>ρ<sub>a</sub>(6/π)W³/h</td><td class="num">−${fmt(wind * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Pengadukan pasut" : "Tidal mixing"}, εkρ(4/3π)Û³/h</td><td class="num">−${fmt(tide * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Perubahan φ dalam sebulan" : "Change in φ over a month"}</td><td class="num">${dphi >= 0 ? "+" : ""}${fmt(dphi, 1)} J/m³</td></tr>
    <tr><td>${id ? `φ dari lapisan tawar ${fmt(h1, 0)} m, gΔρh₁h₂/(2h)` : `φ from a ${fmt(h1, 0)} m fresh layer, gΔρh₁h₂/(2h)`}</td><td class="num">+${fmt(phiFW, 1)} J/m³</td></tr>
    <tr><td>log₁₀(h/Û³)</td><td class="num">${fmt(lhu3, 2)} (${id ? "kritis" : "critical"} ${fmt(C.LOG_HU3_KRITIS, 1)})</td></tr></table>
    <p class="kecil">${id ? "Rumus budget φ dan kriteria Simpson–Hunter dari Materi 7 Oseanografi Pantai; konstanta di data/konstanta.json. Nilai negatif berarti kemampuan mengaduk melebihi yang dibutuhkan; φ tidak bisa di bawah nol." :
      "φ budget and Simpson–Hunter criterion from Coastal Oceanography Lecture 7; constants in data/konstanta.json. A negative value means mixing capacity exceeds what is needed; φ cannot go below zero."}</p>`;
}

// ---------------------------------------------------------------- teknis (panel 3, 4, 5, 7, 8)
const TX = {
  id: {stasiun_cap: s => `${s.nama}, 2024, waktu UTC. Sensor ${s.sensor}, jam valid ${fmt(s.jam_valid_pct)}%, Formzahl ${fmt(s.formzahl, 2)} (${s.tipe}). Sumber IOC/VLIZ, stasiun BIG–GFZ. Stasiun SRGI (Cirebon dan sisi Kalimantan) ada di bagian validasi di bawah.`,
       spek_cap: "Spektrum energi muka laut. Garis titik menandai O1, K1, M2, S2.",
       tabel_h: ["Komponen", "Amplitudo stasiun (m)", "Fase (°)", "Amplitudo TPXO (m)", "Selisih fase (°)"],
       tabel_cat: km => `Fase Greenwich (UTC). TPXO diambil di titik laut terdekat, ${km} km dari stasiun.`,
       seri: ["Pengamatan per jam", "Prediksi harmonik", "Residu", "Residu terfilter 25 jam"], yts: "Muka laut relatif (m)",
       pred_cat: "Prediksi disalin dari proposal yang dikumpulkan 2 Desember 2026 dan tidak diubah. Kolom hasil dihitung dari data.",
       pred_h: ["Hipotesis", "Prediksi di proposal", "Hasil dari data", "Status"], status: {"cocok": "cocok", "sebagian": "sebagian", "tidak cocok": "tidak cocok"},
       cap: ["φ menurut kedalaman: perairan 60–100 m berlapis sepanjang tahun; perairan < 20 m hampir selalu teraduk.",
             "Suku budget φ rata-rata domain: pemanasan hanya mengalahkan pengadukan pada masa peralihan.",
             "Sumbangan suhu dan salinitas pada φ: sekitar separuh lapisan berasal dari air tawar."],
       leg2: ["Pemanasan (+)", "Angin (−)", "Pasut (−)"], leg3: ["Suhu", "Salinitas"]},
  en: {stasiun_cap: s => `${s.nama}, 2024, UTC. Sensor ${s.sensor}, valid hours ${fmt(s.jam_valid_pct)}%, Formzahl ${fmt(s.formzahl, 2)}. Source IOC/VLIZ, BIG–GFZ station.`,
       spek_cap: "Sea-level energy spectrum. Dotted lines mark O1, K1, M2, S2.",
       tabel_h: ["Constituent", "Station amplitude (m)", "Phase (°)", "TPXO amplitude (m)", "Phase difference (°)"],
       tabel_cat: km => `Greenwich phase (UTC). TPXO taken at the nearest sea point, ${km} km from the station.`,
       seri: ["Hourly observation", "Harmonic prediction", "Residual", "25-hour filtered residual"], yts: "Relative sea level (m)",
       pred_cat: "Predictions are copied from the proposal submitted on 2 December 2026 and were not changed. The result column is computed from data.",
       pred_h: ["Hypothesis", "Prediction in proposal", "Result from data", "Status"], status: {"cocok": "match", "sebagian": "partial", "tidak cocok": "no match"},
       cap: ["φ by depth: 60–100 m water is layered all year; < 20 m water is almost always mixed.",
             "φ budget terms, domain mean: heating beats mixing only in the transition months.",
             "Temperature and salinity contributions to φ: about half of the layering comes from fresh water."],
       leg2: ["Heating (+)", "Wind (−)", "Tide (−)"], leg3: ["Temperature", "Salinity"]}};
function renderTeknis() {
  if (S0.teknisDigambar || !S0.D) return; S0.teknisDigambar = true;
  const {R, S, ST, P, D} = S0.D, x = TX[S0.lang], id = S0.lang === "id", BLN = t("bln");
  const ix = s => T.id.bln.indexOf(s), nb = s => BLN[ix(s)];
  $("panelList").innerHTML = `<table class="data"><tr><th>#</th><th>${id ? "Panel wajib" : "Required panel"}</th><th>${id ? "Letak" : "Location"}</th></tr>` +
    t("panel_list").map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("") + "</table>";
  // stasiun
  const sel = $("stasiunSel"); sel.innerHTML = ""; ST.forEach((s, i) => sel.add(new Option(s.nama, i)));
  const KONST = {O1: .9295, K1: 1.0027, M2: 1.9323, S2: 2.0};
  const gambarStasiun = () => {
    const s = ST[+sel.value];
    $("tsCap").textContent = x.stasiun_cap(s); $("spekCap").textContent = x.spek_cap;
    Plotly.react("tsPlot", [
      {x: s.waktu, y: s.obs, name: x.seri[0], line: {width: 1, color: W.deep}},
      {x: s.waktu, y: s.pred, name: x.seri[1], line: {width: 1, color: W.ochre}, visible: "legendonly"},
      {x: s.waktu, y: s.resid, name: x.seri[2], line: {width: .8, color: W.grey}},
      {x: s.waktu, y: s.resid_lowpass, name: x.seri[3], line: {width: 2, color: W.mark}}],
      LAY({legend: {orientation: "h", y: 1.12}, margin: {l: 56, r: 12, t: 40, b: 30}, yaxis: {title: x.yts, gridcolor: GRID}, xaxis: {rangeslider: {visible: true, thickness: .08}, gridcolor: GRID}}), PLOT);
    Plotly.react("spekPlot", [{x: s.spektrum.cpd, y: s.spektrum.psd, line: {color: W.deep}}],
      LAY({xaxis: {type: "log", title: id ? "Frekuensi (siklus per hari)" : "Frequency (cycles per day)", gridcolor: GRID},
        yaxis: {type: "log", title: "PSD (m²/cpd)", gridcolor: GRID}, showlegend: false,
        shapes: Object.values(KONST).map(f => ({type: "line", x0: f, x1: f, yref: "paper", y0: 0, y1: 1, line: {dash: "dot", width: 1, color: W.grey}})),
        annotations: Object.entries(KONST).map(([n, f], i) => ({x: Math.log10(f), y: 1 - .07 * i, yref: "paper", text: n, showarrow: false, font: {size: 10}}))}), PLOT);
    const v = Object.fromEntries(s.validasi.map(r => [r.konstituen, r]));
    $("harmTabel").innerHTML = `<table class="data"><tr>${x.tabel_h.map(h => `<th>${h}</th>`).join("")}</tr>` +
      s.harmonik.filter(r => ["M2","S2","K1","O1","N2","K2","P1","Q1"].includes(r.konstituen)).map(r => { const q = v[r.konstituen];
        return `<tr><td>${r.konstituen}</td><td class="num">${fmt(r.amplitudo_m, 3)} ± ${fmt(r.amp_ci95, 3)}</td><td class="num">${fmt(r.fase_deg_utc, 0)}</td><td class="num">${q ? fmt(q.amp_tpxo_m, 3) : ""}</td><td class="num">${q ? fmt(q.selisih_fase_deg, 0) : ""}</td></tr>`; }).join("") +
      `</table><p class="kecil">${x.tabel_cat(fmt(s.validasi[0].jarak_km, 1))}</p>`;
  };
  sel.onchange = gambarStasiun; gambarStasiun();
  const LK = S0.D.LK, wl = [W.deep, W.mark, W.shoal];
  Plotly.react("lagPlot", LK.map((k, i) => ({x: k.lag, y: k.r, name: k.pasangan, line: {color: wl[i], width: 2}})),
    LAY({xaxis: {title: id ? "Lag (jam; positif = stasiun kedua tertinggal)" : "Lag (hours; positive = second station lags)", gridcolor: GRID, zerolinecolor: W.ink},
      yaxis: {title: id ? "Korelasi" : "Correlation", gridcolor: GRID, range: [-0.3, 1]}}), PLOT);
  $("lagCap").textContent = (id ? "Residu muka laut terfilter 25 jam dikurangi rerata 20 hari (variasi 1–20 hari akibat angin dan cuaca), 1 Jan – 15 Nov 2024. " : "Sea-level residuals, 25-hour filtered minus a 20-day mean (1–20 day variability from wind and weather), 1 Jan – 15 Nov 2024. ") +
    LK.map(k => `${k.pasangan}: r = ${fmt(k.r_maks, 2)}, lag ${k.lag_terbaik} ${id ? "jam" : "h"}, ${k.jarak_km} km`).join("; ") +
    (id ? ". Ketiga stasiun naik-turun hampir bersamaan (selisih ≤ 2 jam), tanda bahwa angin menggerakkan muka laut di seluruh pantai utara Jawa sekaligus; Surabaya sedikit mendahului Semarang, searah perambatan ke barat. Resolusi data per jam membatasi ketelitian lag. Sumber: data_derived/lagkorelasi_residu.csv."
        : ". All three stations rise and fall almost together (≤ 2 h apart), a sign that wind drives sea level along the whole north Java coast at once; Surabaya slightly leads Semarang, consistent with westward propagation. Hourly data limit lag precision. Source: data_derived/lagkorelasi_residu.csv.");
  $("rekom").innerHTML = id ? `<p>Hasil dashboard ini berasal dari model dan data satelit. Agar bisa dipakai untuk keputusan pengelolaan, kami menyarankan pengukuran berikut:</p><ol>
    <li><b>Profil CTD dan oksigen terlarut</b> di sepanjang garis dari pantai ke perairan lebih dari 40 m di bagian tengah dan timur, setiap bulan pada Maret–Mei dan Oktober–November, dibandingkan dengan Juli–Agustus. Ini menguji langsung apakah air dasar kekurangan oksigen saat berlapis.</li>
    <li><b>Mooring dekat dasar</b> (sensor suhu, salinitas, dan oksigen) minimal satu tahun di satu atau dua lokasi yang berlapis kuat, untuk melihat kapan lapisan terbentuk dan pecah.</li>
    <li><b>Pengukuran arus (ADCP)</b> di wilayah yang menurut peta teraduk pasut, untuk memeriksa kecepatan arus pasut dan letak front h/U³.</li>
    <li><b>Data pasut setahun penuh</b> dari stasiun BIG di sisi Kalimantan, agar konstanta harmonik bisa dibandingkan dengan model.</li>
    <li><b>Salinitas permukaan dan dekat dasar</b> di sekitar Selat Karimata pada musim barat, untuk mengukur sumbangan air tawar.</li>
    <li><b>Catatan hasil tangkapan ikan dasar</b> per bulan dan per lokasi dari nelayan atau pelabuhan perikanan, untuk dicocokkan dengan peta lapisan air.</li></ol>`
    : `<p>The results here come from models and satellite data. To support management decisions, we recommend these measurements:</p><ol>
    <li><b>CTD and dissolved-oxygen profiles</b> along lines from the coast into water deeper than 40 m in the central and eastern sea, monthly in March–May and October–November, compared with July–August. This directly tests whether bottom water loses oxygen when layered.</li>
    <li><b>A near-bottom mooring</b> (temperature, salinity, and oxygen sensors) for at least one year at one or two strongly layered sites, to see when layering forms and breaks down.</li>
    <li><b>Current measurements (ADCP)</b> where the map shows tidal mixing, to check tidal current speed and the h/U³ front position.</li>
    <li><b>A full year of tide data</b> from BIG stations on the Kalimantan side, so harmonic constants can be compared with the model.</li>
    <li><b>Surface and near-bottom salinity</b> around the Karimata Strait in the west monsoon, to measure the freshwater contribution.</li>
    <li><b>Bottom-fish catch records</b> by month and location from fishers or fishing ports, to compare with the layering maps.</li></ol>`;
  // validasi SRGI sisi Kalimantan
  const SR = S0.D.SR;
  $("srgiIntro").textContent = id
    ? "Data 1 menit dari SRGI BIG hanya tersedia sekitar 2,3 hari, terlalu pendek untuk analisis harmonik. Karena itu pengamatan per jam dibandingkan langsung dengan prediksi TPXO10-atlas-v2 di titik laut terdekat (M2, S2, K1, O1, ditambah P1, K2, N2, Q1 yang disimpulkan dari rasio setimbang). Rata-rata kedua deret dibuang karena datumnya berbeda. Waktu file SRGI dianggap UTC, sesuai tampilan web SRGI; pada 4 dari 5 stasiun pergeseran 0 jam memang memberi selisih terkecil."
    : "SRGI BIG 1-minute data cover only about 2.3 days, too short for harmonic analysis. Hourly observations are therefore compared directly with TPXO10-atlas-v2 predictions at the nearest sea point (M2, S2, K1, O1, plus P1, K2, N2, Q1 inferred from equilibrium ratios). The mean of both series is removed because the datums differ. SRGI file times are taken as UTC, as shown on the SRGI website; at 4 of 5 stations a 0-hour shift indeed gives the smallest difference.";
  const tlt = SR.map(s => s.telat_menit), rtg = SR.map(s => Math.round(100 * (1 - s.tunggang_tpxo / s.tunggang_obs)));
  S0.srgiRingkas = {tmin: Math.min(...tlt), tmax: Math.max(...tlt), gmin: Math.min(...rtg), gmax: Math.max(...rtg)};
  const hs = id ? ["Stasiun", "Sensor", "Jam data", "Jarak ke titik TPXO (km)", "Simpangan baku pengamatan (cm)", "RMSE (cm)", "Korelasi", "Rasio simpangan TPXO/pengamatan", "RMSE hanya 4 komponen (cm)", "Beda waktu TPXO (menit; + terlambat)", "Tunggang pengamatan / TPXO (m)", "Formzahl TPXO"]
               : ["Station", "Sensor", "Hours of data", "Distance to TPXO point (km)", "Observed std. dev. (cm)", "RMSE (cm)", "Correlation", "TPXO/observed std. ratio", "RMSE, 4 constituents only (cm)", "TPXO timing (minutes; + late)", "Observed / TPXO range (m)", "TPXO Formzahl"];
  $("srgiTabel").innerHTML = `<table class="data"><tr>${hs.map(h => `<th>${h}</th>`).join("")}</tr>` + SR.map(s => `<tr><td>${s.nama}</td><td>${s.sensor}</td><td class="num">${s.jam_valid}</td><td class="num">${fmt(s.jarak_km)}</td><td class="num">${fmt(s.std_obs_cm)}</td><td class="num">${fmt(s.rmse_cm)}</td><td class="num">${fmt(s.korelasi, 2)}</td><td class="num">${fmt(s.rasio_std, 2)}</td><td class="num">${fmt(s.rmse4_cm)}</td><td class="num">${s.telat_menit}</td><td class="num">${fmt(s.tunggang_obs, 2)} / ${fmt(s.tunggang_tpxo, 2)}</td><td class="num">${fmt(s.formzahl, 2)}</td></tr>`).join("") + "</table>";
  const sel2 = $("srgiSel"); sel2.innerHTML = ""; SR.forEach((s, i) => sel2.add(new Option(s.nama, i)));
  const gambarSrgi = () => { const s = SR[+sel2.value];
    Plotly.react("srgiPlot", [{x: s.waktu, y: s.obs, name: id ? "Pengamatan SRGI (rata-rata per jam)" : "SRGI observation (hourly mean)", mode: "lines+markers", line: {color: W.deep, width: 2}, marker: {size: 4}},
      {x: s.waktu, y: s.tpxo, name: id ? "Prediksi TPXO" : "TPXO prediction", line: {color: W.ochre, width: 2, dash: "dash"}}],
      LAY({yaxis: {title: id ? "Muka laut terhadap rata-rata (m)" : "Sea level about the mean (m)", gridcolor: GRID}}), PLOT);
    $("srgiCap").textContent = id ? `${s.nama} (${fmt(-s.lat, 2)}° LS, ${fmt(s.lon, 2)}° BT), sensor ${s.sensor}, waktu UTC. RMSE ${fmt(s.rmse_cm)} cm dari simpangan baku ${fmt(s.std_obs_cm)} cm; korelasi ${fmt(s.korelasi, 2)}. Sumber: SRGI BIG, diolah 02_process/p1c_srgi_validasi.py.`
      : `${s.nama} (${fmt(-s.lat, 2)}° S, ${fmt(s.lon, 2)}° E), sensor ${s.sensor}, UTC. RMSE ${fmt(s.rmse_cm)} cm against a standard deviation of ${fmt(s.std_obs_cm)} cm; correlation ${fmt(s.korelasi, 2)}. Source: SRGI BIG, processed by 02_process/p1c_srgi_validasi.py.`; };
  sel2.onchange = gambarSrgi; gambarSrgi();
  // prediksi vs hasil
  const kar = S.wilayah_sss_phiS, ek = S.ekman, imax = a => a.indexOf(Math.max(...a.filter(z => z !== null)));
  const zos = ek.zos_glorys_koli_cm.map((_, i) => (ek.zos_glorys_koli_cm[i] + ek.zos_glorys_sema_cm[i] + ek.zos_glorys_sura_cm[i]) / 3);
  const H = id ? {
    bulan_berlapis: `Puncak φ pada ${R.phi_maks_bulan} (${fmt(R.phi_maks)} J/m³) dan ${R.phi_maks2_bulan} (${fmt(R.phi_maks2)}). Pemanasan melebihi pengadukan pada ${R.bulan_panas_menang.join(", ")}.`,
    laju_phi: `Kenaikan φ di GLORYS paling cepat hanya +${fmt(R.dphi_glorys_maks)} J/m³ per bulan; budget 1-D dengan arus TPXO memberi +${fmt(R.dphi_pred_maks)}.`,
    phi_monsun: `φ rata-rata tidak pernah nol (terendah ${fmt(R.phi_min)} J/m³ pada ${R.phi_min_bulan}). Agustus: perairan 60–100 m ${fmt(R.phi_dalam_agu)} J/m³, perairan < 20 m ${fmt(R.phi_dangkal_agu)}.`,
    pasut_vs_angin: `Pasut ${fmt(R.pasut_rata)} vs angin ${fmt(R.angin_min)}–${fmt(R.angin_maks)} (×10⁻⁶ W/m³). Angin tetap menang; saat peralihan pasut mencapai ${R.rasio_pasut_angin_peralihan}% angin.`,
    ueff: `U_eff median ${fmt(R.ueff_median, 2)} m/s dari TPXO10-atlas-v2 (M2, S2, K1, O1), sekitar ${fmt(R.ueff_median / .1, 1)} kali prediksi.`,
    teraduk_pasut: `${R.persen_teraduk_pasut}% luas teraduk pasut (${R.persen_teraduk_25}–${R.persen_teraduk_30}% untuk batas 2,5–3,0), di selat dan pantai dangkal.`,
    phi_wilayah: `April: barat ${fmt(R.phi_barat_apr)}, timur ${fmt(R.phi_timur_apr)} J/m³; perairan 60–100 m ${fmt(R.phi_dalam_apr)} vs < 20 m ${fmt(R.phi_dangkal_apr)}.`,
    karimata: `φ salinitas barat tertinggi ${fmt(Math.max(...kar.barat.phi_S))} J/m³ (${BLN[imax(kar.barat.phi_S)]}); terbesar justru di timur, ${fmt(Math.max(...kar.timur.phi_S))} J/m³ (${BLN[imax(kar.timur.phi_S)]}). Transpor Karimata GLORYS ${fmt(R.karimata_Qv, 2)} Sv; terukur −0,78 ± 0,12 Sv (Xu dkk., 2021).`,
    formzahl: `${R.persen_diurnal}% luas memiliki Formzahl > 1,5. Amfidromik M2 di ${fmt(-R.amf_m2_lat, 2)}° LS, ${fmt(R.amf_m2_lon, 2)}° BT.`,
    ekman: `Transpor terbesar ${fmt(Math.max(...ek.M_ke_selatan_m2s), 2)} m²/s ke selatan (${BLN[imax(ek.M_ke_selatan_m2s)]}; dari angin bulanan). Muka laut GLORYS dekat stasiun tertinggi pada ${BLN[imax(zos)]}.`
  } : {
    bulan_berlapis: `φ peaks in ${nb(R.phi_maks_bulan)} (${fmt(R.phi_maks)} J/m³) and ${nb(R.phi_maks2_bulan)} (${fmt(R.phi_maks2)}). Heating exceeds mixing in ${R.bulan_panas_menang.map(nb).join(", ")}.`,
    laju_phi: `φ in GLORYS rises at most +${fmt(R.dphi_glorys_maks)} J/m³ per month; the 1-D budget with TPXO currents gives +${fmt(R.dphi_pred_maks)}.`,
    phi_monsun: `Mean φ is never zero (lowest ${fmt(R.phi_min)} J/m³ in ${nb(R.phi_min_bulan)}). August: 60–100 m water ${fmt(R.phi_dalam_agu)} J/m³, < 20 m water ${fmt(R.phi_dangkal_agu)}.`,
    pasut_vs_angin: `Tide ${fmt(R.pasut_rata)} vs wind ${fmt(R.angin_min)}–${fmt(R.angin_maks)} (×10⁻⁶ W/m³). Wind still dominates; in transition months tidal mixing reaches ${R.rasio_pasut_angin_peralihan}% of wind.`,
    ueff: `Median U_eff ${fmt(R.ueff_median, 2)} m/s from TPXO10-atlas-v2 (M2, S2, K1, O1), about ${fmt(R.ueff_median / .1, 1)} times the prediction.`,
    teraduk_pasut: `${R.persen_teraduk_pasut}% of the area is tidally mixed (${R.persen_teraduk_25}–${R.persen_teraduk_30}% for thresholds 2.5–3.0), in straits and shallow coasts.`,
    phi_wilayah: `April: west ${fmt(R.phi_barat_apr)}, east ${fmt(R.phi_timur_apr)} J/m³; 60–100 m water ${fmt(R.phi_dalam_apr)} vs < 20 m ${fmt(R.phi_dangkal_apr)}.`,
    karimata: `Western salinity φ peaks at ${fmt(Math.max(...kar.barat.phi_S))} J/m³ (${BLN[imax(kar.barat.phi_S)]}); the largest is in the east, ${fmt(Math.max(...kar.timur.phi_S))} J/m³ (${BLN[imax(kar.timur.phi_S)]}). GLORYS Karimata transport ${fmt(R.karimata_Qv, 2)} Sv; measured −0.78 ± 0.12 Sv (Xu et al., 2021).`,
    formzahl: `${R.persen_diurnal}% of the area has Formzahl > 1.5. M2 amphidrome at ${fmt(-R.amf_m2_lat, 2)}° S, ${fmt(R.amf_m2_lon, 2)}° E.`,
    ekman: `Largest transport ${fmt(Math.max(...ek.M_ke_selatan_m2s), 2)} m²/s southward (${BLN[imax(ek.M_ke_selatan_m2s)]}; from monthly winds). GLORYS sea level near the stations peaks in ${BLN[imax(zos)]}.`};
  const PRED_EN = {"H2-bulan": "Layered in the March–April and October–November transitions; mixed in the monsoons",
    "H2-laju": "φ rises ~33–41 J/m³ per month in the transitions", "monsun-nol": "In the monsoons wind wins and the column is mixed (φ near 0)",
    "H1": "Wind is the main mixer; the tidal term is two orders smaller than wind", "U": "Tidal current speed Û ≈ 0.1 m/s",
    "Ukrit": "Tidal fronts only in straits/coasts with Û > 0.27–0.50 m/s", "H3": "Strongest layering in the deep central–east (h ≳ 40 m); shallow coasts mixed",
    "H4": "Karimata fresh water adds salinity layering in the west in the west monsoon (order ~28 J/m³)",
    "cotidal": "K1 > M2 (Formzahl > 1.5) over most of the Java Sea; weak rotation (R ≈ 1,500 km)",
    "ekman": "East wind (July) → ~3.1 m²/s southward transport, raising sea level on the north Java coast"};
  $("prediksiCatatan").textContent = x.pred_cat;
  $("prediksiTabel").innerHTML = `<table class="data"><tr>${x.pred_h.map(h => `<th>${h}</th>`).join("")}</tr>` + P.butir.map(b => {
    const cls = b.status.startsWith("tidak") ? "tidak" : b.status;
    const hip = id ? b.hipotesis : b.hipotesis.replace("Hipotesis", "Hypothesis");
    return `<tr><td>${hip}</td><td>${id ? b.prediksi : PRED_EN[b.id]}</td><td>${H[b.hasil]}</td><td><span class="status ${cls}">${x.status[b.status]}</span></td></tr>`; }).join("") + "</table>";
  // skenario tambahan (panel 7): ENSO
  const SK = S0.D.SK, kp = (per, v) => SK.komposit.find(r => r.periode.startsWith(per) && r.variabel === v);
  const pv = p => p < 0.001 ? "< 0,001".replace(",", id ? "," : ".") : "= " + fmt(p, 2 + (p < 0.01 ? 1 : 0));
  const sd = kp("semua", "phi_dalam"), sq = kp("semua", "Q"), sw = kp("semua", "W"), ss = kp("semua", "phi_S"), st = kp("semua", "phi_T"), pd_ = kp("peralihan", "phi_dalam");
  const terbaik = v => SK.lag.reduce((p, c) => c[v] > p[v] ? c : p), l0 = SK.lag[0], lb = terbaik("phi_dalam");
  const dekat = SK.lag.filter(r => r.phi_dalam >= lb.phi_dalam - 0.01).map(r => r.lag_bulan), lr = dekat.length > 1 ? `${Math.min(...dekat)}–${Math.max(...dekat)}` : `${lb.lag_bulan}`;
  const lT = terbaik("phi_T"), lS = terbaik("phi_S"), bln0 = t("bulan")[(11 + Math.min(...dekat)) % 12], bln1 = t("bulan")[(11 + Math.max(...dekat)) % 12];
  const sg = x => (x > 0 ? "+" : "") + fmt(x, 1), persen = Math.round(100 * sd.beda_elnino_lanina / SK.phi_dalam_rentang_musiman);
  $("skenario").innerHTML = id ? `<p><b>Pertanyaan:</b> apakah kondisi air dasar yang buruk berubah saat El Niño atau La Niña?</p>
    <p class="putusan"><b>Jawaban: sedikit.</b> Pada bulan El Niño, φ perairan 60–100 m rata-rata ${sg(sd.elnino_rata)} J/m³ dari normal, sedangkan pada bulan La Niña ${sg(sd.lanina_rata)} J/m³. Selisihnya ${fmt(sd.beda_elnino_lanina, 1)} J/m³ (p ${pv(sd.p_welch)}), sekitar ${persen}% dari rentang musiman (${fmt(SK.phi_dalam_rentang_musiman, 1)} J/m³).</p>
    <p>Penyebab utamanya <b>pemanasan</b>: fluks panas ke laut ${sg(sq.elnino_rata)} W/m² saat El Niño dan ${sg(sq.lanina_rata)} W/m² saat La Niña (p ${pv(sq.p_welch)}), sehingga bagian suhu φ ikut naik (p ${pv(st.p_welch)}). Angin tidak berbeda nyata (selisih ${fmt(sw.beda_elnino_lanina, 2)} m/s, p ${pv(sw.p_welch)}), begitu pula bagian salinitas φ (p ${pv(ss.p_welch)}). Pada masa peralihan (Mar–Mei, Okt–Nov) selisih φ perairan dalam ${fmt(pd_.beda_elnino_lanina, 1)} J/m³ dan tidak nyata secara statistik (p ${pv(pd_.p_welch)}).</p>
    <p><b>Responsnya tertunda.</b> Korelasi ONI dengan anomali φ perairan dalam paling kuat ${lr} bulan kemudian (r = ${fmt(lb.phi_dalam, 2)}), jauh lebih kuat daripada pada bulan yang sama (r = ${fmt(l0.phi_dalam, 2)}). Fluks panas merespons langsung (r = ${fmt(l0.Q, 2)} tanpa jeda); bagian suhu φ memuncak sekitar ${lT.lag_bulan} bulan setelah ONI (r = ${fmt(lT.phi_T, 2)}) dan bagian salinitas sekitar ${lS.lag_bulan} bulan (r = ${fmt(lS.phi_S, 2)}). Penyebab respons salinitas belum kami telusuri karena data curah hujan tidak diunduh. Grafik kiri memperlihatkan pola ini: anomali positif terbesar muncul pertengahan 2016 dan awal 2024, setelah puncak El Niño 2015 dan 2023.</p>
    <p><b>Artinya untuk pemantauan:</b> indeks ONI bisa dipakai sebagai peringatan dini sekitar ${lr} bulan sebelumnya. El Niño yang memuncak sekitar Desember paling terasa di perairan dalam sekitar ${bln0}–${bln1}, di akhir masa peralihan pertama. Meski begitu, irama musim tetap jauh lebih menentukan daripada ENSO.</p>`
    : `<p><b>Question:</b> do poor bottom-water conditions change during El Niño or La Niña?</p>
    <p class="putusan"><b>Answer: slightly.</b> In El Niño months, φ in 60–100 m water averages ${sg(sd.elnino_rata)} J/m³ from normal, and ${sg(sd.lanina_rata)} J/m³ in La Niña months. The difference is ${fmt(sd.beda_elnino_lanina, 1)} J/m³ (p ${pv(sd.p_welch)}), about ${persen}% of the seasonal range (${fmt(SK.phi_dalam_rentang_musiman, 1)} J/m³).</p>
    <p>The main cause is <b>heating</b>: heat flux into the sea is ${sg(sq.elnino_rata)} W/m² in El Niño and ${sg(sq.lanina_rata)} W/m² in La Niña (p ${pv(sq.p_welch)}), so the temperature part of φ rises (p ${pv(st.p_welch)}). Wind does not differ significantly (difference ${fmt(sw.beda_elnino_lanina, 2)} m/s, p ${pv(sw.p_welch)}), nor does the salinity part of φ (p ${pv(ss.p_welch)}). In the transition months (Mar–May, Oct–Nov) the deep-water φ difference is ${fmt(pd_.beda_elnino_lanina, 1)} J/m³ and not statistically significant (p ${pv(pd_.p_welch)}).</p>
    <p><b>The response is delayed.</b> The correlation between ONI and the deep-water φ anomaly is strongest ${lr} months later (r = ${fmt(lb.phi_dalam, 2)}), much stronger than in the same month (r = ${fmt(l0.phi_dalam, 2)}). Heat flux responds immediately (r = ${fmt(l0.Q, 2)} with no lag); the temperature part of φ peaks about ${lT.lag_bulan} months after ONI (r = ${fmt(lT.phi_T, 2)}) and the salinity part about ${lS.lag_bulan} months after (r = ${fmt(lS.phi_S, 2)}). We have not traced the cause of the salinity response because rainfall data were not downloaded. The left chart shows the pattern: the largest positive anomalies appear in mid-2016 and early 2024, after the 2015 and 2023 El Niño peaks.</p>
    <p><b>For monitoring:</b> the ONI index can serve as an early warning about ${lr} months ahead. An El Niño peaking around December is felt most in deep water around ${bln0}–${bln1}, at the end of the first transition season. Still, the seasonal cycle matters far more than ENSO.</p>`;
  const FW = {"El Niño": "#C2410C", "La Niña": W.deep, "Netral": W.grey}, FN = f => id ? f : (f === "Netral" ? "Neutral" : f);
  Plotly.react("skenPlot1", [{x: SK.waktu, y: SK.phi_dalam_anom, type: "bar", name: id ? "Anomali φ perairan 60–100 m" : "φ anomaly, 60–100 m water",
      marker: {color: SK.fase.map(f => FW[f])}, hovertext: SK.fase.map(FN)},
    {x: SK.waktu, y: SK.oni, name: "ONI", yaxis: "y2", line: {color: W.ink, width: 1.5}}],
    LAY({yaxis: {title: "J/m³", gridcolor: GRID, zerolinecolor: W.ink}, yaxis2: {title: "ONI (°C)", overlaying: "y", side: "right", showgrid: false, zeroline: false},
      margin: {l: 56, r: 50, t: 8, b: 44}}), PLOT);
  const fs = ["El Niño", "Netral", "La Niña"], kol = {"El Niño": "elnino_rata", "Netral": "netral_rata", "La Niña": "lanina_rata"};
  Plotly.react("skenPlot2", fs.map(f => ({x: id ? ["Semua bulan", "Masa peralihan"] : ["All months", "Transition months"], y: [sd[kol[f]], pd_[kol[f]]], type: "bar", name: FN(f), marker: {color: FW[f]}})),
    LAY({barmode: "group", yaxis: {title: id ? "Anomali φ perairan 60–100 m (J/m³)" : "φ anomaly, 60–100 m water (J/m³)", gridcolor: GRID, zerolinecolor: W.ink}}), PLOT);
  $("skenCap1").textContent = id ? "Anomali φ bulanan perairan 60–100 m (warna batang = fase ENSO: oranye El Niño, biru La Niña, abu netral) dan indeks ONI, 2015–2024." : "Monthly φ anomaly in 60–100 m water (bar colour = ENSO phase: orange El Niño, blue La Niña, grey neutral) and the ONI index, 2015–2024.";
  $("skenCap2").textContent = id ? `Rata-rata anomali per fase. Jumlah bulan: El Niño ${sd.elnino_n}, netral ${sd.netral_n}, La Niña ${sd.lanina_n}.` : `Mean anomaly by phase. Months: El Niño ${sd.elnino_n}, neutral ${sd.netral_n}, La Niña ${sd.lanina_n}.`;
  $("skenCatatan").innerHTML = id ? `<p><b>Metode.</b> Fase ENSO dari indeks ONI NOAA CPC: El Niño bila ONI ≥ +0,5 °C dan La Niña bila ≤ −0,5 °C selama minimal lima musim berurutan. Anomali = nilai bulan itu dikurangi rata-rata bulan yang sama 2015–2024. Selisih El Niño dan La Niña diuji dengan uji t Welch. Sumber: <code>02_process/p7_skenario_enso.py</code>, <code>data_derived/skenario_enso_bulanan.csv</code> dan <code>skenario_enso_komposit.csv</code>.</p>
    <p><b>Keterbatasan.</b> Hanya 10 tahun data (beberapa kejadian El Niño dan satu La Niña panjang 2021–2022). Bulan-bulan berurutan saling terkait, jadi nilai p cenderung terlalu optimis. Curah hujan tidak diunduh, sehingga pengaruh air tawar hanya dinilai dari bagian salinitas φ.</p>`
    : `<p><b>Method.</b> ENSO phase from the NOAA CPC ONI index: El Niño when ONI ≥ +0.5 °C and La Niña when ≤ −0.5 °C for at least five consecutive seasons. Anomaly = the month's value minus the 2015–2024 mean for that month. The El Niño–La Niña difference is tested with Welch's t-test. Source: <code>02_process/p7_skenario_enso.py</code>, <code>data_derived/skenario_enso_bulanan.csv</code> and <code>skenario_enso_komposit.csv</code>.</p>
    <p><b>Limitations.</b> Only 10 years of data (a few El Niño events and one long La Niña in 2021–2022). Consecutive months are correlated, so p-values are likely optimistic. Rainfall was not downloaded, so freshwater effects are judged only from the salinity part of φ.</p>`;
  // uji klaim
  $("putusan").innerHTML = id ? `Klaim <b>benar sebagian</b>. Laut Jawa teraduk penuh hanya di perairan dangkal (&lt; 20 m: φ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Perairan 60–100 m berlapis sepanjang tahun (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), paling kuat pada ${t("bulanDari")(R.phi_maks_bulan)} dan ${t("bulanDari")(R.phi_maks2_bulan)}.`
    : `The claim is <b>partly true</b>. The Java Sea is fully mixed only in shallow water (&lt; 20 m: φ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Water 60–100 m deep is layered all year (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), strongest in ${t("bulanDari")(R.phi_maks_bulan)} and ${t("bulanDari")(R.phi_maks2_bulan)}.`;
  const warnaH = [W.shoal, "#3d86a0", W.deep, W.mark];
  Plotly.react("bukti1", Object.values(S.phi_kedalaman).map((y, i) => ({x: BLN, y, name: t("kedalaman")[i], mode: "lines+markers", line: {color: warnaH[i], width: 2}, marker: {size: 5}})),
    LAY({yaxis: {title: "φ (J/m³)", gridcolor: GRID}}), PLOT);
  const b = S.budget.domain;
  Plotly.react("bukti2", [{x: BLN, y: b.pemanasan, name: x.leg2[0], type: "bar", marker: {color: W.ochre}},
    {x: BLN, y: b.angin.map(v => -v), name: x.leg2[1], type: "bar", marker: {color: W.deep}},
    {x: BLN, y: b.pasut.map(v => -v), name: x.leg2[2], type: "bar", marker: {color: W.shoal}}],
    LAY({barmode: "relative", yaxis: {title: "10⁻⁶ W/m³", gridcolor: GRID, zerolinecolor: W.ink}}), PLOT);
  Plotly.react("bukti3", [{x: BLN, y: S.phi_clim.phi_T, name: x.leg3[0], type: "bar", marker: {color: W.ochre}},
    {x: BLN, y: S.phi_clim.phi_S, name: x.leg3[1], type: "bar", marker: {color: W.deep}}],
    LAY({barmode: "stack", yaxis: {title: id ? "φ rata-rata domain (J/m³)" : "Domain-mean φ (J/m³)", gridcolor: GRID}}), PLOT);
  ["cap1", "cap2", "cap3"].forEach((c, i) => $(c).textContent = x.cap[i]);
  const sf = S.sst_front, avg = a => a.reduce((p, c) => p + c, 0) / a.length;
  $("gagal").innerHTML = id ? `<p><b>Di mana teori sederhana gagal.</b> Budget 1-D memprediksi φ naik hingga +${fmt(R.dphi_pred_maks)} J/m³ per bulan saat peralihan dan habis saat monsun, tetapi GLORYS hanya berubah paling cepat +${fmt(R.dphi_glorys_maks)} J/m³ per bulan dan tidak pernah nol: lapisan dijaga air tawar dan aliran horizontal yang tidak ada dalam teori satu dimensi.</p>
    <p>Front pasut hampir tidak tampak di suhu permukaan: gradien SST rata-rata di pita front ${fmt(avg(sf.grad_pita_front), 2)} °C per 100 km, sisi teraduk ${fmt(avg(sf.grad_sisi_teraduk), 2)}, sisi berlapis ${fmt(avg(sf.grad_sisi_berlapis), 2)}. Kriteria Simpson–Hunter dikembangkan untuk laut lintang tengah yang lapisannya ditentukan suhu; di Laut Jawa lapisan banyak ditentukan salinitas.</p><p>GLORYS12 tidak memuat forcing pasut, sehingga lapisan dekat selat berarus kuat mungkin terlalu kuat.</p>`
    : `<p><b>Where simple theory fails.</b> The 1-D budget predicts φ rising up to +${fmt(R.dphi_pred_maks)} J/m³ per month in the transitions and vanishing in the monsoons, but GLORYS changes by at most +${fmt(R.dphi_glorys_maks)} J/m³ per month and never reaches zero: layering is maintained by fresh water and horizontal flow, which one-dimensional theory ignores.</p>
    <p>Tidal fronts are barely visible in surface temperature: mean SST gradient in the front band ${fmt(avg(sf.grad_pita_front), 2)} °C per 100 km, mixed side ${fmt(avg(sf.grad_sisi_teraduk), 2)}, layered side ${fmt(avg(sf.grad_sisi_berlapis), 2)}. The Simpson–Hunter criterion was developed for mid-latitude seas where layering is set by temperature; in the Java Sea salinity matters greatly.</p><p>GLORYS12 has no tidal forcing, so layering near strong tidal straits may be overestimated.</p>`;
  // metode dan data
  $("datasetTabel").innerHTML = `<table class="data"><tr>${(id ? ["Kode", "Produk", "Versi atau resolusi", "Domain", "Periode", "Diunduh"] : ["Code", "Product", "Version or resolution", "Domain", "Period", "Downloaded"]).map(h => `<th>${h}</th>`).join("")}</tr>` +
    D.map(d => `<tr><td>${d.kode}</td><td>${d.produk}</td><td>${d.versi}</td><td>${d.domain}</td><td>${d.periode}</td><td>${d.unduh}</td></tr>`).join("") + "</table>";
  $("metodeTeks").innerHTML = id ? `<h3>Alur pengolahan</h3><ol>
    <li><b>φ bulanan</b> dari GLORYS12: ρ dengan TEOS-10, φ = (g/h)∫(ρ̄ − ρ)z dz, dipisah sumbangan suhu dan salinitas (<code>02_process/p3_phi.py</code>).</li>
    <li><b>Budget φ</b>: pemanasan dari ERA5, angin dengan ⟨W³⟩ ≈ (6/π)W̄³, pasut dengan U dari TPXO, h dari GEBCO (<code>p4_budget.py</code>).</li>
    <li><b>Cotidal</b>: TPXO10-atlas-v2, Formzahl, validasi harmonik stasiun 2024 dengan UTide (<code>p1a</code>, <code>p1b</code>, <code>p1_cotidal.py</code>).</li>
    <li><b>h/U³</b>: U<sub>eff</sub> = ((3π/4)⟨|u|³⟩)<sup>1/3</sup> dari sintesis arus M2, S2, K1, O1 selama 30 hari; front = kontur 2,7; dibanding gradien SST OSTIA (<code>p2_hu3.py</code>).</li>
    <li><b>Ekman dan muka laut</b>: M = τ/(ρ|f|) dari angin ERA5 (<code>p5_ekman_mukalaut.py</code>).</li>
    <li><b>Karimata</b>: transpor GLORYS lewat penampang 2,92° LS (<code>p6_karimata.py</code>).</li>
    <li><b>Kategori untuk pembaca awam</b>: φ &lt; 10 teraduk, 10–30 lapisan lemah, 30–60 berlapis, &gt; 60 J/m³ sangat berlapis (pilihan kelompok, <code>config.py</code>).</li></ol>
    <h3>Keterbatasan</h3><ul><li>GLORYS12 tanpa forcing pasut.</li><li>⟨W³⟩ dari angin bulanan (asumsi Rayleigh); δ dan k<sub>s</sub> dari Simpson dan Sharples (2012).</li><li>Profil in situ WOD sebagian besar 1914–1979; tidak ada pengukuran oksigen modern.</li><li>Semarang memakai sensor radar karena sensor tekanan melayang; loncatan Jakarta akhir November 2024 belum dikoreksi.</li><li>Data pasut SRGI (Cirebon dan sisi Kalimantan) hanya 7–9 Desember 2026, sehingga validasinya berupa perbandingan deret waktu, bukan konstanta harmonik. Beda waktu TPXO berkisar ${S0.srgiRingkas.tmin} sampai +${S0.srgiRingkas.tmax} menit (positif = TPXO terlambat) dan tunggangnya ${S0.srgiRingkas.gmin}–${S0.srgiRingkas.gmax}% lebih kecil dari pengamatan.</li></ul>
    <p>Kode, data turunan, dan log dataset: repositori ini (<code>01_download</code>, <code>02_process</code>, <code>03_dashboard</code>, <code>data_derived</code>, <code>DATA.md</code>).</p>`
    : `<h3>Processing steps</h3><ol>
    <li><b>Monthly φ</b> from GLORYS12: ρ with TEOS-10, φ = (g/h)∫(ρ̄ − ρ)z dz, split into temperature and salinity parts (<code>02_process/p3_phi.py</code>).</li>
    <li><b>φ budget</b>: heating from ERA5, wind with ⟨W³⟩ ≈ (6/π)W̄³, tide with U from TPXO, h from GEBCO (<code>p4_budget.py</code>).</li>
    <li><b>Cotidal</b>: TPXO10-atlas-v2, Formzahl, harmonic validation against 2024 tide gauges with UTide (<code>p1a</code>, <code>p1b</code>, <code>p1_cotidal.py</code>).</li>
    <li><b>h/U³</b>: U<sub>eff</sub> = ((3π/4)⟨|u|³⟩)<sup>1/3</sup> from 30-day synthesis of M2, S2, K1, O1 currents; front = 2.7 contour; compared with OSTIA SST gradients (<code>p2_hu3.py</code>).</li>
    <li><b>Ekman and sea level</b>: M = τ/(ρ|f|) from ERA5 winds (<code>p5_ekman_mukalaut.py</code>).</li>
    <li><b>Karimata</b>: GLORYS transport across 2.92° S (<code>p6_karimata.py</code>).</li>
    <li><b>Categories for lay readers</b>: φ &lt; 10 mixed, 10–30 weakly layered, 30–60 layered, &gt; 60 J/m³ strongly layered (group choice, <code>config.py</code>).</li></ol>
    <h3>Limitations</h3><ul><li>GLORYS12 has no tidal forcing.</li><li>⟨W³⟩ from monthly winds (Rayleigh assumption); δ and k<sub>s</sub> from Simpson and Sharples (2012).</li><li>WOD in-situ profiles mostly from 1914–1979; no modern oxygen measurements.</li><li>Semarang uses the radar sensor because the pressure sensor drifted; the late-November 2024 jump at Jakarta is not corrected.</li><li>SRGI tide data (Cirebon and the Kalimantan side) cover only 7–9 December 2026, so validation compares time series rather than harmonic constants. TPXO timing differs by ${S0.srgiRingkas.tmin} to +${S0.srgiRingkas.tmax} minutes (positive = TPXO late) and its range is ${S0.srgiRingkas.gmin}–${S0.srgiRingkas.gmax}% smaller than observed.</li></ul>
    <p>Code, derived data, and dataset log: this repository (<code>01_download</code>, <code>02_process</code>, <code>03_dashboard</code>, <code>data_derived</code>, <code>DATA.md</code>).</p>`;
}
