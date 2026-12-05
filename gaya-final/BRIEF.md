# >>> REVISI 2 (5 Des 2026, 20.19) — keputusan Farhan: UJANG JADI TOKOH UTAMA. Bagian ini MENGGANTIKAN aturan tokoh di bawah.
Farhan menilai versi Ronaldo-sprite "aneh, tidak seperti konten pertama" (sz-tes). Yang ia suka dari sz-tes: tokoh rig kode yang menyatu
dengan dunia (cahaya, bayangan, blur), dunia bertekstur kaya, dan cerita lewat DIALOG dua tokoh — bukan papan LED + maskot tempelan.

**Yang berubah**
- Tokoh utama = **Ujang** (rig sz-tes yang lulus REVIEW ronde 4), lawan main = **Bos**. Ujang jadi wajah tetap channel untuk video berikutnya juga.
- Sprite Ronaldo dari `assets/ronaldo/` TIDAK dipakai sebagai tokoh. Ronaldo hadir hanya sebagai objek di dunia: poster/baliho punggung
  jersey kuning-biru nomor 7 + tulisan RONALDO, slip gaji, layar. Tanpa wajah.
- Bentuk cerita = adegan dialog seperti sz-tes, bukan presentasi. Contoh kerangka (boleh diperbaiki, angka tetap dari FACTS.md):
  Ujang montir bengkel/dealer sedang merakit Aerox → Bos datang pamer "Ronaldo itu gajinya cuma..." → Ujang: "Bos, selama kita ngobrol 4 menit,
  dia sudah dapat 1 Aerox" → motor benar-benar datang (truk menurunkan, halaman terisi) tiap hitungan: 1 jam 15, sehari 372 (halaman penuh,
  Bos panik cari tempat parkir), setahun 135.753 (28,5 lapangan / antrean 2,3× Tol Cipali) → Bos pingsan / Ujang SIUU-nya sendiri → polling.
- Dunia = kualitas sz-tes (tekstur asli, cahaya hangat, DOF), dunia baru: bengkel/dealer pinggir jalan + halaman parkir + lapangan + tol.
  Kurangi papan LED: angka muncul di benda dunia (papan tulis bengkel, nota, kalkulator Ujang, spanduk), maksimal 2–3 shot layar besar.
- Motor (keputusan Farhan 20.19: "cari skuter yang mirip saja"): pakai MODEL 3D skuter jadi dari paket aset gratis, bukan sprite dan bukan
  generate AI. Kandidat pertama: **styloo.itch.io/scooter** (CC0, FBX + glTF, banyak varian warna) → taruh di `gaya-final/assets/skuter/`.
  Cat ulang biru-hitam, tanpa logo merek. Di teks/VO tetap disebut "Aerox" (harga dan ukurannya dari FACTS.md); modelnya ilustrasi skuter serupa.
  Sprite `assets/aerox/` hanya cadangan untuk close-up diam (mis. label harga).

**Yang tetap** : semua angka + FACTS.md, VO boleh dipakai ulang bila naskah cocok (kalau naskah jadi dialog, buat suara dialog seperti sz-tes:
Ujang dan Bos beda suara, 1 take per baris), format 1080x1920 60 fps 45–60 dtk, hook + CTA di awal, subtitle besar tidak menutup tokoh,
cut ±2 dtk, kamera bergerak, tanpa glitch, polling A/B/C, cover di frame 0, alur storyboard → review → render.
Temuan REVIEW gaya-final ronde 2 yang masih berlaku: GF9 (subtitle jangan menutup subjek), KF8 (antrean tol harus terasa), KF9 (cover harus kuat).
GF7/GF8 (lengan sprite Ronaldo) gugur.

---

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
