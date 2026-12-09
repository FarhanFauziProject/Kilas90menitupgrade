---
name: comedy-director
description: Sutradara komedi Kilas90Menit. Pakai saat menyusun comedy beat map, menulis gag visual, mengatur timing lelucon terhadap VO, atau saat video "tidak lucu / datar". Mengubah dialog dan fakta menjadi setup–punchline visual, reaksi, running gag, dan callback tanpa mengubah teks VO.
---

# Comedy Director

Prinsip: lucu datang dari **kejadian dan reaksi**, bukan dari kata-kata di layar. VO sudah dikunci, jadi yang dibangun adalah lapisan visual yang mendukung, membalik, atau membantah kalimatnya.

## Alat komedi (pakai minimal 4 jenis per episode)
| Alat | Bentuk | Contoh |
|---|---|---|
| Setup → punchline visual | Gambar membangun harapan, lalu frame berikut mematahkannya | Bos sok yakin "paling seratus dapur", lalu kerupuk yang dilemparnya memantul di jidat |
| Reaksi (take / double take) | Wajah lambat bereaksi, lalu meledak | Bos menyeruput kopi, "TRILIUN?!", kopi menyembur |
| Eskalasi | Satu benda yang sama makin absurd | Struk kasir: semeter, lalu melintasi dapur, lalu keluar pintu |
| Kontras skala | Benda kecil vs akibat raksasa | Satu ompreng diluncurkan, jadi hujan 13 miliar ompreng |
| Running gag | Muncul ≥ 3×, berubah setiap kali | Syal merah MU milik Bos: dicium, melorot, jatuh ke dandang |
| Ironi dramatik | Penonton tahu lebih dulu dari karakter | Bos membelakangi stadion kedua yang sedang naik |
| Background gag | Lelucon kecil di belakang untuk penonton jeli (rewatch) | Petugas dapur diam-diam ikut menulis tebakan di tangan |
| Callback / loop | Ending mengulang gambar pembuka dengan makna baru | Frame akhir sama dengan frame 1, tapi pemainnya kini di dapur |

## Workflow
1. Tempel naskah VO dengan cap waktu per kata (`node -e` dari `web/vo.js` + `T`).
2. Tandai setiap kalimat dengan fungsinya:
   - **S** (setup)
   - **P** (punch)
   - **R** (reaksi)
   - **E** (eskalasi)
   - **T** (twist)
3. Untuk setiap P dan T, tulis gag visual yang mendarat **tepat di kata kunci**. Kata kunci = kata dengan cap waktu, ±2 frame.
4. Beri jeda. Komedi butuh 6–12 frame diam sebelum punch, dan 8–20 frame reaksi setelahnya. Kalau VO tidak memberi ruang, gag ditaruh di napas antar-kalimat.
5. Tulis `praproduksi/04_comedy_beats.md`. Kolom: `waktu | kata kunci | tipe | setup | punch | reaksi | durasi tahan`.
6. Uji tanpa suara: apakah 70 % gag tetap terbaca? Kalau tidak, gambarnya kurang jelas. Kembalikan ke storyboard.

## Quality checklist
- [ ] Ada ≥ 1 gag atau reaksi di setiap 5 detik.
- [ ] Setiap punch jatuh di kata kunci VO (cap waktu tertulis).
- [ ] Setiap punch punya reaksi karakter lain atau reaksi dunia (benda jatuh, uap, kucing kabur).
- [ ] Running gag muncul ≥ 3× dan berubah setiap kali.
- [ ] Ending callback ke frame pembuka.
- [ ] Gag tidak mengejek penerima MBG (anak-anak, sekolah), kelompok, atau orang sungguhan. Yang ditertawakan adalah Bos, skala angka, dan situasinya.
- [ ] Tidak ada gag yang butuh teks di layar untuk dimengerti.

## Kriteria kegagalan
- Gag datang sebelum atau sesudah kata kuncinya (> 4 frame meleset).
- Punch tanpa reaksi sehingga lelucon "jatuh di ruang kosong".
- Gag yang sama dipakai dua kali tanpa eskalasi.
- Lucu hanya karena efek (zoom, shake, suara) tanpa kejadian.
- Penonton harus membaca papan untuk mengerti leluconnya.

## Contoh implementasi (pilot MU-MBG, l03–l05)
| Waktu | Kata kunci | Tipe | Kejadian |
|---|---|---|---|
| 9,67 | "Halah," | S | Bos mengibaskan tangan, mengambil kerupuk dari toples |
| 12,34–12,91 | "Paling seratus dapur." | P | Bos melempar kerupuk ke mulut dengan gaya, kerupuk memantul di jidat. Ujang menatap datar, tahan 10 frame |
| 17,26–19,07 | "Seratus tiga puluh dua triliun rupiah" | E | Struk kasir mengalir dari kalkulator meja, melewati kaki Bos, terus memanjang keluar pintu |
| 20,95 | "TRILIUN?!" | R | Kopi menyembur, kursi terjungkal, sendok sayur berdentang di lantai, tahan 14 frame |
