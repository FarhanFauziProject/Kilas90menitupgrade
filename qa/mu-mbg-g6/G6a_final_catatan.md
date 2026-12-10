# G6a final polish: H4/A4 dan H6/A6

## Isi
- H4.jpg / H6.jpg: 1080x1920 dengan subtitle. *_tanpa_sub.jpg, *_hp.jpg (540x960), *_banding.jpg (G6a sebelum vs final).
- G6a_final_tes_A1_A4_A6.mp4: tes animasi 10,6 dtk dengan VO dan SFX asli (render GPU laptop, versi kecil 540x960):
  - 0–4,86: A1
  - 4,86–6,71: A4 (film 32,65–34,50)
  - 6,71–10,61: A6 (film 55,00–58,90)
- Lembar kontak per 0,125 dtk:
  - G6a_lembar_A4.jpg
  - G6a_lembar_A6a.jpg (55,00–57,00)
  - G6a_lembar_A6b.jpg (57,00–58,90)
  - Angka di pojok adalah detik di film penuh.
- G6a_closeup_kontak.jpg: close-up 1080 untuk tiga tendangan ayam, #4 menyenggol ompreng, sundulan, ompreng di kepala #10, busa dari nozzle, dan benturan ompreng di payung.

## Yang diubah
- H6:
  - Lengan kiri #10 tidak terpotong lagi; yang diubah posisi siku/tangan, bukan posisi badan.
  - #9 digeser ke dalam dari tepi kanan.
  - #4 digeser sedikit ke kiri supaya terlihat di samping wajan, tidak tertutup #9.
- A6:
  - Susunan pemain sama dengan H6.
  - Offset ayam di kaki dikoreksi dari [0.1, 0.14, 0.02] ke [0.05, 0.13, 0.02], karena di 55.65 ada celah antara ayam dan sepatu. Sekarang di 55.15, 55.65 dan 56.30 ayam menempel di sepatu.
  - Lengan #9 diturunkan supaya tidak menutup wajan.
  - Antara 56.30 dan 56.77 lintasan ayam tidak tertutup siapa pun.
- APAR:
  - Busa keluar dari posisi nozzle yang benar-benar digambar. Rig sekarang punya titik kontak `nozzle`, yang dibaca lewat `on: 'ujangR', at: 'nozzle'`.
  - Selang diarahkan ke wajan.
  - Ujang berhenti di kanan wajan (x 3.3), jadi badannya tidak menutup semburan.
  - Gumpalan busa lebih besar (sz 1.7): sempit di nozzle lalu melebar.
- A4/H4:
  - Ompreng utama ditempatkan relatif ke puncak kanopi payung yang benar-benar dirender. Payung sekarang punya jangkar `top`, dipakai lewat `onProp: 'payung', anchor: 'top'`; posisinya tidak lagi pakai offset tetap dari tangan.
  - Urutan ompreng: jatuh, menyentuh kanopi di 33.57, diam 0,14 dtk di atas kanopi (payung ikut tertekan), lalu meluncur jatuh.
  - Tangan bebas steward sekarang posisi bertahan di samping kepala, wajah tetap terlihat. Topi kupluk dinaikkan sedikit (capEl 12) supaya mata terbaca.
  - Kepulan "kapas" diganti cipratan butir nasi yang terlempar dari ompreng.
  - Saturasi rumput depan dikurangi sekitar 14%. Hujan ompreng di H4 dikurangi (220 → 160) supaya latar depan tidak terlalu ramai.

## Batasan yang masih ada
- A4: dengan subtitle, ompreng kedua yang jatuh di kaki (34.0) tertutup sebagian oleh "OMPRENG.". Tidak terpotong oleh push-in, tapi kurang terbaca.
- A4/H4: dari kamera rendah, kanopi menutupi sebagian bawah ompreng (memang begitu secara fisik); yang terlihat adalah bagian atasnya dan isinya.
- A6: kontak #4 dengan ompreng di 56.95 terjadi di lengan/dada, bukan tepat di siku, karena rig belum punya titik kontak siku.
- A6: Ujang di akhir menutupi sebagian #9 dan #4.
- A6: di 56.0–56.1 ayam sempat lewat di depan wajah #10 saat ancang-ancang.
- H6 (P2): bayangan kontak kaki tumpu dan wajan belum diubah.
- Versi video yang dilihat adalah versi kecil 540x960 30 fps. Render 60 fps penuh menunggu persetujuan.
