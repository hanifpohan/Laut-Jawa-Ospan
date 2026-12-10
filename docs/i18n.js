// Teks dwibahasa (Indonesia / English). Angka TIDAK diketik di sini: semua angka dimasukkan dari data/*.json lewat fungsi.
const T = {
id: {
  judul: "Laut Jawa: selalu teraduk penuh?",
  brand: "Laut Jawa · Kelompok 18 OSPAN",
  label_stasiun: "Stasiun", tab_beranda: "Beranda", tab_peta: "Peta", tab_faq: "FAQ", tab_simulasi: "Simulasi", tab_skenario: "Skenario El Niño", tab_teknis: "Analisis Teknis",
  bulan: ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],
  bln: ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"],
  kelas: ["Teraduk", "Lapisan lemah", "Berlapis", "Sangat berlapis"],
  kelas_arti: [
    "Air permukaan dan dasar tercampur; oksigen dari permukaan mudah mencapai dasar.",
    "Ada lapisan tipis, tetapi angin atau arus masih bisa mencampurnya.",
    "Air dasar mulai terputus dari permukaan.",
    "Air dasar terputus dari permukaan; pasokan oksigen ke dasar paling terhambat."],
  kedalaman: ["< 20 m", "20–40 m", "40–60 m", "60–100 m"],
  jawab: R => `Tidak sepanjang tahun. Perairan dangkal dekat pantai memang teraduk, tetapi bagian tengah dan timur yang lebih dalam punya potensi air dasar terputus dari permukaan hampir sepanjang tahun, paling kuat pada ${T.id.bulanDari(R.phi_maks_bulan)} dan ${T.id.bulanDari(R.phi_maks2_bulan)}.`,
  strip_cap: "Kondisi kolom air menurut bulan dan kedalaman dasar laut, rata-rata 2015–2024. Arahkan kursor ke kotak untuk melihat nilainya.",
  cta_peta: "Cek lokasi di peta", cta_faq: "Baca FAQ",
  ringkasan_judul: "Ringkasan",
  ringkasan: R => `
    <p><b>Kapan paling buruk?</b> Pada ${T.id.bulanDari(R.phi_maks_bulan)} dan ${T.id.bulanDari(R.phi_maks2_bulan)}, saat angin melemah di antara dua musim angin (monsun) dan matahari memanaskan permukaan. Air permukaan yang hangat dan tawar mengapung di atas air dasar, sehingga keduanya tidak tercampur. Bagian laut yang berlapis mencapai ${R.frac_berlapis_maks}% luas, dan turun ke ${R.frac_berlapis_min}% saat angin timur paling kencang.</p>
    <p><b>Di mana?</b> Di perairan yang dalamnya lebih dari 40 m, di bagian tengah dan timur Laut Jawa. Pada April, lapisan di bagian timur sekitar ${R._rasio} kali lebih kuat daripada di bagian barat.</p>
    <p><b>Kenapa ikan dasar bisa hilang?</b> Saat air berlapis, air dekat dasar terputus dari permukaan sehingga pasokan oksigen ke dasar berkurang. Ikan dasar cenderung menjauhi air yang miskin oksigen.</p>
    <p><b>Apa penyebabnya?</b> Pengaduk utama Laut Jawa adalah angin, bukan pasang surut. Arus pasang surut umumnya lemah dan hanya mengaduk sekitar ${R.persen_teraduk_pasut}% luas, terutama di selat dan pantai dangkal. Sekitar separuh kekuatan lapisan berasal dari air bersalinitas rendah, sebagian dibawa dari Laut Cina Selatan lewat Selat Karimata.</p>
    <p><b>Saran:</b> pantau oksigen dekat dasar di perairan tengah dan timur pada Maret–Mei dan Oktober–November.</p>`,
  peta_intro: "Pilih apa yang ingin dilihat, geser bulan, lalu klik titik di laut untuk melihat penjelasan lokasi itu.",
  pilih_lapisan: "Tampilkan", pilih_bulan: "Bulan", apa_artinya: "Apa artinya?", panduan: "Panduan",
  lapisan: {
    phi: ["Kekuatan lapisan air", "Seberapa kuat air permukaan terpisah dari air dasar. Makin gelap, makin besar potensi air dasar terputus dari permukaan."],
    net: ["Kecenderungan menurut teori sederhana", "Biru: angin dan arus cukup kuat untuk mengaduk. Magenta: pemanasan matahari lebih kuat sehingga air cenderung berlapis."],
    sss: ["Kadar garam permukaan", "Air bergaram rendah (lebih tawar) lebih ringan dan mudah membentuk lapisan di permukaan."],
    hu3: ["Wilayah yang diaduk pasang surut", "Cokelat: arus pasang surut cukup kuat untuk mengaduk sampai dasar. Biru: pasang surut tidak cukup kuat. Garis hitam adalah batasnya."],
    ueff: ["Kekuatan arus pasang surut", "Kecepatan arus akibat pasang surut. Makin gelap, makin kuat arusnya."],
    m2_amp: ["Pasang surut dua kali sehari", "Tinggi pasang surut yang naik-turun dua kali sehari. Garis magenta menghubungkan tempat yang pasangnya terjadi pada jam yang sama."],
    k1_amp: ["Pasang surut sekali sehari", "Tinggi pasang surut yang naik-turun sekali sehari, tipe yang dominan di Laut Jawa."],
    formzahl: ["Tipe pasang surut", "Apakah laut di tempat itu pasang sekali sehari (diurnal), dua kali sehari (semidiurnal), atau campuran."]
  },
  garis_front: "Tampilkan batas wilayah teraduk pasang surut",
  tour: [
    ["1. Pilih tampilan", "Di kiri, pilih apa yang ingin dilihat. Mulailah dari “Kekuatan lapisan air”."],
    ["2. Geser bulan", "Geser penggeser bulan untuk melihat perubahan sepanjang tahun. Perhatikan April dan November."],
    ["3. Klik titik di laut", "Klik lokasi mana pun di laut. Penjelasan lokasi itu muncul di samping peta."]],
  tour_lanjut: "Lanjut", tour_selesai: "Mengerti", tour_lewati: "Lewati",
  kartu_kosong: "Klik titik di laut untuk melihat penjelasan lokasi itu.",
  kartu_darat: "Titik ini di darat atau di luar data. Klik di laut.",
  kartu: (p, bln) => `
    <h3>${p.latTxt}, ${p.lonTxt}</h3>
    <p class="kecil">Kedalaman dasar laut sekitar <b>${p.h} m</b></p>
    <p class="status-besar" style="--c:${p.warna}">${p.kelasNama}</p>
    <p>pada ${bln}. ${p.kelasArti}</p>
    <p><b>Bulan dengan potensi air dasar terputus:</b> ${p.bulanBerlapis || "tidak ada; sepanjang tahun lapisan di lokasi ini lemah atau tidak ada."}</p>
    <p><b>Arus pasang surut:</b> sekitar ${p.u} m/s, ${p.pasutAduk ? "cukup kuat untuk mengaduk sampai dasar." : "tidak cukup kuat untuk mengaduk sampai dasar."}</p>
    <p><b>Tipe pasang surut:</b> ${p.tipe}.</p>
    <p><b>Kadar garam permukaan</b> pada ${bln}: ${p.sss} psu${p.porsiGaram ? `; sekitar ${p.porsiGaram}% lapisan berasal dari perbedaan kadar garam` : ""}.</p>`,
  tipe: ["pasang dua kali sehari (semidiurnal)", "campuran, lebih sering dua kali sehari", "campuran, lebih sering sekali sehari", "pasang sekali sehari (diurnal)"],
  sim_titik: "Simulasikan titik ini", unduh_csv: "Unduh data titik (CSV)", salin_link: "Salin link lokasi", tersalin: "Link tersalin",
  grafik_titik: "Kekuatan lapisan per bulan di titik ini",
  faq_intro: "Pertanyaan yang paling sering muncul, dijawab dengan bahasa sehari-hari.",
  faq: R => [
    ["Apakah Laut Jawa selalu teraduk penuh?", `Tidak, klaim itu hanya benar sebagian. Perairan dangkal (kurang dari 20 m) memang hampir selalu teraduk. Tetapi perairan yang lebih dalam di bagian tengah dan timur berlapis hampir sepanjang tahun. Di perairan 60–100 m, kekuatan lapisan tidak pernah turun ke nol, bahkan pada Agustus saat angin paling kencang. Gambar di bawah menunjukkan beda kedua kondisi itu.`],
    ["Kapan kondisi air dasar paling buruk?", `Pada ${T.id.bulanDari(R.phi_maks_bulan)} dan ${T.id.bulanDari(R.phi_maks2_bulan)}, masa peralihan antara musim angin barat dan musim angin timur. Angin melemah, matahari memanaskan permukaan, dan air permukaan yang hangat dan lebih tawar mengapung di atas air dasar. Pada ${T.id.bulanDari(R.frac_bulan_maks)}, ${R.frac_berlapis_maks}% luas Laut Jawa setidaknya berlapis lemah (φ > 10 J/m³) dan ${R.frac_kuat_maks}% berlapis atau sangat berlapis (φ > 30 J/m³); pada ${T.id.bulanDari(R.frac_bulan_min)}, saat angin musim kencang, turun ke ${R.frac_berlapis_min}% dan ${R.frac_kuat_min}%. Tabel di bawah menunjukkan kondisinya per bulan dan per kedalaman.`],
    ["Di mana lokasi yang paling perlu diwaspadai?", `Di perairan berkedalaman lebih dari 40 m di bagian tengah dan timur Laut Jawa, jauh dari pantai dan selat. Pada April, lapisan di bagian timur sekitar ${R._rasio} kali lebih kuat daripada di bagian barat.`],
    ["Kenapa ikan dasar bisa hilang?", `Oksigen masuk ke laut dari permukaan. Saat air berlapis, air dekat dasar terputus dari permukaan sehingga pasokan oksigen ke dasar berkurang, sementara oksigen di dasar terus terpakai. Ikan dasar cenderung menjauhi air yang miskin oksigen. Catatan: kami tidak punya pengukuran oksigen modern di Laut Jawa, jadi bagian ini adalah penjelasan fisis yang perlu dibuktikan dengan pengukuran lapangan.`],
    ["Apa yang mengaduk air Laut Jawa?", `Terutama angin musim (monsun), bukan pasang surut. Arus pasang surut di sebagian besar Laut Jawa lemah dan hanya cukup kuat mengaduk sekitar ${R.persen_teraduk_pasut}% luas, terutama di selat dan pantai dangkal. Saat masa peralihan, pengadukan oleh pasang surut mencapai sekitar ${R.rasio_pasut_angin_peralihan}% dari pengadukan oleh angin. Coba ubah kecepatan angin di simulasi untuk melihat pengaruhnya.`],
    ["Apa peran air dari Selat Karimata?", `Saat musim angin barat, air bergaram rendah dari Laut Cina Selatan mengalir ke Laut Jawa lewat Selat Karimata, ditambah air sungai dari Jawa dan Kalimantan. Air tawar lebih ringan sehingga menambah lapisan di permukaan. Secara keseluruhan, sekitar separuh kekuatan lapisan di Laut Jawa berasal dari perbedaan kadar garam, bukan hanya suhu.`],
    ["Apakah El Niño atau La Niña berpengaruh?", `Sedikit. Saat El Niño, laut menerima lebih banyak panas matahari sehingga lapisan di perairan dalam sedikit lebih kuat, dan pengaruhnya paling terasa sekitar 5–6 bulan kemudian. Saat La Niña sebaliknya. Pengaruh ini jauh lebih kecil daripada irama musim.`],
    ["Seberapa yakin hasil ini?", `Pola musiman dan wilayahnya konsisten di beberapa sumber data. Model pasang surut cocok dengan pengukuran di ${R._nStasiun} stasiun di pantai Jawa dan Kalimantan. Keterbatasannya: data lapisan berasal dari model laut yang tidak memasukkan pasang surut, data angin bulanan, dan pengukuran langsung di laut sebagian besar berasal dari sebelum 1980.`],
    ["Data apa yang dipakai?", `Model laut GLORYS12 (suhu dan kadar garam bulanan 2015–2024), data angin dan panas ERA5, suhu permukaan satelit OSTIA, model pasang surut TPXO10, peta kedalaman GEBCO 2026, stasiun pasang surut BIG, arsip pengukuran World Ocean Database, dan indeks El Niño (ONI) dari NOAA. Semuanya data publik.`],
    ["Apa yang sebaiknya dilakukan?", `Memasang pengukur suhu, kadar garam, dan oksigen dekat dasar di beberapa titik perairan tengah dan timur, terutama selama Maret–Mei dan Oktober–November, serta mengumpulkan catatan hasil tangkapan ikan dasar per bulan. Data ini akan memastikan apakah air dasar benar-benar miskin oksigen saat berlapis.`]],
  aksi_peta: (lap, bln) => `Lihat di peta: ${lap}${bln ? ", " + bln : ""}`, aksi_sim: b => `Coba di simulasi (${b})`,
  aksi_skenario: "Buka halaman skenario El Niño", aksi_validasi: "Lihat validasi pasang surut", aksi_metode: "Lihat data dan metode", aksi_rekom: "Lihat rekomendasi lengkap",
  glosarium_judul: "Daftar istilah",
  glosarium: [
    ["Berlapis (stratifikasi)", "Kondisi saat air permukaan dan air dasar tidak tercampur karena berbeda kerapatan, misalnya lebih hangat atau lebih tawar di atas."],
    ["Teraduk", "Kondisi saat air dari permukaan sampai dasar tercampur rata."],
    ["Monsun", "Angin musiman: angin barat sekitar Desember–Februari dan angin timur sekitar Juni–Agustus. Di antaranya ada masa peralihan dengan angin lemah."],
    ["Pasang surut", "Naik-turunnya muka laut akibat tarikan bulan dan matahari. Gerakan ini juga menimbulkan arus."],
    ["φ (phi)", "Angka yang kami pakai untuk mengukur kekuatan lapisan air, dalam joule per meter kubik. Nol berarti teraduk penuh."],
    ["Salinitas", "Kadar garam air laut, dalam psu. Air bersalinitas rendah lebih ringan."]],
  sim_intro: "Ubah kondisi untuk melihat apakah air akan teraduk atau berlapis dalam sebulan. Nilai awal diambil dari data.",
  sim_label: {Q: "Panas matahari yang masuk ke laut", W: "Kecepatan angin", U: "Kecepatan arus pasang surut", h: "Kedalaman dasar laut", dS: "Air permukaan lebih tawar sebesar"},
  sim_hint: {Q: "Makin besar, makin mudah berlapis", W: "Makin kencang, makin teraduk", U: "Makin kuat, makin teraduk", h: "Makin dalam, makin sulit diaduk", dS: "Makin tawar, makin berlapis"},
  sim_preset: "Isi dengan kondisi rata-rata:", sim_preset_titik: "titik dari peta",
  sim_hasil: (naik, kelasNama) => naik ? `Dalam sebulan, air cenderung <b>makin berlapis</b>. Pemanasan matahari lebih kuat daripada pengadukan angin dan pasang surut.` : `Dalam sebulan, air cenderung <b>tetap teraduk</b>. Angin dan pasang surut cukup kuat untuk mencampur air.`,
  sim_ujung: ["teraduk", "berlapis"],
  sim_rinci: "Lihat perhitungan",
  sim_pasut: aduk => aduk ? "Arus pasang surut cukup kuat untuk mengaduk sampai dasar." : "Arus pasang surut tidak cukup kuat untuk mengaduk sampai dasar.",
  teknis_intro: "Rincian analisis untuk tim teknis klien: data, metode, validasi, dan keterbatasan. Ringkasan teknis 5 halaman: <a href=\"https://github.com/hanifpohan/Laut-Jawa-Ospan/blob/main/report/ringkasan_teknis_kelompok18.pdf\" target=\"_blank\" rel=\"noopener\">unduh PDF</a>.",
  panel_peta: "Indeks isi dashboard",
  panel_list: [
    ["1", "Ringkasan untuk pembaca umum", "Beranda dan FAQ"],
    ["2", "Peta interaktif", "Tab Peta"],
    ["3", "Stasiun pasang surut dan deret waktu", "Tab Analisis Teknis, Stasiun pasang surut"],
    ["4", "Prediksi awal dan hasil data", "Tab Analisis Teknis, Prediksi vs hasil"],
    ["5", "Uji klaim dengan bukti", "Tab Analisis Teknis, Uji klaim"],
    ["6", "Kalkulator “bagaimana jika”", "Tab Simulasi"],
    ["7", "Skenario El Niño dan La Niña", "Tab Skenario El Niño"],
    ["8", "Data, metode, dan pembagian kerja", "Tab Analisis Teknis, Metode dan data"]],
  diagram: {teraduk: "Teraduk", berlapis: "Berlapis", angin: "Angin kencang", pasut: "Arus pasang surut",
    campur: "Air tercampur dari permukaan sampai dasar", oksi: "Oksigen sampai ke dasar", matahari: "Panas matahari",
    tawar: "Air hujan dan sungai", atas: "Lapisan atas: hangat dan lebih tawar", batas: "Batas lapisan", bawah: "Lapisan bawah: lebih dingin dan asin",
    kurang: "Oksigen dekat dasar berkurang", kapan1: "Perairan dangkal (< 20 m) hampir sepanjang tahun", kapan2: "Perairan > 40 m, terutama Mar–Apr dan Okt–Nov", dasar: "Dasar laut"},
  diagram_cap: "Gambaran sederhana, tidak berskala. Angin dan arus pasang surut mengaduk air; panas matahari dan air tawar membentuk lapisan.",
  latar: (R, a) => `Laut Jawa adalah laut dangkal di atas Paparan Sunda, membentang antara Pulau Jawa dan Kalimantan. Di wilayah kajian ini luasnya sekitar ${R.luas_ribu_km2} ribu km², dengan kedalaman rata-rata hanya sekitar ${R.h_rata_m} m, dan lebih dari separuhnya (${R.persen_lt40}%) lebih dangkal dari 40 m. Lautnya mengikuti irama angin musim (monsun): angin paling kencang pada musim timur (puncaknya ${a.timur}) dan musim barat (${a.barat}), sementara pada masa peralihan (${a.p1} dan ${a.p2}) angin melemah. Laut Jawa juga menerima air yang lebih tawar dari Laut Cina Selatan lewat Selat Karimata dan dari sungai-sungai besar di sekitarnya, dan merupakan salah satu daerah tangkapan ikan dasar penting di Indonesia. Karena dangkal, laut ini sering dianggap selalu teraduk dari permukaan sampai dasar. Benarkah?`,
  faq_judul: "Frequently Asked Questions", kartu_luar: "Titik ini di luar wilayah kajian (106–115° BT, 3–7° LS); data ditampilkan hanya sebagai konteks.",
  sub_lag: "Lag-korelasi residu antarstasiun", sub_forcing: "Pemisahan forcing", sub_rekom: "Rekomendasi pengukuran lapangan",
  sken_judul: "El Niño, La Niña, dan air dasar Laut Jawa", sken_terlihat: "Apa yang terlihat?", jelas_ilmiah: "Penjelasan ilmiah", sken_peta_judul: "Di mana pengaruhnya terasa?",
  sken_peta_intro: "Pilih fase, musim, dan jeda. Peta menunjukkan seberapa jauh kekuatan lapisan air berbeda dari kondisi normal pada saat itu.",
  sken_waktu_judul: "Kapan pengaruhnya terasa?", alur_judul: "Alur pengolahan", alur_intro: "Klik kotak untuk melihat penjelasan, rumus, skrip, dan masukan yang dipakai.",
  ref_judul: "Referensi",
  satuan_lapisan: {phi: "Kekuatan lapisan air, φ (J/m³)", net: "Laju perubahan φ menurut teori (×10⁻⁶ W/m³)", sss: "Kadar garam permukaan (psu)", hu3: "log₁₀(h/U³), tanpa satuan; h dalam m, U dalam m/s", ueff: "Kecepatan arus pasang surut efektif (m/s)", formzahl: "Formzahl F = (K1+O1)/(M2+S2), tanpa satuan", m2_amp: "Amplitudo M2 (m)", k1_amp: "Amplitudo K1 (m)"},
  peran_judul: "Apa artinya untuk Anda", tim_judul: "Tim penyusun", tim_sub: "Kelompok 18, mata kuliah Oseanografi Pantai, Program Studi Oseanografi, Institut Teknologi Bandung.",
  peran: (R, SR, f, nb) => {
    const tg = k => SR.find(s => s.kode === k), kal = ["TSGT", "PLHR"].map(tg).filter(Boolean).map(s => s.tunggang_obs), cr = tg("CRBN");
    return [
    ["Nelayan", `Pada ${R.bulan_panas_menang.map(nb).join(", ")}, perairan tengah dan timur yang dalamnya lebih dari 40 m cenderung berlapis. Air dekat dasar terputus dari permukaan sehingga oksigennya bisa berkurang, dan ikan dasar dapat berpindah. Buka peta pada bulan itu untuk melihat lokasinya.`],
    ["Budidaya laut", `Perairan pantai yang dangkal (kurang dari 20 m) hampir selalu teraduk (φ ${f(R.phi_dangkal_agu)}–${f(R.phi_dangkal_apr)} J/m³), sehingga oksigen sampai ke dasar sepanjang tahun. Lokasi budidaya di perairan yang lebih dalam perlu dipantau pada masa peralihan musim.`],
    ["Pelayaran dan pelabuhan", `Sekitar ${R.persen_diurnal}% luas Laut Jawa mengalami satu kali pasang dalam sehari. Tunggang pasut di pantai selatan Kalimantan mencapai ${f(Math.min(...kal))}–${f(Math.max(...kal))} m, sedangkan di Cirebon ${f(cr ? cr.tunggang_obs : NaN)} m (pengamatan SRGI 7–9 Desember 2026). Tabel pasut resmi tetap menjadi acuan keluar-masuk pelabuhan.`]]; },
  foto_kredit: (a, l) => `Foto: ${a}, ${l}, Wikimedia Commons`,
  cari_label: "Cari pelabuhan atau pulau", cari_ph: "misalnya Rembang",
  putar: "Putar 12 bulan", jeda: "Jeda", cetak: "Cetak kartu ini",
  sub_stasiun: "Stasiun pasang surut", sub_srgi: "Validasi stasiun SRGI BIG: Cirebon dan sisi Kalimantan (7–9 Desember 2026)", sub_prediksi: "Prediksi vs hasil", sub_klaim: "Uji klaim", sub_skenario: "Skenario El Niño dan La Niña", sub_metode: "Metode dan data",
  skenario_kosong: "Skenario tambahan sedang disiapkan.",
  pembagian: "Pembagian kerja", pembagian_kosong: "Akan diisi.",
  bulanDari: s => ({Jan:"Januari",Feb:"Februari",Mar:"Maret",Apr:"April",Mei:"Mei",Jun:"Juni",Jul:"Juli",Agu:"Agustus",Sep:"September",Okt:"Oktober",Nov:"November",Des:"Desember"})[s] || s,
  lintang: v => `${Math.abs(v).toFixed(2).replace(".", ",")}° LS`, bujur: v => `${v.toFixed(2).replace(".", ",")}° BT`,
  footer: "Kelompok 18: Hanifian Dhabith Alifathaya, Adhitama Ramadhya Kamal, Muhammad Syahwal Nasstia, Partogi Yoshafat Hamonangan, Hanif Alghiffari Pohan. Program Studi Oseanografi, Institut Teknologi Bandung."
},
en: {
  judul: "Is the Java Sea always fully mixed?",
  brand: "Java Sea · Group 18 Coastal Oceanography",
  label_stasiun: "Station", tab_beranda: "Home", tab_peta: "Map", tab_faq: "FAQ", tab_simulasi: "Simulation", tab_skenario: "El Niño Scenario", tab_teknis: "Technical Analysis",
  bulan: ["January","February","March","April","May","June","July","August","September","October","November","December"],
  bln: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
  kelas: ["Well mixed", "Weakly layered", "Layered", "Strongly layered"],
  kelas_arti: [
    "Surface and bottom water are mixed; oxygen from the surface easily reaches the seabed.",
    "A thin layer exists, but wind or currents can still mix it.",
    "Bottom water starts to be cut off from the surface.",
    "Bottom water is cut off from the surface; oxygen supply to the seabed is most restricted."],
  kedalaman: ["< 20 m", "20–40 m", "40–60 m", "60–100 m"],
  jawab: R => `Not all year. Shallow coastal waters are mixed, but the deeper central and eastern parts can have bottom water cut off from the surface almost all year, most strongly in ${T.en.bulanDari(R.phi_maks_bulan)} and ${T.en.bulanDari(R.phi_maks2_bulan)}.`,
  strip_cap: "Water-column condition by month and seabed depth, 2015–2024 average. Hover over a cell to see its value.",
  cta_peta: "Check a location on the map", cta_faq: "Read the FAQ",
  ringkasan_judul: "Summary",
  ringkasan: R => `
    <p><b>When is it worst?</b> In ${T.en.bulanDari(R.phi_maks_bulan)} and ${T.en.bulanDari(R.phi_maks2_bulan)}, when the wind weakens between the two monsoon seasons and the sun heats the surface. Warm, fresher surface water floats on top of the bottom water, so the two do not mix. Up to ${R.frac_berlapis_maks}% of the sea is layered, dropping to ${R.frac_berlapis_min}% when the east monsoon wind is strongest.</p>
    <p><b>Where?</b> In waters deeper than 40 m in the central and eastern Java Sea. In April, layering in the east is about ${R._rasio} times stronger than in the west.</p>
    <p><b>Why could bottom fish disappear?</b> When the water is layered, bottom water is cut off from the surface and receives less oxygen. Bottom-dwelling fish tend to avoid oxygen-poor water.</p>
    <p><b>What causes it?</b> The main mixer of the Java Sea is the wind, not the tide. Tidal currents are generally weak and mix only about ${R.persen_teraduk_pasut}% of the area, mostly straits and shallow coasts. About half of the layering comes from low-salinity water, partly carried from the South China Sea through the Karimata Strait.</p>
    <p><b>Recommendation:</b> monitor near-bottom oxygen in central and eastern waters in March–May and October–November.</p>`,
  peta_intro: "Choose what to display, move the month slider, then click a point at sea to see an explanation for that location.",
  pilih_lapisan: "Show", pilih_bulan: "Month", apa_artinya: "What does this mean?", panduan: "Guide",
  lapisan: {
    phi: ["Layering strength", "How strongly surface water is separated from bottom water. Darker means bottom water is more likely cut off from the surface."],
    net: ["Tendency from simple theory", "Blue: wind and currents are strong enough to mix. Magenta: solar heating wins, so the water tends to layer."],
    sss: ["Surface salinity", "Low-salinity (fresher) water is lighter and easily forms a surface layer."],
    hu3: ["Areas mixed by tides", "Brown: tidal currents are strong enough to mix down to the seabed. Blue: tides are too weak. The black line is the boundary."],
    ueff: ["Tidal current strength", "Speed of currents caused by the tide. Darker means stronger currents."],
    m2_amp: ["Twice-daily tide", "Height of the tide that rises and falls twice a day. Magenta lines join places where high tide occurs at the same time."],
    k1_amp: ["Once-daily tide", "Height of the tide that rises and falls once a day, the dominant type in the Java Sea."],
    formzahl: ["Tide type", "Whether the sea at that place has one high tide a day (diurnal), two (semidiurnal), or a mix."]
  },
  garis_front: "Show the boundary of tidally mixed areas",
  tour: [
    ["1. Choose a view", "On the left, choose what to display. Start with “Layering strength”."],
    ["2. Move the month", "Move the month slider to see changes through the year. Look at April and November."],
    ["3. Click a point at sea", "Click any location at sea. An explanation for that location appears next to the map."]],
  tour_lanjut: "Next", tour_selesai: "Got it", tour_lewati: "Skip",
  kartu_kosong: "Click a point at sea to see an explanation for that location.",
  kartu_darat: "This point is on land or outside the data. Click at sea.",
  kartu: (p, bln) => `
    <h3>${p.latTxt}, ${p.lonTxt}</h3>
    <p class="kecil">Seabed depth about <b>${p.h} m</b></p>
    <p class="status-besar" style="--c:${p.warna}">${p.kelasNama}</p>
    <p>in ${bln}. ${p.kelasArti}</p>
    <p><b>Months when bottom water may be cut off:</b> ${p.bulanBerlapis || "none; layering here is weak or absent all year."}</p>
    <p><b>Tidal current:</b> about ${p.u} m/s, ${p.pasutAduk ? "strong enough to mix down to the seabed." : "not strong enough to mix down to the seabed."}</p>
    <p><b>Tide type:</b> ${p.tipe}.</p>
    <p><b>Surface salinity</b> in ${bln}: ${p.sss} psu${p.porsiGaram ? `; about ${p.porsiGaram}% of the layering comes from salinity differences` : ""}.</p>`,
  tipe: ["two high tides a day (semidiurnal)", "mixed, mostly twice daily", "mixed, mostly once daily", "one high tide a day (diurnal)"],
  sim_titik: "Simulate this point", unduh_csv: "Download point data (CSV)", salin_link: "Copy location link", tersalin: "Link copied",
  grafik_titik: "Layering strength by month at this point",
  faq_intro: "The most common questions, answered in plain language.",
  faq: R => [
    ["Is the Java Sea always fully mixed?", `No, the claim is only partly true. Shallow waters (less than 20 m) are almost always mixed. But deeper waters in the central and eastern parts are layered almost all year. In 60–100 m water, layering never drops to zero, even in August when the wind is strongest. The sketch below shows the difference between the two states.`],
    ["When are bottom-water conditions worst?", `In ${T.en.bulanDari(R.phi_maks_bulan)} and ${T.en.bulanDari(R.phi_maks2_bulan)}, the transition months between the west and east monsoon. The wind weakens, the sun heats the surface, and warm, fresher surface water floats above bottom water. In ${T.en.bulanDari(R.frac_bulan_maks)}, ${R.frac_berlapis_maks}% of the Java Sea is at least weakly layered (φ > 10 J/m³) and ${R.frac_kuat_maks}% layered or strongly layered (φ > 30 J/m³); in ${T.en.bulanDari(R.frac_bulan_min)}, when the monsoon wind is strong, this falls to ${R.frac_berlapis_min}% and ${R.frac_kuat_min}%. The table below shows conditions by month and depth.`],
    ["Which locations need the most attention?", `Waters deeper than 40 m in the central and eastern Java Sea, away from coasts and straits. In April, layering in the east is about ${R._rasio} times stronger than in the west.`],
    ["Why could bottom fish disappear?", `Oxygen enters the sea at the surface. When the water is layered, bottom water is cut off from the surface, so less oxygen reaches the seabed while oxygen there keeps being used. Bottom fish tend to avoid oxygen-poor water. Note: we have no modern oxygen measurements in the Java Sea, so this is a physical explanation that needs field measurements to confirm.`],
    ["What mixes the Java Sea?", `Mainly the monsoon wind, not the tide. Tidal currents in most of the Java Sea are weak and strong enough to mix only about ${R.persen_teraduk_pasut}% of the area, mostly straits and shallow coasts. In the transition months, tidal mixing reaches about ${R.rasio_pasut_angin_peralihan}% of wind mixing. Try changing the wind speed in the simulation to see its effect.`],
    ["What role does water from the Karimata Strait play?", `During the west monsoon, low-salinity water from the South China Sea flows into the Java Sea through the Karimata Strait, along with river water from Java and Borneo. Fresher water is lighter and adds to surface layering. Overall, about half of the layering in the Java Sea comes from salinity differences, not only temperature.`],
    ["Do El Niño or La Niña matter?", `Slightly. During El Niño the sea receives more solar heat, so layering in deep water becomes slightly stronger, with the largest effect about 5–6 months later. La Niña does the opposite. The effect is much smaller than the seasonal cycle.`],
    ["How confident are these results?", `The seasonal and regional patterns agree across several data sources. The tide model matches measurements at ${R._nStasiun} stations on the Java and Kalimantan coasts. Limitations: the layering data come from an ocean model without tides, the wind data are monthly, and most direct measurements at sea are from before 1980.`],
    ["What data were used?", `The GLORYS12 ocean model (monthly temperature and salinity, 2015–2024), ERA5 wind and heat data, OSTIA satellite sea surface temperature, the TPXO10 tide model, GEBCO 2026 depth, BIG tide gauges, the World Ocean Database archive, and the NOAA El Niño index (ONI). All are public data.`],
    ["What should be done next?", `Install near-bottom temperature, salinity, and oxygen sensors at several points in the central and eastern waters, especially during March–May and October–November, and collect monthly bottom-fish catch records. These data would confirm whether bottom water really becomes oxygen-poor when layered.`]],
  aksi_peta: (lap, bln) => `See on the map: ${lap}${bln ? ", " + bln : ""}`, aksi_sim: b => `Try in the simulation (${b})`,
  aksi_skenario: "Open the El Niño scenario page", aksi_validasi: "See tide validation", aksi_metode: "See data and methods", aksi_rekom: "See full recommendations",
  glosarium_judul: "Glossary",
  glosarium: [
    ["Layered (stratified)", "When surface and bottom water do not mix because of different density, for example warmer or fresher water on top."],
    ["Mixed", "When water from surface to seabed is evenly mixed."],
    ["Monsoon", "Seasonal wind: west wind around December–February and east wind around June–August, with calm transition periods in between."],
    ["Tide", "The rise and fall of sea level caused by the moon and sun. This movement also creates currents."],
    ["φ (phi)", "The number we use to measure layering strength, in joules per cubic metre. Zero means fully mixed."],
    ["Salinity", "The salt content of seawater, in psu. Low-salinity water is lighter."]],
  sim_intro: "Change the conditions to see whether the water will stay mixed or become layered within a month. Starting values come from the data.",
  sim_label: {Q: "Solar heat entering the sea", W: "Wind speed", U: "Tidal current speed", h: "Seabed depth", dS: "Surface water fresher by"},
  sim_hint: {Q: "More heat, easier to layer", W: "Stronger wind, more mixing", U: "Stronger current, more mixing", h: "Deeper water is harder to mix", dS: "Fresher water, more layering"},
  sim_preset: "Fill with average conditions:", sim_preset_titik: "point from the map",
  sim_hasil: naik => naik ? `Within a month, the water tends to <b>become more layered</b>. Solar heating is stronger than wind and tidal mixing.` : `Within a month, the water tends to <b>stay mixed</b>. Wind and tides are strong enough to mix it.`,
  sim_ujung: ["mixed", "layered"],
  sim_rinci: "Show the calculation",
  sim_pasut: aduk => aduk ? "Tidal currents are strong enough to mix down to the seabed." : "Tidal currents are not strong enough to mix down to the seabed.",
  teknis_intro: "Detailed analysis for the client's technical team: data, methods, validation, and limitations. Five-page technical summary (Indonesian): <a href=\"https://github.com/hanifpohan/Laut-Jawa-Ospan/blob/main/report/ringkasan_teknis_kelompok18.pdf\" target=\"_blank\" rel=\"noopener\">download PDF</a>.",
  panel_peta: "Dashboard contents",
  panel_list: [
    ["1", "Summary for general readers", "Home and FAQ"],
    ["2", "Interactive map", "Map tab"],
    ["3", "Tide stations and time series", "Technical Analysis tab, Tide stations"],
    ["4", "Initial predictions and data results", "Technical Analysis tab, Prediction vs result"],
    ["5", "Claim test with evidence", "Technical Analysis tab, Claim test"],
    ["6", "“What if” calculator", "Simulation tab"],
    ["7", "El Niño and La Niña scenario", "El Niño Scenario tab"],
    ["8", "Data, methods, and division of work", "Technical Analysis tab, Methods and data"]],
  diagram: {teraduk: "Mixed", berlapis: "Layered", angin: "Strong wind", pasut: "Tidal currents",
    campur: "Water mixed from surface to seabed", oksi: "Oxygen reaches the seabed", matahari: "Solar heating",
    tawar: "Rain and river water", atas: "Upper layer: warm and fresher", batas: "Layer boundary", bawah: "Lower layer: cooler and saltier",
    kurang: "Less oxygen near the seabed", kapan1: "Shallow water (< 20 m) almost all year", kapan2: "Water > 40 m, mainly Mar–Apr and Oct–Nov", dasar: "Seabed"},
  diagram_cap: "Simplified sketch, not to scale. Wind and tidal currents stir the water; solar heating and fresh water build layers.",
  latar: (R, a) => `The Java Sea is a shallow sea on the Sunda Shelf, lying between Java and Borneo. Within this study area it covers about ${R.luas_ribu_km2} thousand km², with an average depth of only about ${R.h_rata_m} m, and more than half of it (${R.persen_lt40}%) is shallower than 40 m. The sea follows the rhythm of the monsoon: winds are strongest in the east monsoon (peaking in ${a.timur}) and the west monsoon (${a.barat}), and weaken in the transition months (${a.p1} and ${a.p2}). The Java Sea also receives fresher water from the South China Sea through the Karimata Strait and from large rivers around it, and is one of Indonesia's important bottom-fish grounds. Because it is shallow, it is often assumed to be mixed from surface to seabed all the time. Is that true?`,
  faq_judul: "Frequently Asked Questions", kartu_luar: "This point is outside the study area (106–115° E, 3–7° S); data are shown for context only.",
  sub_lag: "Lagged correlation of residuals between stations", sub_forcing: "Separating the forcing", sub_rekom: "Recommended field measurements",
  sken_judul: "El Niño, La Niña, and Java Sea bottom water", sken_terlihat: "What does the map show?", jelas_ilmiah: "Scientific explanation", sken_peta_judul: "Where is the effect felt?",
  sken_peta_intro: "Choose a phase, season, and lag. The map shows how far layering strength departs from normal at that time.",
  sken_waktu_judul: "When is the effect felt?", alur_judul: "Processing workflow", alur_intro: "Click a box to see its explanation, formula, script, and inputs.",
  ref_judul: "References",
  satuan_lapisan: {phi: "Layering strength, φ (J/m³)", net: "Rate of change of φ from theory (×10⁻⁶ W/m³)", sss: "Surface salinity (psu)", hu3: "log₁₀(h/U³), dimensionless; h in m, U in m/s", ueff: "Effective tidal current speed (m/s)", formzahl: "Formzahl F = (K1+O1)/(M2+S2), dimensionless", m2_amp: "M2 amplitude (m)", k1_amp: "K1 amplitude (m)"},
  peran_judul: "What this means for you", tim_judul: "The team", tim_sub: "Group 18, Coastal Oceanography course, Oceanography Study Program, Institut Teknologi Bandung.",
  peran: (R, SR, f, nb) => {
    const tg = k => SR.find(s => s.kode === k), kal = ["TSGT", "PLHR"].map(tg).filter(Boolean).map(s => s.tunggang_obs), cr = tg("CRBN");
    return [
    ["Fishers", `In ${R.bulan_panas_menang.map(nb).join(", ")}, central and eastern waters deeper than 40 m tend to be layered. Water near the seabed is cut off from the surface, so its oxygen can drop and bottom fish may move away. Open the map for those months to see where.`],
    ["Aquaculture", `Shallow coastal water (less than 20 m) is almost always mixed (φ ${f(R.phi_dangkal_agu)}–${f(R.phi_dangkal_apr)} J/m³), so oxygen reaches the seabed all year. Farms in deeper water should be monitored during the monsoon transitions.`],
    ["Shipping and ports", `About ${R.persen_diurnal}% of the Java Sea has one high tide a day. The tidal range on the south Kalimantan coast reaches ${f(Math.min(...kal))}–${f(Math.max(...kal))} m, and ${f(cr ? cr.tunggang_obs : NaN)} m at Cirebon (SRGI observations, 7–9 December 2026). Official tide tables remain the reference for port access.`]]; },
  foto_kredit: (a, l) => `Photo: ${a}, ${l}, Wikimedia Commons`,
  cari_label: "Find a port or island", cari_ph: "e.g. Rembang",
  putar: "Play 12 months", jeda: "Pause", cetak: "Print this card",
  sub_stasiun: "Tide stations", sub_srgi: "Validation with SRGI BIG stations: Cirebon and the Kalimantan side (7–9 December 2026)", sub_prediksi: "Prediction vs result", sub_klaim: "Claim test", sub_skenario: "El Niño and La Niña scenario", sub_metode: "Methods and data",
  skenario_kosong: "An additional scenario is being prepared.",
  pembagian: "Division of work", pembagian_kosong: "To be added.",
  bulanDari: s => ({Jan:"January",Feb:"February",Mar:"March",Apr:"April",Mei:"May",Jun:"June",Jul:"July",Agu:"August",Sep:"September",Okt:"October",Nov:"November",Des:"December"})[s] || s,
  lintang: v => `${Math.abs(v).toFixed(2)}° S`, bujur: v => `${v.toFixed(2)}° E`,
  footer: "Group 18: Hanifian Dhabith Alifathaya, Adhitama Ramadhya Kamal, Muhammad Syahwal Nasstia, Partogi Yoshafat Hamonangan, Hanif Alghiffari Pohan. Oceanography Study Program, Institut Teknologi Bandung."
}};
