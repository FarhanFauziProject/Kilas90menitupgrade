# G5c — tes animasi A1, A4, A6 (timing VO asli)

Video: `G5c_tes_A1_A4_A6.mp4` (9,7 dtk, 540×960, dirender agen laptop pakai GPU). Lembar kontak tiap 0,125 dtk di sekitar beat: `G5c_A1_pop.jpg`, `G5c_A1_wide.jpg`, `G5c_A4.jpg`, `G5c_A6_juggling.jpg`, `G5c_A6_kacau.jpg`. Angka di pojok = detik di film penuh.

## Yang dikerjakan
Alat akting baru (`web/sz/act.js`):
- pose berkunci yang selalu diinterpolasi, tanpa ganti pose mendadak
- antisipasi lalu overshoot
- recoil
- ganti ekspresi dengan kedip
- mata mengikuti benda
- rantai aksi lalu reaksi, dengan waktu reaksi dihitung dari penyebabnya

Properti bisa menempel ke titik tangan atau kaki karakter, dan bisa melambung di antara posisi kaki yang asli saat menendang.

- **A1**: Bos mengunyah sambil nonton HP. Ujang muncul pas "dijual" (merunduk dulu lalu melompat naik), satu tangan menepuk meja, tangan lain menunjuk ke bawah ke HP, alis sebelah naik. Bos langsung berhenti mengunyah, lalu cuma matanya yang melirik ke Ujang. Fokus pindah dari HP ke Ujang. Lalu kamera berputar cepat ke shot lebar: Ujang memberi isyarat tangan di "bangun berapa", lalu membuka tangan di "dapur", dan petugas melambaikan sodet sedikit terlambat.
- **A4**: Kamera setinggi lapangan dengan hujan ompreng tiga lapis. Ompreng pertama jatuh di depan lensa saat "belas", memantul dua kali, dan nasinya terciprat. Steward mengikuti ompreng dengan matanya, mengkeret sebelum kena, ompreng mental dari payungnya di "miliar", dan kamera mendekat ke dia. Ompreng berikutnya jatuh di kakinya di "ompreng".
- **A6**: Satu rantai sebab-akibat:
  1. #10 juggling paha ayam tiga kali dengan pede, matanya ikut paha ayam.
  2. Tendangannya kekencangan, paha ayam melambung tinggi lalu jatuh ke wajan.
  3. Api di wajan menyembur.
  4. #4 terlonjak mundur, sikunya menyenggol ompreng.
  5. #9 menyundul ompreng itu.
  6. Ekspresi #10 berubah dari pede ke kaget, panik, lalu malu.

## Batasan yang masih ada (jujur)
- A1: topi Ujang sedikit mengintip di balik HP sebelum dia muncul. Di shot lebar Ujang masih kecil.
- A4: ompreng yang kena payung kecil dan cepat, jadi bisa terlewat di layar HP. Wajah steward baru terbaca setelah kamera mendekat. Stadionnya masih placeholder, belum Old Trafford.
- A6: juggling masih rendah (setinggi lutut). Paha ayam yang masuk wajan baru terbaca di bagian lambungannya. Ompreng yang disundul #9 kecil. Nasi yang jatuh ke #10 hampir tidak terlihat. Setelah kaget, #10 mengangkat dua tangan cukup lama.
- Ini tes, bukan render final. `mu-mbg/blender/job.json` (shots_tes3 + tes3.m4a) harus dihapus sebelum render video penuh.

Kualitas tidak saya nilai sendiri. Menunggu persetujuan visual Farhan.
