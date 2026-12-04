"""
Persiapan hitungan B3-1 dan B3-2: potong TPXO10-atlas-v2 ke domain Laut Jawa.

Sumber: TPXO10-atlas-v2 (Egbert & Erofeeva 2002; Oregon State University), netCDF 1/30 derajat.
Zip asli (21,7 GB, 31 file) ada di data_raw/tide_model/. Skrip ini mengekstrak hanya
file yang dibutuhkan ke folder sementara (argumen 1), memotongnya, lalu menghapusnya lagi.

Per konstituen (M2, S2, K1, O1):
  elevasi   : amplitudo (m) = |hRe + i hIm| / 1000 ; fase Greenwich = atan2(-hIm, hRe)
  arus      : u = (uRe + i uIm) / h  (transport cm2/s dibagi kedalaman) -> m/s,
              dihitung di titik U dan V lalu diinterpolasi ke titik Z (grid-C)
Kedalaman model hz (m) dari file grid ikut disimpan.

Keluaran: data_raw/tide_model/tpxo10_lautjawa.nc   (kecil, ~beberapa MB)
Pakai:    python 02_process/p1b_tpxo_subset.py <folder_sementara>
"""
import sys
import zipfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import xarray as xr
from config import RAW, DOMAIN_UNDUH as D

TMP = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/tpxo_tmp"); TMP.mkdir(parents=True, exist_ok=True)
ZIP = RAW / "tide_model" / "TPXO10_atlas_v2_nc.zip"
OUT = RAW / "tide_model" / "tpxo10_lautjawa.nc"
KONST = ["m2", "s2", "k1", "o1"]

def ambil(nama):
    f = TMP / nama
    if not f.exists():
        with zipfile.ZipFile(ZIP) as z:
            z.extract(f"TPXO10_atlas_v2_nc/{nama}", TMP)
        (TMP / "TPXO10_atlas_v2_nc" / nama).rename(f)
    return f

def potong(ds, lonv, latv):
    lon = ds[lonv].values; lat = ds[latv].values
    ix = np.where((lon >= D["lon_min"]) & (lon <= D["lon_max"]))[0]
    iy = np.where((lat >= D["lat_min"]) & (lat <= D["lat_max"]))[0]
    sub = ds.isel(nx=slice(ix[0], ix[-1] + 1), ny=slice(iy[0], iy[-1] + 1))
    return sub, lon[ix[0]:ix[-1] + 1], lat[iy[0]:iy[-1] + 1]

g = xr.open_dataset(ambil("grid_tpxo10atlas_v2.nc"))
gz, lonz, latz = potong(g, "lon_z", "lat_z")
gu, lonu, latu = potong(g, "lon_u", "lat_u")
gv, lonv_, latv_ = potong(g, "lon_v", "lat_v")
hz = gz.hz.values.T; hu = gu.hu.values.T; hv = gv.hv.values.T          # (lat, lon)
coords = dict(lat=latz, lon=lonz)
out = xr.Dataset(coords=coords)
out["depth"] = (("lat", "lon"), np.where(hz > 0, hz, np.nan))

for k in KONST:
    print("konstituen", k)
    h = xr.open_dataset(ambil(f"h_{k}_tpxo10_atlas_30_v2.nc"))
    hs, _, _ = potong(h, "lon_z", "lat_z")
    zc = (hs.hRe.values.T + 1j * hs.hIm.values.T) / 1000.0           # m
    zc = np.where(hz > 0, zc, np.nan)
    out[f"{k}_amp"] = (("lat", "lon"), np.abs(zc))
    out[f"{k}_pha"] = (("lat", "lon"), np.mod(np.degrees(np.arctan2(-zc.imag, zc.real)), 360))

    u = xr.open_dataset(ambil(f"u_{k}_tpxo10_atlas_30_v2.nc"))
    us, _, _ = potong(u, "lon_u", "lat_u")
    vs, _, _ = potong(u, "lon_v", "lat_v")
    U = (us.uRe.values.T + 1j * us.uIm.values.T) / 1e4 / np.where(hu > 0, hu, np.nan)  # m2/s / m
    V = (vs.vRe.values.T + 1j * vs.vIm.values.T) / 1e4 / np.where(hv > 0, hv, np.nan)
    # interpolasi titik U/V ke titik Z (bagian real & imajiner terpisah)
    def ke_z(F, lo, la):
        da = xr.DataArray(F.real, coords=dict(lat=la, lon=lo), dims=("lat", "lon"))
        db = xr.DataArray(F.imag, coords=dict(lat=la, lon=lo), dims=("lat", "lon"))
        return (da.interp(lat=latz, lon=lonz).values + 1j * db.interp(lat=latz, lon=lonz).values)
    Uz = ke_z(U, lonu, latu); Vz = ke_z(V, lonv_, latv_)
    for nm, F in (("u", Uz), ("v", Vz)):
        out[f"{k}_{nm}_re"] = (("lat", "lon"), F.real)
        out[f"{k}_{nm}_im"] = (("lat", "lon"), F.imag)
    for f in TMP.glob(f"*_{k}_tpxo10_atlas_30_v2.nc"):
        f.unlink()   # hemat ruang

out.attrs.update(source="TPXO10-atlas-v2 (Egbert & Erofeeva 2002), dipotong p1b_tpxo_subset.py",
                 elevasi="amplitudo m, fase derajat Greenwich",
                 arus="kompleks (re, im) m/s; amplitudo = |re + i im|, fase = atan2(-im, re)")
out.astype("float32").to_netcdf(OUT)
print("disimpan:", OUT, dict(out.sizes))
