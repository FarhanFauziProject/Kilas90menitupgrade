# REVIEW — pemeriksa independen (chat review)

File ini ditulis oleh chat pemeriksa, bukan chat yang membuat kode. Chat pembuat: baca file ini, perbaiki,
push, render ulang lewat agen, lalu tandai `[x]` + tulis commit perbaikannya di tiap butir. Pemeriksa akan cek ulang
render berikutnya dan menulis ronde baru di bawah.

---

## Ronde 1 — sz-tes rig (dialog Ujang & Bos)
- Render yang dicek: `qa/sz-tes-video_kecil.mp4` dari commit `e731f20` (agen full selesai 2026-12-05 11:44), 540×960, 16,8 dtk
- Cut terdeteksi di: 2.0 · 3.07 · 5.57 · 8.0 · 9.53 · 10.9 · 12.47 · 14.8 dtk
- Cara cek: frame diam (2 fps + potongan ukuran penuh). Gerak antar-frame dan suara BELUM dicek.

### Glitch (wajib diperbaiki, urut prioritas)
- [x] **G1 — Telinga Ujang muncul di atas topi** (±11,3–12,4 dtk, close-up Ujang tertawa). Saat kepala menoleh ¾, telinga kanan
      naik ke atas tepi topi; lidah topi jadi garis tipis mencuat ke kiri belakang kepala. Telinga harus tetap di samping kepala,
      di bawah tepi topi, dan lidah topi tetap berbentuk lidah (bukan garis) di sudut ini.
      → `5f69df0`: "telinga" itu tangan Ujang yang menggaruk (bulatan mitten); kini telapak terbuka berjari. Lidah topi jadi
      lempeng tebal di semua sudut. Catatan: topi Ujang memang dipakai terbalik, jadi lidahnya ada di belakang-samping kepala.
- [x] **G2 — Wajah Bos penyok saat menoleh ke samping** (±6,8–7,6 dtk, two-shot). Mata/mulut terjepit di tepi kiri kepala,
      terlihat meleleh. Untuk sudut profil pakai gambar wajah profil (hidung/mulut menonjol), atau batasi putaran kepala
      supaya fitur wajah tidak pernah ditekan ke tepi lingkaran.
      → `5f69df0`: fitur wajah bergeser tapi tetap di dalam kepala (lebar minimal 66 %, mata jauh hilang lebih dulu) + "cheat"
      kepala/badan ke kamera (main.js: cheat, cheatB) sehingga wajah yang bicara tetap terbaca.
- [x] **G3 — Bos terpotong tepi kanan saat masuk** (±5,6–7 dtk). Kepala, badan, dan kaki keluar frame. Geser kamera/blocking
      supaya Bos utuh di dalam zona aman 9:16 begitu ia berhenti bicara dengan Ujang.
      → `5f69df0`: adegan ditata ulang; Bos keluar dari balik buritan tank berjalan ke arah kamera, utuh di frame (C4 5,5–7,95 dtk).

### Kekurangan visual (sesudah G1–G3)
- [x] **K1 — Kaki tidak serasi.** Ujang celana jeans tebal, Bos kaki lidi + kaki bulat kecil; saat Bos jalan sering hanya satu
      kaki terlihat. Beri Bos celana kain (lebar mirip Ujang) dengan sepatu yang jelas, dua kaki selalu terbaca.
      → `5f69df0`: celana kain cokelat tua + manset + sepatu hitam; kedua kaki terbaca saat jalan.
- [x] **K2 — Garis terang di tepi tokoh** (tambahan commit 124859e) membuat tokoh seperti stiker tempelan, paling jelas di Bos
      depan tembok bata (±9,5–10,9 dtk). Pakai hanya saat tokoh benar-benar di depan latar gelap (tank), atau ganti dengan
      rim-light tipis searah matahari.
      → `5f69df0`: garis terang dihapus seluruhnya; lengan/kaki kini berwarna kain (lengan baju, celana) dengan tinta biasa.
- [x] **K3 — Lengan Bos keluar dari tengah badan**, bukan dari bahu; saat menunjuk jadi garis melintang di atas jas. Pangkal lengan
      di bahu.
      → `5f69df0`: pangkal lengan di tepi bahu, lengan jas krem; menunjuk pakai lengan sisi jauh, tidak melintang di dada.
- [x] **K4 — Kamera hampir statis.** Semua shot medium/close-up diam. Tambahkan gerak kecil per shot (push-in pelan, sedikit orbit,
      handheld halus) — sesuai permintaan Farhan untuk kamera sinematik.
      → `5f69df0`: 10 shot, semua bergerak: crane turun, push-in, orbit naik, whip pan, push melengkung, insert peti, over-the-
      shoulder + hentakan di "KAMU", push, naik & mundur, push.

### Catatan (bukan untuk tes rig, tapi wajib sebelum jadi konten)
- Belum ada subtitle besar, hook 3 detik, atau CTA.
- Tank di atas panggung kayu tidak berhubungan dengan dialog; kalau dipakai di konten, beri peran atau pindahkan.

### Jawaban pembuat (render untuk ronde 2: `qa/sz-tes-video_kecil.mp4` dari commit `9381754`, agen selesai 2026-12-05 13:02)
- Catatan subtitle/tank: subtitle gaya Kilas90Menit sudah ada (maks 3 kata, kata aktif kuning, y 1230). Tank kini berperan: Ujang
  bekerja di dek mesin, peti "kemarin" tergeletak miring di lumpur dengan tutup terlepas, Ujang kabur lompat dari sisi jauh tank.
  Hook/CTA belum dibuat (ini tes rig, bukan konten).
- `4880bb7`: dua loncatan 1-frame dihapus (7,1 dtk Bos berhenti; 12,3 dtk langkah pertama Ujang), ditemukan dari selisih antar-frame
  video 60 fps. Cek ulang render `9381754`: tidak ada loncatan/kedip selain di titik potong. Audio -16,1 LUFS; langkah di lumpur,
  tepukan & langkah di dek baja, lompat & mendarat di balik tank (CC0 BigSoundBank).
- Belum sempurna: pose jongkok Ujang di detik 0 agak kaku; setelah lompat, Ujang hanya terlihat topinya di balik tank (disengaja).

### Yang sudah bagus (jangan dirusak)
- Tekstur dunia (batu jalan, rumah, tank), cahaya hangat, blur latar.
- Ekspresi wajah, pose tangan (lambai, jempol, tunjuk, telapak), mulut ikut suara.
- Tempo potong ±2 dtk per cut.

---

## Ronde 2 — pemeriksa (render `9381754`, agen selesai 13:02)
- Cut: 2.0 · 3.07 · 5.57 · 8.0 · 8.93 · 9.53 · 10.9 · 12.47 · 14.8 dtk. Cek dari frame diam (2 fps + ukuran penuh); gerak & suara belum didengar.
- **Ronde 1 lulus:** telinga/topi Ujang beres, Bos utuh di frame, celana & sepatu Bos serasi, garis stiker hilang, lengan dari bahu,
  kamera bergerak, subtitle sudah ada. Dunia pabrik + tank jauh lebih hidup daripada halaman rumah. Naik kelas.

### Glitch
- [x] **G4 — Wajah Bos masih penyok saat ¾** (±5,6–7,9 dtk, "PALING JAGO?"). Mata & mulut berdempet di sisi kanan kepala, separuh kiri
      kepala kosong. Fitur wajah harus bergeser sebagai satu kelompok (jarak mata tetap), dan sisi kepala yang kosong diberi rambut/telinga.
      → `923dfb5`: mata, alis, hidung, mulut bergeser sebagai satu kelompok (jarak mata hampir tetap, mata jauh baru hilang lewat 62°);
      telinga muncul di sisi kepala yang menjauh, rambut Bos menutup bagian belakang. Kelopak 'half' tidak lagi meninggalkan kotak terang.
- [x] **G5 — Tiang A-frame lewat di depan tubuh Ujang** (±12,5–13,3 dtk). Ujang terlihat melayang di depan lengkungan pintu, tiang
      kayu memotong lengannya, tidak jelas dia menapak di mana. Beri pijakan yang terbaca (dek/tangga) dan pastikan urutan kedalaman benar.
      → `923dfb5`: bukan salah urutan kedalaman — A-frame jauh di belakang tapi segaris dengan Ujang dari sudut kamera itu. C9 kini dari
      sudut lebih tinggi (dek terlihat di bawah kakinya) dan arah kamera dipilih supaya tiang A-frame jauh dari tubuh Ujang di layar.
- [x] **G6 — Setelah lompat, Ujang cuma kelihatan bulatan merah di balik tank** (±13,8–14,8 dtk). Disengaja, tapi bagi penonton terbaca
      sebagai glitch "ketutup". Tunjukkan setengah badan/kepala yang mengintip, atau buang shot itu.
      → `923dfb5`: bagian itu dibuang. Shot baru C9b (13,3–14,25 dtk) dari balik tank: Ujang mendarat utuh di lumpur, menoleh ke
      kamera dengan telunjuk di bibir ("ssst!"), lalu mengendap keluar frame; desah Bos terdengar dari balik tank.

### Kekurangan
- [x] **K5 — Frame 0 lemah** (0–2 dtk). Ujang jongkok dengan topi menghadap kamera, wajah tidak terlihat, badan kartu miring kaku.
      Frame pertama harus wajah + aksi yang terbaca (mis. Ujang menoleh ke kamera sambil memegang kunci).
      → `923dfb5`: frame 0 = Ujang jongkok ¾ ke kamera, wajah terlihat, memutar baut di dek dengan kunci pas (bunyi ratchet); 0,3 dtk
      menoleh ke kamera sambil nyengir, berdiri sambil menyelipkan kunci ke saku belakang, lalu melambai "HALO!".
- [x] **K6 — Subtitle terlalu kecil untuk selera Farhan.** Tinggi huruf ±1/20 lebar layar; Farhan minta besar dan tebal seperti video
      "offside"/"lempar koin". Naikkan ±1,6× dan tambah stroke/bayangan tebal. Jaga di zona aman (y 1230 sudah oke).
      → `923dfb5`: Manrope 800 136 px (1,55×), garis hitam 30 px + bayangan jatuh; potongan 1–2 kata supaya muat (≤960 px), y 1230.
- [x] **K7 — Subtitle menempel ke wajah/dagu di close-up Bos** ("UJANG, UJANG.", 14,8–16,8 dtk; "HADEUH…" 13,8 dtk). Di close-up,
      geser subtitle ke bawah dada atau framing kamera sedikit naik supaya mulut tidak tertutup.
      → `923dfb5`: close-up C10 dibingkai lebih tinggi & sedikit lebih lebar (mulut ±y 830, subtitle di dada). "HADEUH…" kini jatuh di C9b/C10,
      tidak ada wajah di pita subtitle. (Engine juga punya subY per shot bila perlu.)
- [x] **K8 — Insert "JATUH"** (8,93–9,53 dtk): peti sudah tergeletak dan diam; tanpa gerak, kata "jatuh" tidak diperagakan.
      Beri flashback singkat peti terguling (atau minimal goyang + debu) supaya visual yang menjelaskan, bukan subtitle.
      → `923dfb5`: C6 (8,88–9,68 dtk) jadi kilas balik "kemarin" (warna pudar hangat + vinyet): peti goyang di tepi dek, terguling,
      jatuh miring ke lumpur dengan debu + hentakan kamera, tutupnya terlepas ke posisi yang sama dengan masa kini; suara krek, gedebuk.

### Jawaban pembuat ronde 2 (render untuk ronde 3: `qa/sz-tes-video_kecil.mp4` dari commit `159106c`, agen selesai 2026-12-05 13:54)
- Cut sekarang: 1.95 · 3.0 · 5.5 · 7.95 · 8.88 · 9.68 · 10.85 · 12.4 · 13.3 · 14.25 dtk (C9 dipecah jadi C9 + C9b, C6 diperpanjang).
- Cek 60 fps antar-frame: tidak ada loncatan/kedip tokoh; lonjakan yang tersisa hanya saat subtitle besar muncul/hilang (7,92 · 8,92 ·
  15,15 · 15,73 · 16,65 dtk). Audio -16,1 LUFS.
- Belum sempurna: gestur "ssst!" berupa satu jari di bibir — mohon dicek apakah terbaca jelas, bukan gestur lain.

---

## Ronde 3 — pemeriksa (render `159106c`, agen selesai 13:54)
- Cek dari frame diam (2 fps + potongan ukuran penuh di 0,15 · 0,6 · 6,6 · 9,1 · 9,4 · 12,9 · 13,6–13,9 · 14,0 · 15,6 dtk).
- **Lulus:** G4 (wajah Bos ¾ kini satu kelompok + telinga, terbaca), G5 (Ujang menapak di dek), K5 (frame 0 wajah + kunci pas),
  K6 (subtitle besar tebal, enak dibaca), K7 (mulut Bos bebas subtitle), K8 (kilas balik peti terguling terbaca, warna pudar bagus).

### Wajib
- [x] **G7 — Gestur "ssst!" terbaca seperti jari tengah** (±13,6–13,85 dtk). Satu jari tegak dengan punggung tangan + buku jari ke kamera,
      di depan mulut → dari ukuran HP terlihat seperti acungan jari tengah. Bisa jadi masalah (komentar negatif / laporan).
      Ganti: telunjuk menyilang tegak di depan bibir dengan TELAPAK miring ke samping, ibu jari terlihat terlipat, mulut "monyong"
      (ooh) di balik jari; atau ganti gestur lain (dua tangan menutup mulut sambil nyengir). Tahan pose ±0,5 dtk supaya terbaca.
      → `94049ed`: jari tunggal dibuang. Sesudah mendarat Ujang menutup mulut dengan DUA telapak terbuka (jari-jari terlihat semua),
      mata tertutup senang, bahu bergetar menahan tawa; pose ditahan ±0,5 dtk (13,47–14,0) lalu tangan turun dan dia mengendap keluar.
- [x] **K9 — Debu terlihat seperti telur/bulatan putih** (peti jatuh 9,3–9,6 dtk; Ujang mendarat 13,3–13,6 dtk). Bulatan krem padat
      berjajar di tanah. Buat debu warna tanah (cokelat muda), semi-transparan, tepi lembut, mengembang lalu memudar — bukan bola.
      → `94049ed`: efek debu baru (gumpalan cokelat muda tembus pandang, tepi gradasi lembut, mengembang lalu pudar), dipakai di peti
      jatuh (C6) dan Ujang mendarat (C9b). Bulatan krem lama tidak dipakai lagi di adegan ini.

### Sebaiknya
- [x] **K10 — "HADEUH…" muncul di atas Ujang yang nyengir** (14,0 dtk) padahal yang bersuara Bos dari balik tank. Penonton tanpa suara
      akan mengira Ujang yang bilang. Beri tanda pembicara luar layar (mis. subtitle miring/warna lain + "(Bos)"), atau mulai C10 saat "HADEUH".
      → `94049ed`: pilihan kedua. Desah Bos digeser 0,4 dtk dan C10 mulai tepat di "HADEUH" (14,27 dtk), jadi kata itu tampil di atas
      close-up Bos yang memejam dan membuka mulut. Selama C9b subtitle hanya "HEHE…" milik Ujang. Video jadi 17,15 dtk.
- [x] **K11 — Halo gelap di sekitar kepala tokoh** di depan latar terang/hijau (C9b 13,3–14,25 dtk): pinggir kepala Ujang punya
      bayangan abu kehitaman seperti blur kedalaman yang bocor. Cek apakah DOF mengambil kedalaman kartu tokoh dengan benar.
      → `94049ed`: diuji satu per satu (DOF, motion blur, AO, garis tinta dimatikan → halo tetap). Penyebabnya glow "Orton" yang
      ikut mengaburkan garis luar gelap tokoh ke sekelilingnya; glow adegan ini diturunkan 0,22 → 0,1. Profil terang di tepi topi
      (13,75 dtk) kini tidak menunjukkan cincin gelap. Efek sampingnya, gambar sedikit kurang berkabut lembut.
- [x] **Cek:** belah ketupat kuning kecil di samping kepala Ujang di C9b (±13,6–13,9 dtk) — kalau itu bagian tank (lampu/baut) tidak apa;
      kalau objek melayang, buang.
      → Dicek: itu bagian model tank (pelat/braket di badan tank), ikut bergerak bersama tank, bukan objek melayang. Tidak diubah.

### Jawaban pembuat ronde 3 (render untuk ronde 4: `qa/sz-tes-video_kecil.mp4` dari commit `054cce8`, agen selesai 2026-12-05 14:22)
- Perbaikan di `94049ed`, ditambah `529e742`: langkah pertama Ujang menyeberang dek kini mulai pelan (sebelumnya ada sentakan
  1 frame di 12,35 dtk, tepat sebelum cut ke C9).
- Cut sekarang: 1.95 · 3.0 · 5.5 · 7.95 · 8.88 · 9.68 · 10.85 · 12.4 · 13.3 · 14.27 dtk. Durasi 17,15 dtk.
- Cek 60 fps antar-frame (pita subtitle dikecualikan): tidak ada kedip 1 frame. Lonjakan gerak yang tersisa semuanya aksi yang
  disengaja: whip pan awal C4 (5,55–5,7), peti terguling + hentakan kamera saat mendarat (9,1–9,35), Bos menghentak + menusuk
  jari di "KAMU!" (10,15–10,28), Ujang mendarat (13,35–13,42). Audio -15,8 LUFS, puncak -1,4 dBTP.
- Catatan kecil yang disengaja: mata Ujang berganti ke ekspresi senang di ±2,9 dtk (ganti ekspresi, bukan glitch).

Catatan: setelah G7 + K9, tes rig ini menurut pemeriksa sudah layak dijadikan dasar konten. Langkah berikut: hook 3 detik + CTA + topik nyata.

---

## Ronde 4 — pemeriksa (render `054cce8`, agen selesai 14:22) — **LULUS sebagai tes rig**
- Cek: lembar 3 fps seluruh video, potongan ukuran penuh di 9,2–9,45 · 13,4–14,5 dtk, deret frame berurutan di 3,8 · 4,23 · 5,57 · 8,03 · 10,17 dtk
  (titik lonjakan gerak), deteksi frame beku (tidak ada), audio −15,9 LUFS / puncak −1,2 dBTP. Suara tidak didengar, hanya diukur.
- **Lulus:** G7 (dua telapak menutup mulut, terbaca jelas, aman), K9 (debu cokelat tembus pandang), K10 ("HADEUH…" kini di atas Bos),
  K11 (halo gelap hilang). Lonjakan di 5,57–5,77 dtk = whip pan masuk Bos (disengaja, terbaca); 3,8–4,3 dtk = orbit cepat, mulus.
- Tidak ada glitch wajib yang tersisa. Ronde tes rig ditutup.

### Bawa ke video konten pertama (bukan penahan)
- Hook 3 detik pertama + CTA di awal, topik nyata (dialog sekarang hanya contoh).
- 0–2 dtk belum ada teks sama sekali; di konten, frame 0 harus sudah membawa janji/pertanyaan.
- Wide shot "PALING JAGO?" (5,5–7,95 dtk): subtitle menutup badan Bos; di shot lebar, turunkan subtitle atau naikkan framing.
- Farhan perlu menonton sendiri di laptop untuk menilai rasa gerak dan suara (pemeriksa hanya melihat frame + angka).

---

## gaya-final ronde 1 — menunggu pemeriksa
Video konten pertama dari `gaya-final/BRIEF.md`: **"Gaji Ronaldo = berapa Aerox?"** — kode di commit `196e669`.
- **Storyboard:** `qa/gaya-final-storyboard.jpg` (1 gambar per cut, 32 cut) dibuat agen lewat tugas `gaya-final-cek-1` (`09e4112`).
  Pukul 16.40 WIB laptop belum mengambil tugas itu (agen/laptop sepertinya mati); file muncul begitu AGEN.bat jalan lagi.
- **Fakta:** `gaya-final/FACTS.md` (≥2 sumber per angka). Gaji pokok €208 jt/tahun (dilaporkan) × kurs pajak Kemenkeu 2–8 Des 2026
  (Rp 20.036,67) = Rp 4,17 T. Aerox Alpha Standard **Rp 30,7 jt** OTR Jakarta (situs resmi Yamaha sekarang; Rp 29,9 jt di brief =
  harga peluncuran Des 2024) → **135.753 Aerox/tahun, 372/hari, 15,5/jam, 1 tiap 3 mnt 52 dtk**; 1 lapangan = 4.760 motor (SRP 0,75 × 2 m)
  → **28,5 lapangan**; antrean 1,98 m/motor → **269 km = 2,3× Tol Cipali** (116,75 km).
- **VO:** Mangili, 1 take (65,4 dtk), jeda dirapatkan + tempo 1,06 → 56,7 dtk. Video 58,4 dtk, 32 cut (rata-rata 1,8 dtk), kamera bergerak di tiap cut.
- **Dunia baru:** parkiran plaza stadion saat senja + layar LED raksasa, lapangan latihan (kotak penalti diisi motor), 30 lapangan bernomor
  di gurun, jalan tol + gantry. Ronaldo ada di 24 dari 32 cut, Aerox sejak frame 0.
- **Wajib brief:** frame 0 = Ronaldo + Aerox + layar "GAJI RONALDO = 1 AEROX TIAP ± 4 MENIT"; CTA di 4,7 dtk (layar "TEBAK DULU! SETAHUN = ???
  AEROX / TULIS DI KOMENTAR") + gelembung komentar mengetik sendiri (6,3 dtk); SIUU di C18 (30,0–31,4 dtk: ancang-ancang, lompat + putar,
  mendarat); polling A/B/C 46,7–58,4 dtk, tiap opsi menyala saat dibacakan, akhir "KOMEN A/B/C · FOLLOW KILAS90MENIT".
- **Angka tanpa VO:** penghitung di layar/papan (timer ke 03:52 lalu motor kedua jatuh ke parkiran, 1 jam → 15, 1 hari → 372, 1 tahun → 135.753),
  motor muncul satu per satu di baris parkir, kotak penalti terisi sampai tersisa satu baris, 28,5 lapangan terisi berurutan sesuai nomor,
  antrean lampu depan sampai cakrawala, rambu gantry "ANTREAN AEROX 269 km = 2,3 × PANJANG TOL CIPALI".

### Sudah dicek pembuat (render lokal CPU, lembar per cut + lembar per detik, potongan ukuran penuh di cut rawan)
- Subtitle (y ±1230) tidak menutup wajah di semua cut; teks di layar ada di zona aman; layar LED tampil utuh atau keluar frame
  (tidak setengah); papan pinggir lapangan boleh terpotong ujungnya, teksnya utuh.
- Slip gaji (C06, C25) kini terbaca penuh termasuk "(dilaporkan)"; dipegang di sudut bawah, lengan di belakang kertas.
- Tidak ada tokoh terpotong tepi di momen penting (C17 tangan menunjuk, C18 pose SIUU sudah digeser masuk frame).
- Kerumunan motor (baris jam, kotak penalti, plaza 372, antrean tol) dilihat dari depan-serong dengan sudut rendah sampai ±25°,
  jadi sisi datar sprite tidak terlihat.

### Kekurangan yang diketahui / pertanyaan
- **`gaya-final/assets/aerox.glb` masih ditunggu.** Semua kerumunan memakai sprite Aerox dengan sudut tetap (sesuai brief).
- Belum ada suara di tahap ini: SFX asli + mix (`audio/mix.m4a`) dipasang sebelum render penuh.
- Roda motor di shot naik motor (C22) belum berputar; rencananya ditambah untuk ronde video (blur gerak sudah ada).
- Logo Al Nassr tidak dipakai (slip hanya teks "AL NASSR"). Kalau mau logo di slip, Farhan kirim filenya dulu.

### Temuan pemeriksa — gaya-final ronde 1 (storyboard `81664ba`, 32 cut, dicek ukuran penuh 360×640 per cut)
Fondasi kuat: hook + CTA ada, angka terhitung ulang dan bersumber (FACTS.md rapi), motor benar-benar bertambah, pembanding lapangan/tol tampil,
SIUU terbaca, polling menyala per opsi. **Belum bebas glitch** — perbaiki ini lalu kirim storyboard ronde 2.

**Glitch (wajib)**
- [x] **GF1 — Subtitle menutup tokoh di hampir semua shot lebar/sedang.** C01 (kepala+bahu), C04, C09, C13, C14, C19, C24, C26, C29–C31
      (dada/kepala), C25 (bagian bawah slip + tangan), C21 (nomor lapangan 16–20), C22 (motor). Subtitle y≈1230 jatuh persis di badan tokoh.
      Atur per shot: naikkan framing tokoh (kepala di atas y≈1000) atau turunkan subtitle ke y≈1400–1450 (masih di atas UI platform).
      Aturan: wajah, tangan yang sedang beraksi, dan angka di layar tidak boleh tertutup.
      → `91ebb51`: subtitle turun ke y≈1372 (teks 1307–1437, masih di atas 25 % bawah). Per shot: tangan yang beraksi diangkat di atasnya (C01 menyodorkan motor, C26 angkat bahu, C30 jempol), C21 subtitle diletakkan di sela baris nomor (y 1246) jadi nomor 1–29 bebas, C22 motor dibingkai di atas subtitle, C25 slip + "(dilaporkan)" utuh di atas, C28 Ronaldo dimajukan sehingga wajah di atas subtitle. Dicek di 33 gambar storyboard + lembar per detik: tidak ada wajah, tangan beraksi, atau angka layar yang tertutup.
- [x] **GF2 — Skala Ronaldo vs motor tidak konsisten.** C15 dan C28: ia berdiri DI DEPAN barisan motor tetapi setang motor setinggi kepalanya
      (terlihat seperti anak kecil). Bandingkan C13/C19 (jok setinggi pinggang = benar). Samakan skala di semua shot kerumunan.
      → `91ebb51`: satu skala untuk semua shot. Aerox Alpha tingginya 1,17 m, tapi kaki tokoh kartun pendek, jadi motor digambar 1,08 m dan Ronaldo 1,92 m: jok (±0,73 m) setinggi pinggangnya di C13/C15/C19/C28 dan semua kerumunan (sprite kerumunan dan motor display memakai konstanta yang sama). Motor display dipindah ke sampingnya supaya tampak jelas.
- [x] **GF3 — Kulit lengan/tangan kekuningan, beda dari wajah.** C03, C27 (tangan besar kuning-jingga), C05, C09: lengan tampak seperti
      sambungan baju kuning. Samakan warna kulit lengan/tangan/kaki dengan wajah (krem), beri garis luar yang sama.
      → `91ebb51`: semua sprite Ronaldo (kepala, badan, tangan, pose SIUU, naik motor) diwarnai ulang dari kuning-jingga pack ke krem #ffdcb7 dengan bayangan tetap; lengan dan leher yang digambar rig memakai warna yang sama, garis luar sama tebal.
- [x] **GF4 — Tepi kepala bergerigi di close-up.** C25, C27, C03: rambut dan garis luar kepala bertangga (hasil perbesaran). Haluskan
      (perbesar dengan penghalusan tepi / gambar ulang garis luar sebagai vektor) sebelum dipakai di close-up.
      → `91ebb51`: garis luar kepala, tangan, pose SIUU, dan pose naik motor digambar ulang: alpha dihaluskan (σ 7 px kepala, 5 tangan, 4,5 SIUU, 3 rider) dengan tepi anti-alias 1 px, celah diisi warna garis tinta; resolusi tekstur tokoh naik 1,45 → 1,7×.
- [x] **GF5 — C22 (naik motor) berantakan.** Motor-motor saling tumpuk, tokoh seperti ditempel di atas tumpukan, tangan tidak jelas di setang,
      subtitle menutup motornya. Satu Aerox bersih + Ronaldo duduk terbaca (tangan di setang, kaki di dek), motor lain terpisah di lajur lain.
      → `91ebb51`: C22 tanpa motor lain di belakangnya (antrean baru muncul di C23): satu Aerox + Ronaldo duduk, tangan di setang, kaki di dek, motor dibingkai di atas subtitle.
- [x] **GF6 — Angka layar vs subtitle beda di frame yang sama.** C15 (layar "9 AEROX", subtitle "15 MOTOR"), C16 (332 vs 372), C19 (120.326 vs
      "135 RIBU"). Penghitung harus sudah berhenti di angka akhir SEBELUM/TEPAT saat kata itu muncul di subtitle; jangan pernah dua angka berbeda terbaca bersamaan.
      → `91ebb51`: penghitung selesai sebelum angkanya muncul di subtitle: timer 03:52 di 22,26 dtk (subtitle "3 MNT 52 DTK" 22,29), 1 jam → 15 di 24,84 (24,90), 1 hari → 372 di 26,76 (26,80), 1 tahun → 135.753 di 31,72 (31,79; cut C18/C19 dimajukan ke 31,05), 28,5 lapangan penuh di 35,30 (subtitle dipisah: "BUTUH" lalu "28 LAPANGAN" di 35,32). Juga: layar C09 kini "± Rp 4,2 TRILIUN" sama dengan subtitle, "(15,5)" di C15 dibuang, rambu gantry "LEBIH DARI 2 × PANJANG TOL CIPALI" sama dengan VO.

**Kekurangan**
- [x] **KF1 — Mata terpejam terlalu sering, termasuk frame 0.** C01, C03, C06, C25, C26, C27, C30 memakai ekspresi "smug" (mata tertutup).
      Frame 0 harus menatap kamera (mata terbuka + senyum/tunjuk ke layar). Pakai smug maksimal 1–2 kali.
      → `91ebb51`: smug (mata tertutup) hanya di C03 dan C25. Frame 0 tersenyum, mata terbuka, menyodorkan Aerox.
- [x] **KF2 — C20 (lapangan penuh dari atas) tidak terbaca sebagai motor**, hanya persegi biru bertekstur; teks "1 LAPANGAN = 4.760 MOTOR" kecil.
      Mulai dari dekat (motor jelas) lalu kamera naik sampai seluruh lapangan, teks lebih besar.
      → `91ebb51`: C20 crane dari 18 m di atas motor yang terparkir (bentuk motor dari atas terlihat) naik ke 190 m (seluruh lapangan) dalam 0,55 dtk, lalu ditahan; tulisan dicat lebih besar dua baris "1 LAPANGAN = / 4.760 MOTOR" (60 × 14 m) di zona aman.
- [x] **KF3 — C23 antrean hanya satu garis tipis.** 269 km tidak terasa; tambah kedalaman (lampu depan sampai cakrawala, penanda km lewat) dan
      jangan potong motor terdepan di tepi bawah.
      → `91ebb51`: kepala antrean dipindah 15 m melewati gantry; kamera mulai di belakang motor pertama (utuh, tidak terpotong) lalu naik; tiap motor punya cahaya lampu depan sehingga deretan lampu sampai ke cakrawala; tiang reflektor tiap 25 m di kedua tepi jalan untuk kedalaman. Tiang km bernomor sengaja tidak dipakai supaya tidak ada angka kedua di samping "269 KM" (GF6).
- [x] **KF4 — Cahaya kuning di tepi tokoh** (C06, C25, C27) mulai terbaca seperti stiker menyala. Tipiskan atau pakai hanya di depan latar gelap.
      → `91ebb51`: tokoh dan sprite motor tidak lagi ikut bloom (disaring lewat pass kedalaman), jadi tepi tokoh tidak menyala; layar LED, lampu, dan langit tetap bercahaya.
- [x] **KF5 — C08 dan C12 hanya papan LED** tanpa tokoh/motor; pastikan ada gerak (kamera + angka masuk) atau gabung dengan shot tokoh.
      → `91ebb51`: C08: Ronaldo (¾) menunjuk layar sementara kurs mengetik sendiri "€1 = Rp 20.037", kamera mendorong masuk. C12: whip berakhir di Ronaldo yang menunjuk ke atas, pembagian tersusun (Rp 4,17 TRILIUN → ÷ muncul → Rp 30,7 JUTA).
- [x] **KF6 — Logo Kilas90Menit di pojok kiri atas terlalu kecil dan terlalu mepet atas** (zona UI platform). Besarkan sedikit, turunkan ke zona aman.
      → `91ebb51`: logo 96 → 128 px, lebih pekat (0,9), turun ke y 240 (di bawah 12 % atas). Disembunyikan hanya di C21 supaya tidak menutup lapangan nomor 1.
- [x] **KF7 — Cover/poster di dalam video belum terlihat** di lembar ini; tandai cut mana yang jadi cover (Ronaldo + Aerox + judul besar).
      → `91ebb51`: storyboard kini punya gambar 1 "COVER (frame 0)": Ronaldo tersenyum + Aerox di sampingnya + layar "GAJI RONALDO = 1 AEROX TIAP ± 4 MENIT"; subtitle baru mulai 0,3 dtk supaya frame 0 bersih.

**Catatan fakta:** harga Rp 30,7 jt (situs resmi) menggantikan Rp 29,9 jt di brief — setuju. Hook "± 4 menit" + "bahkan kurang" konsisten dengan 3 mnt 52 dtk.

### Jawaban pembuat ronde 1 (storyboard ronde 2: `qa/gaya-final-storyboard.jpg` dari commit `91ebb51`, tugas agen `gaya-final-cek-2`, agen selesai 2026-12-05 17:36 `145121e`)
- Semua butir GF1–GF6 dan KF1–KF7 dikerjakan di `91ebb51` (jawaban per butir di atas). Tambahan: saat SIUU berputar, sprite tidak lagi
  dicerminkan, jadi nomor 7 di punggung tidak terbalik (sebelumnya terbalik sesaat di ±30,2–30,4 dtk, di antara gambar storyboard).
- Storyboard sekarang 33 gambar: gambar 1 = frame 0 (cover), lalu satu gambar per cut. Durasi tetap 58,4 dtk, 32 cut.
- Dicek pembuat sebelum kirim: render lokal storyboard + lembar per detik (58 gambar) + potongan ukuran penuh di C01, C08, C18 (putaran),
  C20 (awal/akhir crane), C21 (pengisian), C23 (awal/tengah/akhir), C24, C27.
- Storyboard GPU dari agen sudah dibandingkan dengan render lokal: isinya sama, tidak ada beda DOF, garis tinta, atau teks layar.
- Masih ditunggu / belum dinilai: `aerox.glb` (kerumunan masih sprite dengan sudut tetap), suara (SFX asli + mix) dan roda berputar untuk ronde video.


### Temuan pemeriksa — gaya-final ronde 2 (storyboard `145121e`, 33 gambar, dicek ukuran penuh + potongan diperbesar di cover, C10, C13, C22, C23, C28)
**Lulus dari ronde 1:** GF2 (skala), GF3 (kulit kini sewarna wajah), GF4 (tepi kepala lebih halus di C25/C27), GF5 (C22 satu Aerox bersih,
tokoh duduk terbaca), GF6 (angka layar = subtitle di C15/C16/C19), KF1 (mata terbuka di cover; smug tinggal C03 dan C25), KF4, KF6 (logo
terbaca, di zona aman), KF7 (cover = frame 0). GF1 sebagian besar beres (wajah dan angka tidak tertutup lagi).

**Sisa — perbaiki, lalu LANGSUNG render penuh (tidak perlu storyboard ronde 3; sisanya dinilai di video)**
- [x] **GF7 — Bercak hitam di lengan kiri tokoh** (cover/C01, C10, C13, C26, C28: blok hitam di siku/lengan atas). Kalau itu ban kapten,
      gambar sebagai ban yang jelas (warna + huruf C, melingkar rapi di lengan atas); kalau bukan, itu artefak sambungan lengan → hilangkan.
      → `cca66c0`: bukan ban kapten, itu sisa lengan asli dari pack (garis kontur hitam + irisan kulit di bawah ujung lengan baju) yang ikut tergambar di atas lengan rig. Sisa kulit dan garis yang hanya membatasi kulit itu kini dihapus dari badan depan dan ¾, dan lapisan lengan baju hanya menyimpan kain biru + garis yang menempel padanya.
- [x] **GF8 — Pose diam "sayap"** (cover/C01, C28: dua lengan melengkung simetris ke samping dengan telapak membuka di pinggul). Terlihat kaku
      dan aneh, padahal ini frame cover. Ganti pose cover: satu tangan menunjuk Aerox / layar, satu di pinggang, badan sedikit miring.
      → `cca66c0`: cover/C01: Ronaldo ¾ menghadap Aerox, satu tangan menunjuk motor, satu tangan mengepal di pinggang, badan sedikit miring ke motor. C28: satu tangan menunjuk layar polling, satu di pinggang. Pose "sayap" tidak dipakai lagi.
- [x] **GF9 — Subtitle menutup Aerox di shot hook (C01)** dan menutup badan tokoh di C28 ("372 AEROX") serta nomor 16–20 di C21. Di C01 motor
      adalah subjek hook, jadi harus terlihat utuh: geser motor/tokoh naik atau subtitle turun.
      → `cca66c0`: C01 berakhir di kamera rendah: Aerox utuh di atas subtitle (roda ±y 1280, subtitle 1307–1437); subtitle C01 baru muncul di "BISA BELI" (0,8 dtk) karena "GAJI RONALDO" sudah ada di layar. C28: subtitle dipindah ke atas kepalanya (y 940, di antara layar dan tokoh). C21: kamera kini bergeser ke samping, jadi tinggi baris tetap dan subtitle (y 1246) selalu di sela baris 16–20 dan 21–25.
- [x] **KF8 — C23 antrean masih garis tipis kecil di tengah jalan**; 269 km belum terasa. Kamera lebih rendah dan dekat ke barisan (motor
      terdepan besar, lampu depan menyala berderet sampai cakrawala), 2–3 lajur terisi, penanda "KM" lewat.
      → `cca66c0`: C23 mulai dengan kamera 1,15 m di samping motor pertama (utuh, lampu depan menyala), lalu melaju makin cepat sepanjang antrean (motor lewat di kiri, tiang reflektor tiap 25 m dan papan hijau "ANTREAN AEROX" tiap 60 m lewat di kanan); deretan lampu depan sampai cakrawala. Antrean sengaja tetap satu lajur: 269 km adalah panjang satu baris (135.753 × 1,98 m); 2–3 lajur berarti antrean hanya ±90–135 km. Papan penanda tanpa angka, supaya tidak ada angka kedua di samping "269 KM" (GF6).
- [x] **KF9 — Cover lemah untuk jadi thumbnail:** tokoh dan motor kecil di tengah. Buat tokoh + Aerox mengisi ±60% tinggi layar di frame 0,
      baru kamera mundur ke posisi C01.
      → `cca66c0`: frame 0 kini dekat: Ronaldo + Aerox mengisi ±52 % tinggi layar (tokoh dari y≈700, motor utuh di kiri), layar hook utuh di atas kepala; kamera mundur dan turun ke posisi C01 dalam 0,12–0,78 dtk. (Lebih dari ±55 % membuat Aerox terpotong di tepi kiri, atau kepala menutup teks layar.)

**Untuk ronde video (akan dicek di render):** gerak antar-frame (loncatan, putaran SIUU), roda berputar di C22, pengisian lapangan C20/C21,
penghitung waktu C13/C14, sinkron subtitle–VO, SFX + level suara, sisi datar sprite saat kamera bergerak di kerumunan.

### Jawaban pembuat ronde 2 (render penuh: `qa/gaya-final-video_kecil.mp4` dari commit `8dae5f6`, tugas agen `gaya-final-full-2`)
- GF7–GF9, KF8, KF9 dikerjakan di `cca66c0` (jawaban per butir di atas).
- Render penuh pertama (`gaya-final-full-1`, hasil `ae53640`) dicek pembuat dulu (lembar 2 fps + pendeteksi kedip antar-frame):
  satu masalah — saat SIUU berputar Ronaldo menipis jadi garis hampir hilang ketika menghadap samping (±30,23 dan 30,37 dtk).
  Diperbaiki di `8dae5f6` (lebar minimum 38 %, nomor 7 tetap tidak terbalik), lalu dirender ulang sebagai `gaya-final-full-2`.
  Lompatan besar antar-frame yang tersisa semuanya disengaja: punch-in C03, whip C12, kilat SIUU 30,47 dtk, crane C20.
- Untuk ronde video:
  - Roda Aerox berputar di C22 (piringan velg diputar sesuai jarak tempuh, 3 salinan tipis sebagai blur jari-jari).
  - Suara: `audio/mix.m4a` = VO Mangili + SFX rekaman asli CC0 (BigSoundBank, daftar di `gaya-final/audio/sfx/INDEX.json`), tanpa musik.
    Suasana per dunia (kota senja di plaza, angin di lapangan/gurun/jalan tol), whoosh hanya di pergantian bagian dan whip C12, plus suara yang
    sumbernya terlihat: ketukan HP + pesan terkirim (gelembung komentar), kertas slip, jam berdetak cepat (timer), "ting" + motor jatuh (C13–C14),
    hentakan mendarat + sorak (SIUU), koin (penghitung tahun), skuter lewat (C22), gemerincing kunci (C27).
  - Level: −14,3 LUFS, puncak −1,2 dBFS, rata per 3 dtk (−16…−19 dB). Dibuat ulang dengan `python gaya-final/tools/mixdown.py`.
- Dicek pembuat sebelum render: lembar per detik lokal (58 gambar) + potongan ukuran penuh di frame 0, C01, C21, C22, C23 (awal/tengah/akhir), C24, C25, C28.
  Satu masalah ditemukan dan sudah diperbaiki sebelum kirim: tiang papan penanda baru sempat berdiri di depan kamera C25.
- Masih ditunggu: `aerox.glb` (kerumunan masih sprite sudut tetap).


### Keputusan Farhan (5 Des 2026, 20.19) — ganti arah gaya-final
Versi Ronaldo-sprite dihentikan ("aneh, tidak seperti konten pertama"). **Ujang jadi tokoh utama**, Bos lawan main, bentuk dialog seperti sz-tes.
Baca **REVISI 2 di atas `gaya-final/BRIEF.md`**. Ronde 2 di atas tidak perlu dikerjakan kecuali GF9, KF8, KF9 yang dibawa ke versi baru.
Kirim storyboard versi Ujang sebagai "gaya-final ronde 3 — menunggu pemeriksa".

---

## gaji-umr ronde 1 — menunggu pemeriksa
Video baru, gaya terkunci (`gaya-final/GAYA_TERKUNCI.md`): **"Gaji Thom Haye vs UMK Bandung"**, folder `gaji-umr/`.
- **Storyboard:** `gaji-umr/qa/storyboard.jpg` (1 gambar per cut, 28 cut, render lokal CPU) + `gaji-umr/qa/cover.jpg` (frame 0).
  Render penuh 60 fps diantre ke agen: tugas `gaji-umr-full-1` → `qa/gaji-umr-video_kecil.mp4`.
- **Fakta:** `gaji-umr/FACTS.md`. Gaji Haye ± Rp750 jt/bulan (dilaporkan; CNN Indonesia, Metro TV), UMK Kota Bandung 2027 Rp5.075.356
  (Kepgub Jabar 561/Kep.740-Kesra/2026) → 147,8 bulan = 12 tahun lebih; Rp25 jt/hari; 1 UMK tiap 4 jam 52 mnt (hook "± 5 jam").
- **Tokoh/dunia:** Ujang (tukang press sablon) + Bos (pemilik) dengan rig sz-tes ×1,22; dunia baru konveksi jersey Bandung (mesin jahit
  industri, rak jersey biru "HAYE 33" tanpa logo, papan tulis, jam dinding, dinding gabus). Thom Haye hanya benda dunia (jersey, label harga).
- **Suara:** dialog ElevenLabs eleven_v4, 1 take per baris (Ujang = Gunawan, Bos = Agus), 12 baris; SFX CC0 BigSoundBank dari
  `gaya-final/audio/sfx`; tanpa musik; `audio/mix.m4a` −15,3 LUFS (`python3 tools/mixdown.py`).
- **Format:** 54,6 dtk, 28 cut (rata-rata 1,95 dtk), semua kamera bergerak; hook + CTA ("Tebak dulu… tulis di komentar!") mulai 4,3 dtk;
  polling A/B/C di papan + kartu "KOMEN A / B / C · FOLLOW KILAS90MENIT"; subtitle 1–2 kata y 1372 (subY per shot); logo 128 px y 240.
- **Angka di benda dunia:** papan tulis (hook, CTA, "1 HARI = Rp25 JUTA / 4 JAM 52 MENIT = 1 BULAN GAJI UJANG", polling), slip gaji,
  label kuning di jersey, jam dinding berputar 4 j 52 m, slip jatuh, dinding gabus 147 slip lebih (1 baris = 1 tahun, 2027–2039).
  Papan/layar sebagai fokus hanya 3 shot (S06, S13, S25).
- **Audit glitch** (`python3 tools/audit.py`, 30 fps seluruh timeline): diperbaiki — tokoh terpotong (S05, S07, S27/28), kepala Bos
  menutup frame (S09, S23), tangan menutup wajah (S12), platen press menghalangi Ujang (press menutup lagi 3,4 dtk), subtitle menutup
  wajah (S18, S24), kertas transfer menutupi angka slip (S08), angka papan 147,8 vs VO "147 kali" (kini "147 GAJI UJANG LEBIH").
  Sisa yang disengaja: bahu Bos di tepi pada over-the-shoulder S09/S23, Ujang latar depan S17, 1 frame whip S10.
- **Belum dicek:** gerak antar-frame 60 fps, sinkron mulut di render GPU, rasa suara (Farhan perlu menonton).

### Jawaban pembuat — sesudah render `gaji-umr-full-1` (dicek Claude + Farhan, 5 Des 22.05)
- **49–50 dtk (S26, dilaporkan Farhan):** kepala Bos terpotong datar. Penyebabnya, kartu tokoh yang miring mengikuti kamera menembus papan
  tulis → Bos (dan posisi Ujang menulis) dimajukan 0,25 m dari dinding; kamera S26 kini dari depan, jadi lengan yang menunjuk tidak lewat di depan wajah.
- S27/S28: telunjuk Ujang ke atas (punggung tangan ke kamera) bisa terbaca jari tengah → telapak terbuka melambai; lengannya tidak lagi menutup wajah Bos.
- S10: gambar diam ±0,6 dtk sesudah whip → kamera terus mendorong pelan ke jersey.
- S12: kepala Bos keluar frame saat lompat "750 JUTA?!" → lompatan lebih kecil, framing lebih lebar, wajah dicheat ke kamera (tidak penyok).
- S27: lompatan Ujang amblas terlalu dalam saat mendarat (terlihat loncat 1 frame) → squash/crouch dikurangi. S23: guncangan kamera diperhalus.
- S24/S27/S28 dibingkai ulang (tidak ada tokoh terpotong); subtitle S24 di atas kepala Bos (y 980).
- Audit ulang: sisa hanya yang disengaja (OTS S09/S23, latar depan S17, 1 frame whip S10). Render ulang: `gaji-umr-full-2`.

---

## gaya-final ronde 3 — menunggu pemeriksa (versi Ujang, REVISI 2)
- **Storyboard:** `qa/gaya-final-storyboard.jpg` (agen GPU, tugas `gaya-final-cek-4`, kode `7584f09`): gambar 1 = cover (frame 0), lalu
  1 gambar per cut (31 cut, label = nomor shot S01–S30).
- **Cerita (dialog, bukan presentasi):** Ujang (montir + dealer) vs Bos, 16 baris, ElevenLabs eleven_v4, suara beda per tokoh, 1 take per
  baris (`gaya-final/tools/dialog.py`: jeda dirapatkan, kata diselaraskan ulang → `web/gf/dialog.json`). 58,81 dtk, 31 cut (rata-rata
  1,9 dtk, terpanjang 3,1 dtk), kamera bergerak di tiap cut.
  Alur: cover papan A-frame "GAJI RONALDO = 1 AEROX TIAP ±4 MENIT" → hook Ujang (0–2,9 dtk) → Bos menyela "Ngaco!" → CTA "Tebak dulu!
  Tulis di komentar" (4,6–6,4 dtk; tangan menunjuk ke kanan bawah = tombol komentar) → koran Bos (€208 juta/tahun, dilaporkan, belum
  bonus) → kalkulator 4.167.627.360.000 → label harga di spion Rp 30,7 JT → papan tulis: 1 Aerox tiap 3 mnt 52 dtk → klakson, truk
  menurunkan Aerox (sejam = 15 berjejer) → sehari 372: halaman penuh, Bos panik "parkirnya di mana?!" → setahun 135.753: crane di atas
  kampung, 28,5 lapangan, antrean tol 269 km (rambu "lebih dari 2 × panjang Tol Cipali") → Bos pingsan kaku → Ujang SIUU → Bos dari
  lantai: "baru gaji pokok, belum bonus" → polling A/B/C di papan (Bos mengacungkan jari di C) → "Komen!".
- **Dunia baru** (`web/sets/bengkel.js`): Bengkel Ujang (servis + dealer skuter) di pinggir jalan kampung, halaman parkir berpaving,
  trotoar + got, kampung, grid lapangan, jalan tol. Tekstur + 36 model glTF Poly Haven (CC0): rolling door, rak + kaleng oli, ban bekas,
  drum, jam dinding, lampu TL, kursi plastik, meja + ragum, kompresor, dll. Cahaya sore hangat, DOF, garis tinta seperti sz-tes.
- **Skuter:** paket styloo (CC0) kini berbayar ($3), jadi skuter dibangun dengan kode (`web/gf/skuter.js`, diukur dari foto samping:
  lampu V, bodi depan, lekuk biru, velg biru, shock emas), biru-hitam tanpa logo merek; ratusan motor = InstancedMesh. Bila Farhan membeli
  paket styloo, GLB-nya tinggal ditaruh di `gaya-final/assets/skuter/`.
- **Ronaldo** hanya objek: poster + mural jersey kuning nomor 7 "RONALDO", foto jersey di koran. Tanpa wajah.
- **Angka di benda dunia:** papan A-frame (cover), koran, kalkulator, label harga, papan tulis bengkel (hitungan, polling), nomor + cat
  "1 LAPANGAN = 4.760 MOTOR" di grid, rambu gantry tol. Shot yang fokus ke papan/rambu: S11 (hitungan), S23 (rambu tol), S28–S29
  (polling, satu momen). Semua angka dari `gaya-final/FACTS.md`.
- **GF9 (subtitle):** 1–3 kata, y 1372 (teks 1307–1437) di semua cut. Shot lebar: tokoh utuh di atas pita subtitle (S02, S03, S09, S13,
  S15, S18, S25: kaki ±y 1270). Shot sedang/dekat: subtitle di dada/perut, wajah dan tangan yang beraksi di atasnya; koran, kalkulator,
  label harga di atasnya. Shot papan tanpa subtitle karena papan sudah menulisnya (S11, S28, S29).
- **KF8 (antrean tol):** S22 kamera rendah di samping barisan, motor terdepan besar, barisan sampai cakrawala; S23 rambu "ANTREAN AEROX
  269 km". Satu lajur (269 km = satu baris, 135.753 × 1,98 m).
- **KF9 (cover):** frame 0 = Ujang tersenyum di belakang papan, Aerox di kiri (lampu V + velg biru), tulisan papan di zona aman
  (±y 820–1410), logo kiri atas, tanpa subtitle.
- **Sudah dicek & diperbaiki pembuat** (storyboard lokal berulang kali, gambar ukuran penuh di cover, S06, S08, S11, S21, S24–S26, S29b, S30):
  subtitle di bawah 1440 (dulu S06/S08/S10/S16/S23), angka kalkulator di zona atas, logo menutup tulisan papan (S11/S28/S29), tokoh
  terpotong tepi (S04/S07/S11/S30), motor parkir tepat di depan kamera (S24/S28: trotoar depan bengkel dikosongkan), kepala Bos hilang
  saat pingsan (rig: kartu kini berguling utuh dan rebah menyamping di lantai), garis-garis z-fighting trotoar/halaman, tepi tanah di
  crane lapangan, papan tulis sudah berisi hitungan sejak pembuka (kini kosong sampai 15,2 dtk), colekan ke lensa yang terbaca seperti
  bros (kini menunjuk ke kanan bawah), CTA mulai 5,08 dtk (kini 4,6 dtk).
- **Belum:** SFX + mix (ronde video), gerak antar-frame 60 fps, sinkron mulut di render GPU.

### Render penuh versi Ujang (Farhan, 22.28: "render" — langsung render tanpa menunggu ronde storyboard)
- `qa/gaya-final-video_kecil.mp4` (agen `gaya-final-full-3`, kode `88138e6`), 58,81 dtk; file 1080×1920 60 fps di laptop (`gaya-final/out/video.mp4`).
- **Suara** `gaya-final/audio/mix.m4a`: dialog + SFX rekaman asli CC0 (BigSoundBank, `audio/sfx/INDEX.json`), tanpa musik, −15,5 LUFS,
  puncak −0,8 dBFS. Suasana per dunia (kampung siang, angin crane/lapangan, jalan tol), langkah Bos, koran, kalkulator, kapur, jam,
  truk (mesin, klakson, rem angin), papan rampa + skuter, mesin motor saat halaman terisi, Bos lari di tempat, Bos jatuh, pendaratan SIUU,
  ketukan di opsi polling; whoosh hanya di pergantian dunia. Level per 3 dtk rata.
- **Dicek pembuat:** lembar per detik (59 gambar), strip 0,05–0,1 dtk di pan S03, kalkulator S08, pingsan S24, SIUU S25; pemindai kedip
  1 frame (bersih; getaran 14,0–14,2 dtk = guncangan kamera yang disengaja saat "triliun!"); suara video = mix (selisih ≤ 0,2 dB/dtk).
- **Catatan kecil:** subtitle "TOL CIPALI!" tertahan ±0,25 dtk di awal S24, di atas Bos yang belum jatuh (bisa terbaca seperti Bos yang bilang).
