# 02 · Visual style bible: MU-MBG (template gaya Kilas90Menit)

## Identitas
**Kartun 2D bertinta di dunia 3D sinematik.** Bentuk dunia disederhanakan (stylized), tetapi material dan cahayanya meyakinkan (PBR + HDRI). Seperti film animasi komedi, bukan infografik.

Karakter memakai rig `sz/` yang sudah ada:
- Cel 2 tone, garis tinta cokelat gelap `#1c1517`.
- Contact shadow ke lantai.
- Warna kunci set ikut mewarnai karakter (multiply 8–15 %).

## Palet
| Peran | Hex | Dipakai |
|---|---|---|
| Stainless | `#c9cfd4` → `#8d959c` | Meja, ompreng, dandang |
| Keramik dapur | `#eef0ee` | Dinding |
| Lantai anti-slip | `#b9bcbf` | Lantai |
| Navy BGN | `#0f2347` | Papan SPPG, seragam petugas |
| Emas BGN | `#c9a24a` | Aksen papan |
| Merah stadion | `#c4101c` | Kursi, kaus, syal Bos |
| Bata merah | `#8e3b2e` | Fasad stadion |
| Hijau sawah | `#6f9a3a` / `#a9c45a` | Lanskap |
| Langit siang | `#9fc8ea` | Eksterior |
| Aksen kuning | `#ffd84a` | Subtitle, struk (kertas `#fbf6e8`) |

Aturan:
- Merah hanya untuk dunia MU dan syal Bos. Dapur MBG didominasi stainless, putih, dan navy. Dengan begitu, kontras MU vs MBG terbaca lewat warna.
- Karakter harus menonjol: nilai kecerahan karakter dan latar berbeda ≥ 25 %. Seragam biru Ujang tidak boleh berdiri di depan navy.

## Material per benda hero
| Benda | Material | Acuan |
|---|---|---|
| Ompreng MBG | Stainless 304 brushed, metalness 1, roughness 0,28–0,35, sekat 5, bibir tergulung, sudut membulat | Foto "Ompreng Makan Bergizi Gratis" (Wikimedia) |
| Nasi | Butiran (instanced) di atas gundukan, putih hangat `#f4efe4`, SSS palsu (emissive 0,04) | |
| Ayam goreng | Scan berlisensi (Krispy Fried Chicken, CC-BY), roughness 0,55, normal kerak | |
| Tempe | Scan berlisensi (Tempeh, CC-BY) | |
| Sayur | Scan sayur campur (CC-BY) | |
| Pisang | `pisang_scan` (sudah ada) | |
| Stadion | Bata merah, atap kantilever putih, kursi merah, rumput bergaris potong | Old Trafford: Sir Alex Ferguson Stand, East Stand |
| Gedung SPPG | Dinding putih bersih, atap metal, papan navy-emas BGN, halaman paving | |
| Kalkulator struk | Plastik krem, tombol karet, gulungan kertas | |

## Cahaya per set
| Set | Kunci | Isi / rim | HDRI |
|---|---|---|---|
| Dapur | Jendela kiri, siang hangat `#fff3e2` | Neon langit-langit netral, rim dingin dari pintu | `empty_warehouse_01` |
| SPPG luar / sawah | Matahari 35°, pagi-siang | Langit | Poly Haven sky (siang cerah) |
| Stadion | Matahari sore 25°, bayangan tribun panjang di lapangan | Langit | sky sore |
| Peta Indonesia | Matahari tinggi, laut biru tua | Titik dapur emissive kuning hangat | |

## Grade per babak
1. **Babak I:** hangat netral.
2. **Babak II:** makin cerah dan jenuh seiring skala membesar.
3. **Babak III:** S23–S26 dinginkan 300 K dan kurangi saturasi 10 %, lalu kembali hangat di polling.

## Skala
- Karakter 1,72 m × 1,22 (`SC`).
- Ompreng 36 × 27 × 3,2 cm.
- Pintu 2,1 m.
- Kursi stadion 45 cm.
- Gedung SPPG 14 × 24 m.
- Stadion ±220 × 190 m, atap 45 m.

## Aturan teks di layar
- Hanya subtitle 2–3 kata (kuning-putih, posisi adaptif) dan teks yang **menempel di benda dunia**: struk, label harga, layar kalkulator, papan SPPG, kertas tebakan di ompreng.
- Tidak ada overlay angka melayang. Tidak ada papan penjelasan.

## Referensi (Wikimedia Commons, acuan saja)
- Old Trafford eksterior: "Old trafford february 2010.jpg", "2024 Super League Grand Final Old Trafford Exterior.jpg", "2024 Super League Grand Final East Stand Exterior Central.jpg"
- Sir Alex Ferguson Stand: "Sir Alex Ferguson stand, Old Trafford.jpg", geograph 5866472 (dengan Stretford End), geograph 5771899 (dari kanal)
- MBG: "Ompreng Makan Bergizi Gratis.jpg", "Makan Bergizi Gratis di salah satu SMP di Kota Yogyakarta II.jpg", "Penyaluran Makan Bergizi Gratis.jpg"

Unduhan foto ke `referensi/mu-mbg/` tertunda: proxy sesi cloud memblokir Wikimedia saat ini. Bisa diulang dari laptop, atau setelah host diizinkan.
