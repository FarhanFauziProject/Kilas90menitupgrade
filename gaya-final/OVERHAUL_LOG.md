# Overhaul visual gaya-final — log kerja (mulai 6 Des 2026)

Brief: `OVERHAUL_BRIEF.md`. Checkpoint sebelum perubahan: branch `checkpoint/gaya-final-pre-overhaul` (commit 16fb6d2).
Render hanya di laptop Farhan lewat agen (job `gm` = still golden master, `gmclip` = klip preview gerak).

## 1. Audit source code (ringkas)

| Bagian | File | Temuan |
|---|---|---|
| Kartu tokoh | `web/sz/cards.js` `makeCard` | `MeshLambertMaterial` + `emissive` putih 0,42 dari teksturnya sendiri → tokoh menyala sendiri, hampir tidak terpengaruh arah cahaya; normal kartu datar menghadap kamera → tidak ada sisi terang/gelap. |
| Grounding | `cards.js`, `main.js` | Tidak ada contact shadow. Bayangan matahari dari kartu datar tipis/hilang bila matahari searah kamera. SSAO di `main.js` sengaja melewati piksel kartu → tanah di bawah kaki tidak menggelap. |
| Garis | `cards.js`, `rig2.js` | Garis luar dan garis dalam sama tebal (`inked` 5–7,5); jahitan putus-putus alpha 0,55 di jaket, celana, lengan → ramai, mengalahkan siluet. Pass tinta pasca-proses sengaja melewati kartu. |
| Badan | `rig2.js` `drawTorso` | Persegi panjang sudut 16–22 px, sisi lurus, bawah melebar (trapesium) → "papan". Gradien bawaan gelap di kanan (rgba .22) bertentangan dengan cahaya dari kanan. |
| Tangan menunjuk | `rig2.js` `hand('point')` | Telunjuk keluar dari tengah kepalan, ibu jari tertutup → dilihat tegak (BEFORE-B) terbaca sebagai jari tengah. |
| Motor | `web/gf/skuter.js` | Bodi `#26272c` roughness 0,78 tanpa clearcoat → hitam doff tanpa pantulan, bentuk hilang (BEFORE-A kiri). Kerumunan `InstancedMesh` warna identik → copy-paste. |
| Lighting | `sets/bengkel.js` look, `main.js` | Satu matahari + hemi 1,3 (ground cokelat `#b09478`) + titik lampu bengkel untuk SEMUA 31 cut. Tidak ada fill/rim. Bloom 0,45 + glow Orton 0,1 + lift susu cokelat `#6a5a52` → gambar cokelat & berkabut. |
| Grade | `main.js` ink pass | Split-tone hangat/dingin tetap (`warm` tidak pernah di-set). Tone map ACES sudah ada di pass akhir (expo per look). |
| Kamera | `shots_ujang.js` | 31 cut bergerak, tetapi fokal 34–52° hampir seragam (≈40–60 mm ekuivalen); S15 kamera tinggi menunduk → 40 % bawah frame paving kosong; S16 close-up 34° (≈59 mm), DOF berat menggantikan detail latar. |
| Render | `render.py` | Supersampling 2×, MSAA 4×, Chrome+GPU. Tidak ada mode still bernama / klip parsial → ditambah `gm` dan `clip`. |

## 2. Root cause kualitas visual (urut dampak)
1. Tokoh tidak menerima cahaya dunia (emissive sendiri + normal datar) → "stiker PNG".
2. Tidak ada contact shadow/AO di kaki → melayang.
3. Satu konfigurasi lampu untuk semua cut, tanpa fill/rim → datar, motor tenggelam, tidak ada separasi subjek-latar.
4. Material motor hitam doff tanpa clearcoat → tidak premium, siluet hilang.
5. Grade cokelat (lift cokelat, gain hangat, bloom/glow tinggi) → kusam, "AI haze".
6. Siluet badan persegi + jahitan ramai → kaku, seperti papan.
7. Fokal seragam & kamera tinggi di wide shot → kedalaman lemah.

## 3. Perubahan ronde 1 (golden master)
- `sz/cards.js`: material kartu baru — pillow normal dari gradien alpha (2 level mip), cel 3 tingkat, rim light dari arah lampu rim shot, outline luar lebih tebal (dilasi siluet) + pass depth yang sama; contact shadow per tokoh (ikut hop / tidur).
- `sz/rig2.js`: badan bentuk "kacang" (bahu bulat, pinggang, hem melengkung); jahitan alpha ×0,55, lebar ≤2,2; gradien bawaan diperlemah; tangan menunjuk dirombak (telunjuk dari tepi, lipatan ibu jari).
- `gf/skuter.js`: MeshPhysical — cat biru-grafit clearcoat, plastik trim satin, karet, jok sheen, alloy/krom; kerumunan clearcoat + variasi warna per motor.
- `gf/lights.js` (baru) + `main.js`: 8 preset (cover, workshop, dealer, product, closeup, aerial, highway, comedy) — fill & rim relatif kamera, kekuatan matahari, grade; bloom 0,08–0,18; `warm`, `vig` per preset.
- `shots_ujang.js`: preset per cut (31); kamera S15 (rendah 0,95 m, ±37 mm, 3/4 sepanjang deretan) dan S16 (±78 mm, lebih jauh).
- `render.py`: mode `gm` (still bernama + log waktu & GPU) dan `clip` (preview beberapa cut). `tools/agen.ps1`: job `gm`, `gmclip`.

## 4. Penilaian per iterasi
Dicatat di bawah setelah render laptop dilihat (bukan dari kode).

### Iterasi (semua dirender di laptop, RTX 4050, lewat agen; gambar di `qa/gaya-final-gm/`)
| Ronde | Perubahan | Hasil dari gambar |
|---|---|---|
| r1 | shader kartu, contact shadow, preset lampu, clearcoat motor, kamera S15/S16 | Motor mulai terbaca, B lebih dalam. **Mundur:** tepi tokoh gosong, rambut Bos cokelat (pillow kasar + band ke 0 + rim lebar). |
| r2 | shading 2 tone + highlight, rim tipis | Bersih lagi. A masih komposisi lama (Ujang tertutup papan, motor terpotong). |
| r3 | komposisi cover 3 lapis, badan berpinggang | A naik jauh. B: paving tetap cokelat (teksturnya merah-cokelat). |
| r4 | trotoar beton, umbul-umbul, motor hero menghadap kamera | A: lampu V motor terlihat. B: umbul-umbul depan terlalu dominan. Halo krem di tokoh. |
| r5 | glow dari preset (shot memaksa 0,1), umbul-umbul keluar frame | Halo hilang. Crop detail: **garis ganda ala stiker** (rim jatuh di tinta). |
| r6 | rim hanya mengangkat warna isi | Outline tunggal tegas. Dipakai sebagai kandidat golden master. |

Preview gerak: `clip-r6.mp4` (S01, S15, S16). Storyboard 31 cut: `qa/gaya-final-storyboard.jpg` (job `gf-cek-overhaul-r6`).

### Quality gate r6 (penilaian saya dari gambar, BELUM diverifikasi reviewer luar; acuan Segment Zero belum ada di chat)
| Aspek | Baseline | r6 | Target | Catatan |
|---|---:|---:|---:|---|
| Lighting | 6,5 | 7,5 | 9 | preset per shot terlihat; rim/fill halus; interior A masih agak datar |
| Color | 6,5 | 7,5 | 9 | cokelat dominan hilang; lantai bengkel masih krem hangat |
| Material | 5,5 | 6,5 | 9 | cat clearcoat terbaca, tetapi geometri motor masih kotak/low-poly (cowl depan) |
| Composition | 7 | 8 | 9 | A tiga lapis; B sepertiga bawah masih tanah kosong |
| Depth | 5,5 | 7,5 | 9 | perspektif deretan, kabut biru, lensa panjang di C |
| Outline | 6 | 8 | 9 | luar tegas, dalam tipis; jahitan Ujang masih agak ramai |
| Character design | 6,5 | 6,5 | 9 | badan berpinggang, tangan menunjuk benar; tetap kartu datar, kaki selang kaku |
| Camera | 7,5 | 8 | 9 | fokal per tujuan (±37 / 44 / 78 mm) |
| Premium impression | 5,5 | 7 | 9 | naik nyata, belum 9 |

**Gate belum terpenuhi → video final TIDAK dirender** (sesuai brief §8 dan §13).

### Performa aktual (dari log agen)
- GPU: ANGLE NVIDIA GeForce RTX 4050 Laptop (D3D11). Still 1080×1920 SS2: 0,18–0,25 dtk/frame setelah warm-up; frame pertama 5,1–5,6 dtk (kompilasi shader).
- Klip preview 30 fps: 91 frame dalam 25 dtk (±3,6 fps, termasuk boot halaman). Perkiraan video penuh 60 fps (3.529 frame) ±15–20 menit; belum diukur.
- Mode: preview = `gm`/`gmclip`/`cek` (30 fps); final = `full` (60 fps, kualitas sama, tidak diturunkan).

### Masalah yang masih tersisa (prioritas)
1. Geometri motor: cowl depan kotak, tidak ada lekuk Aerox → perlu remodel profil atau aset jadi (paket styloo $3 belum dibeli).
2. Tokoh tetap kartu 2.5D: kaki selang lurus/kaku, belum ada pustaka 12 ekspresi + 15 pose dan prinsip animasi (P3 belum dikerjakan).
3. B: sepertiga bawah tanah kosong (aturan "kaki di atas pita subtitle" memaksa ini) → butuh elemen depan yang bercerita.
4. Kerumunan motor identik (S17/S20 aerial) → butuh varian warna/arah/standar + LOD.
5. Subtitle "SEHARI?!" muncul ±0,2 dtk sebelum cut S16 (timing lama).
6. Video yang SUDAH terposting memakai tangan menunjuk lama yang terbaca seperti jari tengah di S15.
7. Kemiripan Segment Zero: belum bisa dinilai (acuan tidak ada).

### File yang diubah
`web/sz/cards.js`, `web/sz/rig2.js`, `web/gf/skuter.js`, `web/gf/lights.js` (baru), `web/main.js`, `web/shots_ujang.js`, `web/sets/bengkel.js`, `render.py`, `tools/gm_compare.py` (baru), `../tools/agen.ps1`, `OVERHAUL_LOG.md` (baru).

## R7 (brief `ART DIRECTOR REVIEW — R6 → R7`, nilai eksternal R6 = 7,1)
Checkpoint R6: branch `checkpoint/gaya-final-r6`. Iterasi R7a → R7d, semua dirender di laptop (log GPU di `qa/gaya-final-*/render-log.txt`).

| Ronde | Perubahan | Hasil dari gambar / angka |
|---|---|---|
| R7a | remodel motor (loft), rig organik, motion.js + poses.js, lab 6 klip, staging A/B/C | Karakter naik nyata. Motor: dua-tone bergerigi, proyektor seperti mata, L4 jatuh keluar frame, 51 frame beku, L5 judder, A papan menutupi motor |
| R7b | tepi cat lembut + mesh rapat, proyektor celah, blur memudar, L4/L6 dibingkai ulang + moving hold | Motor terbaca sebagai skuter; frame beku 51 → 4; A teks papan terpotong; B motor depan terlalu gelap |
| R7c | papan cover digeser, motor depan B digeser + fill, dolly L5 diperlambat | A hierarki jelas (motor utuh, Ujang, papan terbaca) |
| R7d | lampu berlensa + ring krom, badan jatuh menempel tanah | turntable dan lab lolos cek mata |

Bukti terukur: crease share motor 15,2 % → 1,9 % (`tools/asset_check.mjs`). Area mati sepertiga bawah: A 47,6 → ±22 %, C 30,0 → 20,9 %, **B 47,6 → ±36 % (target ±20 % belum tercapai)**.
Klip lab r7d: 510 frame / 92 dtk di RTX 4050; lompatan hanya di titik cut + benturan jatuh (disengaja) + ganti ekspresi (pergantian gambar 2D, terlihat sebagai pop kecil).

### Penilaian saya R7d (dari render; BUKAN penilaian eksternal; Segment Zero belum ada acuan)
| Aspek | R6 eksternal | R7d (saya) | Target |
|---|---:|---:|---:|
| Material | – | 7,5 | 9 |
| Character design | – | 7,5 | 9 |
| Character animation | – | 7 | 9 |
| Composition | – | 7,5 (A 8, B 6,5, C 8) | 9 |
| Cinematic depth | – | 7,5 | 9 |
| Premium impression | 7,1 (total) | 7,5 | 9 |

**Gate 9/10 belum terpenuhi → video penuh tidak dirender.**

### Penghalang menuju 9 (jujur)
1. Motor: bentuk sudah halus, tetapi detail tipis (tanpa garis panel, ventilasi, kaliper rem detail, tapak ban); proporsi belum dicocokkan dengan foto samping asli. Perlu foto samping + depan Aerox dari Farhan untuk overlay proporsi, atau aset jadi. Paket styloo $3 belum saya evaluasi (perlu tautan / file untuk cek lisensi, format, geometri).
2. B: aturan subtitle memaksa sepertiga bawah jadi tanah; motor latar depan baru membantu sebagian.
3. Bos: jas panjang masih terbaca sebagai bidang lebar datar di close-up.
4. Pergantian ekspresi masih instan (belum ada frame transisi wajah).
5. Kemiripan Segment Zero tidak dapat dinilai tanpa frame acuan.


## R8 (brief `R8 — ANIMATION QUALITY AND ART DIRECTION OVERHAUL`; R7d eksternal: visual 7,6, animasi 6,5, walk 6, jatuh 5,5, liveliness 6)
Checkpoint R7d: branch `checkpoint/gaya-final-r7d`. Ronde R8a → R8c, semua dirender di laptop.

### Audit animasi R7d (penyebab "boneka kertas")
- Walk (`walk3`): lintasan kaki/lengan dari sinus, tanpa pose kunci, tanpa perpindahan berat (pinggul/bahu diam), kepala ikut memantul penuh.
- Jatuh: rotasi seluruh kartu 90°.
- Kaget: ganti preset wajah (string) dalam satu frame.
- Rig: lutut IK bisa menembus lantai pada pose rendah (kaki hilang, ditemukan di R8a).

### Perubahan R8
| Area | File | Isi |
|---|---|---|
| Walk | `web/sz/walk.js` (baru) | pose kunci per langkah, 3 gaya, foot lock teruji (slip ≤ 1,3 cm sesaat), langkah berhenti |
| Wajah + bahu | `web/sz/rig2.js` | wajah parametrik `fx`, `shrug`, layer gambar `_layer`, lutut ke atas saat duduk |
| Timing akting | `web/sz/motion.js` | urutan bagian wajah (mata → alis → mulut), lag bahu, pegas per bagian |
| Lab | `web/shots_lab8.js` (baru) | M1–M6 + M6B (A/B berlapis) |
| Kartu berlapis | `web/sz/cards.js`, `web/main.js` | `layers: true`, `syncLayers` |
| Environment | `web/gf/stylize.js` (baru), `web/sets/bengkel.js`, `web/sets/util.js` | tekstur stylized, pohon, pita cat, papan harga, rak helm, langit hangat, `&nostyle` |
| Komposisi | `web/shots_ujang.js`, `web/main.js` | subtitle adaptif; B dekat + subtitle di langit; C sudut rendah, ekspresi bertahap, pose asimetris |
| Motor | `web/gf/skuter.js` | cakram bergelombang + kaliper, tapak ban (bump), ventilasi, fairing lebih tegas, plastik trim |
| Motor (properti) | `web/sets/bengkel.js` | motor hero bisa turun di per dan bergoyang (`hero.dy`, `hero.roll`) |
| Render | `render.py`, `tools/agen.ps1` | `SHOTFILE` umum, `NOSTYLE` |

### QA aktual
- Klip lab8 r8b: 915 frame dalam 389 dtk di RTX 4050 (±2,4 fps; R7 lab 5,5 fps; perlu profiling: kanvas tekstur, pohon, kartu berlapis).
- Lompatan hanya di titik cut + benturan jatuh (disengaja). Flicker tertinggi = frame benturan M5 (guncangan kamera + debu + squash, disengaja). Frame beku: 48 (r8a) → 26 (r8b; awal M6 sebelum tokoh masuk frame).
- Foot lock (numerik): slip maksimum 1,2–1,3 cm sesaat di transisi kontak; 0 pada gaya komedi.
- Area mati sepertiga bawah B naik di metrik (beton stylized rata dihitung "area seragam"); secara visual beton hanya ±20 % tinggi frame. Metrik ini perlu dikalibrasi untuk tekstur stylized.

### Penilaian saya R8 (dari render dan klip; bukan penilaian eksternal; tanpa acuan Segment Zero)
| Aspek | R7d eksternal | R8 saya |
|---|---:|---:|
| Overall visual | 7,6 | 8 |
| Character animation | 6,5 | 7,5 |
| Walk cycle | 6 | 7 |
| Falling | 5,5 | 7 |
| Liveliness | 6 | 7,5 |

Belum 9 → video penuh tidak dirender.

### Masalah tersisa
1. Badan tetap satu bidang kaku (tanpa tekukan tulang belakang); walk masih terbaca "kertas" pada tampak samping penuh.
2. Jatuh memakai `lean` (rotasi sekitar kaki) pada fase melayang: masih rotasi tubuh, meski bukan animasi utama.
3. Render 2× lebih lambat dari R7 (lihat QA); belum diprofil.
4. Jalan tol dan aerial belum distylize (aspal, kerumunan).
5. Bentuk dek dan bodi belakang motor masih menggembung; detail baru (ventilasi, kaliper, tapak) hanya terlihat dari dekat.
6. Interaksi M6: tangan menempel jok dan motor turun di per, tetapi tangan tidak menekuk mengikuti bentuk jok.

## R9 (brief `R9 — PROFESSIONAL CHARACTER PERFORMANCE & CINEMATIC COHESION`; R8 eksternal: total 7,9, animasi tokoh 7,2, jalan 7,0, jatuh 6,8, hidup 7,1, environment 7,8, motor 8,3, premium 7,6)
Checkpoint sebelum R9: cabang `checkpoint/gaya-final-r8`.

### Fase 0 — audit (sebelum mengubah apa pun)
**Kenapa tokoh terasa seperti stiker (dari kode `sz/rig2.js` R8):**
1. Torso kaku: seluruh badan atas diputar sebagai satu blok di sekitar pinggul (`rotate(torso − shoulders)`), `drawTorso` satu bentuk "kacang". Pinggul dan dada tidak bisa berlawanan arah, tidak ada lengkung tulang belakang → garis aksi selalu lurus.
2. Siluet kertas: semua lapisan satu kanvas, tidak ada kompresi sendi (perut tidak memendek waktu membungkuk), bahu dan pinggul tidak lepas satu sama lain.
3. Oklusi salah: kaki **selalu** digambar di belakang badan. Waktu duduk menghadap kamera (M5) kaki yang menjulur ke kamera tertutup badan → siluet duduk tidak terbaca (penyebab utama nilai jatuh 6,8).
4. Kontak lemah: tangan di M6 adalah koordinat kanvas yang dikira-kira, bukan titik dunia; jok turun, tangan dikoreksi manual → bisa melayang/menembus.
5. Frame beku: awal M6 (frame global 646–656) Ujang belum bergerak masuk; hold M5 lama (sudah diberi live hold di R8b).
6. Frame 556–562 (benturan M5): kick kamera + debu + squash — disengaja, tetapi akan dicek ulang per frame di F5 R9.

**Profil render (diukur di laptop, RTX 4050, SS=2, `render.py bench`, angka per frame, rata-rata):**
| uji | fps grab | CPU pose | kanvas tokoh | GPU scene (shadow+warna+nd+upload) | GPU post | draw call | segitiga/frame | piksel kanvas |
|---|---|---|---|---|---|---|---|---|
| episode (240 fr) | 2,47 | 0,35 ms | 0,75 ms | 218 ms | 180 ms | 522 | 140,8 jt | 5,5 jt |
| lab8 semua | 2,48 | 0,19 ms | 0,55 ms | 182 ms | 158 ms | 538 | 18,1 jt | 4,3 jt |
| lab8 M6 (1 kartu) | 3,06 | 0,17 ms | 0,57 ms | 120 ms | 152 ms | 532 | 18,1 jt | 3,3 jt |
| lab8 M6B (berlapis) | 1,33 | 0,18 ms | 0,61 ms | 330 ms | 229 ms | 538 | 18,1 jt | 10,0 jt |

Kesimpulan yang bisa dipertanggungjawabkan dari angka ini:
- CPU (pose + menggambar kanvas) < 1 ms: **bukan** penyebab. Dugaan R8 bahwa redraw kanvas yang mahal itu salah untuk bagian menggambarnya.
- Semua waktu ada di GPU: scene 120–220 ms + post 150–180 ms. Post 2160×3840 (SS=2) dengan ink/AO, DOF, bloom, glow, tone map ≈ 40 % waktu.
- Kartu berlapis (B) menambah ~210 ms scene + ~75 ms post dengan 3× piksel kanvas: biaya upload tekstur + mipmap kanvas 2080×1600 (tidak ikut terukur di "kanvas" karena terjadi di dalam render). Ini dicek di bench berikutnya (`ms_gpu_card_upload` terpisah).
- Episode 140 jt segitiga per frame (semua pass dihitung) vs lab 18 jt: ada geometri sangat berat di set lain (bench berikutnya melaporkan 15 mesh tersegitiga terbanyak, `top_meshes_by_triangles`).
- Batch bench berstatus "gagal" walau keempat JSON tertulis; dicek di log berikut.

### Fase 1 — rig C (iterasi a)
`s.rig = 'C'` (rig A = R8 apa adanya, B = `layers: true`):
- Torso = poligon siluet yang dideformasi tulang belakang: bagian bawah ikut sudut pelvis (dari angkatan pinggul + `s.pelvis`), bagian atas ikut sudut dada (frame yang sama dengan lengan dan kepala), di antaranya sudut berbaur halus (smoothstep) + lengkung samping `s.spine` (C-curve/S-line untuk garis aksi). Perut otomatis memendek di sisi dalam lengkung (kompresi).
- Detail jaket digambar per pita (pelvis / perut / dada), masing-masing di frame segmennya, di-clip ke siluet yang sudah dibengkokkan; kerah ikut dada.
- Oklusi: kaki yang kakinya menjulur ke kamera (> 60 unit ke depan dari pinggul) digambar **di depan** badan.
- Tangan world-space: `a.handsW = {L:[x,y,z], R:[x,y,z]}` di shot → `main.js` menempatkan kartu dulu, lalu `worldToLocal` → unit desain → rig membalik transform kanvas (lean, squash, dada) sehingga tangan jatuh tepat di titik dunia; lengan tidak bisa memanjang (dibatasi panjang lengan); `handsAbsW` untuk berbaur masuk/keluar kontak.
- Bukan rotasi kartu: kartu tetap billboard; semua deformasi di gambar.

### Lab R9 (`SHOTFILE=lab9`)
RA/RB/RC (perbandingan rig, kamera/cahaya/animasi identik), WS/WF/W3 (jalan, kamera tetap samping/depan/3q), WC/WK (jalan percaya diri/komedi), F5 (jatuh 10 tahap, dibangun ulang, juga dirender slow-motion ×4 lewat `SLOW=4`), I6 (interaksi motor: terlihat sejak frame 0, tangan terkunci di jok dunia, suspensi = pegas teredam yang digerakkan dorongan, rebound mendorong balik badan, reaksi kaget lalu tertawa).

### Iterasi R9 (semua dirender di laptop, dicek frame per frame)
| iterasi | temuan dari render | perbaikan |
|---|---|---|
| r9a | rig C: torso menggembung seperti karung (sudut pelvis dari angkat pinggul terlalu besar + lengkung 34 unit); pop di RA/RB/RC r=0,47 dan 1,83 (bagian baru langsung lompat ke target 0,25 s lebih awal; `handDir` memutar 224° lewat jalur panjang); F5: kamera tidak mengikuti, setelah jatuh tokoh terpotong; tangan kincir loncat 340 unit/frame; I6: frame 0 tokoh belum terlihat, transisi jalan→akting patah (wajah −90→−25 dalam 1 frame); WF: kamera di dalam tiang; jalan keluar frame di akhir (frame beku 554–557, 646–653) | r9b: redam pelvis/lengkung; `perform()` — bagian baru masuk dari netral, arah tangan lewat jalur terpendek (berlaku juga untuk episode); F5 kamera mengikuti dan berhenti di titik jatuh; kincir dibaurkan; I6 baur 0,35 s + kamera mengikuti dari frame 0; kamera jalan dibetulkan |
| r9b | rig C masih menggembung di keliman (rotasi tiap titik di satu poros = geser miring, bukan lengkung) | r9c/d: torso di-*skin* sepanjang kurva tulang belakang (lebar tetap, bagian dada = frame kaku yang sama dengan lengan/kepala) |
| r9c | bench A/B (sesi sama, frame sama, dua kali base identik ±0,1 ms): flip kanvas tidak berpengaruh; MSAA 0 hemat 6 ms tapi tepi berubah (maks beda 83) → tetap MSAA 4; LOD jarak-terdekat tidak pernah aktif (selalu ada motor < 16 m) | LOD per motor (dekat penuh, jauh 20k segitiga) |
| r9d | LOD: segitiga episode 145,9 jt → 49,6 jt, pass warna −15 ms, S17 PSNR 36 (dicek visual: setara); resolusi kanvas adaptif NAIK di close-up → upload 2× (biaya upload ≈ 14 ms per megapiksel) | r9e: resolusi kanvas dibatasi 1,6 (turun hanya saat tokoh kecil), radius LOD 10 m; B4 Bos kaget di rig C |

**Pilihan rig (bukti):** B (berlapis) +100 ms/frame (upload 3 kanvas) tanpa kelebihan visual di stills RB vs RA; C sama biaya dengan A (+1–2 ms) dan satu-satunya yang membengkokkan badan (pelvis/perut/dada), menempatkan kaki di depan badan dan mengunci tangan di titik dunia → **C dipilih**; A tetap tersedia (tanpa `rig:'C'`), B tetap untuk A/B.

**Catatan jujur kinerja:** angka R8 pertama (2,47 fps episode) diukur di kondisi laptop yang berbeda; dalam sesi yang sama jalur R8 (`cardtex=fixed&nolod=1`) memberi ~4,1 fps. Karena itu perbandingan hanya diambil dari run di batch yang sama (lihat `07_performance`).

## R10 (brief `R10 — PROFESSIONAL ANIMATION & ART DIRECTION OVERHAUL`; R9 eksternal awal 8,2)
Checkpoint: `checkpoint/gaya-final-r9`. Lab: `SHOTFILE=lab10` (lab9 tetap sebagai acuan R9).
- **Rig C / keliman:** jaket di bawah sabuk hanya ikut 45 % kemiringan pelvis (kain menggantung), lengkung disebar di perut yang lebih panjang → keliman tidak mengembang lagi.
- **Akting (P9 = kunci R9, P1 = R10):** pose istirahat asimetris, pindah berat SEBELUM melangkah, antisipasi (lengan ditarik menyilang, dada berputar menjauh, mata duluan), pelvis-dada berlawanan + garis aksi melengkung ke arah tunjuk, follow-through (tangan lewat lalu kembali, kepala datang terakhir), patah sendi berurutan saat kembali ke kamera. r10a: tangan lewat 167 unit (terlalu jauh) → redaman 1,0.
- **Wajah (`sz/faces.js`):** 10 ekspresi (netral, curiga, bingung, girang, kaget, malu, sombong, frustrasi, panik, tertawa lepas) dengan kelopak atas + miring, senyum miring, gigi terkatup, merona; tiap bagian punya waktu sendiri (pupil/mata → kelopak → alis +0,05 s → mulut +0,11 s → seringai +0,13 s → merona +0,2 s); tertawa = ritme ledakan yang melambat lalu habis; panik = pupil melirik. r10a: merona & gigi bocor ke ekspresi berikutnya → semua kunci diisi tiap beat.
- **B4:** getar 7,5 Hz diganti goyangan yang meluruh setelah tiap hentakan.
- **Jalan:** mulai dari diam: pinggul pindah ke kaki tumpu, turun sedikit, badan condong, baru kaki terangkat.
- **Jatuh:** lengan pelindung mengayun ke belakang-bawah menahan lantai sebelum pantat mendarat.
- **Motor:** dipentaskan ulang dua kali (r10a punggung ke kamera; r10b papan A-frame di depan & spion menutup wajah) → r10c kamera dari sisi kanan-depan; dua titik tangan 28 cm terpisah di jok, dalam jangkauan; tahanan lebih jelas (lutut 62, bahu naik 30, pinggul bergeser).
- **Integrasi 2D/3D (A/B/C, kamera & pose identik):** A = R9; B = bayangan bentuk lembut + rim setengah; C = cel 2 nada, sisi yang membelakangi matahari diberi bayangan berwarna lingkungan, pantulan tanah, bayangan kontak lebih pekat. Bukti: `qa/gaya-final-look`. **C dipilih** (satu-satunya yang arah bayangannya cocok dengan bayangan 3D di lantai; tetap terbaca sebagai gambar 2D).
- **Environment:** pohon balon diganti 3 spesies lokal bercabang (ketapang bertingkat, mangga bercabang dengan rumpun daun bercelah, kelapa dengan pelepah melengkung), ~3,6 rb segitiga/pohon.
- **GM C:** medium shot dari sedikit bawah; kaget diceritakan badan (punggung melengkung ke belakang, kaki mundur, tangan ke pipi) dengan halaman motor (penyebabnya) sebagai fokus kedua. **GM B:** lensa sedikit lebih rapat, motor depan tetap di tepi kiri.
- **Render:** mode `seq` = potongan native 1080×1920 dengan audio final.

## R11 (brief `KILAS90MENIT R11 — CINEMATIC ART DIRECTION & PERFORMANCE POLISH`; R10 eksternal 7,1)
Checkpoint: `checkpoint/gaya-final-r10`. Lab: `SHOTFILE=lab11`.
- **Interaksi motor (I7, dibangun ulang, 3 kamera diam: samping I7S, belakang-3/4 I7R, depan-3/4 I7F):** Ujang berdiri di EKOR motor, di garis tengah motor, dan menekan buritan untuk menguji shock belakang. Kartunya sekedalaman motor → tepi jok menutupi bawah telapak (kontak lewat oklusi, bukan tangan melayang); spion ada di ujung lain (tak bisa lewat wajah). Jok setinggi bahunya, jadi tekanan dibuat jujur: jongkok sedikit (antisipasi) → naik ke ujung jari & menjatuhkan berat lewat lengan terkunci, bahu terjepit ke telinga, kaki belakang lurus tumit terangkat, wajah mengejan; lepas → buritan memantul & menjatuhkannya ke telapak (kaget) → dua pompa kecil → tepuk ekor + jempol. Suspensi belakang = pegas teredam, motor menukik di poros ban depan.
  r11a: kamera samping terlalu ke depan (Ujang terpotong) → r11b dipusatkan.
- **Bos (B5):** reaksi TERTUNDA (tidak paham → senyum sopan → mata membesar pelan → antisipasi turun → terlempar ke C-curve, tangan terlempar ke atas, kaki mundur → double take maju ke S-curve membungkuk), tanpa getar; sisa gerak = goyangan meluruh.
- **S13–S22:** GM C kembali close-up ekspresif (fov 29, setinggi mata, kamera diam saat pukulan lalu maju pelan); S18 tanpa goyang kamera; S21 skala bertahap (satu lapangan yang terbaca dulu — garis lengkap, titik penalti, busur D & sudut, gawang 3D, rumput bervariasi — lalu kamera naik sementara lapangan lain terisi; nomor kecil di sudut, bukan angka raksasa); S22 sudut rendah setinggi lutut di garis bahu jalan, kepala antrean besar di tepi kanan, fokus pindah menyusuri antrean ke kabut, blur kecil.
- **Aerial:** kampung disusun berbaris menghadap gang ke arah masjid (fokus), rumah 1–2 lantai, atap limas & pelana (terakota/coklat/seng abu/sedikit biru), toren di atas kaki besi, pagar depan, pisang di celah & sepanjang gang.
- **GM B:** motor depan tidak hitam lagi (salinan material sendiri, gelap diangkat, pantulan langit lebih).
- **Warna:** lift hitam default 0,035 (bayangan gelap tidak remuk).
- **Kinerja:** agen bisa bench cabang acuan (`ref`) dari git worktree di sesi yang sama. r11a: R11 4,5 fps vs R10 4,7 fps; draw call 532 → 860 (kampung & gawang per mesh) → r11b digabung per material. Pohon R11: ~9 ms/frame (notrees). Catatan: `R10ref-episode-notrees` tidak berarti (kode R10 belum mengenal `notrees`).
- **Kesalahan yang terjadi & diperbaiki:** dua kali halaman gagal dimuat (identifier ganda `wallM`; komentar yang menelan kode S18). Sejak itu semua modul dicek dalam mode modul (`node --input-type=module --check`) + harness node yang membangun set & semua shot sebelum antre.
