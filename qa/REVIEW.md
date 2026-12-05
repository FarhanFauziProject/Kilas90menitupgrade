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
- [ ] **G4 — Wajah Bos masih penyok saat ¾** (±5,6–7,9 dtk, "PALING JAGO?"). Mata & mulut berdempet di sisi kanan kepala, separuh kiri
      kepala kosong. Fitur wajah harus bergeser sebagai satu kelompok (jarak mata tetap), dan sisi kepala yang kosong diberi rambut/telinga.
- [ ] **G5 — Tiang A-frame lewat di depan tubuh Ujang** (±12,5–13,3 dtk). Ujang terlihat melayang di depan lengkungan pintu, tiang
      kayu memotong lengannya, tidak jelas dia menapak di mana. Beri pijakan yang terbaca (dek/tangga) dan pastikan urutan kedalaman benar.
- [ ] **G6 — Setelah lompat, Ujang cuma kelihatan bulatan merah di balik tank** (±13,8–14,8 dtk). Disengaja, tapi bagi penonton terbaca
      sebagai glitch "ketutup". Tunjukkan setengah badan/kepala yang mengintip, atau buang shot itu.

### Kekurangan
- [ ] **K5 — Frame 0 lemah** (0–2 dtk). Ujang jongkok dengan topi menghadap kamera, wajah tidak terlihat, badan kartu miring kaku.
      Frame pertama harus wajah + aksi yang terbaca (mis. Ujang menoleh ke kamera sambil memegang kunci).
- [ ] **K6 — Subtitle terlalu kecil untuk selera Farhan.** Tinggi huruf ±1/20 lebar layar; Farhan minta besar dan tebal seperti video
      "offside"/"lempar koin". Naikkan ±1,6× dan tambah stroke/bayangan tebal. Jaga di zona aman (y 1230 sudah oke).
- [ ] **K7 — Subtitle menempel ke wajah/dagu di close-up Bos** ("UJANG, UJANG.", 14,8–16,8 dtk; "HADEUH…" 13,8 dtk). Di close-up,
      geser subtitle ke bawah dada atau framing kamera sedikit naik supaya mulut tidak tertutup.
- [ ] **K8 — Insert "JATUH"** (8,93–9,53 dtk): peti sudah tergeletak dan diam; tanpa gerak, kata "jatuh" tidak diperagakan.
      Beri flashback singkat peti terguling (atau minimal goyang + debu) supaya visual yang menjelaskan, bukan subtitle.
