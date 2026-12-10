# Log dataset · Kelompok 18 (Laut Jawa)

Sesuai aturan tugas besar: untuk setiap dataset dicatat produk & ID, versi, domain bujur–lintang,
periode, dan tanggal unduh. Semua tanggal unduh dalam WIB. Data mentah ada di `data_raw/`
(tidak di-commit karena besar) dan bisa diunduh ulang dengan skrip di `01_download/`.

Domain kasus: **106–115° BT, 3–7° LS**. Domain unduh diperlebar 1° (**105–116° BT, 2–8° LS**)
agar Selat Karimata, Selat Sunda, dan Selat Madura ikut tercakup.

## Ringkasan

| Kode | Produk & ID | Versi | Domain | Periode | Tanggal unduh | Status |
|---|---|---|---|---|---|---|
| D1 | IOC Sea Level Station Monitoring Facility (VLIZ/UNESCO-IOC), stasiun BIG–GFZ: `koli` Jakarta (Kolinamil), `sema` Semarang, `sura` Surabaya | data waktu-nyata, 1 menit | titik stasiun (lihat bawah) | 1 Jan – 31 Des 2024 | 1 Des 2026 | ✅ |
| D1 | BIG Ina Sea Level, stasiun KTBR Kotabaru (dan CRBN Cirebon) | – | titik stasiun | 2024 (diminta) | – | ⏳ diminta via email ke srgi@big.go.id, 1 Des 2026 |
| D2 | TPXO10-atlas-v2 (Oregon State University), `TPXO10_atlas_v2_nc.zip`; dipakai grid, h_ dan u_ untuk M2, S2, K1, O1 | v2, 1/30° | global → dipotong 105–116° BT, 2–8° LS | – (konstanta harmonik) | 1 Des 2026 | ✅ |
| D4 | CMEMS OSTIA L4 reprocessed `METOFFICE-GLO-SST-L4-REP-OBS-SST` (title: METOFFICE-GLO-SST-L4-REP-OBS-SST-V2), variabel `analysed_sst` | product_version 3.2 | 105,025–115,975° BT, 2,025–7,975° LS, 0,05° | 1 Jan 2015 – 31 Des 2024, harian | 30 Nov 2026 | ✅ |
| D6 | CMEMS GLORYS12V1 `GLOBAL_MULTIYEAR_PHY_001_030` (judul di file: GLOBAL_REANALYSIS_PHY_001_030): `cmems_mod_glo_phy_my_0.083deg_P1M-m` (2015-01 s.d. 2021-06) + `cmems_mod_glo_phy_myint_0.083deg_P1M-m` (2021-07 s.d. 2024-12); variabel `thetao`, `so`, `uo`, `vo`, `zos`, `mlotst` | default saat unduh (copernicusmarine 2.x) | 105–116° BT, 2–8° LS, 1/12°, kedalaman 0,49–186 m (26 level) | Jan 2015 – Des 2024, bulanan (120 bulan) | 30 Nov 2026 | ✅ |
| D7 | Copernicus CDS ERA5 `reanalysis-era5-single-levels-monthly-means` (monthly_averaged_reanalysis): `u10`, `v10`, `si10`, `msl`, `ssr`, `str`, `slhf`, `sshf` | ERA5 | 105–116° BT, 2–8° LS, 0,25° | Jan 2015 – Des 2024, bulanan (120 bulan) | 30 Nov 2026 | ✅ |
| D8 | GEBCO_2026 Grid, DOI 10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa | GEBCO 2026 (dibuat 17 Apr 2026) | 105–116° BT, 2–8° LS, 15″ | – | 30 Nov 2026 | ✅ |
| D9 | NOAA NCEI World Ocean Database (WODselect), dataset OSD, CTD, PFL (UOR & GLD: 0 profil); variabel Temperature, Salinity, Oxygen; observed levels; WOD flags; CSV | WOD23 | 105–116° BT, 2–8° LS | semua tahun tersedia | 1 Des 2026 | ✅ |

## Catatan per dataset

**D1 stasiun pasut (IOC)**
- Koordinat (halaman stasiun IOC): Jakarta −6,10667 / 106,89083; Semarang −6,9479 / 110,42012;
  Surabaya −7,19997 / 112,74059.
- Data diambil per 30 hari (`bgraph.php`, `output=asc`) lalu disambung: `01_download/dl_tidegauge_ioc.py`.
- Waktu UTC, satuan meter, tiga sensor per stasiun (`prs` tekanan, `pr2` tekanan kedua, `rad` radar).
- Sensor terpilih: `prs` untuk Jakarta dan Surabaya (lonjakan paling sedikit), `rad` untuk Semarang
  (`02_process/p1a_harmonik_stasiun.py`).
- Jam valid 2024: Jakarta 98,5%, Semarang 95,5%, Surabaya 88,8%.
- **Semarang:** sensor tekanan `prs` melayang naik ~0,9 m dari Agustus hingga November 2024 lalu kembali di
  Desember; `pr2` melayang turun terus. Sensor radar `rad` stabil (median bulanan 4,47–4,74 m) dan
  berkorelasi 0,998 dengan `prs` pada Januari, sehingga dipakai `rad` setelah buang spike.
- **Jakarta:** ada loncatan residu ±0,26 m sekitar 18 November 2024; belum dikoreksi (pengaruhnya kecil pada
  konstanta harmonik, dicatat sebagai keterbatasan).
- Alasan memakai IOC: unduhan web BIG hanya untuk data beberapa hari terakhir; data lebih lama harus
  diminta ke BIG. Stasiun IOC ini adalah stasiun yang sama milik BIG (dioperasikan bersama GFZ).
- Kotabaru (sisi Kalimantan) tidak tersedia di IOC → diminta ke BIG.
- **Sisi Kalimantan (SRGI BIG)**: diunduh 9 Des 2026 dari https://srgi.big.go.id/tides (tab Unduh Data, perlu login), interval 1 menit, 7 Des 00:00 – 9 Des ~07:10 UTC.
  Disimpan di `data_raw/tide_gauge/srgi/<kode>.txt` (salinan dari folder `pasut srgi/`). Koordinat dari tab Metadata:
  CRBN Cirebon (−6,73386; 108,5846; ditambahkan sebagai stasiun pantura keempat), KLJL Kuala Jelai (−2,977531; 110,741196), TSGT Teluk Segintung (−3,345643; 112,374336), PLHR Pelaihari (−4,01197; 115,0093), MBTN Marabatuan (−4,36261; 115,8108).
  Sensor: CRBN RAD (PRS1 rusak, nilai 99975); KLJL PRS; TSGT RAD2 (RAD1 macet 6,05 m); PLHR rata-rata RAD1+RAD2 (PRS kosong); MBTN rata-rata RAD1+RAD2.
  Waktu file dianggap UTC (tampilan web SRGI dalam UTC; 4 dari 5 stasiun paling cocok di pergeseran 0 jam). Terlalu pendek untuk harmonik → validasi deret waktu
  (`02_process/p1c_srgi_validasi.py` → `data_derived/srgi_validasi.csv`, `srgi_hourly.csv`).

**D2 TPXO** — Konstanta harmonik elevasi (mm) dan transport (cm²/s) pada grid-C 1/30°. Registrasi akademik
ke S. Erofeeva & G. Egbert (Oregon State University). Zip asli 21,7 GB; `02_process/p1b_tpxo_subset.py`
mengekstrak 9 file yang dibutuhkan dan menyimpan potongan domain ke `data_raw/tide_model/tpxo10_lautjawa.nc`.
Rujukan: Egbert & Erofeeva (2002).

**D4 OSTIA** — Seluruh tahun 2015–2024 tersedia di versi reprocessed (REP); dataset NRT tidak terpakai.

**D6 GLORYS12** — Bagian `my` dan `myint` disambung tanpa celah (dicek: 120 bulan unik, grid kedalaman
dan lintang–bujur sama). GLORYS12 tidak memuat forcing pasut. Label versi dataset dicek ulang dengan
`copernicusmarine describe` sebelum laporan akhir.

**D7 ERA5** — File dari CDS berupa zip berisi dua netCDF (`stepType-avgua`: variabel sesaat;
`stepType-avgad`: fluks terakumulasi), diekstrak ke `data_raw/era5/monthly/`. Fluks panas dalam J/m² per
hari → dibagi 86.400 menjadi W/m²; positif = ke laut. Angin per 6 jam (opsional) tidak dipakai; ⟨W³⟩
didekati (6/π)·W̄³ dengan asumsi distribusi Rayleigh.

**D8 GEBCO** — Diunduh dari download.gebco.net (format netCDF). Kedalaman di domain kasus: persentil
10/50/90 = 10 / 38 / 62 m.

**D9 WOD** — 3.044 profil (OSD 2.880, CTD 13, PFL 151). Di domain kasus: 2.441 OSD (2.405 dengan
salinitas, 630 dengan oksigen), 0 CTD, 14 Argo. Tahun OSD di domain kasus 1914–1979, Argo 2005–2016:
dipakai sebagai klimatologi, bukan pembanding bulan per bulan dengan GLORYS.

## Data turunan (`data_derived/`, di-commit, dibaca dashboard)

| File | Dari | Skrip |
|---|---|---|
| `phi_monthly.nc`, `phi_monthly_domain.csv`, `phi_climatology_domain.csv` | D6 | `02_process/p3_phi.py` |
| `budget_climatology.nc`, `budget_climatology_domain.csv` | D6, D7, D8 | `02_process/p4_budget.py` |
| `tidegauge_hourly_2024.csv`, `tidegauge_harmonics.csv`, `tidegauge_summary.csv` | D1 | `02_process/p1a_harmonik_stasiun.py` |
| `ekman_mukalaut_monthly.csv` | D7, D6, D1 | `02_process/p5_ekman_mukalaut.py` |
| `cotidal_tpxo.nc`, `cotidal_validasi.csv`, `cotidal_amfidromik.csv` | D2, D1 | `02_process/p1_cotidal.py` |
| `hu3_tpxo.nc`, `hu3_ringkasan.csv`, `hu3_sst_front.csv`, `sst_grad_climatology.nc` | D2, D4 | `02_process/p2_hu3.py` |
| `karimata_transport_*.csv`, `sss_climatology.nc`, `sss_phiS_wilayah.csv` | D6 | `02_process/p6_karimata.py` |
| `docs/data/*` (dashboard) | semua di atas | `03_dashboard/build_dashboard_data.py` |

## Skenario tambahan H8 (ENSO)
- **ONI** (Oceanic Niño Index, NOAA CPC): https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt, diunduh 10 Des 2026,
  disimpan `data_raw/oni.ascii.txt` (1950–2026, anomali SST Niño 3.4 rata-rata 3 bulan, ERSSTv5).
- Diolah `02_process/p7_skenario_enso.py` → `data_derived/skenario_enso_bulanan.csv`, `skenario_enso_komposit.csv`.
  Fase: El Niño ONI ≥ +0,5 dan La Niña ≤ −0,5 selama ≥ 5 musim berurutan.
