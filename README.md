# Laut Jawa: selalu teraduk penuh?
Tugas Besar OSPAN (Oseanografi Pantai) · Kelompok 18 · Kasus D. Mixing regional dan pantai

**Klaim yang diuji:** "Laut Jawa yang dangkal selalu teraduk penuh sepanjang tahun."
**Domain:** 106–115° BT, 3–7° LS · **Periode:** 2015–2024

## Alur
```
01_download/   skrip unduh  ->  data_raw/      (tidak di-commit, besar)
02_process/    skrip olah   ->  data_derived/  (kecil, di-commit)
docs/          dashboard GitHub Pages, membaca data_derived/
report/        proposal H3 + ringkasan teknis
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
| 1 | T1 | Peta cotidal M2 & K1, Formzahl, validasi harmonik stasiun | `02_process/p1_pasut.py` |
| 2 | T3 | Peta log10(h/U³) + letak front, dibandingkan gradien SST | `02_process/p2_hu3.py` |
| 3 | T3 | Deret waktu bulanan φ dari GLORYS | `02_process/p3_phi.py` |
| 4 | T3 | Budget φ: pemanasan vs pasut vs angin | `02_process/p4_budget.py` |
| 5 | T2 | Transpor Ekman, setup, dan siklus musiman muka laut | `02_process/p5_ekman_muka_laut.py` |

Hitungan 5 ditambahkan karena empat hitungan wajib hanya mencakup T1 dan T3, sedangkan
aturannya minimal tiga topik.
