"""
D6 - Reanalisis laut 3D CMEMS GLORYS12 (bulanan, 1/12 derajat).
Variabel: thetao (suhu), so (salinitas), uo/vo (arus), zos (muka laut), mlotst (MLD).

GLORYS12 terdiri dari dua bagian:
  - "my"    : multi-year, sampai pertengahan 2021
  - "myint" : interim, melanjutkan "my" sampai mendekati sekarang
Skrip ini mengunduh keduanya; penggabungan dilakukan di tahap olah.

Cara pakai (sekali saja):
    pip install copernicusmarine
    copernicusmarine login          # isi username & password akun CMEMS kamu
    python 01_download/dl_glorys.py

Kalau muncul error dataset tidak ditemukan, cek ID terbaru dengan:
    copernicusmarine describe --contains glo_phy_my --returned-fields datasets
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import copernicusmarine as cm
from config import RAW, DOMAIN_UNDUH as D

OUT = RAW / "glorys"
OUT.mkdir(parents=True, exist_ok=True)

BAGIAN = [
    # (dataset_id, mulai, selesai)
    ("cmems_mod_glo_phy_my_0.083deg_P1M-m", "2015-01-01", "2021-06-30"),
    ("cmems_mod_glo_phy_myint_0.083deg_P1M-m", "2021-07-01", "2024-12-31"),
]

for ds_id, t0, t1 in BAGIAN:
    nama = f"glorys_{ds_id.split('_')[4]}_{t0[:7]}_{t1[:7]}.nc"
    print(f"\n=== {ds_id}  {t0} s/d {t1}  ->  {nama}")
    try:
        cm.subset(
            dataset_id=ds_id,
            variables=["thetao", "so", "uo", "vo", "zos", "mlotst"],
            minimum_longitude=D["lon_min"], maximum_longitude=D["lon_max"],
            minimum_latitude=D["lat_min"], maximum_latitude=D["lat_max"],
            minimum_depth=0, maximum_depth=200,   # Laut Jawa < 100 m; 200 m cukup
            start_datetime=t0, end_datetime=t1,
            output_directory=str(OUT), output_filename=nama,
            skip_existing=True,
        )
    except Exception as e:
        print(f"GAGAL: {e}\n-> cek ID dataset / rentang waktu dengan 'copernicusmarine describe'.")

print("\nSelesai. Catat tanggal unduh & versi dataset di DATA.md")
