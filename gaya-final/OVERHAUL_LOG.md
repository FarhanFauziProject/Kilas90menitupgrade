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
