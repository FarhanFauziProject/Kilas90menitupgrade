# Paket praproduksi MU-MBG (gerbang G1): menunggu persetujuan Farhan

Episode ini adalah pilot sistem 7 sutradara (`PRODUKSI.md`, `.claude/skills/`). Belum ada kode adegan baru yang ditulis, dan belum ada render.

| # | Dokumen | Isi |
|---|---|---|
| 0 | `00_BACA.md` | Ringkasan + audit versi lama |
| 1 | `01_treatment.md` | Creative treatment |
| 2 | `02_style_bible.md` | Visual style bible |
| 3 | `03_storyboard.md` + `lembar_storyboard.jpg` | Storyboard shot-by-shot (30 shot), dibuat dari `shotlist.json` |
| 4 | `04_comedy_beats.md` | Comedy beat map |
| 5 | `05_acting.md` | Character acting plan + kebutuhan rig |
| 6 | `06_aset.md` | Asset requirements + tindakan Farhan |
| 7 | `07_kamera.md` | Camera direction + peta lantai |
| 8 | `08_retensi.md` | Retention map |
| 9 | `animatik.mp4` | Animatik low-res 540×960 dengan VO final |

Membuat ulang dokumen 3 dan 9 setelah mengubah `shotlist.json`:
`python tools/praproduksi.py mu-mbg/praproduksi mu-mbg/audio/mix.m4a`

## Audit versi lama (video_cloud, 30 shot)
| Masalah | Bukti di versi lama | Diganti dengan |
|---|---|---|
| Karakter menjelaskan di depan papan | 11 dari 30 shot: Ujang/Bos berdiri menghadap kamera, papan atau dinding di belakang | Setiap kalimat = aksi fisik (05_acting) |
| Angka hidup di overlay atau billboard | "Rp132,6 TRILIUN" melayang, billboard "3.322", papan "MU (FORBES 2026)", papan "KAMU PILIH" | Struk, label harga, gedung, ompreng, kalender |
| Kamera tanpa motivasi | Orbit dan drift di stadion dan kota, drone di atas maket | 50 % locked, sisanya bergerak dengan motivasi (07) |
| Dunia kosong | Gedung di atas bidang hijau, stadion maket tanpa lingkungan, kota abu-abu | Dunia lengkap + jejak cerita (06) |
| Tidak ada komedi visual | Lelucon hanya ada di VO | 26 beat visual (04) |
| Hook datar | Frame 1: stadion "DIJUAL CEPAT" tanpa MBG | Frame 1: HP stadion merah di depan dapur MBG (S01) |
| Akhir tanpa loop | Kartu polling | Kembali ke framing S01 |

## Yang dipertahankan
- VO (12 baris, `audio/mix.m4a`), fakta (`FACTS.md`), Ujang dan Bos.
- Engine three.js + agen laptop.
- Pustaka `aset3d/`: ompreng buatan sendiri, gedung SPPG + papan BGN, aset dapur Poly Haven, HDRI.

## Keputusan yang diminta dari Farhan
1. Setujui atau revisi treatment, storyboard, dan animatik (boleh per shot, sebut id-nya, misalnya "S17 ganti").
2. Unduh manual 4 model Sketchfab (lihat `06_aset.md`, bagian "Tindakan Farhan").
3. Setelah disetujui: 6 hero frame (S01, S10, S15, S19, S25, S29), lalu tes animasi 3–5 dtk, lalu render penuh. Masing-masing menunggu persetujuan.
