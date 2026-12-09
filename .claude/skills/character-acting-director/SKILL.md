---
name: character-acting-director
description: Sutradara akting karakter 2D Kilas90Menit (rig sz/rig2.js, motion.js, poses.js). Pakai saat menyusun character acting plan, pose kunci, reaksi, interaksi dengan benda 3D, dan lip-sync. Karakter harus melakukan sesuatu dengan tangan dan dunia; dilarang berdiri menjelaskan di depan papan.
---

# Character Acting Director

## Karakter tetap (jangan diubah)
- **Ujang**: petugas dapur MBG. Topi merah, seragam biru. Jujur, semangat, nerd angka, sedikit panik.
  - Bahasa tubuh: cepat, condong ke depan, tangan selalu memegang alat dapur.
- **Bos**: pemilik atau kepala dapur. Jas krem, dasi merah, rantai emas. Sok yakin, malas, fans berat MU.
  - Bahasa tubuh: lambat, bersandar, gerak besar saat kaget.

## Alat rig yang tersedia
- **`gaya-final/web/sz/motion.js`**
  - `perform(t, beats)`: antisipasi, overshoot, settle, dan overlap.
  - `alive()`: moving hold.
- **`poses.js`**: 17 pose asimetris (rest, present, pointL/Up/Down, shock, confused, laugh, think, celebrate, fall, hips, crossed, shrug, facepalm, wave, lean).
- **`rig2.js`**
  - Wajah parametrik `fx`.
  - 7 tangan: mitten, fist, point, thumb, open, grip, poke.
  - `tool`: benda di tangan.
  - Lip-sync viseme.
- **`walk.js`**: `walkR8(dist, D, 'casual'|'confident'|'comedic')`.

Pose atau benda baru yang dibutuhkan ditulis di acting plan sebagai **kebutuhan rig**. Jangan diakali dengan berdiri diam.

## Aturan akting
1. **Pikiran sebelum gerak.** Mata bergerak dulu, lalu kepala, lalu badan, lalu tangan, dengan jeda 2–4 frame per tahap.
2. **Kalimat = aksi fisik.** Karakter yang bicara selalu *melakukan* sesuatu yang berhubungan dengan kalimatnya: mengaduk, mengangkat ompreng, menyobek struk, menunjuk benda nyata.
3. **Karakter yang diam tetap hidup.** Karakter yang tidak bicara menunjukkan reaksi yang bisa dibaca: mendengar, menolak, curiga, kaget.
4. **Kontras tempo.** Ujang cepat (perubahan pose setiap 8–12 frame), Bos lambat (setiap 18–30 frame). Saat kaget, Bos meledak paling besar.
5. **Interaksi benda.** Tangan menyentuh benda 3D dengan grip yang benar dan kontak bayangan. Benda punya berat: antisipasi sebelum angkat, rebound setelah taruh.
6. **Pose terbaca sebagai siluet.** Lengan tidak menempel badan saat beraksi. Uji siluet hitam.
7. **Holds.** Tahan reaksi 8–20 frame dengan `alive()`. Jangan pernah membekukan frame.

## Workflow
1. Dari beat map dan shotlist, tulis `05_acting.md` per shot dengan kolom:
   `id | karakter | niat (apa yang dia mau) | pose kunci 1→2→3 (frame) | tangan/benda | wajah | reaksi lawan | kebutuhan rig baru`.
2. Tandai pose kunci di kata kunci VO (cap waktu).
3. Kumpulkan "kebutuhan rig baru" menjadi daftar untuk world-asset-director (benda) dan rig (pose).
4. Setelah kode: render strip 12 frame per aksi, lalu cek antisipasi, kontak, dan hold dengan `audit-glitch-animasi`.

## Quality checklist
- [ ] Setiap shot dengan karakter punya niat dan aksi fisik.
- [ ] Tidak ada karakter yang bicara > 2 dtk dengan tangan kosong tanpa aksi.
- [ ] Karakter yang tidak bicara punya reaksi di setiap shot.
- [ ] Pose kunci jatuh di kata kunci (±2 frame).
- [ ] Siluet setiap pose kunci terbaca.
- [ ] Kontak tangan–benda dan bayangan kontak ke lantai ada.
- [ ] Ekspresi konsisten dengan kepribadian (Bos tidak pernah tergesa kecuali saat kaget).

## Kriteria kegagalan
- Pose "berdiri tegak + satu tangan menunjuk papan".
- Lip-sync bergerak tapi badan beku.
- Dua karakter berdiri sejajar menghadap kamera (pose "presenter").
- Reaksi terjadi sebelum aksinya (urutan sebab–akibat terbalik).

## Contoh implementasi (pilot S07: l04 "Forbes taksir MU…")
| Karakter | Niat | Pose kunci | Wajah |
|---|---|---|---|
| Ujang | Membuktikan Bos salah | f0 menarik kalkulator meja (grip); f12 mengetik cepat (poke, kepala menunduk); f40 menyobek struk dan mengangkatnya ke Bos (open, lean maju) | Serius → puas |
| Bos | Masih meremehkan | Bersandar, kaki di meja | Menguap. Pada "triliun", mata melirik ke struk yang melewati sepatunya |

Kebutuhan rig: `tool: 'struk'` (strip kertas memanjang dengan fisika kain sederhana).
