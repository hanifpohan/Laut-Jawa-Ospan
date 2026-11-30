"""
D4 - Suhu permukaan laut CMEMS OSTIA (harian, 0,05 derajat).
Dipakai untuk: gradien SST (validasi letak front h/U^3) dan sinyal musiman.

Reprocessed (REP) dipakai selama tersedia; sisa periode dari NRT.
Diunduh per tahun supaya file tidak terlalu besar (~40 MB/tahun).

Cara pakai:  copernicusmarine login  (sekali)  lalu  python 01_download/dl_sst.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import copernicusmarine as cm
from config import RAW, DOMAIN_UNDUH as D, TAHUN_AWAL, TAHUN_AKHIR

OUT = RAW / "sst_ostia"
OUT.mkdir(parents=True, exist_ok=True)

REP = "METOFFICE-GLO-SST-L4-REP-OBS-SST"
NRT = "METOFFICE-GLO-SST-L4-NRT-OBS-SST-V2"

for th in range(TAHUN_AWAL, TAHUN_AKHIR + 1):
    nama = f"ostia_{th}.nc"
    if (OUT / nama).exists():
        print(f"{nama} sudah ada, lewati"); continue
    for ds_id in (REP, NRT):
        try:
            print(f"=== {th} dari {ds_id}")
            cm.subset(
                dataset_id=ds_id, variables=["analysed_sst"],
                minimum_longitude=D["lon_min"], maximum_longitude=D["lon_max"],
                minimum_latitude=D["lat_min"], maximum_latitude=D["lat_max"],
                start_datetime=f"{th}-01-01", end_datetime=f"{th}-12-31T23:59:59",
                output_directory=str(OUT), output_filename=nama,
            )
            break
        except Exception as e:
            print(f"  tidak tersedia di {ds_id}: {e}")
    # Catatan: kalau satu tahun terpotong di antara REP dan NRT, cek panjang
    # deret waktunya di tahap olah (skrip olah akan memberi peringatan).
