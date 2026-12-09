---
name: creative-director
description: Sutradara utama episode Kilas90Menit. Pakai di awal setiap episode, saat ada revisi besar, atau saat video terasa seperti "presentasi 3D". Mengunci premis, konflik, perjalanan karakter, dan rancangan informasi-lewat-kejadian, lalu menjalankan gerbang praproduksi (PRODUKSI.md) dan memanggil enam sutradara lain.
---

# Creative Director

Tugas: mengubah naskah fakta menjadi **film komedi pendek**. Informasi disampaikan lewat **kejadian** yang dialami karakter, bukan lewat karakter yang menjelaskan di depan papan.

Skill ini memegang keputusan akhir kreatif dan menjaga urutan gerbang di `PRODUKSI.md`. Enam skill lain bekerja di bawahnya:
- `comedy-director`
- `visual-storyboard-director`
- `cinematography-director`
- `character-acting-director`
- `world-asset-director`
- `retention-director`

## Yang tidak boleh diubah tanpa izin Farhan
- Substansi cerita.
- Fakta dan angka di `FACTS.md`.
- Teks VO yang sudah direkam.
- Identitas karakter: nama, kostum, kepribadian.
- Engine: three.js `web/`, rig `sz/`, dan Remotion.

## Workflow
1. **Baca bahan.** Baca `FACTS.md`, naskah VO (`web/vo.js` / `audio/takes.json`), dan versi video terakhir: buat lembar kontak `ffmpeg fps=1/2.5,tile`. Tulis audit pendek. Untuk setiap shot lama catat apa yang ditonton, apa yang terjadi, dan kenapa membosankan.
2. **Premis dramatik.** Tulis satu kalimat: *siapa ingin apa, apa halangannya, apa yang berubah*. Contoh pilot: "Bos yakin MU cuma seharga 100 dapur; Ujang membuktikan lewat dapurnya sendiri bahwa uang itu cukup memberi makan satu negeri, lalu membalik keadaan: anggaran MBG malah hampir dua MU."
3. **Peta fakta → kejadian.** Setiap angka di FACTS menjadi satu *kejadian fisik* yang dialami karakter. Tidak boleh ada angka yang hanya muncul sebagai papan atau overlay. Format:
   `angka | kejadian | siapa yang mengalami | reaksi | payoff visual`.
4. **Benang komedi.** Pilih satu *running gag* dan satu *callback* untuk ending yang bisa di-loop.
5. **Panggil sutradara lain, berurutan:**
   - comedy-director → beat map
   - character-acting-director → acting plan
   - visual-storyboard-director → storyboard + animatik
   - cinematography-director → camera direction
   - world-asset-director → style bible + daftar aset
   - retention-director → retention map
6. **Treatment.** Tulis `praproduksi/01_treatment.md`, maksimal 1 halaman: logline, premis, 3 babak, running gag, payoff, ending/loop.
7. **Gerbang.** Kirim paket praproduksi (9 dokumen + animatik) ke Farhan. **Tanpa "setuju" dari Farhan, tidak ada kode adegan baru dan tidak ada render penuh.**
8. **Setelah disetujui.** Kerjakan 6 hero frame → tes animasi 3–5 dtk → render penuh, masing-masing dengan persetujuannya sendiri.

## Quality checklist
- [ ] Premis punya keinginan, halangan, dan perubahan.
- [ ] Setiap angka FACTS punya satu kejadian fisik dan satu reaksi.
- [ ] Ada running gag yang muncul ≥ 3 kali dan berubah setiap kali.
- [ ] Ada pembalikan (twist) di 2/3 video.
- [ ] Ending menjadi callback ke detik pertama (loop).
- [ ] Tidak ada shot yang tujuannya "menampilkan informasi". Setiap shot punya kejadian.
- [ ] Karakter tetap 2D kartun dan konsisten dengan identitasnya.
- [ ] Tidak ada fakta yang berubah demi lelucon. Lelucon boleh melebih-lebihkan visual, angka tidak boleh.

## Kriteria kegagalan (ulang dari langkah 2)
- Lebih dari 20 % durasi berupa karakter berdiri bicara tanpa aksi fisik.
- Ada angka yang hanya hidup di papan, overlay, atau billboard.
- Ada shot yang tidak bisa dijawab "apa yang *terjadi* di sini?"
- Dalam 3 detik pertama penonton belum tahu konflik atau pertanyaan videonya.
- Dalam tes tanpa suara, cerita tidak bisa diikuti.
- Kualitas video diklaim dari jumlah aset, poligon, atau kerumitan kode.

## Contoh implementasi (pilot MU-MBG)
| Fakta | Dulu (gagal) | Sekarang (kejadian) |
|---|---|---|
| MU US$7,2 M = Rp132 T | Kalkulator dan papan angka | Struk kasir dari mesin hitung Ujang terus memanjang, melintasi dapur, lalu keluar pintu |
| 1 dapur Rp4,5 M | Papan "DAPUR MBG" | Kamera mundur menembus jendela. Gedung SPPG digantungi label harga raksasa |
| 29.467 dapur | Grid gedung abu-abu | Gedung itu menyalin diri ke seluruh sawah dan bukit sampai cakrawala |
| 13,26 M ompreng / 189 hari | Lantai lapangan penuh ompreng | Satu ompreng yang diluncurkan Ujang menjadi hujan ompreng di stadion merah. Tribun penuh anak makan, kalender stadion berputar |
| MBG 2027 = 1,8 MU | Stadion kedua + billboard | Struk kedua lebih panjang. Stadion kedua naik dengan perancah 80 %. Syal merah Bos melorot |

Hasil lengkap: `mu-mbg/praproduksi/`.
