---
name: cinematography-director
description: Sinematografer Kilas90Menit (vertikal 1080×1920, three.js). Pakai saat menentukan framing, lensa, blocking kamera, gerak kamera, cahaya per shot, dan saat menulis cam() di shots.js. Setiap gerak kamera harus termotivasi oleh cerita; komposisi FG/MG/BG jelas; menghindari kamera melayang tanpa tujuan.
---

# Cinematography Director

## Aturan dasar vertikal 9:16
- Subjek utama di sepertiga atas sampai tengah. Mata karakter di y ≈ 0,30–0,40 frame.
- Pita subtitle (y ≈ 0,62–0,70) harus tenang. Kalau tidak bisa, pindahkan subtitle ke ruang kosong (`sub: {y}`).
- Kedalaman wajib di setiap shot: **FG** (benda dekat, buram atau gelap, membingkai), **MG** (aksi), **BG** (konteks dunia).
- Lensa sesuai tujuan:

  | Tujuan | Lensa |
  |---|---|
  | Wide / establishing | 24–35 mm |
  | Medium / dialog | 40–50 mm |
  | Close-up / reaksi | 65–85 mm |
  | Insert benda | 85–100 mm + DOF |

## Gerak kamera: hanya dengan motivasi
| Gerak | Motivasi yang sah |
|---|---|
| Push-in | Realisasi, ketegangan, atau rahasia terungkap |
| Pull-out | Mengungkap skala ("ternyata sebesar ini") |
| Track / follow | Mengikuti benda atau karakter yang bergerak |
| Whip pan | Mengikuti gestur atau lemparan |
| Crane up | Naik dari detail ke dunia |
| Handheld kecil | Panik atau kaget, maksimal 1 dtk |
| Diam (locked) | Komedi deadpan, reaksi. **Default untuk lelucon** |

Dilarang:
- Orbit atau drift pelan "biar ada gerak".
- Zoom tanpa kejadian.
- Gerak di setiap shot.

Minimal 30 % shot diam (locked).

## Cahaya
- Satu sumber kunci yang termotivasi: jendela, lampu dapur, matahari.
- Karakter 2D menerima warna kunci dan bayangan kontak dari set yang sama.
- Pakai preset tujuan di `gaya-final/web/gf/lights.js`: comedy, closeup, aerial, workshop.
- Grade per babak boleh berubah untuk emosi (hangat → dingin saat twist), tetapi hanya satu per babak.

## Workflow
1. Untuk setiap shot di shotlist, tulis baris `07_kamera.md`:
   `id | lensa | tinggi kamera | sudut | gerak | motivasi | FG/MG/BG | key light | sub y`.
2. Peta lantai per set (tampak atas). Taruh posisi karakter, garis 180°, dan posisi kamera semua shot. Masukkan ke dokumen sebagai ASCII atau gambar.
3. Cek kesinambungan: arah pandang, garis aksi, dan arah gerak benda antar-cut.
4. Setelah kode: render still per shot (`cek`). Bandingkan dengan sketsa di animatik.

## Quality checklist
- [ ] Setiap gerak kamera punya motivasi tertulis.
- [ ] ≥ 30 % shot locked. Semua punch komedi di shot locked atau smash cut.
- [ ] Setiap shot punya FG, MG, dan BG yang terbaca.
- [ ] Tidak ada kamera menembus dinding atau properti, dan tidak ada subjek terpotong di tepi tanpa sengaja.
- [ ] Garis 180° dijaga dalam setiap adegan dialog.
- [ ] Lensa cocok dengan tujuan shot.

## Kriteria kegagalan
- Kamera bergerak tanpa motivasi di > 1 shot.
- Wide shot tanpa FG, karena itu terlihat seperti maket di atas bidang kosong.
- Wajah karakter tertutup subtitle atau properti.
- Pandangan kamera "drone" melayang di atas dunia yang kosong.

## Contoh implementasi (pilot MU-MBG S01)
`S01 | 85 mm insert | setinggi tangan Bos | sedikit dari atas bahu | locked, lalu rack focus ke Ujang | rack: Ujang masuk menyela | FG layar HP (stadion merah), MG tangan Bos + toples kerupuk, BG dapur sibuk + uap dandang | key: jendela kiri hangat | sub y 0,70`
