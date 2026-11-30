"""
Hitungan B3-3: anomali energi potensial phi bulanan dari GLORYS12 (2015-2024).

    phi = (g/h) * integral_{-h}^{0} (rho_bar - rho) z dz      [J/m3]
    (PPT OSPAN Materi 7 "Mixing di Perairan Pantai"; Simpson & Sharples 2012)

- rho dihitung dengan TEOS-10 (paket gsw): SP + potential temperature -> SA, CT -> rho.
- phi dipisah jadi kontribusi suhu (phi_T: salinitas dibuat seragam = rata-rata kolom)
  dan salinitas (phi_S = phi - phi_T), untuk menguji peran air tawar Karimata (H4).
- Kolom dengan h > 100 m dibuang dari rata-rata domain: GLORYS diunduh 0-200 m,
  jadi kolom laut dalam (Samudra Hindia, Selat Makassar) tidak lengkap dan bukan paparan.

Keluaran (data_derived/):
  phi_monthly.nc               peta phi, phi_T, phi_S per bulan (lat x lon x waktu) + h
  phi_monthly_domain.csv       rata-rata domain kasus (106-115 BT, 3-7 LS, h <= 100 m) per bulan
  phi_climatology_domain.csv   klimatologi bulanan (Jan-Des) rata-rata domain + persentil
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
import gsw
from config import RAW, DERIVED, DOMAIN_KASUS as K, G

files = sorted((RAW / "glorys").glob("glorys_*.nc"))
ds = xr.concat([xr.open_dataset(f)[["thetao", "so"]] for f in files], dim="time").sortby("time")
assert ds.time.size == 120, f"jumlah bulan {ds.time.size}, harus 120"

z = ds.depth.values                                    # m, positif ke bawah
edges = np.concatenate([[0], (z[1:] + z[:-1]) / 2, [z[-1] + (z[-1] - z[-2]) / 2]])
dz = np.diff(edges)                                    # tebal tiap lapisan

lat2, lon2 = xr.broadcast(ds.latitude, ds.longitude)
p = gsw.p_from_z(-ds.depth, ds.latitude)               # dbar
SA = gsw.SA_from_SP(ds.so, p, ds.longitude, ds.latitude)
CT = gsw.CT_from_pt(SA, ds.thetao)

def phi_of(SA_, CT_):
    rho = gsw.rho(SA_, CT_, p)
    valid = rho.notnull()
    w = xr.DataArray(dz, dims="depth", coords={"depth": ds.depth}) * valid
    h = w.sum("depth")
    rho_bar = (rho * w).sum("depth") / h
    # z negatif ke bawah: z = -depth
    phi = (G / h) * ((rho_bar - rho) * (-ds.depth) * w).sum("depth")
    return phi.where(h > 0), h

phi, h = phi_of(SA, CT)
SA_col = (SA * xr.DataArray(dz, dims="depth", coords={"depth": ds.depth})).sum("depth") / \
         (xr.DataArray(dz, dims="depth", coords={"depth": ds.depth}) * SA.notnull()).sum("depth")
phi_T, _ = phi_of(SA.where(SA.isnull(), SA_col), CT)  # salinitas seragam per kolom
phi_S = phi - phi_T

out = xr.Dataset({"phi": phi, "phi_T": phi_T, "phi_S": phi_S, "h": h.isel(time=0, drop=True)})
for v, u, n in [("phi", "J m-3", "anomali energi potensial"),
                ("phi_T", "J m-3", "kontribusi suhu (S seragam per kolom)"),
                ("phi_S", "J m-3", "kontribusi salinitas = phi - phi_T"),
                ("h", "m", "kedalaman kolom GLORYS (dibatasi 200 m)")]:
    out[v].attrs.update(units=u, long_name=n)
out.attrs["source"] = "CMEMS GLORYS12 (cmems_mod_glo_phy_my/myint_0.083deg_P1M-m), dihitung p3_phi.py"
out.astype("float32").to_netcdf(DERIVED / "phi_monthly.nc")

m = ((out.longitude >= K["lon_min"]) & (out.longitude <= K["lon_max"]) &
     (out.latitude >= K["lat_min"]) & (out.latitude <= K["lat_max"]) & (out.h <= 100))
dom = out[["phi", "phi_T", "phi_S"]].where(m)
ts = dom.mean(["latitude", "longitude"]).to_dataframe()
ts["phi_p90"] = dom.phi.quantile(0.9, ["latitude", "longitude"]).values
ts["frac_berlapis_gt10"] = (dom.phi > 10).sum(["latitude", "longitude"]).values / int(m.sum())
ts.index = ts.index.strftime("%Y-%m")
ts.round(3).to_csv(DERIVED / "phi_monthly_domain.csv", index_label="bulan")

clim = dom.groupby("time.month")
cl = pd.DataFrame({
    "phi_mean": clim.mean(["time", "latitude", "longitude"]).phi.values,
    "phi_T_mean": clim.mean(["time", "latitude", "longitude"]).phi_T.values,
    "phi_S_mean": clim.mean(["time", "latitude", "longitude"]).phi_S.values,
}, index=pd.Index(range(1, 13), name="bulan"))
cl["phi_p90"] = [float(dom.phi.where(dom["time.month"] == k).quantile(0.9)) for k in cl.index]
cl.round(3).to_csv(DERIVED / "phi_climatology_domain.csv")
print(f"kolom paparan di domain: {int(m.sum())}")
print(cl.round(1))
