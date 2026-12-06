# sz-look — lab gaya "2D di dunia 3D" (target: setara Segment Zero, karakter milik kita)

Tujuan: mengunci GAYA dulu (dunia, cahaya, garis tinta, blur, grading, kamera) sampai mendekati 1:1 dengan acuan,
baru setelah itu video dibuat. Belum ada konten di sini.

- Mesin: template skill `claude-animated-shorts` (MIT, lihat src/bridge/LICENSE-template.txt) tanpa Remotion,
  dijalankan di browser (`web/bundle.js`) dan dirender `render.py` di laptop (GPU), sama seperti sz-tes.
- `src/` = kode sumber; `web/bundle.js` dibuat Claude (esbuild) dan ikut di-push, jadi laptop tidak perlu Node.
- Frame acuan gaya TIDAK disimpan di repo ini (repo publik); perbandingan dikerjakan Claude di claude.ai.

Render hanya di laptop: tugas lewat AGEN (`jobs/antrian.json`, proyek `sz-look`, job `cek`) → `qa/sz-look-storyboard.jpg`.

## Ronde
- R0: baseline template apa adanya (jembatan 1831) — memastikan mesin jalan di laptop.
- R1: lab cahaya — 12 shot uji (dermaga, kota lebar, close-up wajah, sungai, taman) dengan cahaya siang / senja / MALAM
  (preset baru: cahaya bulan biru + jendela menyala hangat). Senja dibuat lebih hangat (R0 terlalu ungu), air siang lebih dalam.
- R2: malam — lampu jalan dengan genangan cahaya hangat di tanah, karakter ikut gelap di malam hari; senja: lantai tidak gosong
  lagi (saturasi turun), bayangan kurang ungu.
- R2b: karakter malam lebih gelap dan kebiruan; senja: sisi bayangan rumah diberi pantulan hangat (taman tidak ungu lagi).
- R3: dunia baru orisinal — jalan Strasbourg 1518 (rumah rangka kayu, jalan batu, alun-alun + panggung kayu, katedral satu menara),
  6 framing x siang/senja/malam, tokoh berpakaian zaman itu. Acuan gambar dari Farhan hanya untuk bentuk dan warna.
- R4: jalan dilebarkan + matahari diatur per dunia (siang/senja tidak serba bayangan), dinding samping rumah berangka kayu, framing
  penonton/close-up/sudut rendah diperbaiki, katedral lebih kaya dan lebih merah, topi datar anggota dewan.
- R5: senja dibuat hangat (bayangan tidak lagi ungu, matahari lebih tinggi), tokoh di shot lebar lebih dekat, Troffea di sudut
  rendah digeser ke tengah, kerudung wimple melingkar di bawah dagu.
- R6: jalur Blender (pendamping). Dunia Strasbourg diekspor ke GLB lalu dirender Blender 5.3 Cycles di laptop (cahaya pantul asli,
  bayangan lembut, langit HDRI) lewat tugas agen `blcek` -> qa/sz-look-bl-storyboard.jpg. Memakai ulang sz-tes/blender (HDRI di sana).
  Baru siang + senja (belum ada langit malam untuk Blender).
- R7 "Finalisasi" (Blender = mesin render akhir): garis tinta dari pass normal + depth di compositor, warna lebih jenuh, kabut dikurangi,
  dan MALAM (langit gelap, cahaya bulan, jendela menyala, lentera sebagai lampu sungguhan). three.js tetap untuk menyusun adegan + storyboard cepat.
- R8 Finalisasi: garis tinta diperbaiki (Laplace untuk depth, ambang normal dinaikkan: bintik hitam dan lantai menghitam di R7 hilang),
  malam dibuat biru (langit tidak hitam), lentera dan jendela diredupkan.
- R9 Finalisasi: malam dibuat biru (tanpa kabut hangat, gain dingin, bulan lebih kuat, lentera/jendela diredupkan), garis tinta ditebalkan,
  jubah anggota dewan tidak hitam pekat.
- R10 Finalisasi: garis tinta memudar mengikuti blur lensa (bintik hitam di area buram R9 hilang), malam sedikit lebih terang.
- R11: properti dunia (papan nama toko, 3 kios pasar beratap kain, sumur, peti, karung, tali jemuran), pose menari (miring + lompat),
  garis tinta 2 px, bulan sedikit diredupkan.
- R12: jemuran dipindah ke alun-alun (bentuk baju), framing baru "sudut pasar" (sumur, jemuran), sisi utara alun-alun ditutup rumah,
  Troffea di sudut rendah digeser; udara: kabut biru di siang, hangat di senja, biru gelap di malam (katedral tenggelam ke langit).
- R13: sudut rendah (Troffea ukuran sedang di kanan), framing penonton dibuat berlapis (dekat-tengah-jauh), sumur terlihat di sudut pasar,
  kabut siang dikurangi. Berikutnya: penilaian luar (ChatGPT, lihat ../gaya-final/KARTU_NILAI.md) pada 3 frame terbaik.

## Penilaian luar (ChatGPT, 6 Des): 4,4/10. Mulai sekarang ikut urutan PASS, satu hero shot dulu (jalan ke katedral).
- PASS 1a (lingkungan): rangka kayu, kusen, ambang dan daun jendela jadi geometri timbul; katedral dapat penopang, cornice, cincin
  jendela mawar, deretan kolom; di Blender semua mesh di-bevel + material lapuk (AO kotoran, variasi warna/roughness, bump dari tekstur).
- PASS 1b: P1a gagal di tinta (garis dari pass normal menangkap bump batu dan semua relief -> lantai berbintik hitam, rangka jadi massa
  hitam). Tinta sekarang hanya dari kedalaman (siluet), 1 px; bump dan kotoran AO dilemahkan.

## Produksi aset hybrid (mulai 6 Des, izin Farhan): aset eksternal legal + harmonisasi gaya, bukan prosedural murni.
- `assets/kandidat.json` = kandidat; `blender/aset.py` (job.json "mode":"aset") mengunduh yang lisensinya boleh komersial
  (token Sketchfab hanya dibaca di laptop, tidak dicetak/di-commit; unduhan di `assets/cache/`, git-ignored) dan merender lembar evaluasi.
- Pustaka lokal Poly Haven (Documents\PolyHaven, CC0) dipakai langsung dari laptop.
- Hybrid 1: material PBR Poly Haven per peran (batu jalan 2 set + bercak, plester, kayu, genteng, batu pasir merah), tong/peti/ember/keranjang/
  tangga/sapu/meja/kendi dari model Poly Haven (instancing), kaki tokoh menapak, langit kurang jenuh, garis 2 px + dihaluskan.
  Pustaka: assets/library.json. Katedral: tidak ada model Strasbourg utuh yang lisensinya boleh komersial (satu-satunya NC-SA, ditolak);
  portal asli hasil scan (CC BY, Renaud Toussaint) sudah diunduh, belum dipasang.
- Hybrid 2 (revisi hero): katedral dulu — portal scan Strasbourg dipasang (penempatan robust terhadap serpihan scan), menara bertingkat,
  serambi samping lebih dalam, balkon galeri, batu pasir yang terbaca dari jauh; palet plester dikembalikan (tekstur hanya detail);
  genteng diredam; lantai diratakan; langit di tengah; bayangan diangkat (fill/sky/exposure); 2 rumah hero Sketchfab menggantikan 2 rumah prosedural.
- Hybrid 2b: portal scan dipaskan ke bay tengah (5,9 m) — terlihat tapi warnanya masih abu pucat, belum menyatu dengan batu merah;
  batu pasir masih terbaca polos dari jauh. Palet/langit/genteng/lantai/bayangan membaik. Katedral BELUM lolos.
- Hybrid 3 (brief ChatGPT, nilai luar Hybrid 2 = 5,8): katedral dibangun ulang jadi geometri gotik modular (src/cathedral.ts), karakter
  dirombak (tinta cokelat, anggota badan meruncing, cel shading, pose "frenzy"), ink dari AOV (halo/gerigi/bintik hilang), jalan
  berpenghuni, komposisi A/B/C. Rincian: arsip/HYBRID3_CHANGELOG.txt. Menunggu penilaian luar; animasi penuh tetap diblokir.
- Hybrid 4 (brief ChatGPT, nilai luar Hybrid 3 = 8,0): pustaka 8 pose + rig akting (src/acting.ts), tes akting 10 dtk, warga dengan reaksi
  sendiri, kamera C1/B1/A1/D1/E1/F1, poles katedral (tracery menara, rose gotik, relief timpanum, archivolt, batu 3 skala), atap slate
  -> tanah liat, properti foto diratakan, bayangan kontak, 3 varian cahaya (dipilih: hangat). Rincian: arsip/HYBRID4_CHANGELOG.txt.
