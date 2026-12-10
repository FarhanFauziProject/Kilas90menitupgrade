# G5a: H1, H4, H6 (hero frame 1080×1920)

File per shot: `Hx.jpg` (penuh), `Hx_hp.jpg` (ukuran HP 540×960), `Hx_tanpa_sub.jpg`, `Hx_banding.jpg` (sebelum r2 | sesudah G5).
Kontak sheet animasi dan MP4 pendek menyusul di G5c (A1, A4, A6).

## H1 (hook)
Yang diubah:
- HP diperkecil 20%. Skor "MUN 2-1" tetap terbaca.
- Bos sekarang kelihatan di kiri depan: wajah samping, mata ke HP, tangan memegang HP.
- Ujang ganti pose: kepala miring, satu alis naik, senyum licik. Tangan kiri menempel di meja, telunjuk kanan menunjuk HP.
- Warna dapur dibersihkan: putih, navy, stainless. Hangat hanya di sorotan.

Batasan:
- Bos di depan agak lebar dan menutup sebagian meja kiri.
- Rack focus HP ke Ujang dan Bos berhenti mengunyah baru kelihatan di animasi (A1).

## H4 (hujan ompreng)
Yang diubah:
- Kamera di ketinggian rumput lapangan.
- Ompreng depan besar dan terbaca: bibir, sekat, nasi, ayam, sayur.
- Ompreng memantul di payung steward, dengan cipratan nasi.
- Ompreng menumpuk dan terserak di rumput.
- Steward berompi neon (karakter baru) menunduk ketakutan di bawah payung.
- Rumput nyata (helai 3D di dekat kamera).
- Partikel kecil seperti konfeti dikurangi dari 1.400 jadi 220.

Batasan:
- Stadion masih sementara, menunggu Old Trafford.
- Tribun dan papan "MBG 20.." di kanan atas masih kasar.
- Ompreng melayang di tengah atas masih agak blur.

## H6 (dapur kacau)
Yang diubah:
- Satu gag utama: #10 menjuggling paha ayam di punggung kaki dengan wajah sombong, tangan terentang. Ayam menempel tepat di sepatu lewat sistem kontak baru.
- Rantai aksi-reaksi:
  - #9 di belakang kaget, kena ompreng yang terbang (nasi muncrat).
  - #4 panik di depan wajan menyala, sodet terangkat, badan menjauh dari api.
- Ekspresi beda-beda: sombong, kaget, panik.
- Asap keluar dari wajan dan sekarang di belakang karakter, tidak menutupi kepala.
- Cahaya api dari wajan.
- Kursi plastik yang menutup kaki dipindah. Pemain utama tidak terpotong di kiri.
- APAR dicabut dari pemain #4, disimpan untuk callback Ujang di akhir.

Batasan:
- Kaki yang mengangkat hanya terlihat sepatunya; lutut tertutup badan.
- Ekspresi malu belum ada di frame ini; rencananya muncul di animasi A6 setelah ayam jatuh.

## Perubahan sistem (bisa dipakai ulang)
- Kontak tangan/kaki ke prop: rig mencatat posisi tangan dan sepatu yang benar-benar digambar. Prop bisa menempel lewat `on` / `at` / `off`.
- Efek asap bisa diatur supaya tetap di belakang karakter (`depth: true`).
- Karakter steward stadion baru (`satpamR`).
- Payung 3D (`payung`).
- Rumput lapangan dekat kamera (`rumput`).
- Cipratan nasi di titik jatuh (`cipratan`).
- Render tanpa subtitle: `NOSUB=1`.
