# Aset tokoh Ronaldo + Aerox — pack dari Farhan (5 Des 2026), diperiksa chat pemeriksa

Status: **cukup untuk storyboard dan mulai membangun; BELUM kualitas final.** Semua potongan dari lembar 1536x1024 yang diperbesar
(bukan HD asli) → tepi bergerigi bila tampil besar. Pemeriksa sudah membuang coretan nyasar (panah, label teks, potongan gambar tetangga)
dengan menyimpan hanya bagian terbesar tiap gambar, lalu memotong rapat. `sheet_v1.png` = acuan desain.

## ronaldo/
- Pakai: `A_body` (5 sudut), `B_heads` (5 sudut x 5 ekspresi, mulut sudah menempel), `C_mouth` (tutup/kecil/lebar/O/gigi), `D_eyes`,
  `E_parts/hand_*`, `shoe_*`, `torso_*`, `shorts_front`, `F_siuu/ready, jump, siuu`, `G_motor` (3 sudut).
- Cacat yang diketahui:
  - `F_siuu/land` dan `turn` terpotong di sisi kiri; `E_parts/shin_1`, `shin_2` terpotong separuh; `shorts_side` buram.
  - `E_parts/thigh_*` berkaus kaki abu-abu (salah warna, harusnya kuning); `arm_*` = lengan baju + tangan jadi satu; `forearm_*` = tangan + pergelangan saja.
  - `B_heads/*_surprise` hampir sama dengan neutral (tidak terlihat kaget); `side_shout` mulut tertutup; `left_45_smile` beda sudut dari saudaranya.
  - Gaya tidak seragam: `A_body/left_45` (kepala lebih besar, ada gelang) dan `right_45` (sepatu lain) beda dari front/back/side.
  - `D_eyes/happy` hanya alis. Kepala belakang 5 file identik (wajar).
  - `G_motor`: motornya skuter kartun kuning-biru, BUKAN Aerox di folder aerox/. Jangan dipakai berdampingan dengan sprite Aerox dalam satu shot.
- Lambang klub di jersey: tidak ada/tiruan → timpa dengan `gaya-final/assets/alnassr.png` (belum ada di repo).

## aerox/
- Gaya semi-realistis (hitam-biru), bukan kartun datar seperti tokohnya. Cocok dengan arah "tokoh kartun di dunia realistis".
- `A_body` (5 sudut) dan `C_turntable` (8 sudut) = dua set berbeda (detail dan proporsi tidak identik); pilih SATU set per shot.
- Semua sudut punya bayangan lantai putih/abu menempel di bawah roda → harus dihapus atau ditutup bayangan sendiri.
- `D_parts/front_wheel`, `rear_wheel` bisa dipakai untuk roda berputar (rear_wheel terpotong sedikit di tepi kanan).
- Sprite 2D hanya benar dari sudutnya sendiri. Untuk shot ratusan motor dengan kamera bergerak, lebih aman model 3D:
  buat lewat image-to-3D (Tripo/Meshy/Rodin di laptop) dari `A_body/three_quarter_left.png` + `side_left.png` → `gaya-final/assets/aerox.glb`.
