# Data yang harus diunduh manual (butuh registrasi / formulir web)

Simpan semua file ke folder `data_raw/` sesuai subfolder di bawah, **nama file apa adanya**.
Setelah selesai, isi baris yang sesuai di `DATA.md`.

## D2 · Model pasut (elevasi + arus) → `data_raw/tide_model/`
Pilih **salah satu**:
- **TPXO9-atlas (disarankan)**: minta akses gratis untuk keperluan akademik di
  https://www.tpxo.net/global → pilih *TPXO9-atlas-v5* format **netCDF**.
  Yang dibutuhkan: file `grid_tpxo9_atlas_30_v5.nc`, serta file `h_*` dan `u_*` untuk
  konstituen **m2, s2, k1, o1** (opsional n2, k2, p1, q1).
  Persetujuan bisa memakan 1–3 hari, jadi **ajukan hari ini**.
- **FES2014**: lewat akun AVISO+ (https://www.aviso.altimetry.fr), produk FES2014 *ocean_tide* dan
  *eastward/northward_velocity* untuk konstituen yang sama.

## D8 · Batimetri → `data_raw/bathy/`
- **BATNAS** (resolusi ~6"): https://tanahair.indonesia.go.id → Unduh → Batimetri Nasional.
  Pilih tile yang mencakup 105–116° BT, 2–8° LS (format GeoTIFF).
- Cadangan **GEBCO 2024**: https://download.gebco.net → pilih kotak 105–116° E, −8 s/d −2° N,
  format **netCDF** (grid).

## D1 · Stasiun pasut (minimal 4) → `data_raw/tide_gauge/`
Sumber: **BIG Ina Sea Level** https://srgi.big.go.id/tides (atau UHSLC/IOC SLSM bila tersedia).
Target stasiun (minimal 4, sisi Jawa dan Kalimantan):
- Pantai utara Jawa: Jakarta (Tanjung Priok), Semarang, Surabaya/Gresik, dan Cirebon atau Tegal bila ada
- Selatan Kalimantan: Banjarmasin, Kotabaru, atau Pangkalan Bun/Kumai (mana yang datanya paling panjang)

Ambil data **per jam** sepanjang mungkin di 2015–2024 (minimal 1 tahun penuh untuk analisis
harmonik; ideal ≥ 3 tahun untuk siklus musiman). Kalau stasiun di daftar tidak punya data cukup,
pilih stasiun terdekat dan **tulis alasannya** di DATA.md (aturan kartu kasus).
Simpan satu file per stasiun, misal `semarang.csv`.

## D9 · Profil T/S in situ → `data_raw/insitu/`
Argo hampir tidak ada di Laut Jawa yang dangkal, jadi pakai **World Ocean Database**:
https://www.ncei.noaa.gov/access/world-ocean-database-select/dbsearch.html
- Koordinat 105–116° E, −8 s/d −2° N, semua tahun yang tersedia
- Dataset: CTD + OSD (bottle), variabel Temperature & Salinity, format **CSV**
Dipakai untuk mengecek apakah stratifikasi GLORYS masuk akal.
