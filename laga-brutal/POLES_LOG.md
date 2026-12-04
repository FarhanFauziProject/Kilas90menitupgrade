# Laga Paling Brutal — log poles (layer per layer)

Video: Battle of Santiago 1962 (Chile 2–0 Italia), 1080x1920, 60,6 dtk, 36 cut. VO Gunawan (audio/vo.wav, 1.05x), words.json.
Mesin: web/ (three.js). main.js = post (ink, AO, DOF, bloom) + mode layer `?layer=world|paint|chars|light|color|full`.
chars.js = karakter 3D (kepala bulat besar, badan bean, kaki-tangan stik hitam yang bisa melar, bola hitam tangan, sepatu oval).
sets/stadion.js (Estadio Nacional + Andes + kota + plaza; varian Meksiko 1970), sets/kecil.js (Roma, ruang ganti, London 1966, ring tinju).
shots.js = 36 cut, waktu mengikuti VO.

Perintah:
- Storyboard satu layer: `LAYER=world SS=1 SHEET_U=0.5 COLS=9 python3 render.py sheet` -> out/storyboard.jpg
- Intip beberapa cut: `python3 tools/peek.py S01 S11 ...` -> out/peek.jpg (env CAM="x,y,z,lx,ly,lz,fov" untuk kamera debug)
- Aturan: JANGAN render video sebelum Farhan OK. Kirim storyboard tiap layer, tunggu tanda dari Farhan.

## Urutan layer
1. Dunia (clay)  <- SEDANG DITINJAU (v1 01.59, v2 03.32, v3 03.40, v4 04.05 WIB, 4 Des; belum ada tanda dari Farhan)
2. Cat (tekstur + warna dasar)
3. Karakter (ekspresi, pose, akting)
4. Cahaya
5. Warna (grade)
6. Kamera + teks (cover, subtitle, polling, FOLLOW, logo)

## Layer 1 v1 — catatan sendiri (belum dari Farhan)
- S21 tendangan: kaki David masih tipis, kurang terbaca. Perlu sepatu lebih besar / garis gerak (layer 3).
- S28 London: komposisi masih kosong (jalan + langit). Bus tingkat belum kelihatan.
- Gedung London masih kotak polos di clay (sudah ada ambang jendela + cornice, tapi belum ada bay window/pintu).
- S05/S06 tawuran: wajah kecil, berdesakan.
- S16: tangan anak terangkat menutupi ring.
- Rambut 'slick' terlihat seperti topi (garis tepi tutup rambut).

## Layer 1 v2/v3 — yang sudah diperbaiki
- Semua karakter menghadap kamera 3/4 (wajah terlihat), tangan-kaki lebih panjang dan bisa melar (rubber hose).
- Cut 4 dipecah: S04a gerbang + spanduk COPA DEL MUNDO CHILE 1962, S04b udara (stadion + kota + Andes).
- London: boks telepon merah, kotak pos, papan KENSINGTON HIGH ST. W8, tenda toko, bus lewat (wipe).
- Andes: deretan puncak bergerigi 9-14 km (low-poly, flatShading), tampak di atas tribun dari lapangan.
- Pagar besi di tembok tribun, bendera atap 4,2 m, kota sampai kaki gunung, celana kit terlihat (UV per tinggi), kulit krem.

## Siap untuk Layer 2 (Cat) — sudah dicek diam-diam, belum dikirim
- Warna kit, bendera, papan skor berkarat, London bata merah, tribun berwarna sudah keluar di LAYER=paint.
- Perlu: rumput bertekstur (bukan hijau rata), kabut jauh kebiruan, rambut lebih bervolume, sepatu cokelat, kaus kaki bergaris.

## Layer 1 v4 (cek 04.00)
- S21 tendangan terbang dipentaskan ulang (David melayang, sepatu di kepala Sánchez), S05 kamera lebih dekat, S16 anak tidak menutupi ring.
- London: jalan diperpanjang ke dua arah (rumah, lampu, tenda sampai z=165), S28 jadi establishing dari lantai 1: deretan rumah + bus merah + mobil Aston.
- Sisa untuk layer berikutnya: rambut 'slick' seperti topi (layer 3), kabut jauh/warna (layer 4-5).

## Rig karakter v5 dari Farhan (4 Des, 12.05) — sudah digabung
- `web/chars.js` diganti dengan `chars.js` dari laga-brutal-rig-v5.zip (versi lama disimpan di `arsip/chars_v4.js`).
  Isi v5: bahan vinyl mengkilap (MeshPhysical + clearcoat), badan spline halus, tangan-kaki lebih kurus, outline 0,019, kepala bulat,
  mata lebih rapat dan sempit, alis lebih tebal, mulut teriak lebih besar, 42 ikal besar (Sanchez), kerah dan celana dicat di tekstur
  (lengan/kerah/kaki celana 3D hanya kalau `legacySleeves`/`legacyCollar`/`legacyShorts`), kulit `#ffd1aa`, wajah MeshBasic.
- Dicek di mesin: lembar model (qa/Karakter 3D vs Lineup v5.jpg), 10 cut aksi LAYER=chars (qa/Cek Rig v5 di Adegan.jpg), LAYER=world tetap jalan.
- Perbaikan sesudah gabung (milik kita, pasang lagi kalau Farhan kirim chars.js baru):
  1. S18: tangan Maschio pindah ke pipi (sebelumnya menutup mata karena mata v5 lebih rapat).
  2. Gambar hidung patah di faceTex naik 10 px dan blob r 25 supaya tidak menempel ke mulut teriak v5 yang lebih besar.
  3. Lembar model: bendera suporter di tangan kiri (seperti viewer v5).
- Catatan: ikal Sanchez di close-up (S17) tampak seperti bola-bola hitam mengkilap — tanya Farhan dulu, jangan diubah sendiri.

## Uji 2.5D dari Farhan (laga-brutal-25d-fix.zip, 4 Des 12.22)
- Isinya: 8 PNG potongan lineup ChatGPT (±170×460 px) di bidang datar three.js + goyangan kaki. Disalin ke `web/sprites/`.
- Mode uji di mesin: `SPRITES=1` (URL `?sprites=1`) mengganti bean dengan potongan itu (billboard menghadap kamera, nd pass pakai alpha cut).
- Hasil (qa/Banding 2.5D vs 3D.jpg): paling mirip di shot lebar/sedang berdiri (S03, S05). Tidak bisa: pose aksi (S17 hook, S21
  tendangan melayang tegak, S05 ricuh jadi foto bersama), ekspresi lain (S18 Maschio tersenyum, tanpa hidung patah), tampak samping,
  close-up buram (wajah ±120 px diperbesar ±6×), tidak kena cahaya adegan, tokoh tanpa gambar (Aston 1966, wartawan, ayah petinju, wasit 1970).
- Usul ke Farhan: boneka kertas 2.5D (kepala tanpa wajah + badan dari gambar ChatGPT, 4 sudut, ≥1000 px; tangan-kaki lidi, sepatu, wajah dari kode)
  atau tetap 3D v5. Belum dibangun — tunggu pilihan dan aset Farhan.

## Boneka kertas 2.5D (Farhan pilih opsi 1, 4 Des 12.42) — mesin siap, tunggu lembar ChatGPT
- Minta ke Farhan: 1 lembar per tokoh (1536x1024, latar putih): baris atas 4 kepala muka kosong, baris bawah 4 badan tanpa tangan/kaki;
  urutan depan, 3/4 kanan, samping kanan, belakang. Uji coba dulu Sanchez + Maschio (S17, S18).
- `python3 tools/potong_boneka.py <lembar.png> <id>` -> `web/boneka/<id>/` (8 PNG + meta.json + _debug.jpg; deteksi kulit untuk dagu/muka).
- Render: `BONEKA=sanchez,maschio` (atau `cast:folder`, mis. `sanchez:tes_sanchez`). Bean dengan `puppet` menyembunyikan badan/kepala/rambut 3D,
  pasang kartu badan (di tin) + kartu kepala dan kartu muka (di neck), menghadap kamera, gambar dipilih per sudut (cermin untuk sisi kiri).
  Tangan-kaki lidi, sepatu, kaus kaki, properti tetap 3D; muka = faceTex (depan/3-4) atau faceSideTex (samping).
- Sudah dites dengan lembar PALSU (`tools/_tes_lembar.py`, folder `web/boneka/tes_*`): lembar model 3 sudut + S15/S17/S18 jalan (pukulan dari balik badan, hidung patah).
- Belum: kartu tetap berwarna di LAYER=world, tint cahaya per adegan (layer 4), kalibrasi ulang dengan gambar asli.

## Layer 2 (Cat) v1 — dikirim 4 Des (Farhan balik ke rig 3D v5, Layer 1 v4 dianggap oke)
- Render: `LAYER=paint SS=1 SHEET_U=0.5 COLS=9 SHEET_NAME=storyboard_L2.jpg python3 render.py sheet` -> qa/Storyboard L2 Cat v1.jpg
- Diperbaiki sebelum kirim (akibat muka v5 lebih rapat/besar): pose guard naik ke rahang (S05/S15/S17/S20), whistle turun ke mulut,
  thinkChin ke dagu (S36, tidak menutup mulut), S19 tangan wasit tidak lagi di mata (rest), S13 Aston geser kanan (tidak lagi kepala dobel di belakang Ferrini),
  S16 Leonel kecil geser ke pojok kiri bawah + rambut cokelat '#4a2c1a' (ring tidak tertutup).
- Sisa untuk layer berikutnya: S16 gelap (layer 4 cahaya), rambut keriting v5 seperti bola mengkilap di close-up (layer 3, tanya Farhan).

## Render final di laptop (4 Des 13.31-13.42, agen job laga-brutal-full-1) — selesai
- Sebelum render: rambut keriting doff + garis tipis; framing otomatis per cut (main.js camFix: dolly/tilt supaya muka tidak di bawah subtitle, kartu polling, FOLLOW;
  manual `fix` untuk S02 stopwatch, S04a spanduk, S08 koran, S30 bola lampu di topi); S16 ring + lampu isi depan, ayah menghadap kamera; senja lebih terang;
  S36 subtitle disembunyikan selama polling; audio/cues.json + tools/mix.py (SFX CC0 BigSoundBank + eleven whoosh/stamp, tanpa musik).
- Cek hasil (qa/laga-brutal-video_kecil.mp4): 60,67 dtk, tidak ada kedip 1 frame / frame hitam, -14,8 LUFS, VO paling jelas.
- Caption: caption.md. Posting hanya kalau Farhan bilang "posting".

## SFX v2 (Farhan: "jelek sfx nya ga banget", 4 Des 13.47)
- Penyebab: sumber BigSoundBank salah jenis — remaja sorak (0237), demo Prancis (3391), kerumunan 50 orang (3515), jalan Paris (0680), Aston Martin modern ngegas (0600); whoosh di 11 pergantian; ducking memompa.
- Ganti: ElevenLabs eleven_text_to_sound_v3 (flow lOPznMp7CxboIKhpzifb, 7 prompt x 4 variasi, ±476 kredit). Variasi dipilih dengan analisis (stabil, tidak bernada, transien jelas):
  stadion_4 -> stadion-a/b/c (potongan beda), marah_4 -> penonton-marah, sorak_1 -> sorakan, pukul_2/pukul_4/pukul_3 -> pukulan/pukulan-2/jab, tekel_3 -> tekel, kota_2 -> jalan-kota, mesin_1 -> mesin-mobil.
- Tetap (rekaman asli yang pas): peluit, jam-detak, mesin-ketik, koran-halaman, bel-tinju, bel-ide, lari-rumput, stamp, whoosh. File lama di arsip/sfx_v1, cues lama arsip/cues_v1.json.
- Whoosh tinggal 7 (pelan .18-.22), sorakan diberi durasi supaya tidak bocor ke adegan berikutnya, sidechain lebih halus (ratio 2, release 600 ms). -14,7 LUFS, VO aman.
- Pratinjau: qa/Laga Paling Brutal SFX v2 (kecil).mp4 (video lama + audio baru). Render ulang laptop setelah Farhan oke.
