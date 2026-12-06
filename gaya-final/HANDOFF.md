# Serah terima gaya-final → chat baru (6 Des 2026, 13.12 WIB)

Farhan pindah ke chat baru karena chat lama lambat. Pekerjaan berikutnya: **`OVERHAUL_BRIEF.md`** (brief dari Farhan,
penilaian art director luar: kualitas 6,3/10, kemiripan Segment Zero ±60% belum terverifikasi, target ≥ 9/10).
Mulai dari 3 golden master: **A = cover/frame 0, B = S15, C = S16**. Gambar BEFORE sudah ada di `qa/gaya-final-gm/before-A|B|C.jpg`
(diambil dari video final 1080×1920 60 fps yang dirender laptop: A = 0,00 dtk, B = 27,75 dtk, C = 28,60 dtk).

## Status video
- "Gaji Ronaldo = berapa Aerox?" versi Ujang, 58,81 dtk, 31 cut. Sudah diposting MANUAL oleh Farhan (6 Des). `POSTING.md` tidak punya tugas aktif.
- Storyboard terakhir: `qa/gaya-final-storyboard.jpg` (agen `gaya-final-cek-4`). Video kecil: `qa/gaya-final-video_kecil.mp4`.
  Video penuh hanya di laptop: `C:\Users\fauzi\kilas90menitupgrade\gaya-final\out\video.mp4`.
- Catatan pembuat dan semua ronde pemeriksa: `qa/REVIEW.md` (bagian "gaya-final ronde 3" dan "Render penuh versi Ujang").

## Pipeline (sebenarnya)
- **three.js + Chrome/Playwright, bukan Remotion.** `render.py` membuka `web/index.html` (`main.js`), merender per cut ke `out/part_*.mp4`,
  lalu digabung dan diberi suara `audio/mix.m4a`. Mode: `sheet` (storyboard, 1 gambar per cut, gambar 1 = cover), `contact` (per detik),
  `stills <t...>` (gambar lepas; `CAM=x,y,z,lx,ly,lz,fov` untuk kamera uji), `video --fps 60`.
- **Render hanya di laptop Farhan (GPU), tidak di cloud** (aturan Farhan, Des 2026). Tugas lewat agen: tulis `jobs/antrian.json`
  `{"id": "...", "job": "cek" | "detik" | "full", "proyek": "gaya-final"}`, push, agen (`tools/agen.ps1`, cek GitHub tiap 45 dtk) merender dan
  push hasil ke `qa/` (`gaya-final-storyboard.jpg`, `gaya-final-contact.jpg`, `gaya-final-video_kecil.mp4`). Status: `qa/agen_status.json`.
  Untuk golden master perlu job baru, misalnya `stills` dengan daftar detik → `qa/gaya-final-gm/after-*.jpg` (belum ada di agen).
  Agen juga dipakai lab `sz-look` (chat lain): jangan push saat status `jalan`, cek dulu.
- Job `posting` di agen GAGAL di laptop (Claude Code di jendela agen ditolak 9router: 401 "API key required"). Posting = manual
  atau Claude Code interaktif di CMD.

## Peta kode (`gaya-final/web/`)
- `main.js`: loop render, pasca-proses (garis tinta dari normal+depth, AO, DOF, bloom, Orton, grading), subtitle (`subtitleK`, y 1372,
  teks 1307–1437), logo kiri atas, `roll` (tokoh berguling utuh), hook `set.userData.update(st)`, properti yang dipegang (`st.props`).
- `sz/cards.js` (kartu tokoh `Toon` 2.5D menghadap kamera + `Fx`), `sz/rig2.js` (rig UJANG/BOS: tangan, ekspresi, visem), `sz/act.js` (helper akting).
  Tokoh = kartu kanvas datar yang selalu menghadap kamera → sumber utama kesan "stiker" (lihat brief P0).
- `sets/bengkel.js`: dunia (bengkel + dealer, halaman parkir, jalan + trotoar + got, kampung, zona G grid lapangan di (2000,0,-2000),
  zona R jalan tol di (0,0,3000)), `sets/models.js` (36 model Poly Haven CC0 di `models/ph`), tekstur PBR di `web/tex`.
- `gf/skuter.js`: Aerox dibangun dengan kode (profil samping diekstrusi, velg biru, lampu V) + kerumunan InstancedMesh; paket styloo kini
  berbayar ($3), Farhan belum membeli. `gf/held.js`: kalkulator + koran.
- `shots_ujang.js`: waktu cut `SH`, akting Ujang/Bos per beat, `scene(t)` (isi halaman, truk, papan, jam), 31 cut dengan kamera bergerak.
- Suara: `tools/dialog.py` → `web/gf/dialog.json` + `audio/vo.wav`; `tools/mixdown.py` + `audio/cues.json` + `audio/sfx/` (CC0, `INDEX.json`) → `audio/mix.m4a` (−15,5 LUFS).
- Fakta: `FACTS.md` (setiap angka ≥ 2 sumber). Aturan gaya: `GAYA_TERKUNCI.md`. Brief konten: `BRIEF.md`. Caption: `caption.md`.

## Aturan yang tetap berlaku
- Ujang tokoh utama, satu gaya yang konsisten; Ronaldo hanya objek (jersey 7), tanpa wajah. Logo hanya dari aset Farhan.
- Subtitle 1–3 kata di zona aman; di shot lebar tokoh utuh di atas pita subtitle. Cover = frame 0.
- Acuan Segment Zero bersifat pribadi: TIDAK disimpan di repo (repo publik), jangan di-commit atau dipublikasikan. Minta Farhan melampirkan
  frame acuan di chat; tanpa itu jangan klaim persentase kemiripan.
- Jangan posting tanpa Farhan bilang "posting" untuk video itu. Jangan commit `out/`, `.mcp.json`, `.claude/settings.local.json`.
  Jangan `git reset --hard` (pakai fetch + merge --ff-only). Commit diakhiri baris atribusi seperti commit sebelumnya.
- Kekurangan kecil yang diketahui: subtitle "TOL CIPALI!" tertahan ±0,25 dtk di awal S24.

## Status per 7 Des 2026 (setelah R11) — baca ini dulu di chat baru
- Ronde terakhir: R11 selesai sampai paket review `Kilas90Menit_R11_review.zip` (dikirim di chat lama). MENUNGGU review eksternal; episode penuh BELUM dirender.
- Riwayat & detail tiap ronde: `gaya-final/OVERHAUL_LOG.md` (R1–R11). Checkpoint: `checkpoint/gaya-final-r6/-r7d/-r8/-r9/-r10/-r11`.
- Lab aktif: `web/shots_lab11.js` (SHOTFILE=lab11: I7 interaksi motor 3 kamera, B5 Bos, P1, WS, F5). Episode: `web/shots_ujang.js`.
- Sistem penting: rig C (`sz/rig2.js`, torso di-skin sepanjang kurva tulang belakang, `handsW` tangan world-space), wajah `sz/faces.js` (10 ekspresi), look C default (`?look=A|B|C`), LOD kerumunan (`?nolod=1`), `?notrees=1` probe.
- Render HANYA di laptop lewat agen (`jobs/antrian.json`, status `qa/agen_status.json`). Jenis job: gm, gmclip (slow), seq (native 1080x1920 + audio, `noaudio`), bench (`ref` = bench cabang lain via worktree di sesi yang sama), batch; env opsional look/xq/nolod/cardtex/msaa.
- Jangan timpa job proyek lain (sz-look) di antrian kalau belum "jalan".
- Sebelum antre: cek modul `node --input-type=module --check` + bangun set & semua shot di harness node (dua kesalahan R11 lolos dari `node --check` biasa).
- Cacat terbuka R11: lihat `R11_REVIEW.md` di zip (I7 samping puncak dorongan seperti papan & mepet tepi; grid lapangan dari atas masih seperti tabel; motor terdepan tol terpotong di awal; variasi tebal garis belum ada).
