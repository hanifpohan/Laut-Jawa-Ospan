"""
Validasi TPXO10-atlas-v2 di sisi Kalimantan dengan data pasut SRGI BIG (D1 tambahan).

Data: unduhan web SRGI (https://srgi.big.go.id/tides), interval 1 menit, 7-9 Des 2026,
      disimpan di data_raw/tide_gauge/srgi/<kode>.txt. Hanya ~2,3 hari, jadi TIDAK dianalisis
      harmonik; yang dibandingkan adalah deret waktu langsung (validasi domain waktu).

Langkah:
 1. Baca file, pilih sensor (lihat SENSOR), buang spike > 5 MAD dari median bergerak 61 menit,
    rata-rata per jam (minimal 30 menit valid).
 2. Prediksi TPXO di titik laut terdekat: M2, S2, K1, O1 dari tpxo10_lautjawa.nc.
    Komponen minor disimpulkan dengan rasio setimbang (fase sama dengan komponen induknya):
    P1 = 0,331 K1, K2 = 0,272 S2, N2 = 0,194 M2, Q1 = 0,194 O1 (versi tanpa inferensi juga dilaporkan).
    Koreksi nodal dan argumen astronomis dari utide.reconstruct.
 3. Zona waktu file tidak tercantum. Pergeseran 0-9 jam diuji: 4 dari 5 stasiun paling cocok di 0 jam dan
    web SRGI menampilkan waktu UTC, jadi semua file dianggap UTC (ZONA_JAM = 0). Hasil uji tetap disimpan
    (lag_rmse_terkecil_jam) sebagai diagnosis; Cirebon memilih 1 jam karena pasutnya kecil dan TPXO terlambat.
 4. Rata-rata deret dibuang (datum alat dan model berbeda), lalu RMSE, korelasi, rasio simpangan baku,
    tunggang (maks - min), dan beda waktu (pergeseran 5 menit yang memberi RMSE terkecil).

Keluaran: data_derived/srgi_hourly.csv, data_derived/srgi_validasi.csv
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import xarray as xr
import utide
from config import RAW, DERIVED

STASIUN = {  # koordinat dari tab Metadata SRGI
    "crbn": ("Cirebon", -6.73386, 108.5846),
    "kljl": ("Kuala Jelai", -2.977531, 110.741196),
    "tsgt": ("Teluk Segintung", -3.345643, 112.374336),
    "plhr": ("Pelaihari", -4.01197, 115.0093),
    "mbtn": ("Marabatuan", -4.36261, 115.8108),
}
SENSOR = {"crbn": ["RAD"], "kljl": ["PRS"], "tsgt": ["RAD2"], "plhr": ["RAD1", "RAD2"], "mbtn": ["RAD1", "RAD2"]}
# RAD1 Teluk Segintung konstan 6,05 m (macet); PRS Pelaihari kosong; PRS1 Cirebon rusak (99975).
ZONA_JAM = 0
INFER = {"P1": ("K1", 0.331), "K2": ("S2", 0.272), "N2": ("M2", 0.194), "Q1": ("O1", 0.194)}


def baca(kode):
    f = RAW / "tide_gauge" / "srgi" / f"{kode}.txt"
    baris = f.read_text().splitlines()
    i = next(n for n, b in enumerate(baris) if b.startswith("timestamp"))
    kol = baris[i].rstrip("\t").split("\t")
    rec = [b.rstrip("\n").split("\t")[:len(kol)] for b in baris[i + 1:] if b[:2] == "20"]
    d = pd.DataFrame(rec, columns=kol).set_index("timestamp")
    d.index = pd.to_datetime(d.index)
    d = d.apply(pd.to_numeric, errors="coerce")
    y = d[SENSOR[kode]].mean(axis=1)
    y = y.resample("1min").mean()
    med = y.rolling(61, center=True, min_periods=20).median()
    mad = (y - med).abs().rolling(61, center=True, min_periods=20).median()
    y = y.where((y - med).abs() <= 5 * 1.4826 * mad.clip(lower=0.005))
    h = y.resample("1h").agg(["mean", "count"])
    return h["mean"].where(h["count"] >= 30), d.shape[0]


def coef_tpxo(lat, amp, pha, infer=True):
    """Bangun objek koefisien utide dari amplitudo/fase TPXO."""
    names = list(amp) + (list(INFER) if infer else [])
    tt = pd.date_range("2026-11-01", periods=24 * 60, freq="1h")
    dummy = np.random.default_rng(0).normal(size=tt.size)
    c = utide.solve(tt, dummy, lat=lat, constit=names, method="ols", nodal=True, trend=False,
                    conf_int="none", verbose=False)
    A = dict(amp); G = dict(pha)
    if infer:
        for k, (ind, r) in INFER.items():
            A[k] = r * amp[ind]; G[k] = pha[ind]
    c["A"] = np.array([A[n] for n in c["name"]]); c["g"] = np.array([G[n] for n in c["name"]])
    c["mean"] = 0.0
    return c


t = xr.open_dataset(RAW / "tide_model" / "tpxo10_lautjawa.nc")
sea = t.depth.notnull()
jam, hasil = [], []
for kode, (nama, lat, lon) in STASIUN.items():
    obs, n_menit = baca(kode)
    dist = np.hypot(t.lat - lat, (t.lon - lon) * np.cos(np.deg2rad(lat))).where(sea)
    j = np.unravel_index(np.nanargmin(dist.values), dist.shape)
    amp = {k.upper(): float(t[f"{k}_amp"].values[j]) for k in ("m2", "s2", "k1", "o1")}
    pha = {k.upper(): float(t[f"{k}_pha"].values[j]) for k in ("m2", "s2", "k1", "o1")}
    tt = obs.index
    pr = {inf: utide.reconstruct(pd.date_range(tt[0] - pd.Timedelta("10h"), tt[-1] + pd.Timedelta("10h"), freq="1h"),
                                 coef_tpxo(lat, amp, pha, inf), verbose=False) for inf in (True, False)}
    tpred = pd.date_range(tt[0] - pd.Timedelta("10h"), tt[-1] + pd.Timedelta("10h"), freq="1h")
    s = {inf: pd.Series(pr[inf]["h"], index=tpred) for inf in pr}

    def skor(lag, inf=True):
        # waktu file = UTC + lag  ->  waktu UTC = waktu file - lag
        o = obs.copy(); o.index = o.index - pd.Timedelta(hours=lag)
        p = s[inf].reindex(o.index)
        m = o.notna() & p.notna()
        a, b = o[m] - o[m].mean(), p[m] - p[m].mean()
        return dict(rmse=float(np.sqrt(((a - b) ** 2).mean())), r=float(np.corrcoef(a, b)[0, 1]),
                    rasio_std=float(b.std() / a.std()), n=int(m.sum())), a, b

    skor_lag = {lag: skor(lag)[0]["rmse"] for lag in range(0, 10)}
    lag_terbaik = min(skor_lag, key=skor_lag.get)
    lag = ZONA_JAM
    sk, a, b = skor(lag)
    sk4 = skor(lag, inf=False)[0]
    # beda waktu: geser prediksi (interpolasi 5 menit) sampai RMSE terkecil; positif = TPXO terlambat
    oi, pi = a.resample("5min").interpolate("cubic"), b.resample("5min").interpolate("cubic")
    telat = 5 * min(range(-24, 25), key=lambda k: float(((oi - pi.shift(-k)).dropna() ** 2).mean()))
    for ti, (x, y) in enumerate(zip(a, b)):
        jam.append(dict(stasiun=nama, kode=kode.upper(), waktu_utc=a.index[ti], obs_m=x, tpxo_m=y))
    hasil.append(dict(stasiun=nama, kode=kode.upper(), lat=lat, lon=lon, sensor="+".join(SENSOR[kode]),
                      awal_utc=a.index[0], akhir_utc=a.index[-1], jam_valid=sk["n"], baris_menit=n_menit,
                      titik_tpxo_lat=float(t.lat[j[0]]), titik_tpxo_lon=float(t.lon[j[1]]),
                      jarak_km=float(dist.values[j]) * 111.0, kedalaman_tpxo_m=float(t.depth.values[j]),
                      zona_waktu_file_jam=lag, lag_rmse_terkecil_jam=lag_terbaik,
                      rmse_cm=100 * sk["rmse"], korelasi=sk["r"], rasio_std_tpxo_obs=sk["rasio_std"],
                      rmse_4komponen_cm=100 * sk4["rmse"], korelasi_4komponen=sk4["r"],
                      std_obs_cm=100 * a.std(), tpxo_terlambat_menit=telat,
                      tunggang_obs_m=float(a.max() - a.min()), tunggang_tpxo_m=float(b.max() - b.min()), formzahl_tpxo=(amp["K1"] + amp["O1"]) / (amp["M2"] + amp["S2"])))
    print(nama, "RMSE per lag (cm):", {k: round(100 * v, 1) for k, v in skor_lag.items()})

pd.DataFrame(jam).round(4).to_csv(DERIVED / "srgi_hourly.csv", index=False)
v = pd.DataFrame(hasil).round(3)
v.to_csv(DERIVED / "srgi_validasi.csv", index=False)
print(v[["stasiun", "sensor", "jam_valid", "jarak_km", "lag_rmse_terkecil_jam", "rmse_cm", "korelasi",
         "rasio_std_tpxo_obs", "rmse_4komponen_cm", "std_obs_cm", "tpxo_terlambat_menit",
         "tunggang_obs_m", "tunggang_tpxo_m", "formzahl_tpxo"]].to_string())
