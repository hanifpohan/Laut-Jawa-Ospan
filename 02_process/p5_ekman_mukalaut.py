"""
Hitungan B3-5 (T2): transpor Ekman dari angin monsun dan siklus musiman muka laut.

  tau = rho_a C_D |U10| U10          (tegangan angin, N/m2)
  M   = tau / (rho |f|)              (transpor Ekman per meter, m2/s), f = 2 Omega sin(lat)
  Belahan bumi selatan: transpor 90 derajat ke KIRI arah angin.
  Komponen tegak lurus pantai utara Jawa (garis pantai ~ barat-timur):
     angin ke barat (u < 0)  -> transpor ke selatan -> air menumpuk di pantai -> muka laut naik
     angin ke timur (u > 0)  -> transpor ke utara   -> muka laut turun
  (PPT OSPAN "Forcing Regional dan Dinamika Muka Laut Pantai")

Catatan: tau dihitung dari u10, v10 rata-rata bulanan (|U10| bulanan), jadi meremehkan
tau sesungguhnya; dipakai untuk arah & orde besaran.

Pembanding muka laut:
  - zos GLORYS di grid terdekat pantai utara Jawa (klimatologi 2015-2024)
  - stasiun pasut 2024 (rata-rata bulanan, relatif rata-rata tahunan)

Keluaran (data_derived/):
  ekman_mukalaut_monthly.csv   per bulan: u10, v10, tau_x, M_ke_selatan, zos per stasiun
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from config import RAW, DERIVED, RHO0, RHO_A, CD_AIR, OMEGA

ins = xr.open_dataset(RAW / "era5/monthly/data_stream-moda_stepType-avgua.nc")
# kotak di depan pantai utara Jawa (laut, 5,5-6,5 LS, 106-114 BT)
box = ins.sel(latitude=slice(-5.5, -6.5), longitude=slice(106, 114))
u = box.u10.mean(["latitude", "longitude"]).groupby("valid_time.month").mean()
v = box.v10.mean(["latitude", "longitude"]).groupby("valid_time.month").mean()
spd = np.hypot(u, v)
lat0 = -6.0
f = 2 * OMEGA * np.sin(np.deg2rad(lat0))
tau_x = RHO_A * CD_AIR * spd * u
tau_y = RHO_A * CD_AIR * spd * v
# BBS: transpor Ekman = (tau_y, -tau_x)/(rho f) dengan f<0 -> komponen utara My = -tau_x/(rho f)
My = -tau_x / (RHO0 * f)          # m2/s, positif = ke utara
M_selatan = -My                   # positif = ke selatan (menumpuk di pantai utara Jawa)

df = pd.DataFrame({"bulan": range(1, 13), "u10": u.values, "v10": v.values,
                   "tau_x_Nm2": tau_x.values, "M_ke_selatan_m2s": M_selatan.values})

# zos GLORYS dekat stasiun
files = sorted((RAW / "glorys").glob("glorys_*.nc"))
zos = xr.concat([xr.open_dataset(fp)["zos"] for fp in files], dim="time").sortby("time")
summ = pd.read_csv(DERIVED / "tidegauge_summary.csv")
tg = pd.read_csv(DERIVED / "tidegauge_hourly_2024.csv", index_col=0, parse_dates=True)
for _, r in summ.iterrows():
    # titik laut terdekat yang punya data
    z = zos.sel(latitude=slice(r.lat - 0.5, r.lat + 0.5), longitude=slice(r.lon - 0.5, r.lon + 0.5))
    zc = z.groupby("time.month").mean().mean(["latitude", "longitude"])
    df[f"zos_glorys_{r.kode}_cm"] = ((zc - zc.mean()) * 100).values
    st = tg[r.stasiun].groupby(tg.index.month).mean()
    df[f"tg2024_{r.kode}_cm"] = ((st - st.mean()) * 100).values

df.round(3).to_csv(DERIVED / "ekman_mukalaut_monthly.csv", index=False)
print(df.round(2).to_string(index=False))
c = df[[c for c in df.columns if c.startswith("zos_")]].mean(axis=1)
print("korelasi M_ke_selatan vs zos GLORYS (rata-rata 3 stasiun):",
      round(np.corrcoef(df.M_ke_selatan_m2s, c)[0, 1], 2))
