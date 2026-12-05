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
- [ ] **G1 — Telinga Ujang muncul di atas topi** (±11,3–12,4 dtk, close-up Ujang tertawa). Saat kepala menoleh ¾, telinga kanan
      naik ke atas tepi topi; lidah topi jadi garis tipis mencuat ke kiri belakang kepala. Telinga harus tetap di samping kepala,
      di bawah tepi topi, dan lidah topi tetap berbentuk lidah (bukan garis) di sudut ini.
- [ ] **G2 — Wajah Bos penyok saat menoleh ke samping** (±6,8–7,6 dtk, two-shot). Mata/mulut terjepit di tepi kiri kepala,
      terlihat meleleh. Untuk sudut profil pakai gambar wajah profil (hidung/mulut menonjol), atau batasi putaran kepala
      supaya fitur wajah tidak pernah ditekan ke tepi lingkaran.
- [ ] **G3 — Bos terpotong tepi kanan saat masuk** (±5,6–7 dtk). Kepala, badan, dan kaki keluar frame. Geser kamera/blocking
      supaya Bos utuh di dalam zona aman 9:16 begitu ia berhenti bicara dengan Ujang.

### Kekurangan visual (sesudah G1–G3)
- [ ] **K1 — Kaki tidak serasi.** Ujang celana jeans tebal, Bos kaki lidi + kaki bulat kecil; saat Bos jalan sering hanya satu
      kaki terlihat. Beri Bos celana kain (lebar mirip Ujang) dengan sepatu yang jelas, dua kaki selalu terbaca.
- [ ] **K2 — Garis terang di tepi tokoh** (tambahan commit 124859e) membuat tokoh seperti stiker tempelan, paling jelas di Bos
      depan tembok bata (±9,5–10,9 dtk). Pakai hanya saat tokoh benar-benar di depan latar gelap (tank), atau ganti dengan
      rim-light tipis searah matahari.
- [ ] **K3 — Lengan Bos keluar dari tengah badan**, bukan dari bahu; saat menunjuk jadi garis melintang di atas jas. Pangkal lengan
      di bahu.
- [ ] **K4 — Kamera hampir statis.** Semua shot medium/close-up diam. Tambahkan gerak kecil per shot (push-in pelan, sedikit orbit,
      handheld halus) — sesuai permintaan Farhan untuk kamera sinematik.

### Catatan (bukan untuk tes rig, tapi wajib sebelum jadi konten)
- Belum ada subtitle besar, hook 3 detik, atau CTA.
- Tank di atas panggung kayu tidak berhubungan dengan dialog; kalau dipakai di konten, beri peran atau pindahkan.

### Yang sudah bagus (jangan dirusak)
- Tekstur dunia (batu jalan, rumah, tank), cahaya hangat, blur latar.
- Ekspresi wajah, pose tangan (lambai, jempol, tunjuk, telapak), mulut ikut suara.
- Tempo potong ±2 dtk per cut.
