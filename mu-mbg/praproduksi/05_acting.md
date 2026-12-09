# 05 · Character acting plan

## Profil gerak
| | Ujang | Bos |
|---|---|---|
| Tempo | Cepat: pose berganti setiap 8–12 f | Lambat: setiap 18–30 f, kecuali saat kaget (meledak) |
| Postur dasar | Condong ke depan, lutut sedikit tekuk | Bersandar, perut maju, dagu naik |
| Tangan | Selalu memegang alat: ompreng, kalkulator, APAR | Kerupuk, kopi, HP, syal, sendok sayur |
| Mata | Ke benda dulu, lalu ke lawan | Setengah tertutup (`smug`); terbelalak saat kaget |
| Jalan | `walkR8 'comedic'` | `walkR8 'confident'` |

## Per shot
Notasi pose kunci: f = frame dari awal shot (60 fps).

| Shot | Karakter | Niat | Pose kunci | Tangan / benda | Wajah | Reaksi lawan |
|---|---|---|---|---|---|---|
| S01 | Bos | Menikmati MU | Duduk bersandar, kaki di meja (pose baru `duduk_santai`), mengunyah | HP (R, grip), kerupuk (L) | smug → mata melirik f77 | – |
| S01 | Ujang | Menyela | f70 kepala menyembul dari atas HP, alis naik | – | talk + brows raise | – |
| S02 | Ujang | Menunjukkan dapurnya dengan bangga | f0 balik badan, f50 tangan terentang (`present` dua tangan), f110 menunjuk ke bawah | open → point | happy-talk | – |
| S03 | Ujang | Mengajak penonton | Condong ke lensa (lean 12°), menyambar ompreng | grip | talk, mata ke kamera | Bos membelakangi |
| S04 | Ujang | Membandingkan 3 tebakan | f3 angkat 1 ompreng; f55 tumpukan 10; f125 menara, badan goyang kompensasi (`effort`) | grip dua tangan | talk → scared | – |
| S05 | Ujang | Meminta komentar | Tunjuk ke bawah (`pointDown`), dagu menahan menara | point (R) | talk, sweat | – |
| S06 | Bos | Meremehkan | f4 kibas tangan (wrist flick, overshoot), f60 merogoh toples | open → grip | smug + brows one | Ujang FG diam (alive) |
| S07 | Bos | Pamer | f20 lempar kerupuk (antisipasi tarik ke belakang 6 f), f37 kerupuk kena jidat, kepala terdorong 3° | open | smug → mata berkedip 1× → smug lagi (denial) | – |
| S08 | Ujang | Membalas dengan bukti | f0 banting kalkulator (squash badan), f20 mengetik | poke | effort → talk | – |
| S10 | Bos | Belum percaya | Kaki turun dari meja pelan f60, mata mengikuti struk (look) | kopi | tired → confused | – |
| S11 | Bos | Kaget total | f80 kopi menyembur (cheeks puff 6 f lalu release), f86 kursi terjungkal (`fall` tahap 1–4), kaki ke atas | kopi lepas | shock, sweat | Ujang menghindar (lean ke samping) |
| S12 | Ujang | Menetapkan satuan | Ketuk dinding 2×, buku jari (fist), kepala menoleh ke kamera | fist | talk | – |
| S14–S15 | Ujang | Takjub dan bangga | Di atap, kecil; f60 melonjak (`celebrate`) | – | laugh | – |
| S16 | Bos | Kagum | Kacamata turun pelan 30 f (tangan L), mulut terbuka bertahap | open (memegang kacamata) | shock lembut (eyes wide 0,6, mouth O) | – |
| S18 | Ujang | Pamer gaya | Dorong ompreng ala bartender (antisipasi 8 f, follow-through tangan) | open | smug | Petugas menghindar |
| S20 | Anak FG | Menikmati makan | Menggigit ayam, tersenyum ke kamera | grip ayam | happy | – |
| S22 | Bos | Merasa menang lagi | Bangkit, tepuk jas 2×, lilit syal, cium syal f150 | grip syal | smug → happy | Ujang: alis naik di pantulan panci |
| S23 | Ujang | Tenang menang | Jari telunjuk naik pelan 20 f (tanpa overshoot, kontrol), kepala miring | point Up | smug kecil | – |
| S24 | Ujang / Bos | Menekan "=" / terbungkus | Ujang poke kalkulator; Bos tangan terangkat, dililit struk | poke / – | Ujang tenang; Bos scared (hanya mata) | – |
| S26 | Bos | Kalah | Bahu turun (shrug terbalik), kepala tunduk 8°, syal melorot | – | sad | – |
| S27–S28 | Bos | Selamatkan muka: jadi host | Pose host TV, sendok sayur jadi mik (R), tangan L mengangkat benda opsi; pinggul goyang | grip sendok, open | happy-talk berlebihan | Ujang `facepalm` |
| S29 | Pemain generik ×3 | Kacau | Mengaduk, juggling ayam dengan kaki, mengipas asap | grip sutil | confused / happy | – |
| S30 | Ujang | Murka | Di pintu, APAR terangkat, badan condong, mulut "O" lebar | grip APAR | angry | Bos: kerupuk jatuh, kembali ke pose S01 |

## Kebutuhan rig dan animasi baru
- Pose:
  - `duduk_santai`: duduk bersandar dengan kaki di meja. Lutut harus ditekuk ke atas; lihat pelajaran STANDAR_VISUAL.
  - `host_tv`.
- Tool baru (`tool`):
  - `hp` (layar menampilkan tekstur stadion)
  - `kerupuk`
  - `kopi` (gelas + semburan partikel)
  - `syal` (kain merah 6 segmen, verlet)
  - `sendok_sayur`
  - `kacamata`
  - `apar`
  - `ompreng` (grip dua tangan)
  - `maket_sppg`
- Struk: strip kertas dinamis, spline + verlet di lantai, tercetak angka.
- Karakter tambahan:
  - Petugas dapur generik (2 variasi, hairnet + celemek navy).
  - Anak sekolah SD (seragam merah-putih, instanced untuk tribun, 1 hero).
  - Pemain berkaus merah polos ×3 (hairnet).
- Rig: pakai `gaya-final/web/sz/` (motion.js `perform`, poses.js, walk.js). Rig `mu-mbg/web/sz/` lama tidak punya `perform` dan pose library.
