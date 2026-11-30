"""
Diagnosis login Copernicus Marine: menampilkan ALASAN penolakan dari server.
Jalankan:  python 01_download/cek_login_cmems.py
Password tidak ditampilkan dan tidak disimpan oleh skrip ini.
"""
import getpass
import requests

URL = "https://auth.marine.copernicus.eu/realms/MIS/protocol/openid-connect/token"
user = input("Username Copernicus Marine (BUKAN email): ").strip()
pw = getpass.getpass("Password (tidak terlihat saat diketik): ")

r = requests.post(URL, data={
    "client_id": "toolbox", "grant_type": "password",
    "username": user, "password": pw, "scope": "openid profile email",
}, timeout=30)

print("\nStatus:", r.status_code)
if r.ok:
    print("LOGIN BERHASIL. Kredensial benar; sekarang jalankan:")
    print('  python -c "import copernicusmarine; copernicusmarine.login()"')
else:
    try:
        info = r.json()
    except Exception:
        info = {"raw": r.text[:300]}
    print("Kode error :", info.get("error"))
    print("Keterangan :", info.get("error_description", info.get("raw")))
    print("\nArti umum:")
    print(" - 'Invalid user credentials'   -> username/password salah")
    print(" - 'Account is not fully set up' -> login ke website dulu, selesaikan")
    print("   langkah yang diminta (verifikasi email / setujui syarat / ganti password)")
    print(" - 'Account disabled'            -> hubungi helpdesk Copernicus Marine")
