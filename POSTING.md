# Tugas aktif: POSTING "Klub MU = Berapa Dapur MBG?" (folder `mu-mbg`)

Farhan sudah bilang posting untuk video ini (11 Des 2026: "posting", lalu "gas aja", lalu "jam 07.00 wib semua"). Keempat platform: Facebook, YouTube, Instagram, TikTok.

1. `git pull` dulu. File video: `mu-mbg\out\video.mp4` (1080x1920, 30 fps, hasil agen `mu-mbg-final-1` 10 Des 21.28 WIB, VO + musik + SFX).
   Cek dulu: durasi ±59,3 dtk dan ada suara. Kalau tidak ada atau durasinya beda, pakai `qa\mu-mbg-g7\MU-MBG_final_1080x1920.mp4` (file yang sama, 1080x1920 30 fps); kalau dua-duanya tidak ada, berhenti dan lapor.
   JANGAN pakai `qa\mu-mbg-g7\MU-MBG_preview_540.mp4` atau `qa\mu-mbg-video_kecil.mp4`.
2. Jadwal: Farhan minta keempat platform tayang **Sabtu 12 Des 2026 jam 07.00 WIB** (= 00.00 UTC, zona Asia/Jakarta), bukan slot 09/14/19.
   Cek dulu postingan terjadwal di kedua akun Zernio (zernio1 dan zernio2):
   - Kalau video MU-MBG ini SUDAH terjadwal (oleh job `mu-mbg-posting-1`) di jam lain, UBAH jadwal keempat postingan itu ke 07.00 WIB. JANGAN buat postingan baru (jangan dobel).
   - Kalau belum ada, buat keempatnya terjadwal 07.00 WIB.
   - Kalau ada video lain di 07.00 WIB 12 Des, laporkan dulu.
3. Upload video ke media Zernio: minta presigned URL, PUT file, lalu pakai publicUrl.
4. MCP **zernio2**: Facebook fanspage Kilas90Menit + YouTube Shorts. Caption FB serta judul dan deskripsi YT diambil persis dari
   `mu-mbg\caption.md`: HANYA teks di dalam kotak ```text``` (judul YT ke kolom judul, deskripsi ke kolom deskripsi). Label/judul bagian jangan ikut.
5. MCP **zernio1**: Instagram + TikTok. Caption diambil persis dari `mu-mbg\caption.md`: HANYA teks di dalam kotak ```text```.
6. Selesai: tampilkan ID/link jadwal keempat postingan. Kalau gagal, tulis error-nya, jangan diulang berkali-kali.

---
## Arsip (tugas lama, jangan dijalankan kecuali Farhan minta lagi)

# Tugas lama: POSTING "Gaji Ronaldo = berapa Aerox?" (folder `gaya-final`, versi Ujang)

Farhan sudah bilang posting untuk video ini (5 Des 2026, 22.51 WIB: "posting semua" = keempat platform: Facebook, YouTube, Instagram, TikTok).

1. `git pull` dulu. File video: `gaya-final\out\video.mp4` (1080x1920, 60 fps, hasil agen `gaya-final-full-3` 5 Des 22.42, suara dialog + SFX).
   Cek dulu: durasi ±58,8 dtk dan ada suara. JANGAN pakai `qa\gaya-final-video_kecil.mp4` (itu versi kecil untuk cek).
   Kalau `video.mp4` tidak ada atau durasinya beda, berhenti dan lapor ke Farhan.
2. Jadwal: slot tetap 09.00, 14.00, 19.00 WIB. Cek dulu postingan terjadwal di kedua akun Zernio (zernio1 dan zernio2), lalu pakai slot
   kosong berikutnya. Satu slot untuk satu video, keempat platform di slot yang sama. Kalau bentrok atau ragu, laporkan dulu.
3. Upload video ke media Zernio: minta presigned URL, PUT file, lalu pakai publicUrl.
4. MCP **zernio2**: Facebook fanspage Kilas90Menit + YouTube Shorts. Caption FB serta judul dan deskripsi YT diambil persis dari
   `gaya-final\caption.md`: HANYA teks di dalam kotak ```text``` (judul YT ke kolom judul, deskripsi ke kolom deskripsi). Label/judul bagian jangan ikut.
5. MCP **zernio1**: Instagram + TikTok. Caption diambil persis dari `gaya-final\caption.md`: HANYA teks di dalam kotak ```text```.
6. Selesai: tampilkan ID/link jadwal keempat postingan. Kalau gagal, tulis error-nya, jangan diulang berkali-kali.

BATAL lewat Zernio: Farhan memposting video ini sendiri secara manual (6 Des 2026, 00.52 WIB: "aku post manual aja"). JANGAN diposting lagi.

# Tugas lama: POSTING "Laga Paling Brutal" (Chile vs Italia, Piala Dunia 1962)

Farhan sudah bilang posting untuk video ini (4 Des 2026, 14.10 WIB: "post sekarang").

1. File video: `laga-brutal\out\video_final.mp4` (1080x1920, 60 fps, SFX v2). JANGAN pakai `laga-brutal\out\video.mp4` (SFX lama).
2. Farhan minta tayang SEKARANG (publish now), bukan slot berikutnya. Cek dulu postingan terjadwal di kedua akun Zernio supaya tidak ada video lain yang tayang di jam yang sama; kalau ada yang bentrok, laporkan dulu.
3. Upload video ke media Zernio: minta presigned URL, PUT file, lalu pakai publicUrl.
4. MCP **zernio2**: Facebook fanspage Kilas90Menit + YouTube Shorts. Caption FB serta judul dan deskripsi YT diambil persis dari `laga-brutal\caption.md`: HANYA teks di dalam kotak ```text``` (judul YT ke kolom judul, deskripsi ke kolom deskripsi). Label/judul bagian jangan ikut.
5. MCP **zernio1**: Instagram + TikTok. Caption diambil persis dari `laga-brutal\caption.md`: HANYA teks di dalam kotak ```text```.
6. Selesai: tampilkan ID/link keempat postingan. Kalau gagal, tulis error-nya, jangan diulang berkali-kali.

# Tugas: POSTING "Dari £1.000 ke £200 Juta"

Hanya dijalankan kalau Farhan bilang "posting" untuk video ini (itu persetujuannya).

1. File video: `out\video.mp4` (hasil `python render.py video --gpu --fps 60`). Kalau belum ada, render dulu.
2. Cek dulu postingan terjadwal di kedua akun Zernio supaya slot tidak bentrok. Slot tetap: 09.00, 14.00, 19.00 WIB. Pakai slot kosong berikutnya, satu slot untuk satu video.
3. Upload video ke media Zernio: minta presigned URL, PUT file, lalu pakai publicUrl.
4. MCP **zernio2**: Facebook fanspage Kilas90Menit + YouTube Shorts. Caption FB serta judul dan deskripsi YT diambil persis dari `caption.md`.
5. MCP **zernio1**: Instagram + TikTok. Caption diambil persis dari `caption.md`.
6. Selesai: tampilkan ID/link jadwal keempat postingan. Kalau gagal, tulis error-nya, jangan diulang berkali-kali.
