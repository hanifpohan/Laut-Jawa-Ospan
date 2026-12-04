"""
Analisis kunci kartu kasus (Hipotesis 4): peran air bersalinitas rendah dari Selat Karimata.

1. Transpor lewat penampang zonal di tepi utara domain unduh (~2,92 LS), GLORYS12 bulanan:
     volume  Qv = sum v dz dx                        [Sv]   (negatif = ke selatan, masuk Laut Jawa)
     air tawar Qf = sum v (1 - S/S_ref) dz dx        [mSv]  S_ref = 34,6 (asumsi, lihat catatan)
   Dua penampang: Selat Karimata (108,3-110,5 BT, antara Belitung dan Kalimantan) dan
   Karimata + Gaspar (106,5-110,5 BT).
   Pembanding: Xu dkk. (2021), rata-rata terukur 1993-2017: volume -0,78 +/- 0,12 Sv,
   air tawar -30,87 +/- 6,15 mSv (S_ref Xu dkk. bisa berbeda -> bandingkan orde dan musim).
2. Salinitas permukaan (SSS) klimatologi bulanan per wilayah (barat/tengah/timur domain kasus).
3. Kontribusi salinitas pada phi (phi_S) per wilayah per bulan (dari phi_monthly.nc).

Keluaran (data_derived/):
  karimata_transport_monthly.csv   klimatologi bulanan transpor volume & air tawar
  karimata_transport_series.csv    deret waktu bulanan 2015-2024
  sss_phiS_wilayah.csv             SSS dan phi_S per wilayah per bulan
  sss_climatology.nc               peta SSS klimatologi bulanan
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from config import RAW, DERIVED, DOMAIN_KASUS as K

S_REF = 34.6
files = sorted((RAW / "glorys").glob("glorys_*.nc"))
ds = xr.concat([xr.open_dataset(f)[["vo", "so"]] for f in files], dim="time").sortby("time")
z = ds.depth.values
edges = np.concatenate([[0], (z[1:] + z[:-1]) / 2, [z[-1] + (z[-1] - z[-2]) / 2]])
dz = xr.DataArray(np.diff(edges), dims="depth", coords={"depth": ds.depth})

lat_sec = float(ds.latitude.sel(latitude=-2.92, method="nearest"))
sec = ds.sel(latitude=lat_sec)
dx = 111e3 * np.cos(np.deg2rad(lat_sec)) * float(np.diff(ds.longitude.values).mean())

def transport(lo, hi):
    s = sec.sel(longitude=slice(lo, hi))
    v = s.vo.fillna(0); S = s.so
    qv = (v * dz * dx).sum(["depth", "longitude"]) / 1e6                       # Sv
    qf = (v * (1 - S / S_REF) * dz * dx).fillna(0).sum(["depth", "longitude"]) / 1e3  # mSv
    return qv, qf

qv_k, qf_k = transport(108.3, 110.5)
qv_kg, qf_kg = transport(106.5, 110.5)
ser = pd.DataFrame({"Qv_karimata_Sv": qv_k.values, "Qf_karimata_mSv": qf_k.values,
                    "Qv_karimata_gaspar_Sv": qv_kg.values, "Qf_karimata_gaspar_mSv": qf_kg.values},
                   index=pd.to_datetime(ds.time.values).strftime("%Y-%m"))
ser.round(4).to_csv(DERIVED / "karimata_transport_series.csv", index_label="bulan")
mon = ser.groupby(ser.index.str[5:].astype(int)).mean()
mon.loc["rata2"] = ser.mean()
mon.round(3).to_csv(DERIVED / "karimata_transport_monthly.csv", index_label="bulan")

# SSS & phi_S per wilayah
sss = ds.so.isel(depth=0).groupby("time.month").mean()
sss.astype("float32").to_dataset(name="sss").to_netcdf(DERIVED / "sss_climatology.nc")
phi = xr.open_dataset(DERIVED / "phi_monthly.nc")
phiS = phi.phi_S.groupby("time.month").mean(); phiT = phi.phi_T.groupby("time.month").mean()
base = ((phi.latitude >= K["lat_min"]) & (phi.latitude <= K["lat_max"]) & (phi.h <= 100))
rows = []
for nama, (lo, hi) in {"barat": (106, 109), "tengah": (109, 112), "timur": (112, 115)}.items():
    m = base & (phi.longitude >= lo) & (phi.longitude <= hi)
    for mo in range(1, 13):
        rows.append(dict(wilayah=nama, bulan=mo,
                         sss=float(sss.sel(month=mo).where(m).mean()),
                         phi_S=float(phiS.sel(month=mo).where(m).mean()),
                         phi_T=float(phiT.sel(month=mo).where(m).mean())))
w = pd.DataFrame(rows).round(3)
w.to_csv(DERIVED / "sss_phiS_wilayah.csv", index=False)
print(f"penampang lintang {lat_sec:.3f}")
print(mon.round(2).to_string())
print(w.pivot(index="bulan", columns="wilayah", values=["sss", "phi_S"]).round(2).to_string())
