# 06 · Asset requirements

Status:
- **ADA**: sudah ada di `aset3d/`.
- **CARI**: tersedia dan bisa diunduh di cloud.
- **LAPTOP**: berlisensi CC-BY, tetapi Sketchfab mewajibkan login. Farhan unduh manual: buka link → Download 3D Model → glTF → taruh zip di `aset3d/masuk/`.
- **BUAT**: model sendiri berbasis referensi.
- **BLOKIR**: belum ada jalan.

## Hero (dekat kamera)
| Aset | Shot | Jarak terdekat | Sumber / lisensi | Status |
|---|---|---|---|---|
| Ompreng MBG stainless 5 sekat | S03–S05, S18, S19 | 25 cm | Buatan sendiri `sets/ompreng.js` (sesuai foto ompreng MBG) | ADA (cek banding dengan foto) |
| Ayam goreng | S18, S20, S29 | 20 cm | "Krispy Fried Chicken", Andrei_Alexandrescu, CC-BY: https://sketchfab.com/models/486c17037e7e41aa95044411bb77887c | LAPTOP |
| Tempe | S18 | 30 cm | "Tempeh FungFung", Freedtoou, CC-BY https://sketchfab.com/models/da4c55409f0348a48b49ac6ec70ad5d1 | LAPTOP |
| Sayur campur | S18 | 30 cm | "Assorted Vegetables (Scaniverse)", db4, CC-BY https://sketchfab.com/models/2f7a01f17d9a44cfbc03fa0a111f3a05 | LAPTOP |
| Pisang | S18 | 30 cm | `pisang_scan` | ADA |
| Ayam paha / tahu | cadangan | – | `ayam_goreng_paha`, `tahu_goreng` | ADA |
| Stadion (Old Trafford) | S19–S21, S25, HP S01/S30 | 15 m | "Old Trafford, Manchester United", asensio, **CC-BY** https://sketchfab.com/models/037303d1456e4a7dbab111aab32494de. Cadangan: model PeeJaa "OLD TRAFFORD" (Free Standard, hanya lokal) | LAPTOP. Logo klub di model wajib dihapus |
| Kursi stadion merah | S19 FG | 1 m | `kursi_stadion_merah` | ADA |
| Kalkulator struk | S08–S10, S24 | 30 cm | `kalkulator_meja` / `_b` + gulungan kertas buatan sendiri | ADA + BUAT gulungan |
| Struk (kertas dinamis) | S09, S10, S24 | 20 cm | Buatan sendiri (spline + teks kanvas) | BUAT |
| Gedung SPPG | S13–S15, S28 (maket) | 10 m | `sppgBuilding()` buatan sendiri + papan BGN | ADA (perlu dressing halaman + jejak cerita) |
| Label harga raksasa | S13 | 8 m | Buatan sendiri (kertas + tali) | BUAT |
| Dandang / panci besar | S02, S26 | 1 m | `pot_enamel_01` (PH CC0); "panci_besar" / "dandang_bakso" | ADA / LAPTOP |
| Kacamata Bos (pantulan) | S16 | 5 cm | Buatan sendiri: lensa = render-to-texture lanskap dapur | BUAT |
| HP Bos | S01, S27, S30 | 15 cm | Buatan sendiri (kotak membulat + layar render stadion) | BUAT |
| Syal merah | S01, S22, S24, S26 | 30 cm | Tool rig 2D (kain verlet) | BUAT |
| APAR | S30 | 1 m | Poly Haven? (cari "fire extinguisher") | CARI |

## Set dan lingkungan
| Set | Isi wajib (dunia lengkap) | Status |
|---|---|---|
| Dapur SPPG (interior) | Jalur produksi, meja stainless, rak, dandang beruap, karung beras, kalender dinding, toples kerupuk, kursi Bos, pintu ke halaman, jendela, petugas ×4 | ADA 70 %. Tambah: kursi Bos, toples, kalender, pintu terbuka + cahaya, petugas generik |
| SPPG luar + halaman | Gedung, paving, pagar, motor/van distribusi, pot tanaman, jalan desa, sawah di sekeliling | ADA 50 %. Tambah: sawah, jalan, pohon kelapa/mangga, kabel listrik |
| Sawah penuh dapur | Sawah berpetak, pematang, bukit, gunung di horizon, kabut tipis, 29.467 instance gedung (LOD: hero / mid / impostor) | BUAT (HDRI langit + tekstur sawah CC0 Poly Haven) |
| Peta Indonesia | Kepulauan tampak atas, gaya maket timbul, laut, titik cahaya | BUAT dari Natural Earth (domain publik), ekstrusi garis pantai |
| Stadion merah | Stadion + lapangan + lingkungan Manchester (rumah bata, jalan, kanal) untuk S25 | LAPTOP (stadion) + BUAT (rumah bata instanced dari referensi) |
| Dapur kacau (S29) | Set dapur yang sama + asap, nasi hangus, ompreng berserakan | Turunan set dapur |

## Karakter 2D tambahan (rig sz/)
- Petugas dapur ×2 variasi.
- Anak SD ×1 hero + tribun instanced (kartu 2D, variasi warna kulit/rambut).
- Pemain kaus merah polos ×3.
- Penjaga stadion.

## Tindakan Farhan (sekali, ±10 menit di laptop)
Login Sketchfab di Chrome, lalu unduh glTF untuk keempat model ini:
1. Old Trafford (asensio)
2. Krispy Fried Chicken
3. Tempeh FungFung
4. Assorted Vegetables

Taruh zip-nya di `aset3d/masuk/`. Setelah itu agen yang mengonversi dan mendaftarkan ke MANIFEST.
