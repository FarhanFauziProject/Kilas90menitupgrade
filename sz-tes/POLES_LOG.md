# sz-tes — tes gaya "2D di dunia 3D" (ala Segment Zero), tanpa konten

- Mesin: three.js + kartu tokoh 2D digambar di kode (web/sz/cards.js), dunia gang Bandung (web/sets/gang.js),
  tekstur CC0 Poly Haven (web/tex), subtitle putih huruf kecil + kartu "KOMEN GAS".
- Referensi gaya hanya dipelajari; tidak ada frame/aset milik channel lain di folder ini.
- v1 (cloud, 30 fps) -> v2 tekstur asli + cahaya hangat + interior bengkel terang -> v3 blur latar lebih kuat,
  X merah berubah jadi centang, garis tokoh lebih tebal, bloom naik. Render v3: laptop (agen, GPU, 60 fps).
- v4: debu "puff" saat mendarat, kamera mengitari (S1, S7), crane naik (S4), miring makin tajam tiap pukulan (S5).
- v5: kamera serong dari atas + lensa lebar (kesan diorama), tokoh condong mengikuti kamera, DOF 64 titik lebih tebal,
  glow lembut seluruh gambar + hitam diangkat + kontras turun, kabut hangat; S2 jadi stopwatch raksasa (jarum 0->10 menit),
  S3 whip sungguhan, S4/S7 tokoh tidak tumpang tindih, S5 sudut rendah, S6 Ujang lari ke kamera + centang + hitungan 1..10.
  Suara dibuat ulang (detak tiap menit, langkah lari, ting tiap centang).
- v6: bayangan kebiruan + sorotan hangat (split-tone), lantai gang diisi (noda oli, daun, kerikil, ember, jeriken,
  kotak perkakas terbuka, kunci & obeng tergeletak, nampan oli, tutup got), X di S6 hanya di motor berikutnya yang masuk frame.
- v7: pembuka "swoop" dari atas gang turun ke Ujang (frame 0 tetap tajam, lalu motion blur), kepulan asap komik besar di tiap
  pukulan palu + guncangan lebih kuat, kamera "handheld" halus saat lari, whoosh di detik 0.
  v7b: asap pukulan tetap di titik pukul (sebelumnya ikut palu naik dan menutup wajah).
- Blender (mulai v8): web engine mengekspor dunia (GLB) + kamera/kartu tokoh/stopwatch per frame + overlay (efek & teks);
  Blender 5.3 Cycles (GPU laptop) merender dengan cahaya pantul asli, bayangan matahari lembut, DOF & motion blur kamera,
  langit HDRI Poly Haven (kloofendal_48d_partly_cloudy_puresky, CC0) diputar agar mataharinya searah matahari kita,
  AgX Punchy + bloom + kabut tipis + warna hangat/bayangan kebiruan. Tugas agen: blcek (storyboard) / blfull (video 30 fps).
- Uji shot banding (pribadi): web/shots_match.js = 5 shot yang komposisi/lensa/cahaya/blur-nya dicocokkan dengan 5 frame
  referensi, isi tetap milik kita (meja kerja + Bos, stopwatch, Ujang + ledakan dengan whip, motor + peti, kartu penutup).
  blender/job.json memilih shot list ini untuk tugas blcek; HAPUS job.json sebelum render video utama lagi.

## Uji dunia "pabrik" (5 Des 2026)
- Dunia baru dengan 4 zona: halaman rumah putih (A), halaman pabrik bata + cerobong (B), padang beku senja dengan deretan tank (C), ladang gandum + jalan tanah (D).
- Aset jadi: tank Panzer IV (Sketchfab, CC-BY 4.0, lihat CREDITS) dicat ulang zaitun/abu/putih musim dingin/pasir; properti Poly Haven CC0 (peti, meja, jeriken, ban, tong, tangga).
- Blender: langit per shot (siang = kloofendal, senja = belfast sunset) diputar mengikuti arah matahari shot; lampu matahari hangat rendah hanya di shot senja.
- Shot uji: `web/shots_dunia.js` (D1–D9), job: `blender/job.json` {"shots":"dunia"}. Hapus job.json lagi sesudah uji supaya blcek/blfull kembali ke video utama.
