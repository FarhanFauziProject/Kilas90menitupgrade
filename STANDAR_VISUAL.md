# Standar visual produksi Kilas90Menit (dari overhaul gaya-final R1–R8, Des 2026)

Episode baru menyalin modul ini dari `gaya-final/` sebagai baseline, lalu membangun dunia dan aset barunya sendiri.
Semua render tetap di laptop lewat agen; alat QA hanya membaca hasil render.

## Modul (reusable)
| Kebutuhan | File | Isi |
|---|---|---|
| Character rendering | `web/sz/cards.js` | kartu tokoh dilit: pillow normal dari alpha, cel 2 tone + highlight, rim di sisi dalam garis, outline luar tegas yang menebal di sisi bayangan, tinta cokelat-gelap (bukan hitam), contact shadow per tokoh |
| Character rig | `web/sz/rig2.js` | rig 2.5D: tungkai meruncing (`limbT`), badan "kacang" (bahu, pinggang, hem), kontraposto (`hips`, `shoulders`, `hipShift`), 16 ekspresi, tangan menunjuk yang benar |
| Walk cycle (R8) | `web/sz/walk.js` | `walkR8(dist, D, 'casual'|'confident'|'comedic', {end, char})`: pose kunci contact→down→passing→up per langkah (kurva Catmull-Rom, bukan sinus), kaki terkunci saat menapak (slip ≤ 1,3 cm sesaat, diuji), heel→flat→heel-off→toe, pinggul naik + bergeser di atas kaki penopang, bahu melawan pinggul, lengan berayun berlawanan dengan follow-through 0,06 siklus, kepala distabilkan, langkah berhenti yang menutup kaki tanpa slip; `travel` = jarak badan sebenarnya |
| Wajah parametrik (R8) | `web/sz/rig2.js` `s.fx` | mata (open, pupil, squint), alis (browRaise, browTilt, browOne), mulut (mouthOpen, mouthWide, smile) kontinu; motion.js mengatur urutan mata → alis → mulut, jadi ekspresi tumbuh, bukan ganti sprite; `shrug` + `shrugTilt` untuk bahu |
| Character animation | `web/sz/motion.js`, `web/sz/act.js` | `perform(t, beats)`: antisipasi otomatis, overshoot + settle (pegas), overlap per bagian (pinggul → badan → bahu → kepala → tangan → topi), pergantian bentuk tangan/wajah di contact; `alive()` moving hold; `walk3` kaki tertanam |
| Pose library | `web/sz/poses.js` | 17 pose asimetris: rest, present, pointL/Up/Down, shock, confused, laugh, think, celebrate, fall, hips, crossed, shrug, facepalm, wave, lean |
| Kartu berlapis 2.5D (R8, opsional) | `web/sz/cards.js` `layers: true` | lapisan belakang (kaki, lengan jauh), tengah (badan, kepala), depan (lengan dekat) di kedalaman nyata, diskalakan ulang tiap frame agar sambungan tepat; A/B R8: tidak ada beda terlihat pada interaksi motor, biaya 3× gambar kanvas → default tetap satu kartu, aktifkan hanya bila tangan harus berada di depan/belakang objek 3D |
| Dunia stylized (R8) | `web/gf/stylize.js`, `sets/util.js` Merger | tekstur lukis bersih menggantikan scan foto (plester, beton bersambungan, paving heksagon, bata, genteng, seng, papan) dengan palet selaras; pohon kanopi gumpal halus bergradasi; dressing dinding beridentitas (pita cat toko, papan harga, rak helm); `&nostyle=1` untuk A/B |
| Material / aset | `web/gf/loft.js`, `web/gf/skuter.js` | panel loft halus (superellipse + Catmull-Rom, normal halus, cap kubah), cat dua-tone vertex-colour bertepi lembut, MeshPhysical clearcoat; kerumunan InstancedMesh dengan variasi warna per unit |
| Environment lighting | `web/gf/lights.js` | 8 preset bertujuan (cover, workshop, dealer, product, closeup, aerial, highway, comedy): fill & rim relatif kamera, kekuatan matahari, grade; bloom ≤ 0,18, glow hanya dari preset |
| Subtitle adaptif (R8) | `web/main.js` `sub: {y, x, k}` | per shot: posisi dan skala mengikuti ruang kosong komposisi (mis. langit di wide shot) |
| Camera direction | `web/shots_*.js` | fokal per tujuan (wide ±31–37 mm, medium 44–50 mm, close-up ±78 mm), tiap gerak beralasan; motion blur memudar masuk (tanpa judder); dolly lewat pola berulang ≤ ±1,5 m/dtk (aliasing temporal) |
| Composition validation | `tools/shot_qa.py stills` | clipping hitam/putih, warm cast, area mati sepertiga bawah (skala kasar), detail di pita subtitle |
| Asset quality validation | `tools/asset_check.mjs` | segitiga, panjang lipatan keras (crease share) per material: motor lama 15,2 % → baru 1,9 % |
| Visual regression | `tools/shot_qa.py stills <dir> <ronde> <ronde_lama>`, `tools/gm_compare.py` | beda rata-rata & luas area berubah vs ronde sebelumnya; lembar BEFORE/AFTER berframing sama |
| Shot quality review (gerak) | `tools/shot_qa.py clip` | lompatan di dalam cut (pop), flicker di area diam, frame beku (hold mati) |
| Lab validasi | `web/shots_lab.js` (`SHOTFILE=lab`), `web/shots_lab8.js` (`SHOTFILE=lab8`: jalan natural, jalan percaya diri, menunjuk + menjelaskan, kaget berlebihan, jatuh komedi 8 tahap, interaksi fisik motor + A/B berlapis) | jalan, menunjuk, kaget, jatuh komedi, dolly deretan motor, interaksi tangan-objek, turntable aset |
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
- Aturan "kaki di atas pita subtitle" membuat sepertiga bawah wide shot selalu tanah → R8: subtitle adaptif, letakkan kata di ruang kosong (langit).
- Pose duduk/jongkok rendah: lutut harus ditekuk ke atas (IK bisa memilih lutut menembus lantai → kaki hilang).
- Animasi wajib dicek frame per frame: still render menyembunyikan kaki hilang, hold beku, dan kamera tertutup properti.
- `IcosahedronGeometry` tidak berindeks → bersegi; pakai `SphereGeometry` untuk bentuk organik halus.
