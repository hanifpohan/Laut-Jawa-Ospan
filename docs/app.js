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
Promise.all(["ringkasan","seri","peta_layer","garis","stasiun","konstanta","prediksi_proposal","datasets","titik","srgi","lagkorelasi","skenario","skenario_peta","peta_stats"].map(n => get(`data/${n}.json`)))
.then(([R, S, L, G, ST, C, P, D, TT, SR, LK, SK, SKP, PS]) => {
  R._rasio = Math.round(R.phi_timur_apr / R.phi_barat_apr);
  R._nStasiun = ST.length + SR.length; R._hariSrgi = Math.max(...SR.map(s => s.jam_valid)) / 24;
  S0.D = {R, S, L, G, ST, C, P, D, TT, SR, LK, SK, SKP, PS};
  const qs = new URLSearchParams(location.search);
  S0.lang = qs.get("lang") === "en" || (!qs.get("lang") && bacaLokal("lang") === "en") ? "en" : "id";
  siapkanPeta(); siapkanSimulasi(); siapkanTab(); gantiBahasa(S0.lang);
}).catch(e => { document.querySelector("main").insertAdjacentHTML("afterbegin",
  `<p class="wrap">Data gagal dimuat (${e.message}). Muat ulang halaman. / Data failed to load; please reload.</p>`); });

// ---------------------------------------------------------------- bahasa
function gantiBahasa(lang) {
  S0.lang = lang; simpanLokal("lang", lang); document.documentElement.lang = lang;
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = t(el.dataset.i18n); if (typeof v === "string") { if (el.hasAttribute("data-i18n-html")) el.innerHTML = v; else el.textContent = v; } });
  document.title = t("judul");
  $("cariInput").placeholder = t("cari_ph"); $("putarBtn").textContent = S0.putar ? t("jeda") : t("putar");
  renderBeranda(); renderFaq(); renderLapisan(); gambarPeta(); renderKartu(); renderSimulasi();
  S0.teknisDigambar = false; S0.skenarioDigambar = false;
  if (S0.tab === "teknis") renderTeknis(); if (S0.tab === "skenario") renderSkenario();
}
document.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => gantiBahasa(b.dataset.lang)));

// ---------------------------------------------------------------- tab
function siapkanTab() {
  const buka = () => {
    const [nama, q] = location.hash.replace("#", "").split("?");
    const tab = ["beranda","peta","faq","simulasi","skenario","teknis"].includes(nama) ? nama : "beranda";
    const p = new URLSearchParams(q || "");
    S0.tab = tab;
    document.querySelectorAll(".tab").forEach(s => s.hidden = s.id !== `tab-${tab}`);
    document.querySelectorAll(".tabs a").forEach(a => a.setAttribute("aria-selected", a.dataset.tab === tab));
    if (tab === "peta") {
      setTimeout(() => S0.map.invalidateSize(), 50);
      if (p.get("lapisan") && S0.D.L[p.get("lapisan")]) { S0.lapisan = p.get("lapisan"); renderLapisan(); }
      if (p.get("bulan")) { S0.bulan = +p.get("bulan"); $("bulanSel").value = S0.bulan; }
      if (p.get("lapisan") || p.get("bulan")) gambarPeta();
      if (p.get("lat") && p.get("lon")) pilihTitik(+p.get("lat"), +p.get("lon"), false);
      if (!bacaLokal("tourSelesai")) tampilTour(0);
    }
    if (tab === "simulasi" && p.get("preset")) { const b = S0.D.S.budget.domain, k = +p.get("preset"); isiSimulasi(b.Q[k], b.W[k], b.U_eff[k], b.h[k], 0); }
    if (tab === "skenario") renderSkenario();
    if (tab === "teknis") renderTeknis();
    const ke = p.get("ke") && document.getElementById(p.get("ke"));
    if (ke) setTimeout(() => ke.scrollIntoView(), 120); else window.scrollTo(0, 0);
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
  $("tim").innerHTML = TIM.map(([n, nim]) => `<li><img src="img/tim/${nim}.jpg" alt="${n}" width="120" height="120" loading="lazy"><b>${n}</b><span>${nim}</span></li>`).join("");
  $("diagram").innerHTML = svgDiagram(t("diagram")); $("diagramCap").textContent = t("diagram_cap");
  const nb = s => t("bulan")[T.id.bln.indexOf(s)];
  $("peran").innerHTML = t("peran")(R, S0.D.SR, x => fmt(x, 1), nb).map(([j, isi], i) => `<article>
    <img src="https://commons.wikimedia.org/wiki/Special:FilePath/${FOTO[i].file}?width=640" alt="${j}" loading="lazy">
    <div class="isi"><h3>${j}</h3><p>${isi}</p><small><a href="https://commons.wikimedia.org/wiki/File:${FOTO[i].file}" target="_blank" rel="noopener">${t("foto_kredit")(FOTO[i].a, FOTO[i].l)}</a></small></div></article>`).join("");
}
let SVG_N = 0;
function svgDiagram(d) {
  const u = "d" + (++SVG_N);
  const ikan = (x, y, s = 1, w = "#fff") => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="13" ry="5.5" fill="${w}"/><path d="M11 0 L20 -6 L20 6 Z" fill="${w}"/><circle cx="-7" cy="-1" r="1.3" fill="#0B1B33"/></g>`;
  const panah = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.5" marker-end="url(#${c === "#fff" ? "ujung" : "ujungB"}${u})"/>`;
  const ombak = (x0, y) => `<path d="M${x0} ${y} q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#fff" stroke-width="2"/>`;
  const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.f || 13}" font-weight="${o.b ? 700 : 400}" fill="${o.c || "#0B1B33"}" text-anchor="${o.a || "start"}">${s}</text>`;
  const isi = `<defs><marker id="ujung${u}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#fff"/></marker>
    <marker id="ujungB${u}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#0A4AA6"/></marker>
    <linearGradient id="gAduk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E93DA"/><stop offset="1" stop-color="#4C80C9"/></linearGradient></defs>
  ${tx(195, 22, d.teraduk, {f: 20, b: 1, a: "middle", c: "#0A4AA6"})}
  <rect x="0" y="80" width="390" height="200" fill="url(#gAduk${u})"/>${ombak(0, 80)}
  <rect x="0" y="280" width="390" height="22" fill="#D8C9A3"/>${tx(10, 296, d.dasar, {f: 11, c: "#5b4a2a"})}
  ${panah(20, 52, 90, 52, "#0A4AA6")}${panah(40, 64, 110, 64, "#0A4AA6")}${tx(122, 62, d.angin, {b: 1})}
  <path d="M110 135 a40 40 0 1 1 -2 0" fill="none" stroke="#fff" stroke-width="2.5" marker-end="url(#ujung${u})"/>
  <path d="M280 135 a40 40 0 1 0 2 0" fill="none" stroke="#fff" stroke-width="2.5" marker-end="url(#ujung${u})"/>
  ${tx(195, 112, d.campur, {c: "#fff", b: 1, a: "middle"})}
  <line x1="140" y1="264" x2="230" y2="264" stroke="#fff" stroke-width="2.5" marker-start="url(#ujung${u})" marker-end="url(#ujung${u})"/>${tx(240, 268, d.pasut, {c: "#fff", f: 12})}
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
  ${ikan(700, 140)}${ikan(745, 126, .8)}<line x1="700" y1="250" x2="700" y2="168" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#ujung${u})"/>
  ${tx(605, 326, d.kapan2, {f: 12, a: "middle", c: "#46546B"})}`;
  return `<svg viewBox="0 0 390 340" role="img" aria-label="${d.teraduk}: ${d.campur}">${isi}</svg><svg viewBox="410 0 390 340" role="img" aria-label="${d.berlapis}: ${d.kurang}">${isi}</svg>`;
}

// ---------------------------------------------------------------- tanya-jawab
// tombol aksi per pertanyaan FAQ (urutan sama dengan T.*.faq)
const FAQ_AKSI = [
  {ilus: "diagram", aksi: [["peta", "phi", 8]]},
  {ilus: "strip", aksi: [["peta", "phi", 4], ["sim", 3]]},
  {aksi: [["peta", "phi", 4]]},
  {aksi: [["peta", "phi", 11]]},
  {aksi: [["sim", 7], ["peta", "hu3"]]},
  {aksi: [["peta", "sss", 1]]},
  {aksi: [["skenario"]]},
  {aksi: [["teknis", "t-stasiun", "aksi_validasi"]]},
  {aksi: [["teknis", "t-metode", "aksi_metode"]]},
  {aksi: [["teknis", "t-rekom", "aksi_rekom"]]}];
function tombolAksi(a) {
  const bl = t("bulan");
  if (a[0] === "peta") return `<a class="btn kecil" href="#peta?lapisan=${a[1]}${a[2] ? "&bulan=" + a[2] : ""}">${t("aksi_peta")(t("lapisan")[a[1]][0], a[2] ? bl[a[2] - 1] : "")}</a>`;
  if (a[0] === "sim") return `<a class="btn kecil" href="#simulasi?preset=${a[1]}">${t("aksi_sim")(bl[a[1]])}</a>`;
  if (a[0] === "skenario") return `<a class="btn kecil" href="#skenario">${t("aksi_skenario")}</a>`;
  return `<a class="btn kecil" href="#teknis?ke=${a[1]}">${t(a[2])}</a>`;
}
function renderFaq() {
  const {R} = S0.D;
  $("faqList").innerHTML = t("faq")(R).map(([q, a], i) => { const f = FAQ_AKSI[i] || {aksi: []};
    const ilus = f.ilus === "diagram" ? `<div class="faq-ilus diagram-kecil">${svgDiagram(t("diagram"))}</div>` : f.ilus === "strip" ? `<div class="faq-ilus strip" id="faqStrip"></div>` : "";
    return `<details${i === 0 ? " open" : ""}><summary>${q}</summary><p>${a}</p>${ilus}<div class="aksi">${f.aksi.map(tombolAksi).join("")}</div></details>`; }).join("");
  if ($("faqStrip")) $("faqStrip").innerHTML = $("strip").innerHTML;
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
  $("artiDinamis").innerHTML = jelasPeta(k, m);
  $("legendImg").src = lay.legend; $("legendImg").alt = t("lapisan")[k][0];
  $("legendSatuan").textContent = t("satuan_lapisan")[k];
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
  const rinci = `<table class="data">
    <tr><td>${id ? "Pemanasan" : "Heating"}, αgQ/(2c<sub>p</sub>)</td><td class="num">+${fmt(heat * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Pengadukan angin" : "Wind mixing"}, δk<sub>s</sub>ρ<sub>a</sub>(6/π)W³/h</td><td class="num">−${fmt(wind * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Pengadukan pasut" : "Tidal mixing"}, εkρ(4/3π)Û³/h</td><td class="num">−${fmt(tide * 1e6, 2)} ×10⁻⁶ W/m³</td></tr>
    <tr><td>${id ? "Perubahan φ dalam sebulan" : "Change in φ over a month"}</td><td class="num">${dphi >= 0 ? "+" : ""}${fmt(dphi, 1)} J/m³</td></tr>
    <tr><td>${id ? `φ dari lapisan tawar ${fmt(h1, 0)} m, gΔρh₁h₂/(2h)` : `φ from a ${fmt(h1, 0)} m fresh layer, gΔρh₁h₂/(2h)`}</td><td class="num">+${fmt(phiFW, 1)} J/m³</td></tr>
    <tr><td>log₁₀(h/Û³)</td><td class="num">${fmt(lhu3, 2)} (${id ? "kritis" : "critical"} ${fmt(C.LOG_HU3_KRITIS, 1)})</td></tr></table>
    <p class="kecil">${id ? "Rumus budget φ dari Simpson dan Sharples (2012), kriteria h/U³ dari Simpson dan Hunter (1974), φ dua lapis dari Simpson dan Sharples (2012); konstanta di data/konstanta.json. Nilai negatif berarti kemampuan mengaduk melebihi yang dibutuhkan; φ tidak bisa di bawah nol." :
      "φ budget from Simpson and Sharples (2012), h/U³ criterion from Simpson and Hunter (1974), two-layer φ from Simpson and Sharples (2012); constants in data/konstanta.json. A negative value means mixing capacity exceeds what is needed; φ cannot go below zero."}</p>`;
  $("simJelas").innerHTML = jelasSim({Q, Wv, U, h, dS, heat, wind, tide, dphi, phiFW, total, C, rinci});
}

// ---------------------------------------------------------------- teknis (panel 3, 4, 5, 7, 8)
const TX = {
  id: {stasiun_cap: s => `${s.nama}, 2024, waktu UTC. Sensor ${s.sensor}, jam valid ${fmt(s.jam_valid_pct)}%, Formzahl ${fmt(s.formzahl, 2)} (${s.tipe}). Sumber IOC/VLIZ, stasiun BIG–GFZ. Stasiun SRGI (Cirebon dan sisi Kalimantan) ada di bagian validasi di bawah.`,
       spek_cap: "Spektrum energi muka laut. Garis titik menandai O1, K1, M2, S2.",
       tabel_h: ["Komponen", "Amplitudo stasiun (m)", "Fase (°)", "Amplitudo TPXO (m)", "Selisih fase (°)"],
       tabel_cat: km => `Fase Greenwich (UTC). TPXO diambil di titik laut terdekat, ${km} km dari stasiun.`,
       seri: ["Pengamatan per jam", "Prediksi harmonik", "Residu", "Residu terfilter 25 jam"], yts: "Muka laut relatif (m)",
       pred_cat: "Prediksi awal tim disusun dari teori sebelum data diolah (dikunci 2 Desember 2026) dan tidak diubah. Kolom hasil dihitung dari data. Nomor dalam kurung merujuk ke daftar referensi di bagian akhir.",
       pred_h: ["Topik", "Prediksi awal", "Dasar teori", "Hasil dari data", "Selisih dan penjelasan", "Status"], status: {"cocok": "cocok", "sebagian": "sebagian", "tidak cocok": "tidak cocok"},
       cap: ["φ menurut kedalaman: perairan 60–100 m berlapis sepanjang tahun; perairan < 20 m hampir selalu teraduk.",
             "Suku budget φ rata-rata domain: pemanasan hanya mengalahkan pengadukan pada masa peralihan.",
             "Sumbangan suhu dan salinitas pada φ: sekitar separuh lapisan berasal dari air tawar."],
       leg2: ["Pemanasan (+)", "Angin (−)", "Pasut (−)"], leg3: ["Suhu", "Salinitas"]},
  en: {stasiun_cap: s => `${s.nama}, 2024, UTC. Sensor ${s.sensor}, valid hours ${fmt(s.jam_valid_pct)}%, Formzahl ${fmt(s.formzahl, 2)}. Source IOC/VLIZ, BIG–GFZ station.`,
       spek_cap: "Sea-level energy spectrum. Dotted lines mark O1, K1, M2, S2.",
       tabel_h: ["Constituent", "Station amplitude (m)", "Phase (°)", "TPXO amplitude (m)", "Phase difference (°)"],
       tabel_cat: km => `Greenwich phase (UTC). TPXO taken at the nearest sea point, ${km} km from the station.`,
       seri: ["Hourly observation", "Harmonic prediction", "Residual", "25-hour filtered residual"], yts: "Relative sea level (m)",
       pred_cat: "The team's initial predictions were derived from theory before any data were processed (locked on 2 December 2026) and were not changed. The result column is computed from data. Numbers in brackets refer to the reference list at the end.",
       pred_h: ["Topic", "Initial prediction", "Theoretical basis", "Result from data", "Difference and explanation", "Status"], status: {"cocok": "match", "sebagian": "partial", "tidak cocok": "no match"},
       cap: ["φ by depth: 60–100 m water is layered all year; < 20 m water is almost always mixed.",
             "φ budget terms, domain mean: heating beats mixing only in the transition months.",
             "Temperature and salinity contributions to φ: about half of the layering comes from fresh water."],
       leg2: ["Heating (+)", "Wind (−)", "Tide (−)"], leg3: ["Temperature", "Salinity"]}};
function renderTeknis() {
  if (S0.teknisDigambar || !S0.D) return; S0.teknisDigambar = true;
  const {R, S, ST, P, D} = S0.D, x = TX[S0.lang], id = S0.lang === "id", BLN = t("bln");
  const ix = s => T.id.bln.indexOf(s), nb = s => BLN[ix(s)];
  const TOC = id ? [["t-stasiun", "Stasiun pasang surut"], ["t-prediksi", "Prediksi vs hasil"], ["t-klaim", "Uji klaim"], ["t-forcing", "Pemisahan forcing"], ["t-rekom", "Rekomendasi"], ["t-metode", "Data dan metode"], ["t-ref", "Referensi"]]
    : [["t-stasiun", "Tide stations"], ["t-prediksi", "Prediction vs result"], ["t-klaim", "Claim test"], ["t-forcing", "Separating the forcing"], ["t-rekom", "Recommendations"], ["t-metode", "Data and methods"], ["t-ref", "References"]];
  $("tocTeknis").innerHTML = TOC.map(([k, n]) => `<a href="#teknis?ke=${k}">${n}</a>`).join("");
  $("panelList").innerHTML = `<table class="data"><tr><th>#</th><th>${id ? "Isi" : "Content"}</th><th>${id ? "Letak" : "Location"}</th></tr>` +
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
    ? `Data 1 menit dari SRGI BIG hanya tersedia sekitar ${fmt(S0.D.R._hariSrgi, 1)} hari, terlalu pendek untuk analisis harmonik. Karena itu pengamatan per jam dibandingkan langsung dengan prediksi TPXO10-atlas-v2 di titik laut terdekat (M2, S2, K1, O1, ditambah P1, K2, N2, Q1 yang disimpulkan dari rasio setimbang). Rata-rata kedua deret dibuang karena datumnya berbeda. Waktu file SRGI dianggap UTC, sesuai tampilan web SRGI; pada 4 dari 5 stasiun pergeseran 0 jam memang memberi selisih terkecil.`
    : `SRGI BIG 1-minute data cover only about ${fmt(S0.D.R._hariSrgi, 1)} days, too short for harmonic analysis. Hourly observations are therefore compared directly with TPXO10-atlas-v2 predictions at the nearest sea point (M2, S2, K1, O1, plus P1, K2, N2, Q1 inferred from equilibrium ratios). The mean of both series is removed because the datums differ. SRGI file times are taken as UTC, as shown on the SRGI website; at 4 of 5 stations a 0-hour shift indeed gives the smallest difference.`;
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
    pasut_vs_angin: `Pasut ${fmt(R.pasut_rata * 2.63, 0)} vs angin ${fmt(R.angin_min * 2.63, 0)}–${fmt(R.angin_maks * 2.63, 0)} J/m³ per bulan (${fmt(R.pasut_rata)} vs ${fmt(R.angin_min)}–${fmt(R.angin_maks)} ×10⁻⁶ W/m³). Angin tetap menang; saat peralihan pasut mencapai ${R.rasio_pasut_angin_peralihan}% angin.`,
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
    pasut_vs_angin: `Tide ${fmt(R.pasut_rata * 2.63, 0)} vs wind ${fmt(R.angin_min * 2.63, 0)}–${fmt(R.angin_maks * 2.63, 0)} J/m³ per month (${fmt(R.pasut_rata)} vs ${fmt(R.angin_min)}–${fmt(R.angin_maks)} ×10⁻⁶ W/m³). Wind still dominates; in transition months tidal mixing reaches ${R.rasio_pasut_angin_peralihan}% of wind.`,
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
  // selisih prediksi vs data dan penjelasannya (angka dari ringkasan.json dan seri.json)
  const fS = x => fmt(x, 1), bS = Math.max(...kar.barat.phi_S), tS = Math.max(...kar.timur.phi_S), mEk = Math.max(...ek.M_ke_selatan_m2s);
  const pasutPct0 = 100 * R.pasut_rata / R.angin_maks, Rkm = Math.sqrt(9.81 * 40) / (2 * 7.292e-5 * Math.sin(5 * Math.PI / 180)) / 1000;
  const SEL = id ? {
    "H2-bulan": `Tidak ada selisih: puncak ${T.id.bulanDari(R.phi_maks_bulan)} dan ${T.id.bulanDari(R.phi_maks2_bulan)}, sesuai prediksi. Angin peralihan memang paling lemah, sehingga pemanasan menang.`,
    "H2-laju": `GLORYS ${fS(R.dphi_glorys_maks)} J/m³ per bulan, sekitar ${fmt(37 / R.dphi_glorys_maks, 0)}× lebih lambat dari prediksi (nilai tengah 37). Prediksi hanya memakai pemanasan; pengadukan angin dan pasut, aliran horizontal, dan air tawar memperlambat perubahan. Budget 1-D lengkap memberi ${fS(R.dphi_pred_maks)}, masih lebih cepat dari GLORYS.`,
    "monsun-nol": `Prediksi φ ≈ 0, data terendah ${fS(R.phi_min)} J/m³ (rata-rata) dan ${fS(R.phi_dalam_agu)} J/m³ di perairan 60–100 m. Lapisan salinitas dan perairan dalam bertahan; teori satu dimensi tidak memuat suku horizontal yang menjaganya.`,
    "H1": `Arah benar (angin menang), tetapi pasut bukan dua orde lebih kecil: ${fmt(pasutPct0, 0)}–${R.rasio_pasut_angin_peralihan}% dari angin, sekitar satu orde. Penyebabnya arus pasut ternyata ${fmt(R.ueff_median / 0.1, 1)}× lebih besar dari asumsi (pengadukan ∝ U³).`,
    "U": `Data ${fmt(R.ueff_median, 2)} m/s, ${fmt(R.ueff_median / 0.1, 1)}× prediksi; pengadukan pasut sekitar ${fmt((R.ueff_median / 0.1) ** 3, 0)}× dugaan awal. Asumsi orde besar terlalu kecil: arus diurnal (K1, O1) di Laut Jawa cukup kuat.`,
    "Ukrit": `Sesuai: hanya ${R.persen_teraduk_pasut}% luas teraduk pasut, di selat dan pantai dangkal. Namun front tidak tampak di gradien SST karena lapisan di Laut Jawa banyak ditentukan salinitas.`,
    "H3": `Sesuai: April timur ${fS(R.phi_timur_apr)} vs barat ${fS(R.phi_barat_apr)} J/m³ (sekitar ${fmt(R.phi_timur_apr / R.phi_barat_apr, 0)}×); perairan 60–100 m ${fS(R.phi_dalam_apr)} vs < 20 m ${fS(R.phi_dangkal_apr)}. Pengadukan sebanding 1/h, jadi perairan dalam lebih sulit diaduk.`,
    "H4": `Sebagian: φ salinitas barat paling tinggi ${fS(bS)} J/m³ (prediksi ~28), tetapi yang terbesar justru di timur, ${fS(tS)} J/m³. Air tawar tidak hanya dari Karimata; air sungai dan hujan, serta adveksi ke timur, ikut menentukan.`,
    "cotidal": `Sesuai: ${R.persen_diurnal}% luas Formzahl > 1,5; jari-jari Rossby untuk h = 40 m di 5° LS sekitar ${fmt(Rkm, 0)} km (prediksi ~1.500 km), jauh lebih lebar dari Laut Jawa.`,
    "ekman": `Arah benar, besaran lebih kecil: transpor ke selatan terbesar ${fmt(mEk, 2)} m²/s, sekitar ${fmt(mEk / 3.1, 1)}× prediksi 3,1. Prediksi memakai angin puncak; data angin bulanan merata-ratakan angin kencang dan lemah.`
  } : {
    "H2-bulan": `No difference: peaks in ${T.en.bulanDari(R.phi_maks_bulan)} and ${T.en.bulanDari(R.phi_maks2_bulan)}, as predicted. Transition winds are indeed weakest, so heating wins.`,
    "H2-laju": `GLORYS gives ${fS(R.dphi_glorys_maks)} J/m³ per month, about ${fmt(37 / R.dphi_glorys_maks, 0)}× slower than predicted (midpoint 37). The prediction used heating only; wind and tidal mixing, horizontal flow, and fresh water slow the change. The full 1-D budget gives ${fS(R.dphi_pred_maks)}, still faster than GLORYS.`,
    "monsun-nol": `Predicted φ ≈ 0; lowest data ${fS(R.phi_min)} J/m³ (mean) and ${fS(R.phi_dalam_agu)} J/m³ in 60–100 m water. Salinity layering and deep water persist; one-dimensional theory lacks the horizontal terms that maintain them.`,
    "H1": `Direction right (wind wins), but tides are not two orders smaller: ${fmt(pasutPct0, 0)}–${R.rasio_pasut_angin_peralihan}% of wind, about one order. Tidal currents turned out ${fmt(R.ueff_median / 0.1, 1)}× larger than assumed (mixing ∝ U³).`,
    "U": `Data ${fmt(R.ueff_median, 2)} m/s, ${fmt(R.ueff_median / 0.1, 1)}× the prediction; tidal mixing about ${fmt((R.ueff_median / 0.1) ** 3, 0)}× the initial guess. The order-of-magnitude assumption was too small: diurnal currents (K1, O1) are fairly strong.`,
    "Ukrit": `Matches: only ${R.persen_teraduk_pasut}% of the area is tidally mixed, in straits and shallow coasts. Fronts are not visible in SST gradients because salinity dominates layering here.`,
    "H3": `Matches: April east ${fS(R.phi_timur_apr)} vs west ${fS(R.phi_barat_apr)} J/m³ (about ${fmt(R.phi_timur_apr / R.phi_barat_apr, 0)}×); 60–100 m water ${fS(R.phi_dalam_apr)} vs < 20 m ${fS(R.phi_dangkal_apr)}. Mixing scales with 1/h, so deep water is harder to mix.`,
    "H4": `Partly: western salinity φ peaks at ${fS(bS)} J/m³ (predicted ~28), but the largest is in the east, ${fS(tS)} J/m³. Fresh water comes not only via Karimata; rivers, rain, and eastward advection matter too.`,
    "cotidal": `Matches: ${R.persen_diurnal}% of the area has Formzahl > 1.5; the Rossby radius for h = 40 m at 5° S is about ${fmt(Rkm, 0)} km (predicted ~1,500 km), far wider than the Java Sea.`,
    "ekman": `Direction right, magnitude smaller: largest southward transport ${fmt(mEk, 2)} m²/s, about ${fmt(mEk / 3.1, 1)}× the predicted 3.1. The prediction used peak wind; monthly data average strong and weak winds.`};
  $("prediksiTabel").innerHTML = `<table class="data"><tr>${x.pred_h.map(h => `<th>${h}</th>`).join("")}</tr>` + P.butir.map(b => {
    const cls = b.status.startsWith("tidak") ? "tidak" : b.status;
    const hip = TOPIK[b.hipotesis] ? TOPIK[b.hipotesis][id ? 0 : 1] : b.hipotesis;
    const ds = DASAR[b.id] || ["", "", []];
    return `<tr><td>${hip}</td><td>${id ? b.prediksi : PRED_EN[b.id]}</td><td>${ds[id ? 0 : 1]} ${ds[2].map(k => `[${REF_NO(k)}]`).join("")}</td><td>${H[b.hasil]}</td><td>${SEL[b.id] || ""}</td><td><span class="status ${cls}">${x.status[b.status]}</span></td></tr>`; }).join("") + "</table>";
  // uji klaim
  $("putusan").innerHTML = id ? `Klaim <b>benar sebagian</b>. Laut Jawa teraduk penuh hanya di perairan dangkal (&lt; 20 m: φ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Perairan 60–100 m berlapis sepanjang tahun (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), paling kuat pada ${t("bulanDari")(R.phi_maks_bulan)} dan ${t("bulanDari")(R.phi_maks2_bulan)}.`
    : `The claim is <b>partly true</b>. The Java Sea is fully mixed only in shallow water (&lt; 20 m: φ ${fmt(R.phi_dangkal_agu)}–${fmt(R.phi_dangkal_apr)} J/m³). Water 60–100 m deep is layered all year (${fmt(R.phi_dalam_agu)}–${fmt(R.phi_dalam_apr)} J/m³), strongest in ${t("bulanDari")(R.phi_maks_bulan)} and ${t("bulanDari")(R.phi_maks2_bulan)}.`;
  const warnaH = [W.shoal, "#3d86a0", W.deep, W.mark];
  Plotly.react("bukti1", Object.values(S.phi_kedalaman).map((y, i) => ({x: BLN, y, name: t("kedalaman")[i], mode: "lines+markers", line: {color: warnaH[i], width: 2}, marker: {size: 5}})),
    LAY({yaxis: {title: "φ (J/m³)", gridcolor: GRID}}), PLOT);
  const b = S.budget.domain;
  // suku budget di data dalam 1e-6 W/m³; dikali 2,63 (detik per bulan / 1e6) menjadi J/m³ per bulan, sama dengan ringkasan teknis
  const PER_BULAN = 2.63;
  Plotly.react("bukti2", [{x: BLN, y: b.pemanasan.map(v => v * PER_BULAN), name: x.leg2[0], type: "bar", marker: {color: W.ochre}},
    {x: BLN, y: b.angin.map(v => -v * PER_BULAN), name: x.leg2[1], type: "bar", marker: {color: W.deep}},
    {x: BLN, y: b.pasut.map(v => -v * PER_BULAN), name: x.leg2[2], type: "bar", marker: {color: W.shoal}}],
    LAY({barmode: "relative", yaxis: {title: id ? "J/m³ per bulan" : "J/m³ per month", gridcolor: GRID, zerolinecolor: W.ink}}), PLOT);
  Plotly.react("bukti3", [{x: BLN, y: S.phi_clim.phi_T, name: x.leg3[0], type: "bar", marker: {color: W.ochre}},
    {x: BLN, y: S.phi_clim.phi_S, name: x.leg3[1], type: "bar", marker: {color: W.deep}}],
    LAY({barmode: "stack", yaxis: {title: id ? "φ rata-rata domain (J/m³)" : "Domain-mean φ (J/m³)", gridcolor: GRID}}), PLOT);
  ["cap1", "cap2", "cap3"].forEach((c, i) => $(c).textContent = x.cap[i] + (id ? " Klik grafik untuk membuka peta bulan itu." : " Click the chart to open the map for that month."));
  const BUKTI_PETA = ["phi", "net", "sss"];
  ["bukti1", "bukti2", "bukti3"].forEach((b, i) => $(b).on("plotly_click", ev => { const m = ev.points[0].pointIndex + 1; location.hash = `#peta?lapisan=${BUKTI_PETA[i]}&bulan=${m}`; }));
  $("aksiBukti1").innerHTML = [["peta", "phi", 4], ["peta", "phi", 8]].map(tombolAksi).join("") + `<a class="btn kecil" href="#teknis?ke=t-stasiun">${id ? "Lihat deret waktu stasiun" : "See station time series"}</a>`;
  $("aksiBukti2").innerHTML = [["peta", "net", 4], ["sim", 3], ["sim", 7]].map(tombolAksi).join("");
  $("aksiBukti3").innerHTML = [["peta", "sss", 1], ["peta", "sss", 4]].map(tombolAksi).join("");
  const sf = S.sst_front, avg = a => a.reduce((p, c) => p + c, 0) / a.length;
  $("gagal").innerHTML = id ? `<p><b>Di mana teori sederhana gagal.</b> Budget 1-D memprediksi φ naik hingga +${fmt(R.dphi_pred_maks)} J/m³ per bulan saat peralihan dan habis saat monsun, tetapi GLORYS hanya berubah paling cepat +${fmt(R.dphi_glorys_maks)} J/m³ per bulan dan tidak pernah nol: lapisan dijaga air tawar dan aliran horizontal yang tidak ada dalam teori satu dimensi.</p>
    <p>Front pasut hampir tidak tampak di suhu permukaan: gradien SST rata-rata di pita front ${fmt(avg(sf.grad_pita_front), 2)} °C per 100 km, sisi teraduk ${fmt(avg(sf.grad_sisi_teraduk), 2)}, sisi berlapis ${fmt(avg(sf.grad_sisi_berlapis), 2)}. Kriteria Simpson–Hunter dikembangkan untuk laut lintang tengah yang lapisannya ditentukan suhu; di Laut Jawa lapisan banyak ditentukan salinitas.</p><p>GLORYS12 tidak memuat forcing pasut, sehingga lapisan dekat selat berarus kuat mungkin terlalu kuat.</p>`
    : `<p><b>Where simple theory fails.</b> The 1-D budget predicts φ rising up to +${fmt(R.dphi_pred_maks)} J/m³ per month in the transitions and vanishing in the monsoons, but GLORYS changes by at most +${fmt(R.dphi_glorys_maks)} J/m³ per month and never reaches zero: layering is maintained by fresh water and horizontal flow, which one-dimensional theory ignores.</p>
    <p>Tidal fronts are barely visible in surface temperature: mean SST gradient in the front band ${fmt(avg(sf.grad_pita_front), 2)} °C per 100 km, mixed side ${fmt(avg(sf.grad_sisi_teraduk), 2)}, layered side ${fmt(avg(sf.grad_sisi_berlapis), 2)}. The Simpson–Hunter criterion was developed for mid-latitude seas where layering is set by temperature; in the Java Sea salinity matters greatly.</p><p>GLORYS12 has no tidal forcing, so layering near strong tidal straits may be overestimated.</p>`;
  // metode dan data
  $("datasetTabel").innerHTML = `<table class="data"><tr>${(id ? ["Jenis data", "Produk", "Versi atau resolusi", "Domain", "Periode", "Diunduh"] : ["Data type", "Product", "Version or resolution", "Domain", "Period", "Downloaded"]).map(h => `<th>${h}</th>`).join("")}</tr>` +
    D.map(d => `<tr><td>${(JENIS[d.produk.includes("ONI") ? "ONI" : d.kode] || [d.kode, d.kode])[id ? 0 : 1]}</td><td>${d.produk}</td><td>${d.versi}</td><td>${d.domain}</td><td>${d.periode}</td><td>${d.unduh}</td></tr>`).join("") + "</table>";
  // pemisahan forcing (B4b): suku budget, sisa, bagian suhu/salinitas, residu muka laut
  {
    const bd = S.budget.domain, K = 2.63, pc = S.phi_clim;
    const sisa = bd.dphidt_glorys.map((v, i) => (v - bd.net_prediksi[i]) * K);
    const ang = bd.angin.map(v => v * K), pem = bd.pemanasan.map(v => v * K);
    const jja = [6, 7], per = [2, 3, 9, 10];
    const mx = (arr, ix) => Math.max(...ix.map(i => arr[i])), mn = (arr, ix) => Math.min(...ix.map(i => arr[i]));
    const pas = bd.pasut.reduce((a, v) => a + v, 0) / 12 * K;
    const lk = S0.D.LK.map(k => [k.pasangan, k.r_maks, k.lag_terbaik]);
    const lkTeks = lk.map(([p, r, l]) => `${p} r = ${fmt(r, 2)} (jeda ${l} jam)`).join("; ");
    const lkTeksEn = lk.map(([p, r, l]) => `${p} r = ${fmt(r, 2)} (lag ${l} h)`).join("; ");
    $("forcingTeks").innerHTML = id ? `<p>Forcing dipisahkan dengan tiga cara.</p><ol>
      <li><b>Suku budget φ.</b> Pemanasan, pengadukan angin, dan pengadukan pasut dihitung terpisah (rumus di Uji klaim), lalu selisihnya terhadap laju GLORYS disebut <i>sisa</i> = dφ/dt GLORYS − (pemanasan − angin − pasut). Angin ${B(mn(ang, jja), 0)}–${B(mx(ang, jja), 0)} J/m³ per bulan pada Juli–Agustus; pemanasan ${B(mn(pem, per), 0)}–${B(mx(pem, per), 0)} pada masa peralihan (Mar, Apr, Okt, Nov); pasut hampir tetap sekitar ${B(pas, 0)}. Sisa bernilai ${B(mn(sisa, jja), 0)}–${B(mx(sisa, jja), 0)} pada Juli–Agustus, hampir mengimbangi pengadukan angin, dan ${B(mn(sisa, per), 0)} sampai ${B(mx(sisa, per), 0)} pada masa peralihan (tanda negatif = proses horizontal ikut mengurangi lapisan). Sisa memuat adveksi horizontal, air tawar, dan galat parameterisasi angin.</li>
      <li><b>Suhu vs salinitas.</b> φ = φ<sub>T</sub> + φ<sub>S</sub>; φ<sub>T</sub> dihitung dengan salinitas dibuat seragam per kolom, φ<sub>S</sub> = φ − φ<sub>T</sub>. April: suhu ${B(pc.phi_T[3])}, salinitas ${B(pc.phi_S[3])} J/m³; Agustus salinitas tinggal ${B(pc.phi_S[7])} J/m³.</li>
      <li><b>Muka laut pantai.</b> η = η<sub>pasut</sub> + η<sub>residu</sub>; η<sub>pasut</sub> dari harmonik UTide, residu difilter 25 jam dan dikurangi rata-rata 20 hari. Residu koheren antarstasiun (${lkTeks}), jadi digerakkan forcing skala regional seperti angin monsun, bukan forcing lokal.</li></ol>`
      : `<p>The forcing is separated in three ways.</p><ol>
      <li><b>φ budget terms.</b> Heating, wind mixing, and tidal mixing are computed separately (formula under Claim test); the difference from the GLORYS rate is the <i>residual</i> = dφ/dt GLORYS − (heating − wind − tide). Wind ${B(mn(ang, jja), 0)}–${B(mx(ang, jja), 0)} J/m³ per month in July–August; heating ${B(mn(pem, per), 0)}–${B(mx(pem, per), 0)} in transition months (Mar, Apr, Oct, Nov); tide stays near ${B(pas, 0)}. The residual is ${B(mn(sisa, jja), 0)}–${B(mx(sisa, jja), 0)} in July–August, nearly balancing wind mixing, and ${B(mn(sisa, per), 0)} to ${B(mx(sisa, per), 0)} in transition months. It holds horizontal advection, fresh water, and wind-parameterisation error.</li>
      <li><b>Temperature vs salinity.</b> φ = φ<sub>T</sub> + φ<sub>S</sub>; φ<sub>T</sub> uses salinity made uniform in each column, φ<sub>S</sub> = φ − φ<sub>T</sub>. April: temperature ${B(pc.phi_T[3])}, salinity ${B(pc.phi_S[3])} J/m³; in August salinity drops to ${B(pc.phi_S[7])} J/m³.</li>
      <li><b>Coastal sea level.</b> η = η<sub>tide</sub> + η<sub>residual</sub>; η<sub>tide</sub> from UTide harmonics, the residual low-passed at 25 h minus a 20-day mean. Residuals are coherent between stations (${lkTeksEn}), so they are driven by regional forcing such as the monsoon wind, not local forcing.</li></ol>`;
  }
  $("metodeTeks").innerHTML = id ? `<h3>Keterbatasan</h3><ul><li>GLORYS12 tanpa forcing pasut.</li><li>⟨W³⟩ dari angin bulanan (asumsi Rayleigh); δ dan k<sub>s</sub> dari Simpson dan Sharples (2012).</li><li>Profil in situ WOD sebagian besar 1914–1979; tidak ada pengukuran oksigen modern.</li><li>Semarang memakai sensor radar karena sensor tekanan melayang; loncatan Jakarta akhir November 2024 belum dikoreksi.</li><li>Data pasut SRGI (Cirebon dan sisi Kalimantan) hanya 7–9 Desember 2026, sehingga validasinya berupa perbandingan deret waktu, bukan konstanta harmonik. Beda waktu TPXO berkisar ${S0.srgiRingkas.tmin} sampai +${S0.srgiRingkas.tmax} menit (positif = TPXO terlambat) dan tunggangnya ${S0.srgiRingkas.gmin}–${S0.srgiRingkas.gmax}% lebih kecil dari pengamatan.</li></ul>
    <p>Kode, data turunan, dan log dataset: repositori ini (<code>01_download</code>, <code>02_process</code>, <code>03_dashboard</code>, <code>data_derived</code>, <code>DATA.md</code>).</p>`
    : `<h3>Limitations</h3><ul><li>GLORYS12 has no tidal forcing.</li><li>⟨W³⟩ from monthly winds (Rayleigh assumption); δ and k<sub>s</sub> from Simpson and Sharples (2012).</li><li>WOD in-situ profiles mostly from 1914–1979; no modern oxygen measurements.</li><li>Semarang uses the radar sensor because the pressure sensor drifted; the late-November 2024 jump at Jakarta is not corrected.</li><li>SRGI tide data (Cirebon and the Kalimantan side) cover only 7–9 December 2026, so validation compares time series rather than harmonic constants. TPXO timing differs by ${S0.srgiRingkas.tmin} to +${S0.srgiRingkas.tmax} minutes (positive = TPXO late) and its range is ${S0.srgiRingkas.gmin}–${S0.srgiRingkas.gmax}% smaller than observed.</li></ul>
    <p>Code, derived data, and dataset log: this repository (<code>01_download</code>, <code>02_process</code>, <code>03_dashboard</code>, <code>data_derived</code>, <code>DATA.md</code>).</p>`;
  renderAlur(); renderPembagian(); renderReferensi();
}

// ---------------------------------------------------------------- referensi (semua dicek keberadaannya)
const REF = [
  ["SH74", "Simpson, J.H. & Hunter, J.R. (1974). Fronts in the Irish Sea. <i>Nature</i>, 250, 404–406."],
  ["PG78", "Pingree, R.D. & Griffiths, D.K. (1978). Tidal fronts on the shelf seas around the British Isles. <i>Journal of Geophysical Research</i>, 83(C9), 4615–4622."],
  ["SS12", "Simpson, J.H. & Sharples, J. (2012). <i>Introduction to the Physical and Biological Oceanography of Shelf Seas</i>. Cambridge University Press."],
  ["W61", "Wyrtki, K. (1961). <i>Physical Oceanography of the Southeast Asian Waters</i>. NAGA Report Vol. 2. Scripps Institution of Oceanography, La Jolla."],
  ["G03", "Gordon, A.L., Susanto, R.D. & Vranes, K. (2003). Cool Indonesian throughflow as a consequence of restricted surface layer flow. <i>Nature</i>, 425, 824–828."],
  ["F10", "Fang, G., Susanto, R.D., Wirasantosa, S., Qiao, F., Supangat, A., Fan, B., Wei, Z., Sulistiyo, B. & Li, S. (2010). Volume, heat, and freshwater transports from the South China Sea to Indonesian seas in the boreal winter of 2007–2008. <i>Journal of Geophysical Research</i>, 115, C12020."],
  ["X21", "Xu, T.F., Wei, Z.X., Susanto, R.D. dkk. (2021). Observed water exchange between the South China Sea and Java Sea through Karimata Strait. <i>Journal of Geophysical Research: Oceans</i>, 126, e2020JC016608."],
  ["G82", "Gill, A.E. (1982). <i>Atmosphere–Ocean Dynamics</i>. Academic Press."],
  ["E05", "Ekman, V.W. (1905). On the influence of the earth's rotation on ocean-currents. <i>Arkiv för Matematik, Astronomi och Fysik</i>, 2(11), 1–52."],
  ["EE02", "Egbert, G.D. & Erofeeva, S.Y. (2002). Efficient inverse modeling of barotropic ocean tides. <i>Journal of Atmospheric and Oceanic Technology</i>, 19, 183–204."],
  ["C11", "Codiga, D.L. (2011). <i>Unified Tidal Analysis and Prediction Using the UTide Matlab Functions</i>. GSO Technical Report 2011-01, University of Rhode Island."],
  ["MB11", "McDougall, T.J. & Barker, P.M. (2011). <i>Getting Started with TEOS-10 and the Gibbs Seawater (GSW) Oceanographic Toolbox</i>. SCOR/IAPSO WG127."],
  ["H20", "Hersbach, H. dkk. (2020). The ERA5 global reanalysis. <i>Quarterly Journal of the Royal Meteorological Society</i>, 146, 1999–2049."],
  ["JM21", "Jean-Michel, L. dkk. (2021). The Copernicus Global 1/12° Oceanic and Sea Ice GLORYS12 Reanalysis. <i>Frontiers in Earth Science</i>, 9, 698876."],
  ["G20", "Good, S. dkk. (2020). The current configuration of the OSTIA system for operational production of foundation sea surface temperature and ice concentration analyses. <i>Remote Sensing</i>, 12(4), 720."],
  ["GEB", "GEBCO Compilation Group (2026). <i>GEBCO_2026 Grid</i>. doi:10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa."],
  ["B18", "Boyer, T.P. dkk. (2018). <i>World Ocean Database 2018</i>. NOAA Atlas NESDIS 87."],
  ["H17", "Huang, B. dkk. (2017). Extended Reconstructed Sea Surface Temperature, Version 5 (ERSSTv5): upgrades, validations, and intercomparisons. <i>Journal of Climate</i>, 30, 8179–8205."],
  ["W47", "Welch, B.L. (1947). The generalization of 'Student's' problem when several different population variances are involved. <i>Biometrika</i>, 34, 28–35."],
  ["IOC", "Flanders Marine Institute (VLIZ) & Intergovernmental Oceanographic Commission (IOC). <i>Sea Level Station Monitoring Facility</i>. https://www.ioc-sealevelmonitoring.org (diakses 30 November 2026)."],
  ["BIG", "Badan Informasi Geospasial. <i>Sistem Referensi Geospasial Indonesia, Stasiun Pasang Surut</i>. https://srgi.big.go.id/tides (diakses 9 Desember 2026)."],
  ["CPC", "NOAA Climate Prediction Center. <i>Oceanic Niño Index (ONI)</i>. https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt (diakses 10 Desember 2026)."]];
const REF_NO = k => REF.findIndex(r => r[0] === k) + 1;
function renderReferensi() { $("referensi").innerHTML = REF.map(r => `<li>${r[1]}</li>`).join(""); }

// nama topik pengganti label "Hipotesis n" dan dasar teori tiap prediksi
const TOPIK = {"Hipotesis 1": ["Pengaduk utama", "Main mixer"], "Hipotesis 2": ["Waktu berlapis", "Timing of layering"],
  "Hipotesis 3": ["Lokasi berlapis", "Where layering occurs"], "Hipotesis 4": ["Air tawar Karimata", "Karimata fresh water"],
  "Kelvin & cotidal": ["Tipe pasang surut", "Tide type"], "Ekman (T2)": ["Angin dan muka laut", "Wind and sea level"]};
const DASAR = {
  "H2-bulan": ["Pemanasan permukaan αgQ/(2c<sub>p</sub>) mengalahkan pengadukan saat angin peralihan lemah; pola monsun Laut Jawa.", "Surface heating αgQ/(2c<sub>p</sub>) beats mixing when transition winds are weak; Java Sea monsoon pattern.", ["SS12", "W61"]],
  "H2-laju": ["Laju pemanasan dφ/dt = αgQ/(2c<sub>p</sub>); fluks panas bersih Q ≈ 35–42 W/m² pada masa peralihan memberi 33–41 J/m³ per bulan, sebelum dikurangi pengadukan.", "Heating rate dφ/dt = αgQ/(2c<sub>p</sub>); a net heat flux Q ≈ 35–42 W/m² in the transitions gives 33–41 J/m³ per month, before mixing is subtracted.", ["SS12", "H20"]],
  "monsun-nol": ["Angin monsun kuat: δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h melebihi pemanasan.", "Strong monsoon wind: δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h exceeds heating.", ["SS12", "W61"]],
  "H1": ["Pengadukan pasut sebanding Û³/h, angin sebanding W³/h; pasut Laut Jawa relatif kecil.", "Tidal mixing scales with Û³/h, wind with W³/h; Java Sea tides are relatively small.", ["SH74", "SS12", "W61"]],
  "U": ["Orde besar arus pasut di laut paparan dengan pasut lemah.", "Order of magnitude of tidal currents on a shelf with weak tides.", ["W61", "SS12"]],
  "Ukrit": ["Kriteria front log<sub>10</sub>(h/U³) ≈ 2,7, dihitung balik untuk h Laut Jawa.", "Front criterion log<sub>10</sub>(h/U³) ≈ 2.7, inverted for Java Sea depths.", ["SH74", "PG78"]],
  "H3": ["Kriteria h/U³: perairan dalam dengan arus lemah cenderung berlapis.", "h/U³ criterion: deep water with weak currents tends to layer.", ["SH74", "SS12"]],
  "H4": ["Air permukaan bersalinitas rendah masuk lewat Karimata saat monsun barat; φ dua lapis gΔρh₁h₂/(2h).", "Low-salinity surface water enters via Karimata in the west monsoon; two-layer φ = gΔρh₁h₂/(2h).", ["G03", "F10", "X21", "SS12"]],
  "cotidal": ["Gelombang Kelvin c = √(gh) dan jari-jari Rossby R = c/f; dominasi pasut diurnal.", "Kelvin wave c = √(gh) and Rossby radius R = c/f; diurnal tide dominance.", ["G82", "W61"]],
  "ekman": ["Transpor Ekman M = τ/(ρf), tegak lurus ke kiri arah angin di belahan bumi selatan.", "Ekman transport M = τ/(ρf), to the left of the wind in the Southern Hemisphere.", ["E05"]]};
const JENIS = {D1: ["Pasang surut stasiun", "Tide gauges"], D2: ["Model pasang surut", "Tide model"], D4: ["Suhu permukaan laut", "Sea surface temperature"],
  D6: ["Model laut 3D", "3D ocean model"], D7: ["Angin dan fluks panas", "Wind and heat flux"], D8: ["Batimetri", "Bathymetry"], D9: ["Profil in situ", "In-situ profiles"], ONI: ["Indeks El Niño", "El Niño index"]};

// ---------------------------------------------------------------- flowchart alur pengolahan
const ALUR = [
  {kol: 0, k: "glorys", n: ["GLORYS12", "GLORYS12"], d: ["Model laut 3D bulanan 2015–2024: suhu, salinitas, arus.", "Monthly 3D ocean model 2015–2024: temperature, salinity, currents."], s: "01_download/dl_glorys.py", r: ["JM21"]},
  {kol: 0, k: "era5", n: ["ERA5", "ERA5"], d: ["Angin 10 m dan fluks panas permukaan bulanan.", "Monthly 10 m wind and surface heat flux."], s: "01_download/dl_era5.py", r: ["H20"]},
  {kol: 0, k: "tpxo", n: ["TPXO10", "TPXO10"], d: ["Konstanta pasut model: elevasi dan arus M2, S2, K1, O1.", "Model tidal constants: elevation and currents for M2, S2, K1, O1."], s: "02_process/p1b_tpxo_subset.py", r: ["EE02"]},
  {kol: 0, k: "gebco", n: ["GEBCO", "GEBCO"], d: ["Kedalaman dasar laut 15″.", "15″ seabed depth."], s: "manual (DATA.md)", r: ["GEB"]},
  {kol: 0, k: "stasiun", n: ["Stasiun pasut", "Tide gauges"], d: ["IOC/VLIZ (Jakarta, Semarang, Surabaya, 2024) dan SRGI BIG (Cirebon dan sisi Kalimantan).", "IOC/VLIZ (Jakarta, Semarang, Surabaya, 2024) and SRGI BIG (Cirebon and the Kalimantan side)."], s: "01_download/dl_tidegauge_ioc.py", r: ["IOC", "BIG"]},
  {kol: 0, k: "sst", n: ["OSTIA SST", "OSTIA SST"], d: ["Suhu permukaan laut satelit harian.", "Daily satellite sea surface temperature."], s: "01_download/dl_sst.py", r: ["G20"]},
  {kol: 0, k: "oni", n: ["ONI", "ONI"], d: ["Indeks El Niño bulanan NOAA.", "Monthly NOAA El Niño index."], s: "manual (DATA.md)", r: ["CPC", "H17"]},
  {kol: 1, k: "qc", n: ["Kendali mutu stasiun", "Tide-gauge QC"], d: ["Buang lonjakan (> 5 MAD), pilih sensor yang sehat, rata-rata per jam, cek datum dan zona waktu.", "Remove spikes (> 5 MAD), choose healthy sensors, hourly means, check datum and time zone."], s: "p1a_harmonik_stasiun.py, p1c_srgi_validasi.py", r: [], dari: ["stasiun"]},
  {kol: 1, k: "rho", n: ["Densitas TEOS-10", "TEOS-10 density"], d: ["Densitas air dari suhu dan salinitas dengan persamaan keadaan TEOS-10.", "Water density from temperature and salinity with the TEOS-10 equation of state."], s: "p3_phi.py", r: ["MB11"], dari: ["glorys"]},
  {kol: 1, k: "regrid", n: ["Samakan grid", "Common grid"], d: ["ERA5 dan GEBCO diinterpolasi ke grid GLORYS 1/12°.", "ERA5 and GEBCO interpolated to the 1/12° GLORYS grid."], s: "p4_budget.py", r: [], dari: ["era5", "gebco"]},
  {kol: 1, k: "sintesis", n: ["Sintesis arus pasut", "Tidal current synthesis"], d: ["Arus M2, S2, K1, O1 disusun ulang selama 30 hari, lalu U_eff = ((3π/4)⟨|u|³⟩)^(1/3).", "M2, S2, K1, O1 currents synthesised over 30 days, then U_eff = ((3π/4)⟨|u|³⟩)^(1/3)."], s: "p2_hu3.py", r: ["SS12"], dari: ["tpxo"]},
  {kol: 2, k: "phi", n: ["φ bulanan", "Monthly φ"], d: ["φ = (g/h)∫(ρ̄ − ρ)z dz, dipisah bagian suhu dan salinitas.", "φ = (g/h)∫(ρ̄ − ρ)z dz, split into temperature and salinity parts."], s: "p3_phi.py", r: ["SS12"], dari: ["rho"]},
  {kol: 2, k: "budget", n: ["Budget φ", "φ budget"], d: ["dφ/dt = αgQ/(2c_p) − δk_sρ_a⟨W³⟩/h − εkρ(4/3π)Û³/h.", "dφ/dt = αgQ/(2c_p) − δk_sρ_a⟨W³⟩/h − εkρ(4/3π)Û³/h."], s: "p4_budget.py", r: ["SS12"], dari: ["regrid", "sintesis", "phi"]},
  {kol: 2, k: "hu3", n: ["h/U³ dan front", "h/U³ and fronts"], d: ["log₁₀(h/U³), front pada nilai 2,7, dibandingkan dengan gradien SST.", "log₁₀(h/U³), front at 2.7, compared with SST gradients."], s: "p2_hu3.py", r: ["SH74", "PG78"], dari: ["sintesis", "regrid", "sst"]},
  {kol: 2, k: "cotidal", n: ["Cotidal dan harmonik", "Cotidal and harmonics"], d: ["Peta amplitudo dan fase M2/K1, Formzahl, amfidromik; harmonik stasiun dengan UTide dan validasi.", "M2/K1 amplitude and phase maps, Formzahl, amphidromes; station harmonics with UTide and validation."], s: "p1_cotidal.py, p1a, p1c", r: ["C11", "EE02"], dari: ["tpxo", "qc"]},
  {kol: 2, k: "ekman", n: ["Ekman dan Karimata", "Ekman and Karimata"], d: ["Transpor Ekman M = τ/(ρf) dan transpor volume lewat Selat Karimata.", "Ekman transport M = τ/(ρf) and volume transport through the Karimata Strait."], s: "p5_ekman_mukalaut.py, p6_karimata.py", r: ["E05", "X21"], dari: ["regrid", "glorys"]},
  {kol: 2, k: "enso", n: ["Komposit ENSO", "ENSO composites"], d: ["Anomali φ dan fluks panas per fase El Niño/La Niña, korelasi berjeda, uji t Welch.", "φ and heat-flux anomalies by El Niño/La Niña phase, lagged correlation, Welch t-test."], s: "p7_skenario_enso.py", r: ["CPC", "W47"], dari: ["oni", "phi", "regrid"]},
  {kol: 3, k: "o_peta", n: ["Peta", "Map"], d: ["Peta interaktif semua lapisan per bulan.", "Interactive map of all layers by month."], s: "03_dashboard/build_dashboard_data.py", r: [], dari: ["phi", "budget", "hu3", "cotidal"], href: "#peta"},
  {kol: 3, k: "o_klaim", n: ["Uji klaim", "Claim test"], d: ["Putusan klaim dengan tiga bukti.", "Claim verdict with three pieces of evidence."], s: "03_dashboard", r: [], dari: ["phi", "budget"], href: "#teknis?ke=t-klaim"},
  {kol: 3, k: "o_pred", n: ["Prediksi vs hasil", "Prediction vs result"], d: ["Perbandingan prediksi awal dengan data.", "Initial predictions compared with data."], s: "03_dashboard", r: [], dari: ["phi", "budget", "hu3", "cotidal", "ekman"], href: "#teknis?ke=t-prediksi"},
  {kol: 3, k: "o_sim", n: ["Simulasi", "Simulation"], d: ["Kalkulator budget φ dengan nilai bawaan dari lokasi.", "φ budget calculator with defaults from a location."], s: "docs/app.js", r: [], dari: ["budget"], href: "#simulasi"},
  {kol: 3, k: "o_sken", n: ["Skenario El Niño", "El Niño scenario"], d: ["Halaman skenario El Niño dan La Niña.", "El Niño and La Niña scenario page."], s: "03_dashboard", r: [], dari: ["enso"], href: "#skenario"}];
function renderAlur() {
  const id = S0.lang === "id", kolNama = id ? ["Data", "Pengolahan awal", "Perhitungan", "Hasil di dashboard"] : ["Data", "Pre-processing", "Calculations", "Dashboard output"];
  $("alur").innerHTML = kolNama.map((kn, c) => `<div class="alur-kol"><h4>${kn}</h4>${ALUR.filter(x => x.kol === c).map(x =>
    `<button type="button" class="alur-node" data-k="${x.k}">${x.n[id ? 0 : 1]}</button>`).join("")}</div>`).join("");
  const naik = k => { const s = new Set([k]); let ubah = true;
    while (ubah) { ubah = false; ALUR.forEach(x => { if (s.has(x.k)) (x.dari || []).forEach(d => { if (!s.has(d)) { s.add(d); ubah = true; } }); }); } return s; };
  const pilih = k => { const x = ALUR.find(n => n.k === k), terkait = naik(k);
    document.querySelectorAll(".alur-node").forEach(b => { b.classList.toggle("aktif", b.dataset.k === k); b.classList.toggle("terkait", terkait.has(b.dataset.k) && b.dataset.k !== k); });
    $("alurInfo").innerHTML = `<h4>${x.n[id ? 0 : 1]}</h4><p>${x.d[id ? 0 : 1]}</p><p class="kecil">${id ? "Skrip" : "Script"}: <code>${x.s}</code>${x.r.length ? ` · ${id ? "Rujukan" : "Reference"}: ${x.r.map(r => `[${REF_NO(r)}]`).join("")}` : ""}</p>` +
      (x.href ? `<a class="btn kecil" href="${x.href}">${id ? "Buka" : "Open"}</a>` : "") +
      `<p class="kecil">${id ? "Kotak bergaris biru adalah masukan yang dipakai langkah ini." : "Boxes outlined in blue are the inputs this step uses."}</p>`; };
  document.querySelectorAll(".alur-node").forEach(b => b.onclick = () => pilih(b.dataset.k));
  pilih("budget");
}

// ---------------------------------------------------------------- pembagian kerja
const PEMBAGIAN = [
  ["Hanif Alghiffari Pohan", ["Koordinator", "Coordinator"], ["ERA5, ONI", "ERA5, ONI"], ["Budget φ; skenario El Niño/La Niña; integrasi semua hasil", "φ budget; El Niño/La Niña scenario; integration of all results"],
    ["Kerangka dashboard dan repositori; halaman Skenario; Simulasi", "Dashboard framework and repository; Scenario page; Simulation"], ["Pendahuluan, budget φ, skenario", "Introduction, φ budget, scenario"]],
  ["Hanifian Dhabith Alifathaya", ["", ""], ["Stasiun pasut (IOC, SRGI), TPXO", "Tide gauges (IOC, SRGI), TPXO"], ["Peta cotidal M2/K1, harmonik stasiun, validasi pasut", "M2/K1 cotidal maps, station harmonics, tide validation"],
    ["Bagian stasiun pasang surut", "Tide station section"], ["Pasut dan cotidal", "Tides and cotidal maps"]],
  ["Adhitama Ramadhya Kamal", ["", ""], ["GEBCO, OSTIA", "GEBCO, OSTIA"], ["h/U³, letak front, gradien SST", "h/U³, front positions, SST gradients"], ["Halaman Peta", "Map page"], ["h/U³ dan front", "h/U³ and fronts"]],
  ["Muhammad Syahwal Nasstia", ["", ""], ["GLORYS, WOD", "GLORYS, WOD"], ["φ bulanan, peran Karimata", "Monthly φ, role of Karimata"], ["Uji klaim dan Beranda", "Claim test and Home"], ["φ dan uji klaim", "φ and claim test"]],
  ["Partogi Yoshafat Hamonangan", ["", ""], ["ERA5 angin (bersama Hanif)", "ERA5 wind (with Hanif)"], ["Ekman dan muka laut, prediksi awal", "Ekman and sea level, initial predictions"],
    ["Prediksi vs hasil, FAQ, rekomendasi", "Prediction vs result, FAQ, recommendations"], ["Prediksi awal, rekomendasi, keterbatasan", "Initial predictions, recommendations, limitations"]]];
function renderPembagian() {
  const id = S0.lang === "id", j = id ? 0 : 1;
  $("pembagianTabel").innerHTML = `<table class="data"><tr>${(id ? ["Anggota", "Data", "Analisis", "Bagian dashboard", "Ringkasan teknis"] : ["Member", "Data", "Analysis", "Dashboard section", "Technical summary"]).map(h => `<th>${h}</th>`).join("")}</tr>` +
    PEMBAGIAN.map(p => `<tr><td><b>${p[0]}</b>${p[1][j] ? `<br><span class="kecil">${p[1][j]}</span>` : ""}</td><td>${p[2][j]}</td><td>${p[3][j]}</td><td>${p[4][j]}</td><td>${p[5][j]}</td></tr>`).join("") +
    `</table><p class="kecil">${id ? "Semua anggota ikut menyusun presentasi dan latihan tanya jawab." : "All members contributed to the presentation and Q&A preparation."}</p>`;
}

// ---------------------------------------------------------------- halaman skenario El Niño / La Niña
const MUSIM_FRASA = {id: {semua: "sepanjang tahun", peralihan1: "masa peralihan Maret–Mei", timur: "musim timur (Juni–September)", peralihan2: "masa peralihan Oktober–November", barat: "musim barat (Desember–Februari)"},
  en: {semua: "all year", peralihan1: "the March–May transition", timur: "the east monsoon (June–September)", peralihan2: "the October–November transition", barat: "the west monsoon (December–February)"}};
const MUSIM_SK = [["semua", "Sepanjang tahun", "All year"], ["peralihan1", "Peralihan Mar–Mei", "Transition Mar–May"], ["timur", "Monsun timur Jun–Sep", "East monsoon Jun–Sep"],
  ["peralihan2", "Peralihan Okt–Nov", "Transition Oct–Nov"], ["barat", "Monsun barat Des–Feb", "West monsoon Dec–Feb"]];
S0.sk = {fase: "elnino", musim: "peralihan1", jeda: 5, lagSlider: 0};
function renderSkenario() {
  if (S0.skenarioDigambar || !S0.D) { if (S0.skMap) setTimeout(() => S0.skMap.invalidateSize(), 50); return; }
  S0.skenarioDigambar = true;
  const id = S0.lang === "id", SKP = S0.D.SKP, Lf = window.L;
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
  const fs = ["El Niño", "Netral", "La Niña"], kol = {"El Niño": "elnino_rata", "Netral": "netral_rata", "La Niña": "lanina_rata"};
  Plotly.react("skenPlot2", fs.map(f => ({x: id ? ["Semua bulan", "Masa peralihan"] : ["All months", "Transition months"], y: [sd[kol[f]], pd_[kol[f]]], type: "bar", name: FN(f), marker: {color: FW[f]}})),
    LAY({barmode: "group", yaxis: {title: id ? "Anomali φ perairan 60–100 m (J/m³)" : "φ anomaly, 60–100 m water (J/m³)", gridcolor: GRID, zerolinecolor: W.ink}}), PLOT);
  $("skenCap2").textContent = id ? `Rata-rata anomali per fase. Jumlah bulan: El Niño ${sd.elnino_n}, netral ${sd.netral_n}, La Niña ${sd.lanina_n}.` : `Mean anomaly by phase. Months: El Niño ${sd.elnino_n}, neutral ${sd.netral_n}, La Niña ${sd.lanina_n}.`;
  $("skenCatatan").innerHTML = id ? `<p><b>Metode.</b> Fase ENSO dari indeks ONI NOAA CPC: El Niño bila ONI ≥ +0,5 °C dan La Niña bila ≤ −0,5 °C selama minimal lima musim berurutan. Anomali = nilai bulan itu dikurangi rata-rata bulan yang sama 2015–2024. Selisih El Niño dan La Niña diuji dengan uji t Welch. Sumber: <code>02_process/p7_skenario_enso.py</code>, <code>data_derived/skenario_enso_bulanan.csv</code> dan <code>skenario_enso_komposit.csv</code>.</p>
    <p><b>Keterbatasan.</b> Hanya 10 tahun data (beberapa kejadian El Niño dan satu La Niña panjang 2021–2022). Bulan-bulan berurutan saling terkait, jadi nilai p cenderung terlalu optimis. Curah hujan tidak diunduh, sehingga pengaruh air tawar hanya dinilai dari bagian salinitas φ.</p>`
    : `<p><b>Method.</b> ENSO phase from the NOAA CPC ONI index: El Niño when ONI ≥ +0.5 °C and La Niña when ≤ −0.5 °C for at least five consecutive seasons. Anomaly = the month's value minus the 2015–2024 mean for that month. The El Niño–La Niña difference is tested with Welch's t-test. Source: <code>02_process/p7_skenario_enso.py</code>, <code>data_derived/skenario_enso_bulanan.csv</code> and <code>skenario_enso_komposit.csv</code>.</p>
    <p><b>Limitations.</b> Only 10 years of data (a few El Niño events and one long La Niña in 2021–2022). Consecutive months are correlated, so p-values are likely optimistic. Rainfall was not downloaded, so freshwater effects are judged only from the salinity part of φ.</p>`;

  // peta komposit
  if (!S0.skMap) {
    const m = Lf.map("skenMap", {zoomSnap: 0.25}).setView([-5, 110.5], 6.5); S0.skMap = m;
    Lf.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {attribution: "© Esri", maxZoom: 12}).addTo(m);
    m.createPane("pudar"); m.getPane("pudar").style.zIndex = 450; m.getPane("pudar").style.pointerEvents = "none";
    Lf.polygon([[[-8.5, 104.5], [-8.5, 116.5], [-1.5, 116.5], [-1.5, 104.5]], [[-7, 106], [-7, 115], [-3, 115], [-3, 106]]],
      {pane: "pudar", stroke: false, fillColor: "#F3F7FD", fillOpacity: .6, interactive: false}).addTo(m);
    Lf.rectangle([[-7, 106], [-3, 115]], {color: W.ink, weight: 1.4, dashArray: "6 5", fill: false, interactive: false}).addTo(m);
    KOTA.filter(k => ["Jakarta", "Cirebon", "Semarang", "Surabaya", "Karimunjawa", "Bawean", "Banjarmasin", "Belitung"].includes(k[0])).forEach(([n, la, lo]) =>
      Lf.marker([la, lo], {interactive: false, keyboard: false, icon: Lf.divIcon({className: "kota-label", html: n, iconSize: null, iconAnchor: [3, 6]})}).addTo(m));
  }
  const radio = (el, nama, opsi, nilai) => { $(el).innerHTML = `<legend>${nama}</legend>` + opsi.map(([v, l]) =>
    `<label><input type="radio" name="${el}" value="${v}" ${String(v) === String(nilai) ? "checked" : ""}> ${l}</label>`).join("");
    $(el).querySelectorAll("input").forEach(r => r.onchange = e => { S0.sk[{skenFase: "fase", skenMusim: "musim", skenJeda: "jeda"}[el]] = el === "skenJeda" ? +e.target.value : e.target.value; gambarPetaSk(); }); };
  radio("skenFase", id ? "Fase" : "Phase", [["elnino", "El Niño"], ["lanina", "La Niña"]], S0.sk.fase);
  radio("skenMusim", id ? "Musim" : "Season", MUSIM_SK.map(m => [m[0], m[id ? 1 : 2]]), S0.sk.musim);
  radio("skenJeda", id ? "Jeda setelah fase ENSO" : "Lag after ENSO phase", [[0, id ? "Bulan yang sama" : "Same month"], [5, id ? "5 bulan kemudian" : "5 months later"]], S0.sk.jeda);
  $("skenLegend").src = SKP.legend;
  function gambarPetaSk() {
    const key = `${S0.sk.jeda}_${S0.sk.fase}_${S0.sk.musim}`, src = SKP.peta[key], n = SKP.n_bulan[key];
    if (S0.skOverlay) S0.skMap.removeLayer(S0.skOverlay);
    S0.skOverlay = Lf.imageOverlay(src.file, src.bounds, {opacity: .9}).addTo(S0.skMap);
    $("skenJelas").innerHTML = jelasSken(key); tandaiTitikSk();
    $("skenInfo").textContent = id ? `Rata-rata ${n} bulan. Oranye: lapisan lebih kuat dari normal; biru: lebih lemah (J/m³).${n < 6 ? " Jumlah bulan sedikit, tafsirkan dengan hati-hati." : ""}`
      : `Average of ${n} months. Orange: stronger layering than normal; blue: weaker (J/m³).${n < 6 ? " Few months; interpret with care." : ""}`;
  }
  if (!S0.skKlik) { S0.skKlik = true; S0.skMap.on("click", e => { S0.skTitik = [e.latlng.lat, e.latlng.lng]; tandaiTitikSk(); }); }
  gambarPetaSk(); setTimeout(() => S0.skMap.invalidateSize(), 80);
  // deret waktu dengan slider jeda
  const geserOni = k => SK.waktu.map((_, i) => i - k >= 0 ? SK.oni[i - k] : null);
  const gambarDeret = () => { const k = S0.sk.lagSlider, r = SK.lag[k];
    $("jedaLbl").textContent = id ? `Geser ONI maju ${k} bulan` : `Shift ONI forward ${k} months`;
    $("jedaR").textContent = `r = ${fmt(r.phi_dalam, 2)}`;
    $("jedaTeks").innerHTML = jelasJeda(k);
    Plotly.react("skenPlot1", [{x: SK.waktu, y: SK.phi_dalam_anom, type: "bar", name: id ? "Anomali φ perairan 60–100 m" : "φ anomaly, 60–100 m water",
        marker: {color: SK.fase.map(f => FW[f])}, hovertext: SK.fase.map(FN)},
      {x: SK.waktu, y: geserOni(k), name: k ? `ONI (+${k} ${id ? "bln" : "mo"})` : "ONI", yaxis: "y2", line: {color: W.ink, width: 1.5}}],
      LAY({yaxis: {title: "J/m³", gridcolor: GRID, zerolinecolor: W.ink}, yaxis2: {title: "ONI (°C)", overlaying: "y", side: "right", showgrid: false, zeroline: false},
        margin: {l: 56, r: 50, t: 8, b: 44}}), PLOT);
    $("skenCap1").textContent = id ? `Anomali φ bulanan perairan 60–100 m (warna batang = fase ENSO: oranye El Niño, biru La Niña, abu netral) dan ONI yang digeser ${k} bulan. Geser penggeser untuk melihat kapan keduanya paling sejalan; korelasinya r = ${fmt(r.phi_dalam, 2)}.`
      : `Monthly φ anomaly in 60–100 m water (bar colour = ENSO phase: orange El Niño, blue La Niña, grey neutral) and ONI shifted by ${k} months. Move the slider to see when they align best; correlation r = ${fmt(r.phi_dalam, 2)}.`; };
  $("jedaSel").value = S0.sk.lagSlider; $("jedaSel").oninput = e => { S0.sk.lagSlider = +e.target.value; gambarDeret(); }; gambarDeret();
  // kurva korelasi berjeda
  const lagX = SK.lag.map(r => r.lag_bulan), vk = [["phi_dalam", id ? "φ perairan 60–100 m" : "φ, 60–100 m water", W.deep], ["phi_T", id ? "bagian suhu φ" : "temperature part of φ", W.ochre],
    ["phi_S", id ? "bagian salinitas φ" : "salinity part of φ", W.shoal], ["Q", id ? "fluks panas" : "heat flux", "#C2410C"]];
  Plotly.react("skenPlot3", vk.map(([v, n, c]) => ({x: lagX, y: SK.lag.map(r => r[v]), name: n, mode: "lines+markers", line: {color: c, width: 2}, marker: {size: 5}})),
    LAY({xaxis: {title: id ? "Jeda setelah ONI (bulan)" : "Lag after ONI (months)", gridcolor: GRID, dtick: 1}, yaxis: {title: id ? "Korelasi dengan ONI" : "Correlation with ONI", gridcolor: GRID, zerolinecolor: W.ink}}), PLOT);
  $("skenCap3").textContent = id ? "Korelasi ONI dengan anomali beberapa besaran untuk jeda 0–12 bulan. Fluks panas merespons langsung, lapisan air menyusul beberapa bulan kemudian." : "Correlation of ONI with anomalies of several quantities at lags of 0–12 months. Heat flux responds immediately; layering follows months later.";
}

// ---------------------------------------------------------------- penjelasan dinamis (angka dari data/*.json)
const sgn = (x, d = 1) => (x > 0 ? "+" : "") + fmt(x, d);
const B = (x, d = 1, u = "") => `<span class="angka">${fmt(x, d)}${u}</span>`;
function kotaDekat(lat, lon) {
  let b = KOTA[0], dm = Infinity;
  KOTA.forEach(k => { const e = (k[1] - lat) ** 2 + ((k[2] - lon) * Math.cos(lat * Math.PI / 180)) ** 2; if (e < dm) { dm = e; b = k; } });
  return b[0];
}
const WIL_N = {id: {barat: "barat", tengah: "tengah", timur: "timur"}, en: {barat: "west", tengah: "central", timur: "east"}};
function urutWilayah(st) { return ["barat", "tengah", "timur"].map(w => [w, st[w]]).sort((p, q) => q[1] - p[1]); }
const ilmiah = isi => `<details><summary>${t("jelas_ilmiah")}</summary>${isi}</details>`;

function jelasPeta(k, m) {
  const {PS, S, R, C} = S0.D, id = S0.lang === "id", bl = t("bulan")[m - 1], wn = WIL_N[S0.lang], b = S.budget.domain, i = m - 1;
  if (k === "phi") {
    const st = PS.phi[i], u = urutWilayah(st), pk = st.pct_kelas, pS = Math.round(100 * S.phi_clim.phi_S[i] / (S.phi_clim.phi_T[i] + S.phi_clim.phi_S[i]));
    const lemah = b.W[i] < 4.5;
    return id ? `<p>Pada ${bl}: ${B(pk[0], 0, "%")} luas teraduk, ${B(pk[1], 0, "%")} berlapis lemah, ${B(pk[2], 0, "%")} berlapis, dan ${B(pk[3], 0, "%")} sangat berlapis. Lapisan terkuat di bagian ${wn[u[0][0]]} (rata-rata ${B(u[0][1], 0, " J/m³")}) dan terlemah di bagian ${wn[u[2][0]]} (${B(u[2][1], 0, " J/m³")}).</p>
      <p>${lemah ? `Angin bulan ini lemah (${B(b.W[i], 1, " m/s")}), jadi pemanasan matahari lebih mudah membentuk lapisan.` : `Angin bulan ini cukup kencang (${B(b.W[i], 1, " m/s")}) dan mengaduk air, terutama di perairan dangkal.`}</p>` +
      ilmiah(`<p>φ adalah energi yang dibutuhkan untuk mengaduk kolom air sampai rata: φ = (g/h)∫(ρ̄ − ρ)z dz [${REF_NO("SS12")}]. Makin besar φ, makin sulit air dasar tercampur dengan air permukaan.</p>
      <p>Rata-rata wilayah kajian pada ${bl}: ${B(st.rata, 1, " J/m³")}; sekitar ${B(pS, 0, "%")} berasal dari perbedaan kadar garam, sisanya dari perbedaan suhu. Fluks panas ke laut ${B(b.Q[i], 0, " W/m²")}.</p>
      <p class="kecil">Sumber: GLORYS12 2015–2024, perairan ≤ 100 m; batas kategori 10, 30, 60 J/m³.</p>`)
      : `<p>In ${bl}: ${B(pk[0], 0, "%")} of the area is mixed, ${B(pk[1], 0, "%")} weakly layered, ${B(pk[2], 0, "%")} layered, and ${B(pk[3], 0, "%")} strongly layered. Layering is strongest in the ${wn[u[0][0]]} (mean ${B(u[0][1], 0, " J/m³")}) and weakest in the ${wn[u[2][0]]} (${B(u[2][1], 0, " J/m³")}).</p>
      <p>${lemah ? `Winds are weak this month (${B(b.W[i], 1, " m/s")}), so solar heating builds layers more easily.` : `Winds are fairly strong this month (${B(b.W[i], 1, " m/s")}) and stir the water, especially in shallow areas.`}</p>` +
      ilmiah(`<p>φ is the energy needed to mix the water column completely: φ = (g/h)∫(ρ̄ − ρ)z dz [${REF_NO("SS12")}]. The larger φ, the harder it is for bottom water to mix with surface water.</p>
      <p>Study-area mean in ${bl}: ${B(st.rata, 1, " J/m³")}; about ${B(pS, 0, "%")} comes from salinity differences, the rest from temperature. Heat flux into the sea ${B(b.Q[i], 0, " W/m²")}.</p>
      <p class="kecil">Source: GLORYS12 2015–2024, water ≤ 100 m; category limits 10, 30, 60 J/m³.</p>`);
  }
  if (k === "net") {
    const st = PS.net[i];
    return id ? `<p>Menurut teori sederhana, pada ${bl} lapisan cenderung menguat di ${B(st.pct_positif, 0, "%")} wilayah (pemanasan lebih kuat daripada pengadukan) dan melemah di sisanya.</p>
      <p>${st.pct_positif > 50 ? "Ini masa ketika laut cenderung membentuk lapisan." : "Pengadukan oleh angin dan pasut lebih dominan bulan ini."}</p>` +
      ilmiah(`<p>dφ/dt = αgQ/(2c<sub>p</sub>) − δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h − εkρ(4/3π)Û³/h [${REF_NO("SS12")}]. Rata-rata wilayah kajian pada ${bl}: pemanasan ${B(b.pemanasan[i] * 2.63, 0)}, angin −${B(b.angin[i] * 2.63, 0)}, pasut −${B(b.pasut[i] * 2.63, 0)} J/m³ per bulan (dari laju ×10⁻⁶ W/m³ dikali 2,63).</p>
      <p>Teori satu dimensi ini melebih-lebihkan perubahan: kenaikan φ menurut teori sampai ${B(R.dphi_pred_maks, 1)} J/m³ per bulan, sedangkan di model laut GLORYS hanya ${B(R.dphi_glorys_maks, 1)}. Aliran horizontal dan air tawar, yang tidak ada dalam teori ini, ikut menentukan.</p>`)
      : `<p>According to simple theory, in ${bl} layering tends to strengthen over ${B(st.pct_positif, 0, "%")} of the area (heating beats mixing) and weaken elsewhere.</p>
      <p>${st.pct_positif > 50 ? "This is a period when the sea tends to build layers." : "Wind and tidal mixing dominate this month."}</p>` +
      ilmiah(`<p>dφ/dt = αgQ/(2c<sub>p</sub>) − δk<sub>s</sub>ρ<sub>a</sub>⟨W³⟩/h − εkρ(4/3π)Û³/h [${REF_NO("SS12")}]. Study-area means in ${bl}: heating ${B(b.pemanasan[i] * 2.63, 0)}, wind −${B(b.angin[i] * 2.63, 0)}, tide −${B(b.pasut[i] * 2.63, 0)} J/m³ per month (rates in ×10⁻⁶ W/m³ times 2.63).</p>
      <p>This one-dimensional theory overstates change: it predicts φ rising up to ${B(R.dphi_pred_maks, 1)} J/m³ per month, while the GLORYS ocean model shows only ${B(R.dphi_glorys_maks, 1)}. Horizontal flow and fresh water, absent from this theory, also matter.</p>`);
  }
  if (k === "sss") {
    const st = PS.sss[i], kt = kotaDekat(st.min.lat, st.min.lon), drho = C.RHO0 * C.BETA_S;
    const pS = Math.round(100 * S.phi_clim.phi_S[i] / (S.phi_clim.phi_T[i] + S.phi_clim.phi_S[i]));
    return id ? `<p>Pada ${bl}, kadar garam permukaan rata-rata ${B(st.rata, 2, " psu")}; paling tawar ${B(st.min.nilai, 2, " psu")} dekat ${kt}. Barat ${B(st.barat, 2)}, tengah ${B(st.tengah, 2)}, timur ${B(st.timur, 2)} psu.</p>
      <p>Air yang lebih tawar lebih ringan dan mengapung di permukaan, sehingga ikut membentuk lapisan. Bulan ini sekitar ${B(pS, 0, "%")} kekuatan lapisan berasal dari perbedaan kadar garam.</p>` +
      ilmiah(`<p>Selisih 1 psu mengubah densitas sekitar ρ₀β ≈ ${B(drho, 2, " kg/m³")} (β = ${C.BETA_S}). Sebagai pembanding, selisih suhu 1 °C mengubah densitas sekitar ρ₀α ≈ ${B(C.RHO0 * C.ALPHA, 2, " kg/m³")}.</p>
      <p>Air tawar datang dari Laut Cina Selatan lewat Selat Karimata saat monsun barat [${REF_NO("G03")}][${REF_NO("X21")}] dan dari sungai-sungai besar.</p>`)
      : `<p>In ${bl}, mean surface salinity is ${B(st.rata, 2, " psu")}; freshest ${B(st.min.nilai, 2, " psu")} near ${kt}. West ${B(st.barat, 2)}, central ${B(st.tengah, 2)}, east ${B(st.timur, 2)} psu.</p>
      <p>Fresher water is lighter and floats at the surface, helping build layers. This month about ${B(pS, 0, "%")} of layering comes from salinity differences.</p>` +
      ilmiah(`<p>A 1 psu difference changes density by about ρ₀β ≈ ${B(drho, 2, " kg/m³")} (β = ${C.BETA_S}). For comparison, 1 °C changes density by about ρ₀α ≈ ${B(C.RHO0 * C.ALPHA, 2, " kg/m³")}.</p>
      <p>Fresh water comes from the South China Sea through the Karimata Strait in the west monsoon [${REF_NO("G03")}][${REF_NO("X21")}] and from large rivers.</p>`);
  }
  if (k === "hu3") {
    const st = PS.hu3, kt = kotaDekat(st.min.lat, st.min.lon);
    return id ? `<p>Sekitar ${B(st.pct_teraduk, 0, "%")} wilayah kajian cukup diaduk pasang surut sampai dasar sepanjang tahun (warna cokelat), terutama di selat dan pantai dangkal; nilai terendah dekat ${kt}. Di wilayah lain, arus pasut terlalu lemah untuk melawan pembentukan lapisan.</p>` +
      ilmiah(`<p>Kriteria Simpson–Hunter: air teraduk pasut bila log₁₀(h/U³) < ${fmt(C.LOG_HU3_KRITIS, 1)}, dengan h kedalaman (m) dan U kecepatan arus pasut (m/s) [${REF_NO("SH74")}][${REF_NO("PG78")}]. Rata-rata wilayah kajian ${B(st.rata, 2)}.</p>
      <p>Di Laut Jawa, garis batas ini hampir tidak tampak pada suhu permukaan satelit, karena lapisan di sini banyak ditentukan kadar garam, bukan hanya suhu.</p>`)
      : `<p>About ${B(st.pct_teraduk, 0, "%")} of the study area is mixed to the seabed by tides all year (brown), mostly in straits and shallow coasts; the lowest value is near ${kt}. Elsewhere tidal currents are too weak to resist layering.</p>` +
      ilmiah(`<p>Simpson–Hunter criterion: water is tidally mixed when log₁₀(h/U³) < ${fmt(C.LOG_HU3_KRITIS, 1)}, with h depth (m) and U tidal current speed (m/s) [${REF_NO("SH74")}][${REF_NO("PG78")}]. Study-area mean ${B(st.rata, 2)}.</p>
      <p>In the Java Sea this boundary is barely visible in satellite surface temperature, because layering here depends strongly on salinity, not only temperature.</p>`);
  }
  if (k === "ueff") {
    const st = PS.ueff, kt = kotaDekat(st.maks.lat, st.maks.lon);
    return id ? `<p>Arus pasang surut rata-rata ${B(st.rata, 2, " m/s")}; terkuat ${B(st.maks.nilai, 2, " m/s")} dekat ${kt}. Sekitar ${B(st.pct_kuat, 0, "%")} wilayah punya arus lebih dari 0,3 m/s.</p>
      <p>Daya aduk arus naik sebanding pangkat tiga kecepatannya: arus dua kali lebih cepat mengaduk delapan kali lebih kuat.</p>` +
      ilmiah(`<p>U<sub>eff</sub> = ((3π/4)⟨|u|³⟩)<sup>1/3</sup> dari sintesis arus M2, S2, K1, O1 TPXO10 selama 30 hari [${REF_NO("EE02")}]. Median ${B(R.ueff_median, 2, " m/s")}, sekitar ${B(R.ueff_median / 0.1, 1)} kali perkiraan awal 0,1 m/s.</p>`)
      : `<p>Mean tidal current ${B(st.rata, 2, " m/s")}; strongest ${B(st.maks.nilai, 2, " m/s")} near ${kt}. About ${B(st.pct_kuat, 0, "%")} of the area has currents above 0.3 m/s.</p>
      <p>Mixing power grows with the cube of speed: a current twice as fast mixes eight times as strongly.</p>` +
      ilmiah(`<p>U<sub>eff</sub> = ((3π/4)⟨|u|³⟩)<sup>1/3</sup> from a 30-day synthesis of TPXO10 M2, S2, K1, O1 currents [${REF_NO("EE02")}]. Median ${B(R.ueff_median, 2, " m/s")}, about ${B(R.ueff_median / 0.1, 1)} times the initial estimate of 0.1 m/s.</p>`);
  }
  if (k === "formzahl") {
    const p = PS.formzahl.pct_tipe;
    return id ? `<p>Di wilayah kajian, ${B(p[3], 0, "%")} pasang sekali sehari, ${B(p[2], 0, "%")} campuran condong sekali sehari, ${B(p[1], 0, "%")} campuran condong dua kali sehari, dan ${B(p[0], 0, "%")} dua kali sehari. Jadi sebagian besar Laut Jawa hanya mengalami satu kali pasang setiap hari.</p>` +
      ilmiah(`<p>Formzahl F = (K1 + O1)/(M2 + S2); F ≤ 0,25 semidiurnal, 0,25–1,5 campuran condong semidiurnal, 1,5–3 campuran condong diurnal, > 3 diurnal. Dominasi diurnal di Laut Jawa sudah dicatat Wyrtki [${REF_NO("W61")}]. Titik amfidromik M2 di ${fmt(-R.amf_m2_lat, 2)}° LS, ${fmt(R.amf_m2_lon, 2)}° BT.</p>`)
      : `<p>In the study area, ${B(p[3], 0, "%")} has one high tide a day, ${B(p[2], 0, "%")} mixed mainly diurnal, ${B(p[1], 0, "%")} mixed mainly semidiurnal, and ${B(p[0], 0, "%")} two a day. Most of the Java Sea has just one high tide each day.</p>` +
      ilmiah(`<p>Formzahl F = (K1 + O1)/(M2 + S2); F ≤ 0.25 semidiurnal, 0.25–1.5 mixed mainly semidiurnal, 1.5–3 mixed mainly diurnal, > 3 diurnal. Diurnal dominance in the Java Sea was noted by Wyrtki [${REF_NO("W61")}]. M2 amphidrome at ${fmt(-R.amf_m2_lat, 2)}° S, ${fmt(R.amf_m2_lon, 2)}° E.</p>`);
  }
  // m2_amp atau k1_amp
  const st = PS[k], ko = k === "m2_amp" ? "M2" : "K1", kt = kotaDekat(st.maks.lat, st.maks.lon), kn = kotaDekat(st.min.lat, st.min.lon);
  return id ? `<p>Tinggi pasang surut ${ko} (${ko === "M2" ? "dua kali sehari" : "sekali sehari"}) rata-rata ${B(st.rata, 2, " m")}; tertinggi ${B(st.maks.nilai, 2, " m")} dekat ${kt}, terendah ${B(st.min.nilai, 2, " m")} dekat ${kn}${ko === "M2" ? ", yaitu sekitar titik amfidromik" : ""}.</p>
    <p>Garis magenta menghubungkan tempat yang pasangnya terjadi pada jam yang sama${ko === "M2" ? "; garis-garis itu berputar di sekitar titik dengan pasang hampir nol (titik amfidromik)" : ""}.</p>` +
    ilmiah(`<p>Pasut merambat sebagai gelombang Kelvin dengan kecepatan c = √(gh) ≈ 20 m/s untuk h ≈ 40 m; jari-jari Rossby R = c/f jauh lebih lebar daripada Laut Jawa, sehingga efek rotasi lemah [${REF_NO("G82")}]. Data: TPXO10-atlas-v2 [${REF_NO("EE02")}].</p>`)
    : `<p>${ko} tide height (${ko === "M2" ? "twice daily" : "once daily"}) averages ${B(st.rata, 2, " m")}; highest ${B(st.maks.nilai, 2, " m")} near ${kt}, lowest ${B(st.min.nilai, 2, " m")} near ${kn}${ko === "M2" ? ", around the amphidromic point" : ""}.</p>
    <p>Magenta lines join places where high tide occurs at the same hour${ko === "M2" ? "; they rotate around a point of almost no tide (the amphidrome)" : ""}.</p>` +
    ilmiah(`<p>The tide travels as a Kelvin wave at c = √(gh) ≈ 20 m/s for h ≈ 40 m; the Rossby radius R = c/f is much wider than the Java Sea, so rotation effects are weak [${REF_NO("G82")}]. Data: TPXO10-atlas-v2 [${REF_NO("EE02")}].</p>`);
}

function jelasSim(v) {
  const {S} = S0.D, id = S0.lang === "id", C = v.C, b = S.budget.domain;
  const kWind = C.DELTA_WIND * C.KS_WIND * C.RHO_A * (6 / Math.PI), kTide = C.EPS_TIDE * C.K_BED * C.RHO0 * (4 / (3 * Math.PI));
  const sisa = v.heat - v.tide, Wkrit = sisa > 0 ? Math.cbrt(sisa * v.h / kWind) : 0, Ukrit = Math.cbrt(v.h / 10 ** C.LOG_HU3_KRITIS);
  const suku = [["heat", v.heat], ["wind", v.wind], ["tide", v.tide]].sort((p, q) => q[1] - p[1])[0][0];
  const nm = id ? {heat: "pemanasan matahari", wind: "pengadukan angin", tide: "pengadukan pasang surut"} : {heat: "solar heating", wind: "wind mixing", tide: "tidal mixing"};
  let mirip = 0, dmin = Infinity; b.Q.forEach((q, i) => { const d = ((q - v.Q) / 60) ** 2 + ((b.W[i] - v.Wv) / 1.5) ** 2; if (d < dmin) { dmin = d; mirip = i; } });
  const hariFW = v.heat > 0 && v.phiFW > 0 ? v.phiFW / (v.heat * 86400) : null, bl = t("bulan")[mirip];
  return id ? `<p>Yang paling berpengaruh di kondisi ini adalah <b>${nm[suku]}</b>. ${v.dphi > 0 ? `Pemanasan menang, sehingga lapisan menguat sekitar ${B(v.dphi, 0, " J/m³")} dalam sebulan.` : `Pengadukan menang, sehingga lapisan yang ada terkikis (kemampuan mengaduk berlebih ${B(-v.dphi, 0, " J/m³")} per bulan).`}
      ${sisa > 0 ? `Agar air teraduk kembali, angin perlu minimal <b>${fmt(Wkrit, 1)} m/s</b>${v.Wv >= Wkrit ? " (sudah terpenuhi)" : ""}.` : "Arus pasang surut saja sudah cukup melawan pemanasan."}</p>
      <p>Kondisi Q dan angin ini paling mirip rata-rata bulan <b>${bl}</b>.${v.dS > 0 ? ` Air permukaan yang ${fmt(v.dS, 1)} psu lebih tawar langsung menambah lapisan ${B(v.phiFW, 0, " J/m³")}${hariFW ? `, setara ${B(hariFW, 0, " hari")} pemanasan` : ""}.` : ""}</p>` +
    ilmiah(`${v.rinci}
      <p>Angin kritis W* = [(pemanasan − pasut)·h / (δk<sub>s</sub>ρ<sub>a</sub>·6/π)]<sup>1/3</sup> = ${B(Wkrit, 1, " m/s")}. Arus pasut kritis menurut kriteria Simpson–Hunter [${REF_NO("SH74")}]: U* = (h/10<sup>${fmt(C.LOG_HU3_KRITIS, 1)}</sup>)<sup>1/3</sup> = ${B(Ukrit, 2, " m/s")} untuk h = ${fmt(v.h, 0)} m; arus sekarang ${fmt(v.U, 2)} m/s ${v.U >= Ukrit ? "sudah melampauinya" : "masih di bawahnya"}.</p>
      <p>Teori ini satu dimensi: aliran horizontal tidak dihitung, jadi angkanya menunjukkan arah dan orde besar, bukan nilai pasti [${REF_NO("SS12")}][${REF_NO("SH74")}].</p>`)
    : `<p>The strongest factor here is <b>${nm[suku]}</b>. ${v.dphi > 0 ? `Heating wins, so layering strengthens by about ${B(v.dphi, 0, " J/m³")} in a month.` : `Mixing wins, so existing layering is eroded (surplus mixing ${B(-v.dphi, 0, " J/m³")} per month).`}
      ${sisa > 0 ? `To mix the water again, wind needs to reach at least <b>${fmt(Wkrit, 1)} m/s</b>${v.Wv >= Wkrit ? " (already met)" : ""}.` : "Tidal currents alone already outweigh heating."}</p>
      <p>These heat-flux and wind values are closest to an average <b>${bl}</b>.${v.dS > 0 ? ` Surface water ${fmt(v.dS, 1)} psu fresher adds ${B(v.phiFW, 0, " J/m³")} of layering at once${hariFW ? `, equal to ${B(hariFW, 0, " days")} of heating` : ""}.` : ""}</p>` +
    ilmiah(`${v.rinci}
      <p>Critical wind W* = [(heating − tide)·h / (δk<sub>s</sub>ρ<sub>a</sub>·6/π)]<sup>1/3</sup> = ${B(Wkrit, 1, " m/s")}. Critical tidal current from the Simpson–Hunter criterion [${REF_NO("SH74")}]: U* = (h/10<sup>${fmt(C.LOG_HU3_KRITIS, 1)}</sup>)<sup>1/3</sup> = ${B(Ukrit, 2, " m/s")} for h = ${fmt(v.h, 0)} m; the current ${fmt(v.U, 2)} m/s ${v.U >= Ukrit ? "already exceeds it" : "is still below it"}.</p>
      <p>This theory is one-dimensional: horizontal flow is ignored, so the numbers show direction and order of magnitude, not exact values [${REF_NO("SS12")}][${REF_NO("SH74")}].</p>`);
}

function jelasSken(key) {
  const {SKP, SK} = S0.D, id = S0.lang === "id", st = SKP.stat[key], n = SKP.n_bulan[key], wn = WIL_N[S0.lang];
  const [jd, fs, ms] = key.split("_"), el = fs === "elnino", mus = MUSIM_FRASA[S0.lang][ms];
  const u = ["barat", "tengah", "timur"].map(w => [w, st[w]]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0];
  const sq = SK.komposit.find(r => r.periode.startsWith("semua") && r.variabel === "Q"), q = el ? sq.elnino_rata : sq.lanina_rata;
  const kecil = Math.abs(st.rata) < 2, fn = el ? "El Niño" : "La Niña";
  const waktu = id ? (+jd ? `${jd} bulan setelah ${fn}` : `Selama ${fn}`) : (+jd ? `${jd} months after ${fn}` : `During ${fn}`);
  return id ? `<p>${waktu}, ${ms === "semua" ? "" : "pada "}${mus}, lapisan air rata-rata <span class="angka">${sgn(st.rata)} J/m³</span> dibanding normal${st.rata > 0 ? " (lebih kuat)" : " (lebih lemah)"}. ${B(st.pct_positif, 0, "%")} wilayah menguat; perubahan terbesar di bagian ${wn[u[0]]} (${sgn(u[1])} J/m³).</p>
      <p>${kecil ? `Bedanya kecil dibanding perubahan musiman (sekitar ${fmt(SK.phi_dalam_rentang_musiman, 0)} J/m³).` : `Bedanya cukup terasa, walau tetap lebih kecil dari perubahan musiman (sekitar ${fmt(SK.phi_dalam_rentang_musiman, 0)} J/m³).`} ${el ? "Saat El Niño, awan di atas Indonesia cenderung berkurang sehingga lebih banyak panas matahari masuk ke laut" : "Saat La Niña, awan dan hujan cenderung bertambah sehingga panas yang masuk ke laut berkurang"} (rata-rata ${sgn(q)} W/m²).</p>` +
    ilmiah(`<p>Peta ini rata-rata anomali φ (nilai bulan itu dikurangi rata-rata bulan yang sama 2015–2024) pada ${B(n, 0)} bulan ketika fase ENSO ${+jd ? `${jd} bulan sebelumnya` : "pada bulan itu"} adalah ${fn} (ONI ${el ? "≥ +0,5" : "≤ −0,5"} °C selama ≥ 5 musim) [${REF_NO("CPC")}]. Hanya ${B(st.pct_kuat, 0, "%")} wilayah berubah lebih dari 5 J/m³. Nilai terbesar ${sgn(st.maks.nilai)} dekat ${kotaDekat(st.maks.lat, st.maks.lon)}, terkecil ${sgn(st.min.nilai)} dekat ${kotaDekat(st.min.lat, st.min.lon)}.</p>
      ${n < 6 ? "<p><b>Perhatian:</b> jumlah bulannya sedikit, jadi pola ini mudah dipengaruhi satu kejadian saja.</p>" : ""}`)
    : `<p>${waktu}, ${ms === "semua" ? "" : "in "}${mus}, layering averages <span class="angka">${sgn(st.rata)} J/m³</span> relative to normal${st.rata > 0 ? " (stronger)" : " (weaker)"}. ${B(st.pct_positif, 0, "%")} of the area strengthens; the largest change is in the ${wn[u[0]]} (${sgn(u[1])} J/m³).</p>
      <p>${kecil ? `The difference is small compared with the seasonal change (about ${fmt(SK.phi_dalam_rentang_musiman, 0)} J/m³).` : `The difference is noticeable, though still smaller than the seasonal change (about ${fmt(SK.phi_dalam_rentang_musiman, 0)} J/m³).`} ${el ? "During El Niño, cloud over Indonesia tends to decrease, so more solar heat enters the sea" : "During La Niña, cloud and rain tend to increase, so less heat enters the sea"} (mean ${sgn(q)} W/m²).</p>` +
    ilmiah(`<p>This map is the mean φ anomaly (the month's value minus the 2015–2024 mean for that month) over ${B(n, 0)} months when the ENSO phase ${+jd ? `${jd} months earlier` : "in that month"} was ${fn} (ONI ${el ? "≥ +0.5" : "≤ −0.5"} °C for ≥ 5 seasons) [${REF_NO("CPC")}]. Only ${B(st.pct_kuat, 0, "%")} of the area changes by more than 5 J/m³. Largest ${sgn(st.maks.nilai)} near ${kotaDekat(st.maks.lat, st.maks.lon)}, smallest ${sgn(st.min.nilai)} near ${kotaDekat(st.min.lat, st.min.lon)}.</p>
      ${n < 6 ? "<p><b>Caution:</b> few months are averaged, so one event can dominate the pattern.</p>" : ""}`);
}

function tandaiTitikSk() {
  const el = $("skenTitik"), id = S0.lang === "id";
  if (!S0.skTitik) { el.innerHTML = `<p class="kecil">${id ? "Klik titik di peta untuk melihat nilainya." : "Click a point on the map to see its value."}</p>`; return; }
  const [lat, lon] = S0.skTitik, G = S0.D.SKP.grid, key = `${S0.sk.jeda}_${S0.sk.fase}_${S0.sk.musim}`;
  if (S0.skPenanda) S0.skMap.removeLayer(S0.skPenanda);
  S0.skPenanda = window.L.circleMarker([lat, lon], {radius: 8, color: W.mark, weight: 4, fillColor: W.navy, fillOpacity: 1, interactive: false}).addTo(S0.skMap);
  const luar = lat < -7 || lat > -3 || lon < 106 || lon > 115;
  const i = indeksTerdekat(G.lat, lat), j = indeksTerdekat(G.lon, lon), v = luar ? null : G.nilai[key][i][j];
  const pos = `${fmt(Math.abs(lat), 2)}° ${id ? "LS" : "S"}, ${fmt(lon, 2)}° ${id ? "BT" : "E"}`;
  if (v === null) { el.innerHTML = `<h4>${pos}</h4><p class="kecil">${luar ? t("kartu_luar") : t("kartu_darat")}</p>`; return; }
  const arti = id ? (v > 5 ? "lapisan nyata lebih kuat dari normal; air dasar lebih mudah terputus dari permukaan." : v < -5 ? "lapisan nyata lebih lemah dari normal; air lebih mudah teraduk." : "hampir sama dengan kondisi normal.")
    : (v > 5 ? "layering is clearly stronger than normal; bottom water is more easily cut off." : v < -5 ? "layering is clearly weaker than normal; water mixes more easily." : "close to normal conditions.");
  el.innerHTML = `<h4>${pos}</h4><p><span class="angka">${sgn(v)} J/m³</span> ${id ? "dibanding normal" : "relative to normal"}: ${arti}</p><p class="kecil">${id ? "Dekat" : "Near"} ${kotaDekat(lat, lon)}.</p>`;
}

function jelasJeda(k) {
  const SK = S0.D.SK, id = S0.lang === "id", r = SK.lag[k].phi_dalam, best = SK.lag.reduce((p, c) => c.phi_dalam > p.phi_dalam ? c : p);
  const dekat = SK.lag.filter(x => x.phi_dalam >= best.phi_dalam - 0.01).map(x => x.lag_bulan), a = Math.min(...dekat), z = Math.max(...dekat);
  if (dekat.includes(k)) return id ? `Pada jeda ${k} bulan, naik-turun ONI paling sejalan dengan lapisan air perairan dalam (r = ${fmt(r, 2)}). Inilah waktu yang dibutuhkan panas tambahan untuk menumpuk di lapisan atas.` : `At a ${k}-month lag, ONI lines up best with deep-water layering (r = ${fmt(r, 2)}). This is how long extra heat takes to build up in the upper layer.`;
  if (k < a) return id ? `Pada jeda ${k} bulan, kecocokannya masih lemah (r = ${fmt(r, 2)}): lapisan air belum sempat merespons panas tambahan. Coba geser ke ${a}–${z} bulan.` : `At a ${k}-month lag the match is still weak (r = ${fmt(r, 2)}): layering has not yet responded to the extra heat. Try ${a}–${z} months.`;
  return id ? `Pada jeda ${k} bulan, kecocokannya menurun lagi (r = ${fmt(r, 2)}): puncak respons sudah lewat dan musim berikutnya ikut mempengaruhi.` : `At a ${k}-month lag the match declines again (r = ${fmt(r, 2)}): the peak response has passed and the next season takes over.`;
}

