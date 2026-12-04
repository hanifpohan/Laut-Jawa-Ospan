"""
Hitungan B3-4: suku-suku budget phi per bulan (klimatologi 2015-2024).

  d(phi)/dt = alpha g Q / (2 cp)                         pemanasan  (+)
            + S_air_tawar                                 air tawar  (+)  -> tidak dihitung langsung
            - eps k rho (4/(3 pi)) U^3 / h                pasut      (-)
            - delta ks rho_a <W^3> / h                    angin      (-)
  (PPT OSPAN Materi 7; konstanta di config.py)

Masukan:
  Q    = ssr + str + slhf + sshf (ERA5 bulanan, J/m2 per hari -> /86400 = W/m2, positif ke laut)
  W    = si10 (ERA5 bulanan, rata-rata kecepatan angin 10 m); <W^3> ~= (6/pi) W^3 (asumsi Rayleigh)
  h    = GEBCO 2026, dirata-ratakan ke grid GLORYS 1/12 derajat
  U    = U_eff dari TPXO10-atlas-v2 (M2+S2+K1+O1; hu3_tpxo.nc, p2_hu3.py), diinterpolasi ke grid GLORYS.
         Skenario proposal U = 0,1 m/s seragam (Wei dkk. 2016) tetap disimpan sebagai pembanding.
Pembanding:
  d(phi)/dt "teramati" = turunan waktu klimatologi phi GLORYS (beda pusat antar bulan).
  Selisih (teramati - [pemanasan - angin - pasut]) = sisa: air tawar, adveksi, proses lain.

Keluaran (data_derived/):
  budget_climatology.nc          peta suku budget per bulan (12 x lat x lon), W/m3
  budget_climatology_domain.csv  rata-rata domain + per wilayah (barat/tengah/timur)
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from config import (RAW, DERIVED, DOMAIN_KASUS as K, G, RHO0, RHO_A, CP, ALPHA,
                    K_BED, EPS_TIDE, DELTA_WIND, KS_WIND)

U_SKENARIO = 0.1
DAYS = 86400.0
MONTH_S = 30.44 * DAYS

phi = xr.open_dataset(DERIVED / "phi_monthly.nc")
grid = dict(latitude=phi.latitude, longitude=phi.longitude)

# --- ERA5 -> klimatologi bulanan -> grid GLORYS
acc = xr.open_dataset(RAW / "era5/monthly/data_stream-moda_stepType-avgad.nc")
ins = xr.open_dataset(RAW / "era5/monthly/data_stream-moda_stepType-avgua.nc")
Q = ((acc.ssr + acc.str + acc.slhf + acc.sshf) / DAYS).groupby("valid_time.month").mean()
W = ins.si10.groupby("valid_time.month").mean()
Q = Q.sortby("latitude").interp(**grid)
W = W.sortby("latitude").interp(**grid)

# --- kedalaman GEBCO -> grid GLORYS
geb = xr.open_dataset(sorted((RAW / "bathy").glob("gebco_*.nc"))[0]).elevation
h = (-geb).where(geb < 0).coarsen(lat=20, lon=20, boundary="trim").mean()
h = h.rename(lat="latitude", lon="longitude").interp(**grid, method="nearest")
h = h.where(h > 2)  # buang titik daratan/pantai sangat dangkal

heat = ALPHA * G * Q / (2 * CP)
wind = DELTA_WIND * KS_WIND * RHO_A * (6 / np.pi) * W**3 / h
tide_skn = EPS_TIDE * K_BED * RHO0 * (4 / (3 * np.pi)) * U_SKENARIO**3 / h
ueff = xr.open_dataset(DERIVED / "hu3_tpxo.nc").U_eff.rename(lat="latitude", lon="longitude")
ueff = ueff.coarsen(latitude=2, longitude=2, boundary="trim").mean().interp(**grid)
tide = EPS_TIDE * K_BED * RHO0 * (4 / (3 * np.pi)) * ueff**3 / h
net = heat - wind - tide

# --- dphi/dt teramati dari klimatologi GLORYS (beda pusat, siklik)
pc = phi.phi.groupby("time.month").mean()
dphidt = (pc.roll(month=-1, roll_coords=False) - pc.roll(month=1, roll_coords=False)) / (2 * MONTH_S)
pcS = phi.phi_S.groupby("time.month").mean()
dphiSdt = (pcS.roll(month=-1, roll_coords=False) - pcS.roll(month=1, roll_coords=False)) / (2 * MONTH_S)

out = xr.Dataset({"pemanasan": heat, "angin": wind, "pasut": tide, "pasut_U0p1": tide_skn, "U_eff": ueff, "net_prediksi": net,
                  "dphidt_glorys": dphidt, "dphiSdt_glorys": dphiSdt,
                  "sisa": dphidt - net, "Q": Q, "W": W, "h": h})
for v in ["pemanasan", "angin", "pasut", "pasut_U0p1", "net_prediksi", "dphidt_glorys", "dphiSdt_glorys", "sisa"]:
    out[v].attrs["units"] = "W m-3 (= J m-3 s-1)"
out["Q"].attrs["units"] = "W m-2"; out["W"].attrs["units"] = "m s-1"; out["h"].attrs["units"] = "m"
out.attrs["catatan"] = f"pasut: U_eff TPXO10-atlas-v2; pasut_U0p1 = skenario proposal U={U_SKENARIO} m/s; <W^3>=(6/pi)W^3"
out.astype("float32").to_netcdf(DERIVED / "budget_climatology.nc")

# --- rata-rata domain & wilayah (paparan h <= 100 m)
base = ((out.longitude >= K["lon_min"]) & (out.longitude <= K["lon_max"]) &
        (out.latitude >= K["lat_min"]) & (out.latitude <= K["lat_max"]) &
        (out.h <= 100) & phi.h.notnull())
wilayah = {"domain": (106, 115), "barat": (106, 109), "tengah": (109, 112), "timur": (112, 115)}
cols = ["pemanasan", "angin", "pasut", "pasut_U0p1", "net_prediksi", "dphidt_glorys", "dphiSdt_glorys", "sisa"]
rows = []
for nama, (lo, hi) in wilayah.items():
    m = base & (out.longitude >= lo) & (out.longitude <= hi)
    mean = out[cols + ["Q", "W", "h", "U_eff"]].where(m).mean(["latitude", "longitude"])
    df = mean.to_dataframe()[cols + ["Q", "W", "h", "U_eff"]]
    df[cols] = df[cols] * 1e6  # -> 1e-6 W/m3
    df["dphi_per_bulan_prediksi"] = mean.net_prediksi.values * MONTH_S
    df["dphi_per_bulan_glorys"] = mean.dphidt_glorys.values * MONTH_S
    df.insert(0, "wilayah", nama)
    rows.append(df.reset_index())
res = pd.concat(rows)
res.round(3).to_csv(DERIVED / "budget_climatology_domain.csv", index=False)
print("Satuan suku: 1e-6 W/m3; dphi per bulan: J/m3")
print(res[res.wilayah == "domain"][["month", "Q", "W", "pemanasan", "angin", "pasut", "pasut_U0p1",
      "dphi_per_bulan_prediksi", "dphi_per_bulan_glorys"]].round(1).to_string(index=False))
