# Laut Jawa: selalu teraduk penuh?
Tugas Besar OSPAN (Oseanografi Pantai) · Kelompok 18 · Kasus D. Mixing regional dan pantai

**Klaim yang diuji:** "Laut Jawa yang dangkal selalu teraduk penuh sepanjang tahun."
**Domain:** 106–115° BT, 3–7° LS · **Periode:** 2015–2024

**Dashboard:** https://hanifpohan.github.io/Laut-Jawa-Ospan/ · **Ringkasan teknis (PDF):** [report/ringkasan_teknis_kelompok18.pdf](report/ringkasan_teknis_kelompok18.pdf)

## Alur
```
01_download/   skrip unduh  ->  data_raw/      (tidak di-commit, besar)
02_process/    skrip olah   ->  data_derived/  (kecil, di-commit)
docs/          dashboard GitHub Pages, membaca data_derived/
report/        proposal H3 + ringkasan teknis (report/ringkasan_teknis_kelompok18.pdf)
figures/       Gambar 1–3 ringkasan teknis (dari 02_process/p8_gambar_ringkasan.py)
```

## Langkah 1 · Siapkan Python (sekali)
```
pip install -r requirements.txt
copernicusmarine login
```
dan buat file `.cdsapirc` (lihat keterangan di `01_download/dl_era5.py`).

## Langkah 2 · Unduh data
Otomatis (jalankan dari folder ini; boleh paralel di tiga terminal):
```
python 01_download/dl_glorys.py
python 01_download/dl_sst.py
python 01_download/dl_era5.py      # antrean CDS bisa lama, biarkan jalan
```
Manual (butuh registrasi): baca `01_download/PANDUAN_DATA_MANUAL.md`
(TPXO, BATNAS/GEBCO, stasiun pasut BIG, WOD). **Ajukan akses TPXO hari ini.**

Isi `DATA.md` setiap selesai mengunduh.

## Hitungan B3
| # | Topik | Hitungan | Skrip |
|---|---|---|---|
| 1 | T1 | Peta cotidal M2 & K1, Formzahl, validasi harmonik stasiun | `p1a_harmonik_stasiun.py`, `p1b_tpxo_subset.py`, `p1_cotidal.py` |
| 2 | T3 | Peta log10(h/U³) + letak front, dibandingkan gradien SST | `p2_hu3.py` |
| 3 | T3 | Deret waktu bulanan φ dari GLORYS | `p3_phi.py` |
| 4 | T3 | Budget φ: pemanasan vs pasut vs angin | `p4_budget.py` |
| 5 | T2 | Transpor Ekman, setup, dan siklus musiman muka laut | `p5_ekman_mukalaut.py` |
| + | T3 | Peran air Karimata: transpor & salinitas | `p6_karimata.py` |
| + | T1 | Validasi pasut SRGI BIG (Cirebon + sisi Kalimantan, 7–9 Des 2026) | `p1c_srgi_validasi.py` |
| + | T3 | Skenario tambahan: El Niño/La Niña (komposit, korelasi berjeda, peta) | `p7_skenario_enso.py` |
| + | – | Gambar 1–3 ringkasan teknis (PDF di `report/`) | `p8_gambar_ringkasan.py` |
| + | T2 | Lag-korelasi residu muka laut antarstasiun | `03_dashboard/build_dashboard_data.py` (bagian lag-korelasi) |

## Urutan menjalankan ulang
```
python 02_process/p3_phi.py
python 02_process/p1a_harmonik_stasiun.py
python 02_process/p1b_tpxo_subset.py <folder_sementara>
python 02_process/p1_cotidal.py
python 02_process/p2_hu3.py
python 02_process/p4_budget.py
python 02_process/p5_ekman_mukalaut.py
python 02_process/p6_karimata.py
python 02_process/p1c_srgi_validasi.py
python 02_process/p7_skenario_enso.py
python 02_process/p8_gambar_ringkasan.py
python 03_dashboard/build_dashboard_data.py
```
Dashboard: `docs/index.html` (GitHub Pages, folder `/docs`).

Hitungan 5 ditambahkan karena empat hitungan wajib hanya mencakup T1 dan T3, sedangkan
aturannya minimal tiga topik.

## Letak 8 panel wajib kartu kasus di dashboard

| # | Panel wajib | Letak di dashboard |
|---|---|---|
| 1 | Ringkasan awam ≤ 300 kata | Tab Beranda (latar belakang, jawaban singkat, diagram) dan Tab FAQ (ringkasan dalam bentuk tanya-jawab dengan tombol ke peta/simulasi) |
| 2 | Peta interaktif (bujur–lintang, legenda, satuan, pemilih waktu) | Tab Peta |
| 3 | Stasiun dan deret waktu (mentah, terfilter, residu, harmonik, spektrum, lag-korelasi) | Tab Analisis Teknis, Stasiun pasang surut |
| 4 | Prediksi vs hasil | Tab Analisis Teknis, Prediksi vs hasil |
| 5 | Uji klaim + 2–3 bukti | Tab Analisis Teknis, Uji klaim |
| 6 | Kalkulator "bagaimana jika" (nilai bawaan dari lokasi) | Tab Simulasi |
| 7 | Skenario tambahan (H8): El Niño dan La Niña | Tab Skenario El Niño (peta komposit, deret waktu dengan penggeser jeda, korelasi berjeda) |
| 8 | Metode dan data (dataset, langkah, keterbatasan, repositori, pembagian kerja) | Tab Analisis Teknis, Metode dan data (flowchart interaktif, pembagian kerja, referensi) |

Rekomendasi pengukuran lapangan (B5) ada di Tab Analisis Teknis, sebelum Metode dan data.
Daftar yang sama juga ada di bagian paling bawah Tab Analisis Teknis.
