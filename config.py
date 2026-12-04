"""
Konfigurasi bersama Tugas Besar OSPAN - Kelompok 18 (Laut Jawa: selalu teraduk penuh?)
Semua skrip unduh dan olah membaca nilai dari sini supaya angka konsisten.
"""
from pathlib import Path

# ---------------------------------------------------------------- folder
ROOT = Path(__file__).resolve().parent
RAW = ROOT / "data_raw"          # data mentah (TIDAK di-commit ke GitHub)
DERIVED = ROOT / "data_derived"  # hasil olahan kecil (di-commit, dibaca dashboard)
FIG = ROOT / "figures"
for p in (RAW, DERIVED, FIG):
    p.mkdir(exist_ok=True)

# ---------------------------------------------------------------- domain & periode
# Domain kasus: 106-115 BT, 3-7 LS. Diunduh sedikit lebih lebar (buffer 1 derajat)
# supaya Selat Karimata, Selat Sunda dan Selat Madura ikut tercakup.
DOMAIN_KASUS = dict(lon_min=106.0, lon_max=115.0, lat_min=-7.0, lat_max=-3.0)
DOMAIN_UNDUH = dict(lon_min=105.0, lon_max=116.0, lat_min=-8.0, lat_max=-2.0)
TAHUN_AWAL, TAHUN_AKHIR = 2015, 2024
START, END = f"{TAHUN_AWAL}-01-01", f"{TAHUN_AKHIR}-12-31"

# ---------------------------------------------------------------- konstanta fisis
# Sumber: PPT OSPAN Materi 7 "Mixing di Perairan Pantai" (slide daftar simbol budget phi)
G = 9.81            # m/s2
RHO0 = 1025.0       # kg/m3, densitas air laut acuan
RHO_A = 1.2         # kg/m3, densitas udara
CP = 4000.0         # J/(kg C), kalor jenis air laut
ALPHA = 3e-4        # 1/C, koefisien ekspansi termal
BETA_S = 7.6e-4     # 1/psu, koefisien kontraksi haline (nilai khas air laut)
K_BED = 0.0025      # koefisien gesek dasar (= C_D)
EPS_TIDE = 0.004    # efisiensi pengadukan pasut
LOG_HU3_KRITIS = 2.7
# Batas kategori phi untuk tampilan awam (J/m3), dipilih kelompok: <10 teraduk, 10-30 lapisan lemah,
# 30-60 berlapis, >60 sangat berlapis. Batas 10 sama dengan ambang "berlapis" di analisis (p3_phi.py).
PHI_KELAS = [10, 30, 60]  # nilai kritis log10(h/U^3), rentang 2.5-3.0 (dikalibrasi dengan SST)

# Konstanta pengadukan angin: TIDAK ada nilainya di PPT ("konstanta empiris").
# Nilai dari Simpson & Sharples (2012), Introduction to the Physical and Biological
# Oceanography of Shelf Seas, Cambridge UP. CEK ULANG ke bukunya sebelum dipakai di laporan.
DELTA_WIND = 0.039
KS_WIND = 6.4e-5

# Ekman / Kelvin (PPT Forcing Regional)
OMEGA = 7.292e-5    # rad/s
CD_AIR = 1.3e-3     # koefisien seret angin
