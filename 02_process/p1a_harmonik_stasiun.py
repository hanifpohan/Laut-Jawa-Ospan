"""
Persiapan hitungan B3-1 (cotidal): kendali mutu + analisis harmonik stasiun pasut 2024.

Sumber: IOC Sea Level Station Monitoring Facility (VLIZ), stasiun BIG/GFZ, data 1 menit.
Langkah:
 1. Gabung potongan 30 hari, buang duplikat, batasi ke tahun 2024 (UTC).
 2. Pilih sensor (prs / rad / pr2) per stasiun: yang paling sedikit lonjakan (spike)
    dan paling halus (simpangan baku beda menit-ke-menit terkecil).
 3. Buang spike: |x - median bergerak 61 menit| > 5 MAD; rata-rata per jam
    (jam valid bila >= 45 menit data).
 4. Analisis harmonik (utide, metode OLS, konstituen otomatis) -> amplitudo & fase
    (UTC, Greenwich) M2, S2, K1, O1, N2, K2, P1, Q1 + Formzahl F = (K1+O1)/(M2+S2).

Keluaran (data_derived/):
  tidegauge_hourly_2024.csv     muka laut per jam (m, relatif rata-rata) per stasiun
  tidegauge_harmonics.csv       amplitudo (m), fase (derajat), CI 95%, per konstituen
  tidegauge_summary.csv         sensor terpilih, % data valid, Formzahl, tipe pasut
"""
import io
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
import pandas as pd
import utide
from config import RAW, DERIVED

STASIUN = {  # koordinat dari halaman stasiun IOC
    "koli": ("Jakarta (Kolinamil)", -6.10667, 106.89083),
    "sema": ("Semarang", -6.9479, 110.42012),
    "sura": ("Surabaya", -7.19996944, 112.74058611),
}
KONST = ["M2", "S2", "N2", "K2", "K1", "O1", "P1", "Q1"]
# Sensor dipaksa setelah pemeriksaan manual (lihat DATA.md):
#  Semarang: 'prs' melayang naik ~0,9 m Agustus-November 2024 lalu kembali di Desember,
#  'pr2' melayang turun terus (~3,6 m setahun); 'rad' stabil (median bulanan 4,47-4,74 m)
#  dan berkorelasi 0,998 dengan 'prs' pada Januari -> dipakai 'rad' setelah buang spike.
SENSOR_PAKSA = {"sema": "rad"}

def baca(code):
    f = next((RAW / "tide_gauge/ioc").glob(f"{code}_*_raw.txt"))
    rows = [l for l in open(f, encoding="utf-8") if l[:2] == "20"]
    df = pd.read_csv(io.StringIO("".join(rows)), sep="\t", header=None,
                     names=["t", "bat", "pr2", "prs", "rad", "x"], usecols=range(6))
    df["t"] = pd.to_datetime(df.t)
    df = df.drop_duplicates("t").set_index("t").sort_index()
    return df.loc["2024-01-01":"2024-12-31 23:59"]

def bersihkan(x):
    med = x.rolling("61min", center=True, min_periods=20).median()
    mad = (x - med).abs().rolling("1D", center=True, min_periods=200).median()
    return x.where((x - med).abs() <= 5 * 1.4826 * mad.clip(lower=0.005))

hourly, harm, summ = {}, [], []
for code, (nama, lat, lon) in STASIUN.items():
    df = baca(code)
    skor = {}
    for s in ["prs", "rad", "pr2"]:
        x = df[s]
        if x.notna().mean() < 0.8:
            continue
        xc = bersihkan(x)
        frac_spike = 1 - xc.notna().sum() / x.notna().sum()
        skor[s] = (frac_spike, xc.diff().std())
    sensor = SENSOR_PAKSA.get(code) or min(skor, key=lambda s: (round(skor[s][0], 3), skor[s][1]))
    xc = bersihkan(df[sensor])
    n = xc.resample("1h").count()
    h = xc.resample("1h").mean().where(n >= 45)
    h = h - h.mean()
    hourly[nama] = h
    t = h.dropna()
    coef = utide.solve(t.index, t.values, lat=lat, method="ols", conf_int="linear",
                       verbose=False, trend=False)
    A = dict(zip(coef.name, coef.A)); P = dict(zip(coef.name, coef.g))
    Aci = dict(zip(coef.name, coef.A_ci)); Pci = dict(zip(coef.name, coef.g_ci))
    for k in KONST:
        harm.append(dict(stasiun=nama, kode=code, lat=lat, lon=lon, konstituen=k,
                         amplitudo_m=A[k], fase_deg_utc=P[k], amp_ci95=Aci[k], fase_ci95=Pci[k]))
    F = (A["K1"] + A["O1"]) / (A["M2"] + A["S2"])
    tipe = ("semidiurnal" if F <= 0.25 else "campuran dominan semidiurnal" if F <= 1.5
            else "campuran dominan diurnal" if F <= 3 else "diurnal")
    summ.append(dict(stasiun=nama, kode=code, lat=lat, lon=lon, sensor=sensor,
                     jam_valid_pct=round(100 * h.notna().mean(), 1),
                     spike_dibuang_pct=round(100 * skor[sensor][0], 2),
                     formzahl=round(F, 2), tipe_pasut=tipe,
                     tunggang_maks_m=round(t.max() - t.min(), 2)))

pd.DataFrame(hourly).round(4).to_csv(DERIVED / "tidegauge_hourly_2024.csv", index_label="waktu_utc")
pd.DataFrame(harm).round(4).to_csv(DERIVED / "tidegauge_harmonics.csv", index=False)
s = pd.DataFrame(summ); s.to_csv(DERIVED / "tidegauge_summary.csv", index=False)
print(s.to_string(index=False))
print(pd.DataFrame(harm).pivot(index="konstituen", columns="stasiun", values="amplitudo_m").round(3))
