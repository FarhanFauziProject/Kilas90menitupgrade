# BRIEF — video konten pertama gaya-final: "Gaji Ronaldo = berapa Aerox?"
Ditulis chat pemeriksa atas perintah Farhan (5 Des 2026). Chat pembuat: bangun dari brief ini. Farhan minta LANGSUNG DIBUAT;
kekurangan aset diperbaiki sambil jalan lewat ronde review sampai pemeriksa menulis "tidak ada glitch".

## Topik & angka (catat di gaya-final/FACTS.md, minimal 2 sumber per angka, selalu tulis "dilaporkan")
- Gaji Ronaldo di Al Nassr dilaporkan 208 juta euro/tahun (±4 juta euro/minggu). Sumber awal: detik (27 Jun 2025), Berita Harian (Agt 2026).
- Yamaha Aerox Alpha Standard Rp 29,9 juta OTR Jakarta. Sumber awal: oto.com; cek juga situs resmi Yamaha.
- Cek kurs EUR→IDR hari render, lalu HITUNG ULANG: Aerox per tahun / per hari / per menit. Perkiraan kasar (belum final):
  ±130 ribu/tahun, ±366/hari, 1 motor tiap ±4 menit. Angka di video harus dari hitungan baru, bukan dari perkiraan ini.

## Format
Vertikal 1080x1920, 60 fps, 45–60 dtk, bahasa Indonesia, VO Mangili 1 take, SFX asli (CC0) tanpa musik, logo Kilas90Menit.
Mesin: three.js + rig sz-tes (yang lulus REVIEW ronde 4). Dunia BARU (bukan pabrik tank): mis. parkiran stadion / lapangan / jalan tol senja.

## Tokoh & aset
- Tokoh utama: Ronaldo kartun dari `gaya-final/assets/ronaldo/` — muncul di mayoritas shot termasuk frame 0. TANPA Ujang dan Bos.
- Motor: `gaya-final/assets/aerox/` — muncul sejak 3 detik pertama, jadi satuan ukur sepanjang video.
- BACA `gaya-final/assets/ronaldo/CATATAN.md` dulu: pakai file yang aman, hindari yang cacat (land/turn terpotong, shin, thigh, G_motor bukan Aerox).
- Boleh memperbaiki aset sendiri: bersihkan tepi bergerigi (perhalus alpha, gambar ulang garis luar sebagai vektor), hapus bayangan putih di
  bawah roda Aerox, satukan gaya antar-sudut. Simpan hasil ke `assets/*/fixed/`, jangan timpa aslinya.
- Ronaldo naik Aerox: susun dari badan/pose duduk + sprite Aerox yang benar (bukan skuter kuning di G_motor). Bila pose duduk tanpa motor
  belum ada, potong tokohnya dari G_motor atau bangun pose duduk dari bagian rig.
- Shot ratusan motor: bila `gaya-final/assets/aerox.glb` ada, pakai itu; bila belum, pakai sprite dengan kamera yang tidak membuka sisi datarnya
  (sudut tetap, parallax antar-baris), dan lapor di REVIEW bahwa GLB masih ditunggu.

## Wajib
1. Frame 0: Ronaldo + Aerox + teks hook (janji: "1 Aerox tiap ±4 menit" / angka hasil hitung). CTA dalam 5 detik pertama.
2. Visual menjelaskan tanpa VO: motor benar-benar bertambah di layar seiring waktu (penghitung + motor muncul), parkiran/lapangan terisi,
   pembanding yang dikenal (lapangan bola penuh motor, antrean motor sepanjang ruas tol, dll.) DITAMPILKAN dengan skala yang dihitung.
3. Selebrasi SIUU minimal sekali, terbaca jelas.
4. Cut rata-rata ±2 dtk, kamera bergerak di tiap shot, tidak ada shot statis panjang.
5. Subtitle besar tebal 1–2 kata, zona aman, tidak menutup wajah/tokoh (termasuk di shot lebar).
6. Tanpa glitch: tidak menembus, tidak melayang, tidak terpotong tepi, tidak ada loncatan 1 frame, tidak ada gestur yang bisa salah baca.
7. Penutup polling A/B/C. Cover/poster ada di dalam video.

## Alur
1. Storyboard (1 gambar per cut) → `qa/gaya-final-storyboard.jpg`, tulis di `qa/REVIEW.md` bagian baru "gaya-final ronde 1 — menunggu pemeriksa".
2. Pemeriksa menulis temuan → perbaiki → ulangi sampai pemeriksa menulis "tidak ada glitch".
3. Baru render penuh lewat agen (`qa/gaya-final-video_kecil.mp4`) → ronde review video.
4. Jangan posting sebelum Farhan bilang "posting".
