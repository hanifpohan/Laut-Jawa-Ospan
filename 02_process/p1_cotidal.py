"""
Hitungan B3-1 (T1): peta cotidal M2 dan K1 dari TPXO10-atlas-v2 + validasi stasiun pasut.

- Amplitudo & fase Greenwich M2, S2, K1, O1 (dari tpxo10_lautjawa.nc, hasil p1b_tpxo_subset.py)
- Formzahl F = (K1 + O1) / (M2 + S2):  <0,25 semidiurnal; 0,25-1,5 campuran dominan
  semidiurnal; 1,5-3 campuran dominan diurnal; >3 diurnal
- Titik amfidromik: amplitudo minimum lokal di laut (dicari di domain kasus)
- Validasi: TPXO di titik laut terdekat tiap stasiun vs harmonik stasiun 2024
  (p1a_harmonik_stasiun.py). Selisih vektor D = |A_o e^{-i g_o} - A_m e^{-i g_m}|.

Keluaran (data_derived/):
  cotidal_tpxo.nc            amplitudo, fase, Formzahl (grid 1/30 derajat)
  cotidal_validasi.csv       per stasiun & konstituen: TPXO vs stasiun
  cotidal_amfidromik.csv     lokasi & amplitudo minimum M2 dan K1
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from config import RAW, DERIVED, DOMAIN_KASUS as K

t = xr.open_dataset(RAW / "tide_model" / "tpxo10_lautjawa.nc")
out = t[["depth"] + [f"{k}_{v}" for k in ("m2", "s2", "k1", "o1") for v in ("amp", "pha")]].copy()
out["formzahl"] = (t.k1_amp + t.o1_amp) / (t.m2_amp + t.s2_amp)
out.formzahl.attrs["long_name"] = "Formzahl (K1+O1)/(M2+S2)"
out.astype("float32").to_netcdf(DERIVED / "cotidal_tpxo.nc")

# amfidromik: minimum amplitudo di laut dalam domain kasus (abaikan titik sangat dangkal < 5 m)
dom = out.sel(lat=slice(K["lat_min"], K["lat_max"]), lon=slice(K["lon_min"], K["lon_max"]))
rows = []
for k in ("m2", "k1"):
    a = dom[f"{k}_amp"].where(dom.depth > 5)
    i = np.unravel_index(np.nanargmin(a.values), a.shape)
    rows.append(dict(konstituen=k.upper(), lat=float(a.lat[i[0]]), lon=float(a.lon[i[1]]),
                     amp_min_m=float(a.values[i]), amp_maks_domain_m=float(np.nanmax(a.values))))
pd.DataFrame(rows).round(4).to_csv(DERIVED / "cotidal_amfidromik.csv", index=False)

# validasi
harm = pd.read_csv(DERIVED / "tidegauge_harmonics.csv")
val = []
for (nama, lat, lon), g in harm.groupby(["stasiun", "lat", "lon"]):
    # titik laut TPXO terdekat
    sea = out.depth.notnull()
    dist = np.hypot(out.lat - lat, (out.lon - lon) * np.cos(np.deg2rad(lat))).where(sea)
    j = np.unravel_index(np.nanargmin(dist.values), dist.shape)
    plat, plon = float(out.lat[j[0]]), float(out.lon[j[1]])
    for k in ("M2", "S2", "K1", "O1"):
        r = g[g.konstituen == k].iloc[0]
        Am = float(out[f"{k.lower()}_amp"].values[j]); gm = float(out[f"{k.lower()}_pha"].values[j])
        Ao, go = r.amplitudo_m, r.fase_deg_utc
        D = abs(Ao * np.exp(-1j * np.deg2rad(go)) - Am * np.exp(-1j * np.deg2rad(gm)))
        val.append(dict(stasiun=nama, konstituen=k, titik_tpxo_lat=plat, titik_tpxo_lon=plon,
                        jarak_km=float(dist.values[j]) * 111.0,
                        amp_stasiun_m=Ao, amp_tpxo_m=Am, selisih_amp_m=Am - Ao,
                        fase_stasiun=go, fase_tpxo=gm,
                        selisih_fase_deg=(gm - go + 180) % 360 - 180, selisih_vektor_m=D))
v = pd.DataFrame(val).round(3)
v.to_csv(DERIVED / "cotidal_validasi.csv", index=False)
print(pd.DataFrame(rows).round(3).to_string(index=False))
print(v[["stasiun", "konstituen", "jarak_km", "amp_stasiun_m", "amp_tpxo_m", "selisih_fase_deg",
         "selisih_vektor_m"]].to_string(index=False))
m = (out.depth.notnull()).sel(lat=slice(K["lat_min"], K["lat_max"]), lon=slice(K["lon_min"], K["lon_max"]))
F = dom.formzahl.where(m)
print("Formzahl domain: persen luas  semidiurnal %.0f | campuran-semi %.0f | campuran-diurnal %.0f | diurnal %.0f" % tuple(
    100 * float(((F > a) & (F <= b)).sum() / F.notnull().sum()) for a, b in [(0, .25), (.25, 1.5), (1.5, 3), (3, 99)]))
