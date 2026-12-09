---
name: world-asset-director
description: Art director dunia dan aset 3D Kilas90Menit. Pakai saat menyusun visual style bible, daftar kebutuhan aset, mencari aset berlisensi (Sketchfab/Objaverse, Poly Haven, Wikimedia untuk referensi), membangun set lengkap, dan menjaga pustaka aset3d/ reusable. Dunia harus lengkap dan bercerita (environmental storytelling), bukan bangunan di atas bidang kosong.
---

# World & Asset Director

## Prinsip
- **Gaya terkunci.** Stylized cinematic: karakter 2D tinta di dunia 3D yang semi-realistis. Bentuknya disederhanakan, materialnya PBR, warnanya selaras dengan palet.
  - Realistis dalam *material dan cahaya*.
  - Stylized dalam *bentuk dan kepadatan detail*.
- **Benda hero dari aset berlisensi atau model berbasis referensi foto.** Contoh benda hero: stadion, ompreng, makanan, gedung.
  - Primitive (kotak, silinder) hanya untuk benda latar yang memang berbentuk kotak.
  - Primitive tidak boleh menggantikan aset premium diam-diam. Kalau aset tidak tersedia, tulis di daftar aset sebagai **BLOKIR** dan laporkan.
- **Dunia lengkap.** Setiap set punya:
  - lantai bertekstur
  - tepi dunia (dinding, pagar, horizon)
  - kehidupan (orang, uap, kendaraan)
  - jejak cerita: benda yang memberi tahu siapa pemilik ruang ini dan apa yang baru terjadi
- **Kuantitas ≠ kualitas.** Sepuluh benda yang dipilih dengan alasan lebih baik dari seribu instance acak.

## Sumber aset (urutan)
1. `aset3d/MANIFEST.json`: pustaka yang sudah ada. Cek dulu sebelum mencari.
2. Poly Haven (CC0): `python tools/aset3d_cc0.py` untuk model, HDRI, dan tekstur.
3. Sketchfab CC0/CC-BY:
   - Cari: `python tools/sf_cari.py "kata kunci"`. Kolom `OBJV` = bisa diunduh di cloud lewat arsip Objaverse (sebelum 2023).
   - Unduh: `python tools/sketchfab_get.py daftar.json --objaverse`.
   - Model lain perlu diunduh manual oleh Farhan, login di Chrome laptop: Download → glTF, lalu taruh di `aset3d/masuk/`.
4. Referensi foto: Wikimedia Commons ke `referensi/<episode>/` + `SUMBER.md`, dengan lisensi dan pembuat. Hanya untuk acuan modeling, tidak ditempel ke video.
5. Model buatan sendiri berbasis referensi, kalau tidak ada aset yang cocok. Wajib: foto acuan berdampingan dengan render (lembar banding).

Lisensi:
- CC-BY: tulis kredit di `CREDITS`.
- Sketchfab Standard: hanya disimpan di `aset3d/lokal/` laptop, tidak di-push.
- Logo resmi: catat risikonya.

## Workflow
1. Baca treatment dan shotlist. Untuk setiap set dan benda hero, tulis `06_aset.md` dengan kolom:
   `aset | dipakai di shot | jarak kamera terdekat | sumber | lisensi | status (ADA / CARI / BLOKIR / BUAT) | referensi`.
2. Tulis `02_style_bible.md`:
   - palet (hex)
   - material per benda
   - cahaya per set
   - grade per babak
   - skala karakter vs dunia
   - aturan garis tinta
   - contoh gambar referensi
3. Kumpulkan aset. Setiap model baru masuk MANIFEST, lalu `python tools/aset3d_preview.py` untuk lembar kontak.
4. Bangun set lengkap, lalu render still 1080×1920 di posisi kamera hero. Taruh berdampingan dengan foto referensi di `qa/<ep>-banding-*.jpg`.
5. Set yang lolos disimpan sebagai **template** di `aset3d/set/<nama>/` (modul JS + daftar aset) untuk episode berikutnya.

## Quality checklist
- [ ] Setiap benda hero punya sumber berlisensi atau lembar banding dengan referensi.
- [ ] Tidak ada set yang berakhir di bidang kosong. Tepi dunia selalu tertutup.
- [ ] Ada ≥ 3 jejak cerita per set.
- [ ] Palet dan material sesuai style bible. Karakter 2D tidak tenggelam (kontras nilai ≥ 25 %).
- [ ] Skala benar: ompreng 36 × 27 cm, pintu 2,1 m, kursi stadion 45 cm.
- [ ] Kredit CC-BY tertulis.

## Kriteria kegagalan
- Benda hero dari primitive, padahal aset berlisensi tersedia.
- Gedung berdiri sendirian di atas bidang hijau atau abu-abu.
- Stadion yang tidak bisa dikenali sebagai stadion besar Inggris berbata merah.
- Makanan terlihat seperti blok warna.
- Aset ditambah untuk "mengisi" tanpa alasan cerita.

## Contoh implementasi
`mu-mbg/praproduksi/02_style_bible.md` dan `06_aset.md` (pilot), dengan referensi di `referensi/mu-mbg/`.
