# Alur produksi utama Kilas90Menit (berlaku mulai Des 2026, pilot: MU-MBG)

Target: **film animasi komedi pendek**, bukan video penjelasan dengan animasi 3D. Informasi disampaikan lewat kejadian.
Engine (three.js `web/`, rig `sz/`, Remotion, agen laptop) dipakai ulang. Yang dibangun per episode hanya penyutradaraan, set, dan aset baru.

## Tujuh sutradara (Claude Code Skills di `.claude/skills/`)
| Skill | Menghasilkan |
|---|---|
| `creative-director` | Audit, premis, peta fakta → kejadian, `01_treatment.md`, menjaga gerbang |
| `comedy-director` | `04_comedy_beats.md` |
| `character-acting-director` | `05_acting.md` + kebutuhan rig |
| `visual-storyboard-director` | `shotlist.json` → `03_storyboard.md`, `animatik.mp4`, `lembar_storyboard.jpg` |
| `cinematography-director` | `07_kamera.md` + peta lantai |
| `world-asset-director` | `02_style_bible.md`, `06_aset.md`, referensi, pustaka `aset3d/` |
| `retention-director` | `08_retensi.md` |

Skill pendukung yang sudah ada:
- `anti-slop-video-kilas90`
- `retensi-video-kilas90`
- `tiktok-viral-hooks`
- `audit-glitch-animasi`
- `threejs-referensi-prosedural`
- `caption-kilas90menit`

## Gerbang (tidak boleh dilompati)
| # | Tahap | Keluaran | Disetujui oleh |
|---|---|---|---|
| G0 | Fakta + naskah VO | `FACTS.md`, `audio/takes.json` | Farhan |
| G1 | **Praproduksi** (9 dokumen) | `<ep>/praproduksi/`: 01 treatment, 02 style bible, 03 storyboard, 04 comedy beats, 05 acting, 06 aset, 07 kamera, 08 retensi, 09 `animatik.mp4` | Farhan |
| G2 | Aset + set | MANIFEST, lembar kontak aset, lembar banding foto referensi vs render | Farhan |
| G3 | 6 hero frame 1080×1920 | `qa/<ep>-hero-*.jpg` berdampingan dengan referensi | Farhan |
| G4 | Tes animasi 3–5 dtk (2–3 adegan kunci) | `qa/<ep>-tes-*.mp4` + `audit-glitch-animasi` | Farhan |
| G5 | Storyboard render (`cek`) + lembar per detik | `qa/storyboard.jpg`, `qa/contact.jpg` | Claude QA + Farhan |
| G6 | Render penuh (`full`, laptop GPU) | `out/video.mp4`, `qa/<ep>-video_kecil.mp4` | Farhan |
| G7 | Posting (hanya setelah Farhan bilang "posting") | `qa/posting.txt` | Farhan |

Aturan:
- Tanpa persetujuan di G1, kode adegan baru tidak boleh ditulis.
- Tanpa persetujuan di G4, render penuh tidak boleh dijalankan.
- Metrik teknis (poligon, jumlah aset, lolos tes otomatis) **tidak** menjadi bukti kualitas visual. Yang menentukan adalah perbandingan dengan referensi dan penilaian Farhan.

## Alat
- `python tools/praproduksi.py <ep>/praproduksi <ep>/audio/mix.m4a`: dari `shotlist.json` membuat storyboard.md, lembar storyboard, dan animatik 540×960 bersuara. Shotlist yang field wajibnya kosong ditolak.
- `python tools/sf_cari.py "kata kunci"`: cari model Sketchfab. `OBJV` = bisa diunduh di cloud.
- `python tools/sketchfab_get.py <daftar> --objaverse`: unduh model ke `aset3d/sf/`.
- `python tools/aset3d_cc0.py`: aset Poly Haven CC0.
- `python tools/aset3d_preview.py`: lembar kontak pustaka aset.

## Template untuk episode baru
1. Salin `mu-mbg/praproduksi/` sebagai kerangka: kosongkan isinya, pertahankan struktur dan kolomnya.
2. Mulai dari skill `creative-director`.
3. Set yang sudah disetujui ada di `aset3d/set/`. Pakai ulang, lalu ganti dressing sesuai cerita.
