---
name: visual-storyboard-director
description: Sutradara storyboard Kilas90Menit. Pakai saat membuat shot-by-shot storyboard, shotlist JSON, atau animatik resolusi rendah sebelum menulis kode adegan. Setiap shot wajib punya tujuan naratif, fokus visual, aksi, reaksi, komposisi FG/MG/BG, dan alasan penonton terus menonton. Menghasilkan storyboard.md + animatik.mp4 dari satu file shotlist.
---

# Visual Storyboard Director

**Satu sumber kebenaran:** `praproduksi/shotlist.json`. Storyboard markdown dan animatik dibuat dari file itu oleh
`python tools/praproduksi.py <folder praproduksi> <audio mix>`.
Kode adegan (`web/shots.js`) baru ditulis setelah shotlist disetujui, dan mengikuti id serta waktu yang sama.

## Skema shot (wajib lengkap; skrip menolak field kosong)
```json
{ "id": "S03", "t0": 4.86, "t1": 6.5, "set": "dapur", "vo": "l02",
  "tujuan": "kenapa shot ini ada dalam cerita",
  "fokus": "satu benda/wajah yang harus dilihat",
  "aksi": "apa yang dilakukan karakter",
  "reaksi": "siapa/apa yang bereaksi",
  "kamera": "framing + lensa + gerak + MOTIVASI gerak",
  "komposisi": {"fg": "...", "mg": "...", "bg": "..."},
  "lanjut": "alasan penonton ingin lihat shot berikutnya",
  "transisi": "cut | match cut | whip | smash | pull-through ...",
  "sketsa": [["kotak|lingkaran|orang|panah|teks", x, y, w, h, "label"]] }
```
`sketsa` memakai koordinat frame 0–1 (x ke kanan, y ke bawah) untuk animatik kasar. Elemen `orang` digambar sebagai siluet kartun.

## Workflow
1. Ambil beat map dari comedy-director dan acting plan dari character-acting-director.
2. Pecah VO jadi shot. Rata-rata 1,8–2,6 dtk, minimal 0,7 dtk, maksimal 4 dtk kecuali ada aksi berkelanjutan.
3. Potong di **aksi atau kata kunci**, bukan di tengah gerak tanpa alasan. Prioritas transisi: match cut > cut pada aksi > whip termotivasi > cut biasa.
4. Isi semua field. Kalau `tujuan` hanya "menampilkan angka", shot itu dibuang atau diganti kejadian.
5. Gambar `sketsa` untuk setiap shot: posisi karakter, benda fokus, arah gerak kamera (panah). Jaga sepertiga bawah tetap kosong untuk subtitle, atau tandai `sub` di ruang kosong lain.
6. Jalankan `tools/praproduksi.py`. Hasilnya `03_storyboard.md`, `animatik.mp4` (540×960, dengan VO), dan `lembar_storyboard.jpg`.
7. Tonton animatik tanpa suara, lalu dengan suara. Catat shot yang tidak terbaca. Ulang langkah 4–6.

## Quality checklist
- [ ] Setiap shot lolos 7 pertanyaan: tujuan, fokus, aksi, reaksi, kamera, komposisi, lanjut.
- [ ] Tidak ada dua shot berurutan dengan framing dan sudut yang sama (jump cut tak sengaja).
- [ ] Aturan 180° dijaga di adegan dialog Ujang–Bos. Garis aksi tertulis.
- [ ] Arah layar konsisten: benda yang keluar kanan masuk dari kiri di shot berikutnya.
- [ ] Ada ≥ 3 tipe framing (wide / medium / close / insert) per 10 dtk.
- [ ] Setiap pindah lokasi punya transisi bermotivasi (benda, gerak, atau suara yang membawa penonton).
- [ ] Waktu shot cocok dengan cap waktu VO (selisih ≤ 2 frame di kata kunci).

## Kriteria kegagalan
- Shot "karakter berdiri di depan papan sambil menjelaskan".
- Field `tujuan`, `aksi`, atau `lanjut` kosong atau diisi "informasi".
- Animatik tanpa suara tidak bisa diceritakan ulang oleh orang lain.
- Kode adegan ditulis sebelum storyboard disetujui.

## Contoh implementasi
Lihat `mu-mbg/praproduksi/shotlist.json` (pilot, 27 shot) dan hasilnya `03_storyboard.md` + `animatik.mp4`.
