# Episode MU — status (7 Des 2026, 06:50 WIB)
Storyboard LENGKAP 41 potongan (0–55,1 dtk), render laptop: `qa/ep-mu-storyboard-LENGKAP.jpg` (still per potongan: `qa/ep-mu-sb-lengkap/`).
Belum render video penuh (menunggu persetujuan Farhan). Render: job `full` dengan SHOTFILE=mu; audio mix (VO + SFX + musik) BELUM dibuat.

Kode: `web/shots_mu.js` (SHOTFILE=mu, 41 potongan, SH = waktu potong dari VO), `web/ep_mu/sets.js` (16 dunia).
Cek kode tanpa render (cloud): /tmp boot test = buka index.html?shotfile=mu, renderAt tiap potongan, harus tanpa EXC.

## Reuse (brief §13)
- Dipakai ulang tanpa diubah: engine render/look C/ink/DOF/motion blur, rig C + wajah 16 ekspresi + kedip + jalan (walk3), sistem kartu/Fx,
  subtitle 1–3 kata, logo Kilas90Menit, pipeline agen laptop (job gm), QA lembar.
- Perbaikan engine (reusable, episode Ujang tetap jalan — dicek): main.js `buildSets()` per episode, `LABEL` pojok, `overlay()` hook;
  rig2.js kulit per tokoh (D.skin), pabrik `pemain()` (jersey klub apa pun, rambut crop/buzz/curly/side) dan `jas()`, kacamata hitam, medali.
- Dunia baru (ep_mu/sets.js): ruang ganti, kantor, globe, awan, bandara, fantasi, taktik (papan teks berubah), stadion (dipakai 2x: GBLA biru & Old Trafford merah),
  papan skor vertikal (dipakai 5x), klasemen, konpers (dipakai 2x), papua (medan ASLI Lembah Baliem + hutan instanced), kabin, Stadion Pendidikan, lorong, kontrak.
- Aset unduhan dipakai: Objaverse (loker, pesawat B787, N219, bus, pinus, koper, koper uang, pisang, mikrofon, bangku cadangan), Poly Haven (meja, kursi, lampu, tanaman).
  Diganti kode karena rusak: trofi (hitam), konfeti (bola), lampu stadion (lantai 118 m), layar proyektor (menutup slide), globe kantor.

## Diperbaiki (ronde 7 Des 06:55)
- Bus tim & koper uang terbuka dibuat kode (busTim, koperUang); desa honai + pagar + jalan tanah di lembah (C29);
  bola 1,6x + jejak putih (C15); crane dari atas kepala penonton (C13); kabin menahan di pemain dulu (C27); judul klasemen & teks pencarian.
## Berikutnya
- Audio: SFX (hujan, ketik, pesawat, sorak, peluit, jaring, kilat kamera) + musik berlisensi, hening 0,5–1 dtk sebelum "Lima kosong".

## 7 Des 2026 — audit glitch + audio
- Audit glitch per frame: `window.audit(fps, t0, t1)` di web/main.js (tanpa render). Semua glitch nyata 0; sisa catatan disengaja (OTS C03, pemain latar di tepi C01/C10/C11, keluar frame saat ikut bola C15, net gawang C15).
- Storyboard disetujui Farhan: qa/ep-mu-storyboard-LENGKAP3.jpg.
- Audio: SFX asli CC0 BigSoundBank (tools/realsfx.py), cue di ep-mu/audio/cues.json, mix `python tools/mixdown.py ep-mu/audio/cues.json <vo.wav> audio/mix_mu.m4a` -> audio/mix_mu.m4a (55,1 dtk, tanpa musik, hening sebelum "Lima kosong").
- Render penuh nanti: job {"job":"full","proyek":"gaya-final","shotfile":"mu","audio":"audio/mix_mu.m4a"} — hanya setelah Farhan setuju.
