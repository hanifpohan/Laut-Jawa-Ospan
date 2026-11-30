# Log dataset (wajib menurut aturan tugas besar)

Untuk setiap dataset: produk & ID, versi, domain bujur–lintang, periode, tanggal unduh.

| Kode | Produk & ID | Versi | Domain | Periode | Tanggal unduh | Catatan |
|---|---|---|---|---|---|---|
| D1 | BIG Ina Sea Level – stasiun: … | – | titik stasiun | … | … | alasan pemilihan stasiun |
| D2 | TPXO9-atlas-v5 (m2, s2, k1, o1) | v5 | 105–116° BT, 2–8° LS | – | … | |
| D4 | CMEMS METOFFICE-GLO-SST-L4-REP-OBS-SST / NRT-OBS-SST-V2 | … | 105–116° BT, 2–8° LS | 2015–2024 | … | |
| D6 | CMEMS cmems_mod_glo_phy_my_0.083deg_P1M-m + _myint_ | … | 105–116° BT, 2–8° LS, 0–200 m | 2015–2024 | … | GLORYS12 tanpa forcing pasut (cek dokumentasi) |
| D7 | ERA5 single levels monthly means + hourly (u10, v10) | – | 105–116° BT, 2–8° LS | 2015–2024 | … | |
| D8 | BATNAS / GEBCO 2024 | … | 105–116° BT, 2–8° LS | – | … | |
| D9 | World Ocean Database (CTD, OSD) | WOD23 | 105–116° BT, 2–8° LS | semua | … | |

Versi CMEMS bisa dilihat di nama folder/atribut file (`ncdump -h`) atau `copernicusmarine describe`.
