"""
D6 - GLORYS12 bagian 2 (Jul 2021 - Des 2024), versi tahan error.

Langkah:
 1. Buka dataset secara "lazy" (tanpa unduh) untuk membaca rentang waktu yang
    benar-benar tersedia di server.
 2. Unduh bagian yang belum ada: dari bulan setelah file bagian 1 sampai Des 2024
    (atau sampai bulan terakhir yang tersedia).
 3. Kalau ID dataset gagal, coba ID alternatif dan tampilkan error lengkap.

Jalankan:  python 01_download/dl_glorys_part2.py
"""
import sys
import traceback
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pandas as pd
import copernicusmarine as cm
from config import RAW, DOMAIN_UNDUH as D

OUT = RAW / "glorys"
OUT.mkdir(parents=True, exist_ok=True)
MULAI_DIINGINKAN = pd.Timestamp("2021-07-01")
AKHIR_DIINGINKAN = pd.Timestamp("2024-12-01")   # bulanan: stempel waktu = awal bulan

KANDIDAT = [
    "cmems_mod_glo_phy_myint_0.083deg_P1M-m",   # GLORYS12 interim, bulanan
    "cmems_mod_glo_phy_my_0.083deg_P1M-m",      # kalau ternyata bagian 'my' sudah diperpanjang
]
VARS = ["thetao", "so", "uo", "vo", "zos", "mlotst"]

berhasil = False
for ds_id in KANDIDAT:
    print(f"\n=== Cek rentang waktu: {ds_id}")
    try:
        ds = cm.open_dataset(dataset_id=ds_id, variables=["zos"],
                             minimum_longitude=D["lon_min"], maximum_longitude=D["lon_min"] + 0.2,
                             minimum_latitude=D["lat_min"], maximum_latitude=D["lat_min"] + 0.2)
        t = pd.to_datetime(ds["time"].values)
        print(f"    tersedia: {t.min():%Y-%m} s/d {t.max():%Y-%m}")
    except Exception:
        print("    GAGAL membuka dataset ini:")
        traceback.print_exc()
        continue

    t0 = max(MULAI_DIINGINKAN, t.min())
    t1 = min(AKHIR_DIINGINKAN, t.max())
    if t0 > t1:
        print("    dataset ini tidak mencakup periode yang dibutuhkan, coba kandidat berikutnya")
        continue

    nama = f"glorys_part2_{t0:%Y-%m}_{t1:%Y-%m}.nc"
    print(f"=== Unduh {t0:%Y-%m} s/d {t1:%Y-%m} -> {nama}")
    try:
        cm.subset(
            dataset_id=ds_id, variables=VARS,
            minimum_longitude=D["lon_min"], maximum_longitude=D["lon_max"],
            minimum_latitude=D["lat_min"], maximum_latitude=D["lat_max"],
            minimum_depth=0, maximum_depth=200,
            start_datetime=f"{t0:%Y-%m-%d}", end_datetime=f"{t1:%Y-%m-%d}",
            output_directory=str(OUT), output_filename=nama, overwrite=True,
        )
        print(f"\nSELESAI: {OUT / nama}")
        if t1 < AKHIR_DIINGINKAN:
            print(f"Catatan: data di server baru sampai {t1:%Y-%m}; kabari Claude.")
        berhasil = True
        break
    except Exception:
        print("    GAGAL mengunduh:")
        traceback.print_exc()

if not berhasil:
    print("\nSemua kandidat gagal. Kirim screenshot pesan di atas ke Claude.")
