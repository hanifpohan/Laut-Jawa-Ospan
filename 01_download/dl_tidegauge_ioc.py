"""
D1 - Stasiun pasut pantai utara Jawa dari IOC Sea Level Station Monitoring Facility (VLIZ).
Stasiun ini dioperasikan BIG (Badan Informasi Geospasial) bersama GFZ.

  koli = Kolinamil, Jakarta     sema = Semarang     sura = Surabaya

Halaman IOC hanya menampilkan maks. 30 hari per permintaan, jadi skrip mengambil
per 30 hari dan menyambungnya. Default: 1 tahun (2024), cukup untuk analisis
harmonik M2, S2, K1, O1 (validasi peta cotidal TPXO).

Jalankan:  python 01_download/dl_tidegauge_ioc.py
Kalau baris "contoh isi" yang tercetak terlihat aneh / kosong, kirim screenshot ke Claude.
"""
import sys
import time
from pathlib import Path
from datetime import date, timedelta
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import requests
from config import RAW

STASIUN = {"koli": "Jakarta_Kolinamil", "sema": "Semarang", "sura": "Surabaya"}
MULAI, SELESAI = date(2024, 1, 1), date(2025, 1, 1)
OUT = RAW / "tide_gauge" / "ioc"
OUT.mkdir(parents=True, exist_ok=True)
URL = "https://www.ioc-sealevelmonitoring.org/bgraph.php"

for code, nama in STASIUN.items():
    fout = OUT / f"{code}_{nama}_{MULAI:%Y%m%d}_{SELESAI:%Y%m%d}_raw.txt"
    if fout.exists():
        print(f"{fout.name} sudah ada, lewati"); continue
    print(f"\n=== {code} ({nama})")
    potongan, akhir, pertama = [], MULAI + timedelta(days=30), True
    while True:
        akhir = min(akhir, SELESAI)
        params = {"code": code, "output": "asc", "period": 30, "endtime": akhir.isoformat()}
        try:
            r = requests.get(URL, params=params, timeout=60)
            r.raise_for_status()
            teks = r.text
        except Exception as e:
            print(f"  {akhir}: GAGAL {e}"); teks = ""
        n = sum(1 for l in teks.splitlines() if l[:2] in ("20",))
        print(f"  s/d {akhir}: {n} baris data")
        if pertama:
            print("  contoh isi:\n   " + "\n   ".join(teks.splitlines()[:6]))
            pertama = False
        potongan.append(f"# endtime={akhir}\n{teks}")
        if akhir >= SELESAI:
            break
        akhir += timedelta(days=30)
        time.sleep(1)  # sopan ke server
    fout.write_text("\n".join(potongan), encoding="utf-8")
    print(f"  disimpan: {fout}")

print("\nSelesai. Kabari Claude untuk dicek.")
