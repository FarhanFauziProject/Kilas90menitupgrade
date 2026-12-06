# Standar visual produksi Kilas90Menit (dari overhaul gaya-final R1–R7, Des 2026)

Episode baru menyalin modul ini dari `gaya-final/` sebagai baseline, lalu membangun dunia dan aset barunya sendiri.
Semua render tetap di laptop lewat agen; alat QA hanya membaca hasil render.

## Modul (reusable)
| Kebutuhan | File | Isi |
|---|---|---|
| Character rendering | `web/sz/cards.js` | kartu tokoh dilit: pillow normal dari alpha, cel 2 tone + highlight, rim di sisi dalam garis, outline luar tegas yang menebal di sisi bayangan, tinta cokelat-gelap (bukan hitam), contact shadow per tokoh |
| Character rig | `web/sz/rig2.js` | rig 2.5D: tungkai meruncing (`limbT`), badan "kacang" (bahu, pinggang, hem), kontraposto (`hips`, `shoulders`, `hipShift`), 16 ekspresi, tangan menunjuk yang benar |
| Character animation | `web/sz/motion.js`, `web/sz/act.js` | `perform(t, beats)`: antisipasi otomatis, overshoot + settle (pegas), overlap per bagian (pinggul → badan → bahu → kepala → tangan → topi), pergantian bentuk tangan/wajah di contact; `alive()` moving hold; `walk3` kaki tertanam |
| Pose library | `web/sz/poses.js` | 17 pose asimetris: rest, present, pointL/Up/Down, shock, confused, laugh, think, celebrate, fall, hips, crossed, shrug, facepalm, wave, lean |
| Material / aset | `web/gf/loft.js`, `web/gf/skuter.js` | panel loft halus (superellipse + Catmull-Rom, normal halus, cap kubah), cat dua-tone vertex-colour bertepi lembut, MeshPhysical clearcoat; kerumunan InstancedMesh dengan variasi warna per unit |
| Environment lighting | `web/gf/lights.js` | 8 preset bertujuan (cover, workshop, dealer, product, closeup, aerial, highway, comedy): fill & rim relatif kamera, kekuatan matahari, grade; bloom ≤ 0,18, glow hanya dari preset |
| Camera direction | `web/shots_*.js` | fokal per tujuan (wide ±31–37 mm, medium 44–50 mm, close-up ±78 mm), tiap gerak beralasan; motion blur memudar masuk (tanpa judder); dolly lewat pola berulang ≤ ±1,5 m/dtk (aliasing temporal) |
| Composition validation | `tools/shot_qa.py stills` | clipping hitam/putih, warm cast, area mati sepertiga bawah (skala kasar), detail di pita subtitle |
| Asset quality validation | `tools/asset_check.mjs` | segitiga, panjang lipatan keras (crease share) per material: motor lama 15,2 % → baru 1,9 % |
| Visual regression | `tools/shot_qa.py stills <dir> <ronde> <ronde_lama>`, `tools/gm_compare.py` | beda rata-rata & luas area berubah vs ronde sebelumnya; lembar BEFORE/AFTER berframing sama |
| Shot quality review (gerak) | `tools/shot_qa.py clip` | lompatan di dalam cut (pop), flicker di area diam, frame beku (hold mati) |
| Lab validasi | `web/shots_lab.js` (`SHOTFILE=lab`) | jalan, menunjuk, kaget, jatuh komedi, dolly deretan motor, interaksi tangan-objek, turntable aset |
| Agen laptop | `tools/agen.ps1` | job `gm` (still bernama + log GPU/waktu), `gmclip` (klip beberapa cut), `batch` (beberapa job sekali push), `shotfile` |

## Alur wajib per episode
1. Bangun aset → `asset_check.mjs` (crease share < 5 %) → turntable di lab.
2. Golden master 3 shot (cover, wide, close-up) → `gm` → `shot_qa.py stills` + lihat crop 1:1 (cacat garis hanya terlihat di crop).
3. Klip lab / preview gerak → `shot_qa.py clip` + strip frame → tidak ada pop, flicker, atau hold beku yang tidak disengaja.
4. Storyboard semua cut (`cek`) → baru render penuh (`full`) setelah gate.

## Pelajaran (jangan diulang)
- Pillow normal kasar + band bayangan ke 0 = tepi gosong; rim yang jatuh di garis tinta = garis ganda ala stiker.
- `glow` di state shot menimpa preset (halo krem). Biarkan preset yang mengatur.
- `computeVertexNormals()` setelah `toNonIndexed()` membuat mesh jadi faceted.
- Aturan "kaki di atas pita subtitle" membuat sepertiga bawah wide shot selalu tanah; harus diisi elemen depan yang bercerita.
