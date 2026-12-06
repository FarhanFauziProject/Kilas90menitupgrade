# VISUAL QUALITY OVERHAUL — KILAS90MENIT

Bertindaklah sebagai Senior Animation Director, Technical Artist, Cinematographer, Character Animator, dan Three.js Rendering Engineer berpengalaman.

Hasil video Gaji Ronaldo Aerox saat ini telah dievaluasi oleh art director eksternal.

**Kualitas visual saat ini: 6,3/10.**
**Estimasi kemiripan gaya Segment Zero: 60%, belum terverifikasi melalui perbandingan langsung.**
**Target kualitas produksi: minimal 9/10.**

Hasil sekarang masih terlihat seperti karakter 2D yang ditempelkan ke lingkungan game 3D. Belum memiliki kohesi visual dan kualitas sinematik yang diinginkan.

Jangan menganggap hasil sebelumnya sudah selesai hanya karena berhasil dirender tanpa error.

## 1. ATURAN UTAMA

- Pertahankan Three.js + Remotion sebagai pipeline utama.
- Pertahankan identitas karakter Ujang dan Kilas90Menit.
- Pertahankan naskah, voice-over, dan substansi cerita.
- Jangan menambahkan fitur aplikasi, dashboard, atau UI yang tidak relevan.
- Jangan membuat proyek baru apabila source code existing masih bisa diperbaiki.
- Jangan sekadar memberikan rekomendasi. Implementasikan langsung.
- Jangan mengandalkan penambahan bloom, blur, atau efek berlebihan untuk menutupi kualitas aset yang buruk.
- Pelajari seluruh source code, aset, shader, rig, material, scene, camera controller, lighting, dan rendering pipeline sebelum melakukan perubahan.
- Gunakan seluruh skills dan tools relevan yang benar-benar tersedia.
- Buat checkpoint Git sebelum melakukan perubahan besar.
- Jangan melakukan perubahan destruktif terhadap aset original.

## 2. PRIORITAS P0 — INTEGRASI KARAKTER 2D DAN DUNIA 3D

Masalah terbesar adalah karakter terlihat seperti stiker PNG.

Perbaiki:

- Character lighting yang mengikuti arah cahaya environment.
- Custom shader untuk mempertahankan karakteristik ilustrasi 2D.
- Stylized cel shading dengan 2–3 tingkatan intensitas.
- Contact shadow pada kaki.
- Grounding yang benar.
- Rim light berdasarkan posisi sumber cahaya.
- Ambient occlusion halus.
- Color temperature matching.
- Konsistensi perspektif karakter terhadap kamera.
- Interaksi karakter dengan objek dan lingkungan.
- Occlusion yang benar ketika karakter berada di belakang objek.

Jangan mengubah karakter menjadi manusia 3D realistis.

Tujuannya adalah karakter kartun 2D yang benar-benar terasa hidup di dalam dunia 3D.

**Acceptance criteria:** karakter dan environment harus terlihat berasal dari satu dunia visual, bukan dua layer yang ditempelkan.

## 3. PRIORITAS P1 — CINEMATIC LIGHTING SYSTEM

Audit seluruh sistem pencahayaan existing.

Bangun konfigurasi pencahayaan yang dapat diarahkan secara individual untuk setiap shot.

Implementasikan apabila sesuai:

- Key light.
- Fill light.
- Rim light.
- Environment lighting.
- HDRI reflections.
- Soft directional shadows.
- Contact shadows.
- Ambient occlusion.
- ACES Filmic Tone Mapping atau alternatif yang menghasilkan highlight lebih baik.
- Exposure control.
- Color grading per scene.
- Shadow bias yang tidak menyebabkan artefak.

Gunakan warm key light dan cool fill light sebagai titik awal eksperimen, bukan aturan mutlak.

Hindari:

- Motor yang terlalu gelap hingga kehilangan detail.
- Tembok terlalu terang.
- Warna kecokelatan yang mendominasi seluruh frame.
- Black clipping.
- Highlight clipping.
- Pencahayaan datar.
- Bloom berlebihan.
- Semua shot menggunakan konfigurasi lampu yang sama.

Buat lighting preset untuk:

1. Indoor workshop.
2. Outdoor dealership.
3. Product hero shot.
4. Character close-up.
5. Aerial shot.
6. Highway scene.
7. Comedic reaction shot.

Setiap preset harus memiliki tujuan visual, bukan sekadar perbedaan angka parameter.

## 4. PRIORITAS P2 — MATERIAL DAN ENVIRONMENT

Kualitas environment sekarang masih menyerupai game low-poly generik.

Tingkatkan kualitas aset tanpa mengorbankan kemampuan render secara berlebihan.

### Motor Aerox

- Perbaiki proporsi dan siluet.
- Pisahkan material plastik, cat, kaca, logam, karet, dan jok.
- Gunakan roughness yang berbeda untuk setiap material.
- Perbaiki refleksi body panel.
- Tambahkan bevel pada bagian yang terlalu tajam.
- Perbaiki detail roda, velg, suspensi, lampu dan spion.
- Hindari material hitam polos tanpa detail.
- Pastikan bentuk motor tetap terbaca dalam wide shot maupun close-up.

### Bengkel dan dealer

- Tingkatkan detail arsitektur.
- Perbaiki tekstur tembok dan lantai.
- Tambahkan variasi roughness dan normal map.
- Perbaiki sambungan antarobjek.
- Tambahkan detail lingkungan yang relevan dengan cerita.
- Hindari pengulangan tekstur yang terlihat jelas.
- Tambahkan ketidaksempurnaan material secara terkontrol.

### Outdoor dan aerial scene

- Perbaiki vegetasi.
- Perbaiki terrain.
- Perbaiki bentuk dan material bangunan.
- Tambahkan atmospheric perspective.
- Perbaiki skala lingkungan.
- Hindari dunia kosong seperti map simulasi.
- Gunakan instancing dan LOD untuk objek berjumlah besar.

Khusus adegan ratusan hingga ribuan motor, pertahankan keteraturan yang dibutuhkan cerita tetapi hilangkan kesan copy-paste yang terlalu mekanis.

## 5. PRIORITAS P3 — CHARACTER ART DAN ANIMATION RIG

Desain karakter memiliki identitas, tetapi masih terlalu kaku.

Audit dan perbaiki:

- Proporsi badan.
- Bentuk bahu.
- Sambungan lengan.
- Sambungan kaki.
- Bentuk tangan.
- Deformasi siku dan lutut.
- Siluet pose.
- Weight distribution.
- Garis tinta dan outline.

Kurangi detail jahitan pakaian yang mengganggu keterbacaan karakter.

Gunakan garis luar yang lebih tegas dan detail internal yang lebih tipis.

Hindari bentuk tubuh persegi panjang yang terlihat seperti papan.

### Animation principles

Implementasikan prinsip animasi secara nyata:

- Squash and stretch.
- Anticipation.
- Follow-through.
- Overlapping action.
- Slow in and slow out.
- Arcs.
- Secondary action.
- Exaggeration.
- Overshoot.
- Moving holds.

Jangan membuat karakter hanya bergerak melalui rotasi lengan dan translasi badan.

Kepala, bahu, pinggang, tangan dan kaki harus memiliki timing yang berbeda dan saling mendukung.

Buat ekspresi dan pose yang bisa digunakan kembali:

- Minimal 12 ekspresi wajah.
- Minimal 15 key poses.
- Reaction pose.
- Pointing pose.
- Shock pose.
- Confused pose.
- Laughing pose.
- Thinking pose.
- Walking cycle.
- Idle animation.
- Celebration.
- Falling reaction.

Lip sync presisi bukan prioritas saat ini. Prioritaskan body acting, ekspresi dan timing komedi.

## 6. PRIORITAS P4 — CINEMATOGRAPHY DAN CAMERA SYSTEM

Jangan hanya menggunakan kamera sebagai alat untuk melihat scene.

Kamera harus membantu menyampaikan cerita.

Audit seluruh storyboard dan 31 cut existing.

Gunakan focal length ekuivalen full-frame sebagai titik awal:

- 24–28 mm untuk establishing dan wide shot.
- 35–50 mm untuk medium shot.
- 70–85 mm untuk emotional close-up.

Implementasikan sesuai kebutuhan:

- Dolly in.
- Dolly out.
- Trucking.
- Pedestal movement.
- Orbit.
- Tracking shot.
- Rack focus.
- Foreground parallax.
- Motivated camera movement.
- Controlled motion blur.
- Depth of field.
- Cinematic composition.

Setiap pergerakan kamera harus memiliki alasan naratif.

Hindari:

- Kamera berputar tanpa tujuan.
- Zoom digital berlebihan.
- Karakter selalu berada di tengah frame.
- Ruang kosong yang tidak memiliki fungsi.
- Semua karakter menghadap kamera seperti presenter.
- Shot yang terlalu lama tanpa perkembangan visual.

Gunakan foreground, midground dan background untuk menghasilkan kedalaman nyata.

## 7. SHOT-SPECIFIC REPAIR

Periksa kembali seluruh storyboard.

Prioritaskan perbaikan berikut:

| Shot | Masalah utama |
|---|---|
| Cover / Frame 0 | Lighting, material motor, komposisi, keterbacaan visual |
| S02–S03 | Integrasi karakter dengan environment |
| S04 | Kekakuan karakter dan pose |
| S09 | Blocking dan komposisi dua karakter |
| S12 | Ekspresi dan body acting |
| S14 | Material motor dan cinematic product shot |
| S15 | Kedalaman, perspektif dan grounding karakter |
| S16 | Close-up ekspresi dan kualitas outline |
| S17 | Repetisi aset dan kualitas aerial shot |
| S18 | Character staging dan environment |
| S19 | Ekspresi, gesture dan siluet |
| S20 | Environment terlalu kosong dan artifisial |
| S21 | Kualitas visualisasi skala |
| S22–S23 | Highway environment dan atmosfer |
| S24–S27 | Timing komedi, rigging dan body acting |
| S28–S30 | Komposisi penutup dan konsistensi visual |

Jangan menganggap satu perbaikan global otomatis menyelesaikan seluruh masalah shot.

## 8. GOLDEN MASTER WORKFLOW

JANGAN LANGSUNG MERENDER SELURUH VIDEO.

Pilih tiga shot sebagai golden master:

A. Cover / Frame 0 — bengkel, motor, Ujang dan papan.

B. S15 — wide shot dengan deretan motor di dealer.

C. S16 — close-up reaksi karakter.

Ketiga shot tersebut mewakili tiga tantangan utama:

- Material dan environment.
- Komposisi dan kedalaman.
- Character art dan integrasi pencahayaan.

Simpan render original sebagai baseline.

Lakukan iterasi pada tiga shot tersebut terlebih dahulu.

Render setiap golden master pada resolusi 1080 × 1920.

Buat perbandingan BEFORE dan AFTER dengan framing yang sama agar perubahan dapat dievaluasi secara objektif.

Jangan lanjut ke seluruh video apabila tiga golden master masih memiliki masalah visual utama.

## 9. VISUAL QUALITY GATE

Buat sistem evaluasi visual untuk setiap iterasi:

| Aspek | Baseline | Target |
|---|---:|---:|
| Lighting | 6,5 | 9 |
| Color | 6,5 | 9 |
| Material | 5,5 | 9 |
| Composition | 7 | 9 |
| Depth | 5,5 | 9 |
| Outline | 6 | 9 |
| Character design | 6,5 | 9 |
| Camera | 7,5 | 9 |
| Premium impression | 5,5 | 9 |

Jangan memberikan nilai tinggi hanya berdasarkan keberhasilan implementasi kode.

Evaluasi berdasarkan gambar hasil render.

Apabila tersedia visual analysis tool, gunakan tool tersebut untuk memeriksa hasil render. Jika tidak tersedia, simpan contact sheet dan tandai kebutuhan external visual review.

Jangan mengarang hasil penilaian visual.

Periksa reference Segment Zero yang tersedia di project. Apabila reference belum tersedia, jangan mengklaim persentase kemiripan yang telah terverifikasi.

## 10. PERFORMANCE DAN RENDERING

Pipeline harus tetap realistis untuk laptop RTX 4050.

Optimalkan:

- GPU memory usage.
- Texture memory.
- Draw calls.
- InstancedMesh.
- Geometry reuse.
- Material reuse.
- Frustum culling.
- LOD.
- Shadow resolution.
- Shader complexity.
- Deterministic rendering.
- Remotion concurrency.

Sediakan preview mode dan final quality mode.

Preview mode boleh menggunakan pengaturan ringan. Final mode harus memprioritaskan kualitas visual.

Jangan menurunkan kualitas final secara diam-diam untuk mempercepat rendering.

Catat waktu render aktual dan penggunaan resource apabila dapat diukur.

## 11. ANTI-AI-SLOP RULES

Dilarang:

- Menutupi material buruk dengan bloom.
- Menggunakan blur sebagai pengganti environment detail.
- Membuat semua scene memiliki pencahayaan identik.
- Menambahkan efek acak tanpa tujuan cerita.
- Menggunakan pose karakter generik berulang kali.
- Menganggap banyaknya baris kode sebagai bukti peningkatan kualitas.
- Mengklaim cinematic quality tanpa render pembuktian.
- Mengklaim pekerjaan selesai ketika baru membuat konfigurasi.
- Mengarang hasil benchmark atau visual review.
- Mengubah identitas brand hanya untuk mengejar kemiripan referensi.

Kejar standar artistik Segment Zero, bukan menyalin identitas visualnya secara identik.

## 12. DELIVERABLES WAJIB

Hasil pekerjaan harus mencakup:

1. Audit source code existing.
2. Daftar root cause kualitas visual.
3. Source code yang benar-benar telah diperbaiki.
4. Tiga golden master versi BEFORE.
5. Tiga golden master versi AFTER.
6. Contact sheet perbandingan.
7. Preview animasi untuk mengevaluasi gerakan karakter dan kamera.
8. Daftar file yang diubah.
9. Hasil pengujian rendering.
10. Laporan performa aktual.
11. Daftar masalah yang masih tersisa.
12. Storyboard terbaru seluruh cut setelah golden master disetujui.
13. Final video setelah quality gate terpenuhi dan tidak ada blocker utama.

## 13. EXECUTION LOOP

Lakukan siklus berikut:

AUDIT → IMPLEMENT → RENDER → INSPECT → COMPARE → CRITIQUE → FIX → RERENDER.

Ulangi berdasarkan masalah yang ditemukan.

Jangan berhenti pada iterasi pertama hanya karena render berhasil.

Jika hasil memburuk, rollback perubahan terkait dan cari pendekatan lain.

Jika suatu implementasi tidak didukung oleh pipeline atau hardware, jelaskan blocker aktual dan gunakan alternatif teknis yang relevan.

Prioritaskan perubahan dengan dampak visual terbesar.

**Mulai sekarang. Buka project existing, audit source code, buat checkpoint, kemudian kerjakan tiga golden master terlebih dahulu. Saya tidak meminta proposal tambahan. Saya meminta implementasi nyata dan bukti hasil render.**