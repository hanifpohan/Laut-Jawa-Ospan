"""
D7 - Angin ERA5 versi CEPAT: tiap 6 jam (00, 06, 12, 18 UTC), 2015-2024, SATU permintaan.

Kenapa: permintaan per jam per tahun (dl_era5.py bagian B) mengantre lama di CDS,
10 kali berturut-turut. Versi ini 4x lebih kecil dan hanya antre sekali.
Untuk rata-rata <W^3> bulanan, sampel 6-jam (~120 sampel/bulan) sudah memadai;
sebutkan pilihan ini di bagian metode (B2).

Jalankan:  python 01_download/dl_era5_angin6jam.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cdsapi
from config import RAW, DOMAIN_UNDUH as D, TAHUN_AWAL, TAHUN_AKHIR

OUT = RAW / "era5"
OUT.mkdir(parents=True, exist_ok=True)
f = OUT / f"era5_wind_6h_{TAHUN_AWAL}_{TAHUN_AKHIR}.nc"

if f.exists():
    print(f"{f.name} sudah ada")
else:
    print("=== ERA5 angin 6-jam (satu permintaan). Status 'queued' = sedang antre, biarkan.")
    cdsapi.Client().retrieve("reanalysis-era5-single-levels", {
        "product_type": ["reanalysis"],
        "variable": ["10m_u_component_of_wind", "10m_v_component_of_wind"],
        "year": [str(t) for t in range(TAHUN_AWAL, TAHUN_AKHIR + 1)],
        "month": [f"{m:02d}" for m in range(1, 13)],
        "day": [f"{d:02d}" for d in range(1, 32)],
        "time": ["00:00", "06:00", "12:00", "18:00"],
        "area": [D["lat_max"], D["lon_min"], D["lat_min"], D["lon_max"]],
        "data_format": "netcdf", "download_format": "unarchived",
    }, str(f))
    print(f"Selesai: {f}")
