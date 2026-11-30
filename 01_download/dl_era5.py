"""
D7 - ERA5 (Copernicus CDS): angin, tekanan, dan fluks panas.

Dua unduhan:
 (A) Rata-rata BULANAN: fluks panas permukaan (radiasi gelombang pendek & panjang,
     panas laten & sensibel), angin 10 m, kecepatan angin 10 m, MSLP.
     -> suku pemanasan Q dalam budget phi, Ekman, inverse barometer.
 (B) Angin 10 m PER JAM (u10, v10), per tahun.
     -> suku pengadukan angin butuh rata-rata <W^3>, dan rata-rata W^3 TIDAK sama dengan
        (rata-rata W)^3. Ini pilihan parameter yang perlu dijelaskan di B2.

Cara pakai (sekali saja):
  1. Login di https://cds.climate.copernicus.eu, setujui lisensi dataset ERA5
     (halaman dataset -> "Download" -> Terms of use).
  2. Buat file  C:\\Users\\HP\\.cdsapirc  berisi:
         url: https://cds.climate.copernicus.eu/api
         key: <API key dari halaman profil CDS kamu>
  3. pip install cdsapi   lalu   python 01_download/dl_era5.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cdsapi
from config import RAW, DOMAIN_UNDUH as D, TAHUN_AWAL, TAHUN_AKHIR

OUT = RAW / "era5"
OUT.mkdir(parents=True, exist_ok=True)
AREA = [D["lat_max"], D["lon_min"], D["lat_min"], D["lon_max"]]  # N, W, S, E
TAHUN = [str(t) for t in range(TAHUN_AWAL, TAHUN_AKHIR + 1)]
BULAN = [f"{m:02d}" for m in range(1, 13)]
c = cdsapi.Client()

# (A) bulanan
f_mon = OUT / "era5_monthly.nc"
if not f_mon.exists():
    print("=== ERA5 bulanan")
    c.retrieve("reanalysis-era5-single-levels-monthly-means", {
        "product_type": ["monthly_averaged_reanalysis"],
        "variable": [
            "10m_u_component_of_wind", "10m_v_component_of_wind", "10m_wind_speed",
            "mean_sea_level_pressure",
            "surface_net_solar_radiation", "surface_net_thermal_radiation",
            "surface_latent_heat_flux", "surface_sensible_heat_flux",
        ],
        "year": TAHUN, "month": BULAN, "time": ["00:00"],
        "area": AREA, "data_format": "netcdf", "download_format": "unarchived",
    }, str(f_mon))

# (B) angin per jam, per tahun
for th in TAHUN:
    f = OUT / f"era5_wind_hourly_{th}.nc"
    if f.exists():
        print(f"{f.name} sudah ada, lewati"); continue
    print(f"=== ERA5 angin per jam {th}")
    c.retrieve("reanalysis-era5-single-levels", {
        "product_type": ["reanalysis"],
        "variable": ["10m_u_component_of_wind", "10m_v_component_of_wind"],
        "year": [th], "month": BULAN,
        "day": [f"{d:02d}" for d in range(1, 32)],
        "time": [f"{h:02d}:00" for h in range(24)],
        "area": AREA, "data_format": "netcdf", "download_format": "unarchived",
    }, str(f))

print("Selesai. Catat tanggal unduh di DATA.md")
