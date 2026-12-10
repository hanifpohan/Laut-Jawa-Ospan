"""
Gambar 1-3 ringkasan teknis (report/ringkasan_teknis_kelompok18.pdf).

Gambar 1  fig1_cotidal.png    amplitudo dan garis cotidal M2, K1 (TPXO10-atlas-v2)
Gambar 2  fig2_hu3_phi.png    log10(h/U^3) dengan kontur 2,7 dan phi rata-rata April
Gambar 3  fig3_phi_budget.png klimatologi phi bulanan dan suku budget phi

Masukan (data_derived/, hasil p1-p4):
  cotidal_tpxo.nc, cotidal_amfidromik.csv, hu3_tpxo.nc, phi_monthly.nc,
  phi_climatology_domain.csv, budget_climatology_domain.csv
Keluaran: figures/fig1_cotidal.png, fig2_hu3_phi.png, fig3_phi_budget.png

Catatan
 - Garis cotidal tiap 30 derajat digambar dari sin(fase - L) = 0 dengan cos(fase - L) > 0,
   agar loncatan 360 -> 0 derajat tidak ikut tergambar.
 - Suku budget di berkas dalam 1e-6 W/m3; dikali DETIK_PER_BULAN/1e6 = 2,63 menjadi J/m3 per bulan.
 - Persentase "K1 > M2 di 95% wilayah kajian" (judul Gambar 1b) dihitung di sini dan dicetak.
"""
from pathlib import Path
import numpy as np
import pandas as pd
import xarray as xr
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import TwoSlopeNorm, ListedColormap

AKAR = Path(__file__).resolve().parents[1]
D = AKAR / "data_derived"
OUT = AKAR / "figures"
OUT.mkdir(exist_ok=True)

DETIK_PER_BULAN = 2.63e6          # 30,44 hari
S = DETIK_PER_BULAN / 1e6         # 1e-6 W/m3 -> J/m3 per bulan
BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
DARAT = "#D9D6CF"

plt.rcParams.update({
    "font.size": 9, "axes.titlesize": 9, "axes.labelsize": 9, "xtick.labelsize": 7, "ytick.labelsize": 7,
    "legend.fontsize": 7, "legend.frameon": False, "axes.spines.top": False, "axes.spines.right": False,
    "axes.titlelocation": "left", "savefig.dpi": 400, "savefig.bbox": "tight",
})

c = xr.open_dataset(D / "cotidal_tpxo.nc")
hh = xr.open_dataset(D / "hu3_tpxo.nc")
p = xr.open_dataset(D / "phi_monthly.nc")
amf = pd.read_csv(D / "cotidal_amfidromik.csv").set_index("konstituen")
cl = pd.read_csv(D / "phi_climatology_domain.csv")
b = pd.read_csv(D / "budget_climatology_domain.csv")
b = b[b.wilayah == "domain"].sort_values("month")


def peta(ax):
    ax.set_facecolor(DARAT)
    ax.set_xlim(105.03, 116); ax.set_ylim(-7.97, -2.0); ax.set_aspect("equal")
    ax.set_xticks([106, 108, 110, 112, 114, 116]); ax.set_xticklabels([f"{v}°BT" for v in [106, 108, 110, 112, 114, 116]])
    ax.set_yticks([-8, -6, -4, -2]); ax.set_yticklabels([f"{-v}°LS" for v in [-8, -6, -4, -2]])


def huruf(ax, h):
    ax.text(-0.2, 1.06, h, transform=ax.transAxes, fontweight="bold", fontsize=10, va="bottom")


def cotidal(ax, pha, step=30):
    ph = np.deg2rad(pha.values)
    for L in range(0, 360, step):
        s = np.sin(ph - np.deg2rad(L))
        s = np.where(np.cos(ph - np.deg2rad(L)) > 0, s, np.nan)
        ax.contour(c.lon, c.lat, s, levels=[0], colors="white", linewidths=0.6)


# Persentase K1 > M2 di wilayah kajian (106-115 BT, 3-7 LS, h <= 100 m)
sub = c.where((c.lon >= 106) & (c.lon <= 115) & (c.lat >= -7) & (c.lat <= -3) & (c.depth <= 100))
pct_k1 = float((sub.k1_amp > sub.m2_amp).sum() / sub.m2_amp.notnull().sum() * 100)
print(f"K1 > M2 di {pct_k1:.0f}% sel wilayah kajian")

# Gambar 1
fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.45), constrained_layout=True)
judul = ["M2 kecil; amfidromik di barat", f"K1 > M2 di {pct_k1:.0f}% wilayah kajian"]
for ax, k, ttl, h in zip(axs, ["m2", "k1"], judul, "ab"):
    peta(ax)
    m = ax.pcolormesh(c.lon, c.lat, c[f"{k}_amp"], cmap="viridis", vmin=0, vmax=0.7, shading="auto")
    cotidal(ax, c[f"{k}_pha"]); ax.set_title(ttl); huruf(ax, h)
r = amf.loc["M2"]
axs[0].plot(r.lon, r.lat, "o", mfc="none", mec="#D9960B", mew=1.4, ms=7)
axs[0].annotate("amfidromik", (r.lon, r.lat), xytext=(107.4, -5.3), fontsize=8, color="white", va="center",
                arrowprops=dict(arrowstyle="-", lw=0.6, color="white"))
fig.colorbar(m, ax=axs, shrink=0.85, label="Amplitudo (m)")
fig.savefig(OUT / "fig1_cotidal.png"); plt.close(fig)

# Gambar 2
fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.45), constrained_layout=True)
ax = axs[0]; peta(ax)
m1 = ax.pcolormesh(hh.lon, hh.lat, hh.log_hu3, cmap="RdBu_r", norm=TwoSlopeNorm(2.7, 1.7, 4.7), shading="auto")
ax.contour(hh.lon, hh.lat, hh.log_hu3, levels=[2.7], colors="black", linewidths=0.9)
ax.set_title("Teraduk pasut hanya di selat"); huruf(ax, "a")
fig.colorbar(m1, ax=ax, shrink=0.85, label="log$_{10}$(h/U³)", ticks=[1.7, 2.2, 2.7, 3.7, 4.7], extend="both")
ax = axs[1]; peta(ax)
pa = p.phi.sel(time=p.time.dt.month == 4).mean("time")
dalam = p.h > 100
m2 = ax.pcolormesh(p.longitude, p.latitude, pa.where(~dalam), cmap="cividis", vmin=0, vmax=80, shading="auto")
ax.pcolormesh(p.longitude, p.latitude, xr.where(dalam, 1.0, np.nan), cmap=ListedColormap(["#8C8C8C"]), shading="auto")
ax.set_title("April: terkuat di timur"); huruf(ax, "b")
fig.colorbar(m2, ax=ax, shrink=0.85, label="φ (J/m³)", extend="max")
fig.savefig(OUT / "fig2_hu3_phi.png"); plt.close(fig)

# Gambar 3
x = np.arange(12)
fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.35), constrained_layout=True)
ax = axs[0]
for col, lab, warna, lw in [("phi_mean", "φ total", "#062A63", 1.8), ("phi_S_mean", "bagian salinitas", "#3C8DDA", 1.2),
                            ("phi_T_mean", "bagian suhu", "#D9960B", 1.2)]:
    ax.plot(x, cl[col], "-o", color=warna, lw=lw, ms=3, label=lab)
ax.legend(loc="upper left", ncol=3, handlelength=1.3, columnspacing=0.8)
ax.set_xticks(x); ax.set_xticklabels(BLN, rotation=90); ax.set_ylabel("φ (J/m³)"); ax.set_ylim(0, 36)
ax.set_title("Berlapis di peralihan, tak pernah nol"); huruf(ax, "a")
ax = axs[1]; w = 0.27
ax.bar(x - w, b.pemanasan * S, w, color="#D9960B", label="pemanasan")
ax.bar(x, -b.angin * S, w, color="#0A4AA6", label="angin")
ax.bar(x + w, -b.pasut * S, w, color="#8FA3BF", label="pasut")
ax.plot(x, b.dphi_per_bulan_prediksi, "--", color="#555555", lw=1.1, label="bersih, budget 1-D")
ax.plot(x, b.dphi_per_bulan_glorys, "-o", color="black", lw=1.3, ms=3, label="dφ/dt GLORYS")
ax.axhline(0, color="black", lw=0.5)
ax.set_xticks(x); ax.set_xticklabels(BLN, rotation=90); ax.set_ylabel("J/m³ per bulan")
ax.set_title("Angin dominan; GLORYS jauh lebih lambat"); huruf(ax, "b")
ax.set_ylim(-320, 95); ax.legend(loc="lower center", ncol=3, handlelength=1.3, columnspacing=0.8)
fig.savefig(OUT / "fig3_phi_budget.png"); plt.close(fig)

print("Tersimpan:", ", ".join(sorted(f.name for f in OUT.glob("fig*.png"))))
