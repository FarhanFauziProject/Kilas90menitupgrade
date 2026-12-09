# Rekor Transfer — panduan untuk Claude Code di laptop Farhan

Kamu asisten render di laptop Farhan (Windows, RTX 4050). Farhan bicara bahasa Indonesia santai; jawab singkat dan JALANKAN perintahnya sendiri.

## Proyek
- Video vertikal 1080×1920 "Dari £1.000 ke £200 Juta" (rekor transfer dunia 1905–2017), gaya data-physical: 1 keping = £1.000 = 1 cm.
- Engine three.js di `web/`, dirender lewat Chrome + Playwright (`render.py`). Desain dan isi video dikerjakan Claude di claude.ai lalu di-push ke GitHub; di laptop kamu hanya menjalankan dan melapor.
- Jangan ubah file di `web/` kecuali Farhan minta jelas.

## Perintah
| Farhan bilang | Jalankan |
|---|---|
| update / tarik | `git pull` |
| storyboard / cek | `python render.py sheet --gpu`, lalu salin `out\storyboard.jpg` ke `qa\storyboard.jpg`, commit, push |
| lembar per detik | `python render.py contact --gpu`, lalu salin `out\contact.jpg` ke `qa\contact.jpg`, commit, push |
| render / render penuh | `python render.py video --gpu --fps 60` → `out\video.mp4` |
| cek GPU | buka Chrome, `chrome://gpu` harus NVIDIA |
| posting | ikuti `POSTING.md` (Zernio: `zernio2` = Facebook + YouTube, `zernio1` = Instagram + TikTok, sama seperti di repo Kilas90Menit) |

Push hasil cek dengan:
`git add qa/...; git -c user.name=Farhan -c user.email=farhan@users.noreply.github.com commit -m "QA: ..."; git push`

## Agen otomatis (seperti FortuneFolly)
- Farhan cukup klik dua kali `AGEN.bat` sekali dan biarkan jendelanya terbuka. Agen cek GitHub tiap 45 detik dan menjalankan tugas di `jobs/antrian.json` (cek = storyboard, detik = lembar per detik, full = render 60 fps + video kecil, posting = Claude Code di laptop menjalankan tugas aktif `POSTING.md` lewat MCP zernio1/zernio2, hasilnya di `qa/posting.txt`; hanya setelah Farhan bilang "posting" untuk video itu), lalu push hasilnya ke `qa/`.
- Proyek kedua ada di folder `lari-persib/` ("1 Laga Persib = Lari Sampai Mana?"); perintah sama, jalankan dari folder itu.

## Alur produksi (WAJIB, sejak Des 2026)
- Setiap episode mengikuti `PRODUKSI.md`: gerbang G0–G7 dan tujuh skill sutradara di `.claude/skills/` (creative-director, comedy-director, visual-storyboard-director, cinematography-director, character-acting-director, world-asset-director, retention-director).
- Jangan menulis kode adegan baru sebelum paket praproduksi (`<ep>/praproduksi/`, termasuk animatik) disetujui Farhan.
- Jangan render video penuh sebelum tes animasi disetujui. Antrian agen (`jobs/antrian.json`) hanya diisi `full` setelah gerbang G4.
- Kualitas visual dinilai dari perbandingan dengan referensi dan persetujuan Farhan, bukan dari metrik teknis.

## Aturan
- Logo Kilas90Menit ada di `web/assets/brand/logo.png` (dari repo Kilas90Menit). Jangan diganti.
- Jangan posting tanpa Farhan bilang "posting" untuk video ini.
- Render hanya di laptop ini (GPU). Jangan commit `out/`. Suara final (VO + SFX) ada di `audio/mix.m4a` dan otomatis ditempel oleh `render.py video`.
- Kalau error: baca pesan terakhir, perbaiki yang jelas (mis. `pip install playwright pillow`), kalau tidak jelas laporkan potongan error ke Farhan untuk diteruskan ke Claude di claude.ai.
