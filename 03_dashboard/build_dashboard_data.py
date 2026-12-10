"""
Ekspor semua hasil (data_derived/) ke docs/data/ untuk dashboard GitHub Pages.
Dashboard TIDAK memuat angka yang diketik tangan: semua angka dibaca dari file yang dibuat di sini.

Jalankan setelah semua skrip 02_process/:  python 03_dashboard/build_dashboard_data.py
"""
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import colors as mcolors
import time
VERSI = str(int(time.time()))  # dipasang di URL gambar supaya browser tidak memakai gambar lama
# palet peta laut: ochre (teraduk/dangkal) - putih - biru dalam - magenta penanda
CMAPS = {
    "YlGnBu": plt.get_cmap("YlGnBu"),
    "GnBu": plt.get_cmap("GnBu"),
    "laju": mcolors.LinearSegmentedColormap.from_list("laju", ["#1E4E66", "#9CC3CF", "#F7F7F2", "#E7B3C9", "#B0306A"]),
    "hu3": mcolors.LinearSegmentedColormap.from_list("hu3", ["#B07A1F", "#E9D3A8", "#F7F7F2", "#9CC3CF", "#1E4E66"]),
    "arus": mcolors.LinearSegmentedColormap.from_list("arus", ["#F7F7F2", "#E7B3C9", "#B0306A", "#5E1338"]),
    "fz": mcolors.ListedColormap(["#B0306A", "#E7B3C9", "#9CC3CF", "#1E4E66"]),
}
CMAPS["anom"] = mcolors.LinearSegmentedColormap.from_list("anom", ["#0A4AA6", "#8DB2E8", "#F7F7F2", "#F2B36B", "#C2410C"])
NORMS = {"fz": mcolors.BoundaryNorm([0, 0.25, 1.5, 3, 8], 4)}
from scipy import signal
import utide
import config as C

DER = C.DERIVED
OUT = C.ROOT / "docs" / "data"
MAPS = OUT / "maps"
MAPS.mkdir(parents=True, exist_ok=True)
BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
K = C.DOMAIN_KASUS

def simpan(nama, obj):
    with open(OUT / nama, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, allow_nan=False, default=float, separators=(",", ":"))

def bersih(x):
    """ganti NaN -> None supaya JSON valid"""
    a = np.asarray(x, dtype=float)
    return [None if not np.isfinite(v) else round(float(v), 4) for v in a.ravel()]

def peta_png(da, nama, vmin, vmax, cmap, lat="latitude", lon="longitude", log=False):
    """simpan field 2D sebagai PNG transparan + batas geografis untuk Leaflet imageOverlay.
    Seluruh domain unduhan disimpan; di dashboard bagian di luar domain kasus dipudarkan sebagai konteks."""
    da = da.sortby(lat, ascending=False)
    arr = da.values.astype(float)
    norm = NORMS.get(cmap, mcolors.Normalize(vmin=vmin, vmax=vmax))
    rgba = CMAPS[cmap](norm(np.clip(arr, vmin, vmax)))
    rgba[~np.isfinite(arr)] = (0, 0, 0, 0)
    plt.imsave(MAPS / f"{nama}.png", rgba)
    la = da[lat].values; lo = da[lon].values
    dla = abs(la[1] - la[0]) / 2; dlo = abs(lo[1] - lo[0]) / 2
    return {"file": f"data/maps/{nama}.png?v={VERSI}",
            "bounds": [[float(la.min() - dla), float(lo.min() - dlo)], [float(la.max() + dla), float(lo.max() + dlo)]]}

def potong(da, lat, lon):
    """potong ke domain kasus (dipakai untuk statistik wilayah kajian)"""
    return da.where((da[lat] >= K["lat_min"]) & (da[lat] <= K["lat_max"]) &
                    (da[lon] >= K["lon_min"]) & (da[lon] <= K["lon_max"]), drop=True)

# ---------------------------------------------------------------- statistik wilayah untuk penjelasan dinamis (peta & skenario)
WIL = {"barat": (106, 109), "tengah": (109, 112), "timur": (112, 115)}
def wil_stats(da, lat="latitude", lon="longitude", skala=1.0):
    """rata-rata berbobot luas (cos lintang) di domain kasus dan per wilayah, plus lokasi nilai maks/min"""
    d = potong(da, lat, lon) * skala
    w = (np.cos(np.deg2rad(d[lat])) * xr.ones_like(d)).where(d.notnull())
    rata = lambda m: float((d * w).where(m).sum() / w.where(m).sum())
    lo = d[lon]
    out = {"rata": round(rata(d.notnull()), 3)}
    for n, (a, b) in WIL.items():
        out[n] = round(rata(d.notnull() & (lo >= a) & (lo < b if n != "timur" else lo <= b)), 3)
    v = d.values
    for nama, f in (("maks", np.nanargmax), ("min", np.nanargmin)):
        i, j = np.unravel_index(f(v), v.shape)
        out[nama] = {"nilai": round(float(v[i, j]), 3), "lat": round(float(d[lat][i]), 3), "lon": round(float(d[lon][j]), 3)}
    out["_w"] = w  # dipakai pct(), dibuang sebelum disimpan
    out["_d"] = d
    return out
def pct(st, cond):
    w = st["_w"]
    return round(100 * float(w.where(cond(st["_d"])).sum() / w.sum()), 1)
def bersihkan(st):
    return {k: v for k, v in st.items() if not k.startswith("_")}

def kontur_geojson(da, level, lat="lat", lon="lon", mask=None):
    fig, ax = plt.subplots()
    cs = ax.contour(da[lon].values, da[lat].values, da.values, levels=[level])
    feats = []
    for seg in cs.allsegs[0]:
        if len(seg) < 4:
            continue
        coords = [[round(float(x), 4), round(float(y), 4)] for x, y in seg]
        if mask is not None:
            keep = [mask(x, y) for x, y in seg]
            # pecah segmen di titik yang tidak lolos mask
            part = []
            for c, k in zip(coords, keep):
                if k:
                    part.append(c)
                elif len(part) > 3:
                    feats.append(part); part = []
                else:
                    part = []
            if len(part) > 3:
                feats.append(part)
        else:
            feats.append(coords)
    plt.close(fig)
    return {"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {"level": level}, "geometry": {"type": "LineString", "coordinates": f}}
        for f in feats]}

cmeta = {}

# ---------------------------------------------------------------- konstanta (kalkulator)
simpan("konstanta.json", {k: getattr(C, k) for k in
       ["G", "RHO0", "RHO_A", "CP", "ALPHA", "BETA_S", "K_BED", "EPS_TIDE", "LOG_HU3_KRITIS", "DELTA_WIND", "KS_WIND", "OMEGA", "CD_AIR", "PHI_KELAS"]})

# ---------------------------------------------------------------- phi
phi = xr.open_dataset(DER / "phi_monthly.nc")
pc = phi.phi.groupby("time.month").mean()
layers = {"phi": {"judul": "Anomali energi potensial φ (klimatologi 2015–2024)", "satuan": "J/m³",
                  "vmin": 0, "vmax": 80, "cmap": "YlGnBu", "bulan": []}}
for m in range(1, 13):
    layers["phi"]["bulan"].append(peta_png(pc.sel(month=m).where(phi.h <= 100), f"phi_{m:02d}", 0, 80, "YlGnBu"))

# SSS
sss = xr.open_dataset(DER / "sss_climatology.nc").sss
layers["sss"] = {"judul": "Salinitas permukaan GLORYS12 (klimatologi)", "satuan": "psu",
                 "vmin": 30.5, "vmax": 34, "cmap": "GnBu", "bulan": []}
for m in range(1, 13):
    layers["sss"]["bulan"].append(peta_png(sss.sel(month=m), f"sss_{m:02d}", 30.5, 34, "GnBu"))

# net budget prediksi 1-D
bud = xr.open_dataset(DER / "budget_climatology.nc")
layers["net"] = {"judul": "Laju φ prediksi 1-D: pemanasan − angin − pasut", "satuan": "10⁻⁶ W/m³",
                 "vmin": -60, "vmax": 60, "cmap": "laju", "bulan": []}
for m in range(1, 13):
    layers["net"]["bulan"].append(peta_png(bud.net_prediksi.sel(month=m) * 1e6, f"net_{m:02d}", -60, 60, "laju"))

# h/U^3, cotidal, formzahl (statis)
hu3 = xr.open_dataset(DER / "hu3_tpxo.nc")
cot = xr.open_dataset(DER / "cotidal_tpxo.nc")
layers["hu3"] = {"judul": "log₁₀(h/U³) dari TPXO10-atlas-v2", "satuan": "–", "vmin": 1.7, "vmax": 3.7,
                 "cmap": "hu3", "statis": peta_png(hu3.log_hu3, "hu3", 1.7, 3.7, "hu3", "lat", "lon")}
layers["ueff"] = {"judul": "Kecepatan pasut efektif U_eff (M2+S2+K1+O1)", "satuan": "m/s", "vmin": 0, "vmax": 0.5,
                  "cmap": "arus", "statis": peta_png(hu3.U_eff, "ueff", 0, 0.5, "arus", "lat", "lon")}
layers["formzahl"] = {"judul": "Formzahl (K1+O1)/(M2+S2)", "satuan": "", "vmin": 0, "vmax": 8, "cmap": "fz",
                      "statis": peta_png(cot.formzahl, "formzahl", 0, 8, "fz", "lat", "lon")}
for k in ("m2", "k1"):
    layers[f"{k}_amp"] = {"judul": f"Amplitudo {k.upper()} + garis cotidal (fase Greenwich, tiap 30°)", "satuan": "m",
                          "vmin": 0, "vmax": 0.6, "cmap": "YlGnBu",
                          "statis": peta_png(cot[f"{k}_amp"], f"{k}_amp", 0, 0.6, "YlGnBu", "lat", "lon")}
for key, L in layers.items():
    fig, ax = plt.subplots(figsize=(3.6, 0.62), dpi=160)
    fig.subplots_adjust(left=0.04, right=0.96, bottom=0.55, top=0.96)
    norm = NORMS.get(L["cmap"], mcolors.Normalize(L["vmin"], L["vmax"]))
    cb = matplotlib.colorbar.ColorbarBase(ax, cmap=CMAPS[L["cmap"]], orientation="horizontal", norm=norm)
    if L["cmap"] == "fz":
        cb.set_ticks([0.125, 0.875, 2.25, 5.5])
        cb.set_ticklabels(["semidiurnal", "campuran-semi", "campuran-diurnal", "diurnal"])
    cb.outline.set_visible(False)
    cb.ax.tick_params(labelsize=6.5, colors="#4A5B66", length=2)
    SAT = {"phi": "J/m³", "net": "×10⁻⁶ W/m³", "sss": "psu", "hu3": "log₁₀(h/U³)", "ueff": "m/s", "formzahl": "Formzahl", "m2_amp": "m", "k1_amp": "m"}
    cb.set_label(SAT.get(key, L.get("satuan", "")), fontsize=6.5, color="#4A5B66", labelpad=1)
    fig.savefig(MAPS / f"legend_{key}.png", transparent=True); plt.close(fig)
    L["legend"] = f"data/maps/legend_{key}.png?v={VERSI}"
simpan("peta_layer.json", layers)

# statistik per lapisan untuk penjelasan dinamis di halaman Peta
PK = C.PHI_KELAS
pst = {"phi": [], "sss": [], "net": []}
for m in range(1, 13):
    st = wil_stats(pc.sel(month=m).where(phi.h <= 100))
    st["pct_kelas"] = [pct(st, lambda d: d < PK[0]), pct(st, lambda d: (d >= PK[0]) & (d < PK[1])),
                       pct(st, lambda d: (d >= PK[1]) & (d < PK[2])), pct(st, lambda d: d >= PK[2])]
    pst["phi"].append(bersihkan(st))
    st = wil_stats(sss.sel(month=m)); pst["sss"].append(bersihkan(st))
    st = wil_stats(bud.net_prediksi.sel(month=m), skala=1e6); st["pct_positif"] = pct(st, lambda d: d > 0); pst["net"].append(bersihkan(st))
st = wil_stats(hu3.log_hu3, "lat", "lon"); st["pct_teraduk"] = pct(st, lambda d: d < C.LOG_HU3_KRITIS); pst["hu3"] = bersihkan(st)
st = wil_stats(hu3.U_eff, "lat", "lon"); st["pct_kuat"] = pct(st, lambda d: d > 0.3); pst["ueff"] = bersihkan(st)
st = wil_stats(cot.formzahl, "lat", "lon")
st["pct_tipe"] = [pct(st, lambda d: d <= 0.25), pct(st, lambda d: (d > 0.25) & (d <= 1.5)), pct(st, lambda d: (d > 1.5) & (d <= 3)), pct(st, lambda d: d > 3)]
pst["formzahl"] = bersihkan(st)
for k in ("m2", "k1"):
    pst[f"{k}_amp"] = bersihkan(wil_stats(cot[f"{k}_amp"], "lat", "lon"))
simpan("peta_stats.json", pst)

# peta komposit skenario ENSO (p7_skenario_enso.py): anomali phi per fase, musim, dan jeda
sp = xr.open_dataset(DER / "skenario_enso_peta.nc")
skp = {"vmin": -20, "vmax": 20, "peta": {}, "n_bulan": {}}
for k in sp.jeda.values:
    for f in sp.fase.values:
        for m in sp.musim.values:
            key = f"{int(k)}_{'elnino' if f.startswith('El') else 'lanina'}_{m}"
            skp["peta"][key] = peta_png(sp.phi_anom.sel(jeda=k, fase=f, musim=m).where(phi.h <= 100), f"enso_{key}", -20, 20, "anom")
            skp["n_bulan"][key] = int(sp.n_bulan.sel(jeda=k, fase=f, musim=m))
            fld = sp.phi_anom.sel(jeda=k, fase=f, musim=m).where(phi.h <= 100)
            st = wil_stats(fld); st["pct_positif"] = pct(st, lambda d: d > 0); st["pct_kuat"] = pct(st, lambda d: abs(d) > 5)
            skp.setdefault("stat", {})[key] = bersihkan(st)
            g = potong(fld, "latitude", "longitude")
            skp.setdefault("grid", {"lat": bersih(g.latitude.values), "lon": bersih(g.longitude.values), "nilai": {}})
            skp["grid"]["nilai"][key] = [[None if not np.isfinite(x) else round(float(x), 1) for x in row] for row in g.values]
fig, ax = plt.subplots(figsize=(3.6, 0.62), dpi=160)
fig.subplots_adjust(left=0.04, right=0.96, bottom=0.55, top=0.96)
cb = matplotlib.colorbar.ColorbarBase(ax, cmap=CMAPS["anom"], orientation="horizontal", norm=mcolors.Normalize(-20, 20))
cb.outline.set_visible(False); cb.ax.tick_params(labelsize=6.5, colors="#4A5B66", length=2)
cb.set_label("anomali φ (J/m³)", fontsize=6.5, color="#4A5B66", labelpad=1)
fig.savefig(MAPS / "legend_enso.png", transparent=True); plt.close(fig)
skp["legend"] = f"data/maps/legend_enso.png?v={VERSI}"
simpan("skenario_peta.json", skp)

# garis front & cotidal
gj = {"front_hu3": kontur_geojson(hu3.log_hu3, C.LOG_HU3_KRITIS)}
for k in ("m2", "k1"):
    ph = np.deg2rad(cot[f"{k}_pha"])
    feats = []
    for L in range(0, 360, 30):
        s = np.sin(ph - np.deg2rad(L)); c = np.cos(ph - np.deg2rad(L))
        cc = c.values
        def ok(x, y, cc=cc):
            i = int(np.argmin(abs(cot.lat.values - y))); j = int(np.argmin(abs(cot.lon.values - x)))
            return np.isfinite(cc[i, j]) and cc[i, j] > 0
        g = kontur_geojson(s, 0.0, mask=ok)
        for f in g["features"]:
            f["properties"]["fase"] = L
        feats += g["features"]
    gj[f"cotidal_{k}"] = {"type": "FeatureCollection", "features": feats}
amf = pd.read_csv(DER / "cotidal_amfidromik.csv")
gj["amfidromik"] = {"type": "FeatureCollection", "features": [
    {"type": "Feature", "properties": {"nama": f"Amplitudo minimum {r.konstituen}", "amp_m": r.amp_min_m},
     "geometry": {"type": "Point", "coordinates": [r.lon, r.lat]}} for r in amf.itertuples()]}
simpan("garis.json", gj)

# ---------------------------------------------------------------- stasiun
summ = pd.read_csv(DER / "tidegauge_summary.csv")
harm = pd.read_csv(DER / "tidegauge_harmonics.csv")
val = pd.read_csv(DER / "cotidal_validasi.csv")
hourly = pd.read_csv(DER / "tidegauge_hourly_2024.csv", index_col=0, parse_dates=True)
stas = []
LP = {}
for r in summ.itertuples():
    y = hourly[r.stasiun]
    t = y.dropna()
    coef = utide.solve(t.index, t.values, lat=r.lat, method="ols", verbose=False, trend=False)
    pred = pd.Series(utide.reconstruct(y.index, coef, verbose=False).h, index=y.index)
    resid = y - pred
    yi = y.interpolate(limit=6).dropna()
    f, p = signal.welch(yi.values, fs=24.0, nperseg=24 * 60)
    lp = resid.rolling(25, center=True, min_periods=20).mean()
    LP[r.stasiun] = (lp, r.lat, r.lon)
    stas.append(dict(nama=r.stasiun, kode=r.kode, lat=r.lat, lon=r.lon, sensor=r.sensor,
                     jam_valid_pct=r.jam_valid_pct, formzahl=r.formzahl, tipe=r.tipe_pasut,
                     waktu=[s.strftime("%Y-%m-%dT%H") for s in y.index],
                     obs=bersih(y.values), pred=bersih(pred.values), resid=bersih(resid.values),
                     resid_lowpass=bersih(lp.values),
                     spektrum={"cpd": bersih(f[1:]), "psd": bersih(p[1:])},
                     harmonik=harm[harm.stasiun == r.stasiun][["konstituen", "amplitudo_m", "fase_deg_utc", "amp_ci95", "fase_ci95"]].round(4).to_dict("records"),
                     validasi=val[val.stasiun == r.stasiun].round(3).to_dict("records")))
simpan("stasiun.json", stas)

# ---------------------------------------------------------------- lag-korelasi residu antarstasiun (panel 3)
# Residu terfilter 25 jam dikurangi rerata bergerak 20 hari -> pita ~1-20 hari (cuaca/angin, gelombang terjebak pantai).
# Hanya 1 Jan - 15 Nov 2024 karena loncatan datum Jakarta setelah 18 Nov 2024 belum dikoreksi.
# Lag positif: stasiun kedua tertinggal dari stasiun pertama.
LAGS = np.arange(-96, 97)
lk_rows, lk_json = [], []
nm = list(LP)
for a_ in range(len(nm)):
    for b_ in range(a_ + 1, len(nm)):
        A, la1, lo1 = LP[nm[a_]]; B, la2, lo2 = LP[nm[b_]]
        A = (A - A.rolling(480, center=True, min_periods=240).mean())[:"2024-11-15"]
        B = (B - B.rolling(480, center=True, min_periods=240).mean())[:"2024-11-15"]
        rr = [float(A.corr(B.shift(-k))) for k in LAGS]
        i = int(np.nanargmax(rr)); dkm = float(np.hypot(la2 - la1, (lo2 - lo1) * np.cos(np.deg2rad((la1 + la2) / 2))) * 111.0)
        lk_rows.append(dict(stasiun_1=nm[a_], stasiun_2=nm[b_], lag_terbaik_jam=int(LAGS[i]), r_maks=round(rr[i], 3),
                            r_lag0=round(rr[len(LAGS) // 2], 3), jarak_km=round(dkm), n_jam=int((A.notna() & B.notna()).sum())))
        lk_json.append(dict(pasangan=f"{nm[a_]} – {nm[b_]}", lag=LAGS.tolist(), r=bersih(rr), lag_terbaik=int(LAGS[i]),
                            r_maks=round(rr[i], 3), jarak_km=round(dkm)))
pd.DataFrame(lk_rows).to_csv(DER / "lagkorelasi_residu.csv", index=False)
simpan("lagkorelasi.json", lk_json)
print(pd.DataFrame(lk_rows).to_string())

# ---------------------------------------------------------------- stasiun SRGI sisi Kalimantan (p1c_srgi_validasi.py)
sv = pd.read_csv(DER / "srgi_validasi.csv")
sh = pd.read_csv(DER / "srgi_hourly.csv")
simpan("srgi.json", [dict(nama=r.stasiun, kode=r.kode, lat=r.lat, lon=r.lon, sensor=r.sensor,
    jam_valid=int(r.jam_valid), jarak_km=round(r.jarak_km, 1), rmse_cm=round(r.rmse_cm, 1), korelasi=round(r.korelasi, 3),
    rasio_std=round(r.rasio_std_tpxo_obs, 3), rmse4_cm=round(r.rmse_4komponen_cm, 1), std_obs_cm=round(r.std_obs_cm, 1),
    formzahl=round(r.formzahl_tpxo, 2), telat_menit=int(r.tpxo_terlambat_menit),
    tunggang_obs=round(r.tunggang_obs_m, 2), tunggang_tpxo=round(r.tunggang_tpxo_m, 2),
    waktu=sh[sh.kode == r.kode].waktu_utc.str.slice(0, 16).tolist(),
    obs=bersih(sh[sh.kode == r.kode].obs_m.round(3).tolist()), tpxo=bersih(sh[sh.kode == r.kode].tpxo_m.round(3).tolist()))
    for r in sv.itertuples()])

# ---------------------------------------------------------------- deret waktu & klimatologi
phi_dom = pd.read_csv(DER / "phi_monthly_domain.csv")
phi_cl = pd.read_csv(DER / "phi_climatology_domain.csv")
budd = pd.read_csv(DER / "budget_climatology_domain.csv")
kar_m = pd.read_csv(DER / "karimata_transport_monthly.csv")
kar_s = pd.read_csv(DER / "karimata_transport_series.csv")
wil = pd.read_csv(DER / "sss_phiS_wilayah.csv")
ekm = pd.read_csv(DER / "ekman_mukalaut_monthly.csv")
hr = pd.read_csv(DER / "hu3_ringkasan.csv").iloc[0]
sf = pd.read_csv(DER / "hu3_sst_front.csv")

# phi per kelas kedalaman & wilayah
m_dom = ((phi.longitude >= K["lon_min"]) & (phi.longitude <= K["lon_max"]) &
         (phi.latitude >= K["lat_min"]) & (phi.latitude <= K["lat_max"]) & (phi.h <= 100))
kelas = {"< 20 m": (0, 20), "20–40 m": (20, 40), "40–60 m": (40, 60), "60–100 m": (60, 100)}
per_h = {k: bersih([float(pc.sel(month=m).where(m_dom & (phi.h > a) & (phi.h <= b)).mean()) for m in range(1, 13)])
         for k, (a, b) in kelas.items()}
per_w = {k: bersih([float(pc.sel(month=m).where(m_dom & (phi.longitude >= a) & (phi.longitude <= b)).mean()) for m in range(1, 13)])
         for k, (a, b) in {"barat (106–109° BT)": (106, 109), "tengah (109–112° BT)": (109, 112), "timur (112–115° BT)": (112, 115)}.items()}

seri = {
    "bulan": BULAN,
    "phi_series": {"bulan": phi_dom.bulan.tolist(), "phi": bersih(phi_dom.phi), "phi_T": bersih(phi_dom.phi_T),
                   "phi_S": bersih(phi_dom.phi_S), "frac_berlapis": bersih(phi_dom.frac_berlapis_gt10 * 100)},
    "phi_clim": {"phi": bersih(phi_cl.phi_mean), "phi_T": bersih(phi_cl.phi_T_mean), "phi_S": bersih(phi_cl.phi_S_mean),
                 "phi_p90": bersih(phi_cl.phi_p90)},
    "phi_kedalaman": per_h, "phi_wilayah": per_w,
    "budget": {w: {c: bersih(g[c]) for c in ["pemanasan", "angin", "pasut", "pasut_U0p1", "net_prediksi",
                                               "dphidt_glorys", "dphi_per_bulan_prediksi", "dphi_per_bulan_glorys", "Q", "W", "h", "U_eff"]}
               for w, g in budd.groupby("wilayah")},
    "karimata": {"bulanan": {c: bersih(kar_m[kar_m.bulan != "rata2"][c]) for c in kar_m.columns if c != "bulan"},
                 "rata2": {c: round(float(kar_m[kar_m.bulan == "rata2"][c].iloc[0]), 3) for c in kar_m.columns if c != "bulan"},
                 "series": {"bulan": kar_s.bulan.tolist(), "Qv": bersih(kar_s.Qv_karimata_Sv)}},
    "wilayah_sss_phiS": {w: {"sss": bersih(g.sss), "phi_S": bersih(g.phi_S), "phi_T": bersih(g.phi_T)} for w, g in wil.groupby("wilayah")},
    "ekman": {c: bersih(ekm[c]) for c in ekm.columns if c != "bulan"},
    "sst_front": {c: bersih(sf[c]) for c in sf.columns if c != "bulan"},
}
simpan("seri.json", seri)

# ---------------------------------------------------------------- data per titik (klik lokasi di peta)
hz = bud.h  # GEBCO di grid GLORYS
ue = bud.U_eff
fz = cot.formzahl.coarsen(lat=2, lon=2, boundary="trim").mean().rename(lat="latitude", lon="longitude").interp(
    latitude=phi.latitude, longitude=phi.longitude)
phiS_c = phi.phi_S.groupby("time.month").mean()
laut = pc.isel(month=0).notnull() & hz.notnull()
titik = {"lat": bersih(phi.latitude.values), "lon": bersih(phi.longitude.values),
         "laut": [[int(v) for v in row] for row in laut.values],
         "h": [bersih(r) for r in hz.where(laut).values],
         "ueff": [bersih(r) for r in ue.where(laut).values],
         "formzahl": [bersih(r) for r in fz.where(laut).values],
         "phi": [[bersih(pc.sel(month=m).where(laut).values[i]) for m in range(1, 13)] for i in range(phi.latitude.size)],
         "phiS": [[bersih(phiS_c.sel(month=m).where(laut).values[i]) for m in range(1, 13)] for i in range(phi.latitude.size)],
         "sss": [[bersih(sss.sel(month=m).where(laut).values[i]) for m in range(1, 13)] for i in range(phi.latitude.size)],
         "Qmap": [[bersih(bud.Q.sel(month=m).where(laut).values[i]) for m in range(1, 13)] for i in range(phi.latitude.size)],
         "Wmap": [[bersih(bud.W.sel(month=m).where(laut).values[i]) for m in range(1, 13)] for i in range(phi.latitude.size)]}
simpan("titik.json", titik)

# ---------------------------------------------------------------- ringkasan angka kunci (dipakai teks panel)
d = budd[budd.wilayah == "domain"].set_index("month")
clim = phi_cl.set_index("bulan")
puncak = clim.phi_mean.sort_values(ascending=False)
ringkas = {
    "phi_maks_bulan": BULAN[int(puncak.index[0]) - 1], "phi_maks": round(float(puncak.iloc[0]), 1),
    "phi_maks2_bulan": BULAN[int(clim.loc[9:12].phi_mean.idxmax()) - 1], "phi_maks2": round(float(clim.loc[9:12].phi_mean.max()), 1),
    "phi_min_bulan": BULAN[int(clim.phi_mean.idxmin()) - 1], "phi_min": round(float(clim.phi_mean.min()), 1),
    "phi_dalam_apr": per_h["60–100 m"][3], "phi_dangkal_apr": per_h["< 20 m"][3],
    "phi_dalam_agu": per_h["60–100 m"][7], "phi_dangkal_agu": per_h["< 20 m"][7],
    "phi_timur_apr": per_w["timur (112–115° BT)"][3], "phi_barat_apr": per_w["barat (106–109° BT)"][3],
    "frac_berlapis_maks": round(float(phi_dom.assign(m=phi_dom.bulan.str[5:].astype(int)).groupby("m").frac_berlapis_gt10.mean().max() * 100)),
    "frac_berlapis_min": round(float(phi_dom.assign(m=phi_dom.bulan.str[5:].astype(int)).groupby("m").frac_berlapis_gt10.mean().min() * 100)),
    "bulan_panas_menang": [BULAN[m - 1] for m in d.index if d.loc[m, "pemanasan"] > d.loc[m, "angin"] + d.loc[m, "pasut"]],
    "pasut_rata": round(float(d.pasut.mean()), 1), "angin_min": round(float(d.angin.min()), 1),
    "angin_maks": round(float(d.angin.max()), 1),
    "rasio_pasut_angin_peralihan": round(float((d.pasut / d.angin).max()) * 100),
    "ueff_median": round(float(hr.U_eff_median), 2), "persen_teraduk_pasut": round(float(hr.persen_teraduk_pasut)),
    "persen_teraduk_25": round(float(hr.persen_teraduk_pasut_batas_2p5)), "persen_teraduk_30": round(float(hr.persen_teraduk_pasut_batas_3p0)),
    "karimata_Qv": round(float(kar_m[kar_m.bulan == "rata2"].Qv_karimata_Sv.iloc[0]), 2),
    "amf_m2_lat": float(amf[amf.konstituen == "M2"].lat.iloc[0]), "amf_m2_lon": float(amf[amf.konstituen == "M2"].lon.iloc[0]),
    "dphi_glorys_maks": round(float(d.dphi_per_bulan_glorys.max()), 1),
    "dphi_pred_maks": round(float(d.dphi_per_bulan_prediksi.max()), 1),
}
F = cot.formzahl.sel(lat=slice(K["lat_min"], K["lat_max"]), lon=slice(K["lon_min"], K["lon_max"]))
ringkas["persen_diurnal"] = round(100 * float((F > 1.5).sum() / F.notnull().sum()))
# ---------------------------------------------------------------- skenario tambahan H8: ENSO (p7_skenario_enso.py)
eb = pd.read_csv(DER / "skenario_enso_bulanan.csv", parse_dates=["waktu"])
ek = pd.read_csv(DER / "skenario_enso_komposit.csv")
simpan("skenario.json", dict(
    waktu=eb.waktu.dt.strftime("%Y-%m").tolist(), oni=bersih(eb.oni), fase=eb.fase.tolist(),
    phi_dalam=bersih(eb.phi_dalam), phi_dalam_anom=bersih(eb.phi_dalam_anom), phi_anom=bersih(eb.phi_anom),
    Q_anom=bersih(eb.Q_anom), W_anom=bersih(eb.W_anom),
    phi_dalam_rata=round(float(eb.phi_dalam.mean()), 1),
    phi_dalam_rentang_musiman=round(float(eb.groupby(eb.waktu.dt.month).phi_dalam.mean().agg(lambda x: x.max() - x.min())), 1),
    komposit=ek.to_dict("records"), lag=pd.read_csv(DER / "skenario_enso_lag.csv").to_dict("records")))

# persentase luas berlapis dan rata-rata wilayah: satu cara hitung, sama dengan peta (peta_stats.json:
# bobot luas cos lintang, domain kasus, perairan <= 100 m)
lap10 = [100 - x["pct_kelas"][0] for x in pst["phi"]]
lap30 = [x["pct_kelas"][2] + x["pct_kelas"][3] for x in pst["phi"]]
imx, imn = int(np.argmax(lap10)), int(np.argmin(lap10))
ringkas.update(frac_berlapis_maks=round(lap10[imx]), frac_berlapis_min=round(lap10[imn]), frac_kuat_maks=round(lap30[imx]),
               frac_kuat_min=round(lap30[imn]), frac_bulan_maks=BULAN[imx], frac_bulan_min=BULAN[imn],
               phi_timur_apr=round(pst["phi"][3]["timur"], 1), phi_barat_apr=round(pst["phi"][3]["barat"], 1))

# latar belakang Beranda: kedalaman dan luas wilayah kajian (GEBCO di grid GLORYS, dibobot cos lintang)
hk = potong(hz, "latitude", "longitude")
wk = (np.cos(np.deg2rad(hk.latitude)) * xr.ones_like(hk)).where(hk.notnull())
ringkas["h_rata_m"] = round(float((hk * wk).sum() / wk.sum()))
ringkas["persen_lt40"] = round(100 * float(wk.where(hk < 40).sum() / wk.sum()))
ringkas["luas_ribu_km2"] = int(round(float(wk.sum()) * (111.32 / 12) ** 2 / 1000, -1))
simpan("ringkasan.json", ringkas)
print("selesai:", sorted(p.name for p in OUT.iterdir()))
print(json.dumps(ringkas, ensure_ascii=False, indent=1))
