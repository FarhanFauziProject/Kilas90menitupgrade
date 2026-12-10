# G6a — H6/A6 dan H4/A4 (catatan)

## Yang diubah
- Kostum MU (rig2.js): kerah hitam-putih, lambang di dada kiri, nomor kecil di dada dan nomor besar di punggung, celana putih, kaus kaki hitam dengan strip merah-putih, sepatu hitam dengan sol putih, lengan merah pendek dengan manset hitam. Hairnet tetap.
- Ketiga pemain sekarang beda proporsi: #10 kurus, #9 gempal, #4 jangkung.
- Kaki yang menendang digambar di depan badan (paha, lutut, tulang kering, sepatu terbaca).
- Mata pemain melihat posisi ayam sebenarnya: posisinya diproyeksikan ke layar lewat kamera (`lookProp` di main.js).
- H6: momen tendangan kelebihan tenaga. #10 keluar dari garis kamera–wajan dan sekitar 25% lebih kecil. Ayam terbang tinggi di atas kepala menuju wajan, api terlihat. Kaki, ayam, wajan, juru masak dan ompreng tidak saling menutupi.
- A6 (55.0–58.9):
  - Juggling: sentuhan 1 di 55.15, sentuhan 2 di 55.65.
  - Ancang-ancang 56.0, tendangan kelebihan tenaga 56.3, lalu #10 hilang keseimbangan.
  - Ayam masuk wajan tepat di kata "masak" (56.77) dan api membesar.
  - #4 kaget dan menyenggol ompreng. #9 menyundul ompreng dengan ancang-ancang dan kepala terpental.
  - Nasi jatuh ke kepala #10 (57.8); dia menurunkan tangan dan lesu.
  - Ujang masuk di 58.0 membawa APAR (callback "BOS!" 58.10).
- H4: momen ompreng menghantam payung. Ompreng utama 60% lebih besar (skala 1,6). Payung miring dan tetap menempel di tangan. Steward meringis, jongkok, kepala tertarik. Ada kepulan nasi. Ompreng FG yang melayang aneh dibuang.
- A4:
  - 33.30: steward melihat ompreng (bahu naik, lutut menekuk).
  - 33.57: benturan; payung miring, pergelangan, siku dan bahu bereaksi.
  - 33.85: steward mengintip; 33.97: ompreng kedua jatuh di dekat kakinya.
  - Kamera mendorong masuk (FOV 54→40).
  - Blur depan dikurangi.

## Batasan yang masih ada
- H6: #9 agak mepet ke tepi kanan layar.
- H4: rumput depan masih cukup ramai. Stadion belum Old Trafford (tugas terpisah).
- A6:
  - Ayam sempat lewat di depan #9 saat tendangan kelebihan tenaga.
  - Lengan #9 sebagian menutupi wajan.
  - Busa APAR Ujang tipis dan terlihat seperti diarahkan ke #10.
- Tes animasi video (MP4) dan lembar kontak 0,125 dtk menyusul setelah render GPU di laptop.
