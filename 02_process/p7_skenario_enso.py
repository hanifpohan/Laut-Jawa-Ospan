"""
Skenario tambahan (H8), ditentukan kelompok:
"Apakah kondisi air dasar yang buruk berubah saat El Nino atau La Nina?"

Kerangka sama dengan analisis utama: phi (GLORYS12) beserta bagian suhu dan salinitasnya,
dan dua masukan budget phi dari ERA5 (fluks panas Q, angin W).

Langkah
 1. ONI (NOAA CPC, data_raw/oni.ascii.txt). Musim 3-bulan diberi bulan tengahnya (DJF -> Jan, ..., NDJ -> Des).
    Fase El Nino bila ONI >= +0,5 dan La Nina bila ONI <= -0,5 selama minimal 5 musim berurutan
    (definisi episode NOAA CPC); selain itu netral.
 2. Deret bulanan 2015-2024 di domain kasus (106-115 BT, 3-7 LS):
    phi, phi_T, phi_S rata-rata domain (data_derived/phi_monthly_domain.csv),
    phi perairan 60-100 m (zona yang berlapis sepanjang tahun),
    luas berlapis = persen luas laut dengan phi > 30 J/m3 (kategori "berlapis" di dashboard),
    Q dan W rata-rata laut domain dari ERA5 bulanan.
 3. Anomali = nilai bulan itu dikurangi rata-rata bulan yang sama 2015-2024.
 4. Komposit anomali per fase untuk semua bulan dan untuk masa peralihan (Mar-Mei, Okt-Nov);
    beda El Nino - La Nina dengan uji t Welch.
 5. Korelasi berjeda ONI(t) dengan anomali(t + k), k = 0-12 bulan, untuk melihat respons yang tertunda.

Keluaran: data_derived/skenario_enso_bulanan.csv, skenario_enso_komposit.csv, skenario_enso_lag.csv
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
from scipy import stats
from config import RAW, DERIVED, DOMAIN_KASUS as K, PHI_KELAS

DAYS = 86400.0
MUSIM = {"DJF": 1, "JFM": 2, "FMA": 3, "MAM": 4, "AMJ": 5, "MJJ": 6, "JJA": 7, "JAS": 8, "ASO": 9, "SON": 10, "OND": 11, "NDJ": 12}
PERALIHAN = [3, 4, 5, 10, 11]

# 1. ONI dan fase ENSO
oni = pd.read_csv(RAW / "oni.ascii.txt", sep=r"\s+")
oni["waktu"] = pd.to_datetime(dict(year=oni.YR, month=oni.SEAS.map(MUSIM), day=1))
oni = oni.set_index("waktu").ANOM.sort_index()


def episode(tanda):
    """True untuk bulan yang termasuk rangkaian >= 5 musim berurutan memenuhi syarat"""
    grp = (tanda != tanda.shift()).cumsum()
    panjang = tanda.groupby(grp).transform("size")
    return tanda & (panjang >= 5)


fase = pd.Series("Netral", index=oni.index)
fase[episode(oni >= 0.5)] = "El Niño"
fase[episode(oni <= -0.5)] = "La Niña"

# 2. deret bulanan di domain kasus
d = pd.read_csv(DERIVED / "phi_monthly_domain.csv")
d["waktu"] = pd.to_datetime(d.bulan + "-01")
d = d.set_index("waktu")[["phi", "phi_T", "phi_S"]]

ph = xr.open_dataset(DERIVED / "phi_monthly.nc")
ph = ph.sel(latitude=slice(K["lat_min"], K["lat_max"]), longitude=slice(K["lon_min"], K["lon_max"]))
w = np.cos(np.deg2rad(ph.latitude)) * xr.ones_like(ph.h)
laut = ph.h.notnull() & (ph.h <= 100)
dalam = laut & (ph.h >= 60)
rata = lambda x, m: ((x * w).where(m).sum(["latitude", "longitude"]) / w.where(m & x.notnull()).sum(["latitude", "longitude"]))
d["phi_dalam"] = rata(ph.phi, dalam).values
luas = (w.where(laut & (ph.phi > PHI_KELAS[1]))).sum(["latitude", "longitude"]) / w.where(laut & ph.phi.notnull()).sum(["latitude", "longitude"])
d["luas_berlapis_pct"] = 100 * luas.values

acc = xr.open_dataset(RAW / "era5/monthly/data_stream-moda_stepType-avgad.nc")
ins = xr.open_dataset(RAW / "era5/monthly/data_stream-moda_stepType-avgua.nc")
grid = dict(latitude=ph.latitude, longitude=ph.longitude)
Q = ((acc.ssr + acc.str + acc.slhf + acc.sshf) / DAYS).sortby("latitude").interp(**grid)
Wn = ins.si10.sortby("latitude").interp(**grid)
d["Q"] = rata(Q, laut).values
d["W"] = rata(Wn, laut).values

d["oni"] = oni.reindex(d.index).values
d["fase"] = fase.reindex(d.index).values

# 3. anomali terhadap klimatologi 2015-2024
VAR = ["phi", "phi_T", "phi_S", "phi_dalam", "luas_berlapis_pct", "Q", "W"]
for v in VAR:
    d[f"{v}_anom"] = d[v] - d.groupby(d.index.month)[v].transform("mean")
d.round(4).to_csv(DERIVED / "skenario_enso_bulanan.csv", index_label="waktu")

# 4. komposit
rows = []
for nama, sel in [("semua bulan", d.index.month > 0), ("peralihan (Mar-Mei, Okt-Nov)", d.index.month.isin(PERALIHAN))]:
    x = d[sel]
    for v in VAR:
        a = x[x.fase == "El Niño"][f"{v}_anom"].dropna(); b = x[x.fase == "La Niña"][f"{v}_anom"].dropna()
        n0 = x[x.fase == "Netral"][f"{v}_anom"].dropna()
        t, p = stats.ttest_ind(a, b, equal_var=False)
        rows.append(dict(periode=nama, variabel=v, elnino_rata=a.mean(), elnino_n=len(a), lanina_rata=b.mean(), lanina_n=len(b),
                         netral_rata=n0.mean(), netral_n=len(n0), beda_elnino_lanina=a.mean() - b.mean(), p_welch=p))
k = pd.DataFrame(rows).round(3)
k.to_csv(DERIVED / "skenario_enso_komposit.csv", index=False)
# 5. korelasi berjeda: ONI memimpin k bulan
lag = pd.DataFrame([dict(lag_bulan=kk, **{v: d.oni.corr(d[f"{v}_anom"].shift(-kk)) for v in VAR}) for kk in range(13)]).round(3)
lag.to_csv(DERIVED / "skenario_enso_lag.csv", index=False)
print(lag.to_string())
print(d.fase.value_counts().to_string())
print(d.groupby(d.index.year).fase.agg(lambda s: s.value_counts().to_dict()).to_string())
print(k.to_string())

# 6. peta komposit anomali phi per fase dan musim, untuk jeda 0 dan 5 bulan
#    (anomali pada bulan t+k dikelompokkan menurut fase ENSO pada bulan t; musim = bulan t+k)
MUSIM_KEL = {"semua": list(range(1, 13)), "peralihan1": [3, 4, 5], "timur": [6, 7, 8, 9], "peralihan2": [10, 11], "barat": [12, 1, 2]}
ph_all = xr.open_dataset(DERIVED / "phi_monthly.nc").phi
an = ph_all.groupby("time.month") - ph_all.groupby("time.month").mean()
tt = pd.DatetimeIndex(an.time.values)
JEDA, FASE = [0, 5], ["El Niño", "La Niña"]
arr = np.full((len(JEDA), len(FASE), len(MUSIM_KEL)) + an.shape[1:], np.nan, dtype="float32")
nb = np.zeros((len(JEDA), len(FASE), len(MUSIM_KEL)), dtype=int)
for a_, k in enumerate(JEDA):
    fase_k = fase.reindex(tt - pd.DateOffset(months=k)).values  # fase ENSO k bulan sebelumnya
    for b_, f in enumerate(FASE):
        for c_, bl in enumerate(MUSIM_KEL.values()):
            sel = (fase_k == f) & np.isin(tt.month, bl)
            nb[a_, b_, c_] = sel.sum()
            if sel.sum():
                arr[a_, b_, c_] = an.isel(time=np.where(sel)[0]).mean("time").values
peta = xr.Dataset({"phi_anom": (("jeda", "fase", "musim", "latitude", "longitude"), arr),
                   "n_bulan": (("jeda", "fase", "musim"), nb)},
                  coords={"jeda": JEDA, "fase": FASE, "musim": list(MUSIM_KEL), "latitude": an.latitude, "longitude": an.longitude})
peta.phi_anom.attrs["units"] = "J m-3"
peta.to_netcdf(DERIVED / "skenario_enso_peta.nc")
print(peta.n_bulan.to_dataframe().unstack("musim"))
