"""
Hitungan B3-2 (T3): peta log10(h/U^3) (Simpson & Hunter 1974) dan letak front pasut.

Kecepatan pasut efektif:
  Arus pasut 4 konstituen (M2, S2, K1, O1, TPXO10-atlas-v2) disintesis per jam selama 30 hari
  (mencakup siklus purnama-perbani M2-S2 14,8 hari dan K1-O1 13,7 hari):
      u(t) = sum_k Re[ U_k exp(i w_k t) ],   v(t) sama
  lalu <|u|^3> dirata-ratakan. Agar konsisten dengan suku pasut budget phi
  (eps k rho (4/3pi) U^3 / h), didefinisikan U_eff = ( (3 pi / 4) <|u|^3> )^(1/3).
  Untuk Laut Jawa yang didominasi pasut diurnal, ini lebih tepat daripada memakai M2 saja.
  Fase astronomis awal tiap konstituen diabaikan: rata-rata 30 hari mencakup semua fase relatif.
Kedalaman h: kedalaman model TPXO (konsisten dengan arus yang dihitung dari transport/h).
Kriteria: log10(h/U^3) = 2,7 (rentang 2,5-3,0; PPT Materi 7). < 2,7 teraduk pasut; > 2,7 berpotensi berlapis.

Validasi front dengan SST OSTIA: |grad SST| klimatologi bulanan; dibandingkan rata-rata
gradien di pita front (|log - 2,7| < 0,15) vs di luar pita.

Keluaran (data_derived/):
  hu3_tpxo.nc          U_eff (m/s), h (m), log10(h/U^3)
  hu3_ringkasan.csv    persen luas teraduk pasut, statistik U_eff di domain kasus
  hu3_sst_front.csv    per bulan: |grad SST| di pita front vs sisi teraduk vs sisi berlapis
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from config import RAW, DERIVED, DOMAIN_KASUS as K, LOG_HU3_KRITIS

t = xr.open_dataset(RAW / "tide_model" / "tpxo10_lautjawa.nc")
W = {"m2": 28.9841042, "s2": 30.0, "k1": 15.0410686, "o1": 13.9430356}  # derajat per jam
jam = np.arange(0, 30 * 24, 1.0)
ny, nx = t.depth.shape
cube = np.zeros((ny, nx))
for r0 in range(0, ny, 20):  # per blok baris supaya hemat memori
    sl = slice(r0, min(r0 + 20, ny))
    u = np.zeros((sl.stop - sl.start, nx, jam.size)); v = np.zeros_like(u)
    for k, w in W.items():
        ph = np.exp(1j * np.deg2rad(w) * jam)[None, None, :]
        Uc = (t[f"{k}_u_re"].values[sl] + 1j * t[f"{k}_u_im"].values[sl])[..., None]
        Vc = (t[f"{k}_v_re"].values[sl] + 1j * t[f"{k}_v_im"].values[sl])[..., None]
        u += np.real(Uc * ph); v += np.real(Vc * ph)
    cube[sl] = np.mean(np.hypot(u, v) ** 3, axis=-1)
Ueff = (3 * np.pi / 4 * cube) ** (1 / 3)
h = t.depth.values
with np.errstate(divide="ignore", invalid="ignore"):
    lhu3 = np.log10(h / Ueff**3)
out = xr.Dataset({"U_eff": (("lat", "lon"), Ueff), "h": (("lat", "lon"), h),
                  "log_hu3": (("lat", "lon"), lhu3)}, coords=dict(lat=t.lat, lon=t.lon))
out = out.where(np.isfinite(out.log_hu3))
out.U_eff.attrs.update(units="m s-1", long_name="kecepatan pasut efektif ((3pi/4)<|u|^3>)^(1/3), M2+S2+K1+O1")
out.log_hu3.attrs.update(long_name="log10(h/U^3), h dalam m, U dalam m/s")
out.astype("float32").to_netcdf(DERIVED / "hu3_tpxo.nc")

dom = out.sel(lat=slice(K["lat_min"], K["lat_max"]), lon=slice(K["lon_min"], K["lon_max"]))
L = dom.log_hu3
ring = pd.DataFrame([dict(
    persen_teraduk_pasut=100 * float((L < LOG_HU3_KRITIS).sum() / L.notnull().sum()),
    persen_teraduk_pasut_batas_2p5=100 * float((L < 2.5).sum() / L.notnull().sum()),
    persen_teraduk_pasut_batas_3p0=100 * float((L < 3.0).sum() / L.notnull().sum()),
    U_eff_median=float(dom.U_eff.median()), U_eff_p90=float(dom.U_eff.quantile(0.9)),
    U_eff_maks=float(dom.U_eff.max()), log_hu3_median=float(L.median()))])
ring.round(3).to_csv(DERIVED / "hu3_ringkasan.csv", index=False)

# --- validasi dengan gradien SST (klimatologi bulanan OSTIA)
files = sorted((RAW / "sst_ostia").glob("ostia_*.nc"))
sst = xr.concat([xr.open_dataset(f).analysed_sst for f in files], dim="time")
sstm = sst.groupby("time.month").mean().load() - 273.15
gy = sstm.differentiate("latitude") / 111e3
gx = sstm.differentiate("longitude") / (111e3 * np.cos(np.deg2rad(sstm.latitude)))
grad = np.hypot(gx, gy) * 1e3 * 100  # derajat C per 100 km
Li = out.log_hu3.interp(lat=sstm.latitude, lon=sstm.longitude)
box = ((sstm.longitude >= K["lon_min"]) & (sstm.longitude <= K["lon_max"]) &
       (sstm.latitude >= K["lat_min"]) & (sstm.latitude <= K["lat_max"]))
rows = []
for m in range(1, 13):
    gm = grad.sel(month=m).where(box)
    rows.append(dict(bulan=m,
                     grad_pita_front=float(gm.where(abs(Li - LOG_HU3_KRITIS) < 0.15).mean()),
                     grad_sisi_teraduk=float(gm.where(Li < LOG_HU3_KRITIS - 0.15).mean()),
                     grad_sisi_berlapis=float(gm.where(Li > LOG_HU3_KRITIS + 0.15).mean())))
sf = pd.DataFrame(rows).round(3)
sf.to_csv(DERIVED / "hu3_sst_front.csv", index=False)
xr.Dataset({"grad_sst": grad.astype("float32")}).to_netcdf(DERIVED / "sst_grad_climatology.nc")
print(ring.round(3).to_string(index=False))
print("satuan gradien: derajat C per 100 km"); print(sf.to_string(index=False))
