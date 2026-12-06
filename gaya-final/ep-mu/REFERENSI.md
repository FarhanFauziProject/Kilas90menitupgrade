# Episode "MU pindah ke Liga Indonesia" — acuan visual & aset (7 Des 2026)

Status: pengumpulan aset (Fase A/D). Belum ada storyboard, belum ada render. Brief dari Farhan ada di chat (terpotong di "Phase G").
Foto acuan berita/berhak cipta TIDAK disimpan di repo (repo publik); hanya tautan + catatan bentuk/warna. Semua dibangun di three.js.

## Fakta yang perlu diingat (dicek)
- Persiwa Wamena: julukan "Badai Pegunungan" / "Kasuari Hijau", warna hijau(-hitam). Runner-up ISL 2008. Kandang Stadion Pendidikan
  dijuluki "La Paz-nya Indonesia" (hampir tak terkalahkan di kandang). Klub dibubarkan/dilebur 2018; penerusnya Wamena United (2025, Liga 4).
  → Di cerita fiktif aman, tapi JANGAN sebut kasta liga Persiwa sekarang. Striker = tokoh fiktif.
- Stadion Pendidikan Wamena (dataran tinggi ±1.600 m, Lembah Baliem): direnovasi 2025, rumput sintetis, kapasitas ±15.000.
- Bandara Wamena: terminal baru 2015 bergaya honai.

## Acuan bentuk & warna
| Lokasi | Ciri yang dipakai | Sumber |
|---|---|---|
| Stadion Pendidikan (setelah renovasi) | rumput sintetis hijau terang, tembok pembatas rendah putih dengan tiang merah, pagar jaring hijau tua, rumah atap seng hijau/merah di luar, pohon pinus/araucaria tinggi, tiang lampu, **pegunungan berkabut di belakang**, awan kumulus tebal | antaranews papua 736809 & 739465 (foto Feb/Mar 2025) |
| Kota Wamena | jalan lebar, trotoar dengan kerb merah-putih, pagar tiang oranye, ruko warna-warni, kubah biru, gunung tertutup awan | Commons: Wamena,_Papua,_Indonesia_2019_09.jpg |
| Bandara Wamena | dua menara kerucut terpancung (honai) abu-abu, kanopi merah, kerb merah-putih, landasan beton dengan latar gunung; terminal lama atap kubah hijau bertuliskan BANDAR UDARA WAMENA | Commons: Wamena_Airport,_Papua,_Indonesia_2019_73.jpg, WamenaAirport1.jpg, WMX_Wamena_Airport.jpg |
| Lembah Baliem dari udara | punggungan hutan hijau tua berlapis, awan kecil di bawah pesawat, sungai berkelok; dasar lembah: petak kebun ubi, kompleks honai berpagar, atap seng | mongabay papua_0011, papua_5017 |
| Old Trafford | kursi merah, tulisan STRETFORD END dari kursi, atap kantilever dengan rangka putih | Commons: Stretford_End,_Old_Trafford.jpg |
| Lorong pemain MU | lorong putih, terowongan teleskopik merah, papan sponsor | Commons: Manchester_United_(8051528418).jpg |
| GBLA (Persib) | atap gelap bergelombang, kursi biru/kuning/oranye, lintasan atletik merah | Commons: Gelora_Bandung_Lautan_Api.JPG |

## Jersey (warna kandang dari infobox Wikipedia, musim 26/27)
- MU: merah ff0000, celana putih, kaus kaki hitam. Persib: biru 0d2d8b. Persija: merah EF0000 (kandang 26/27; ingat tabrakan warna dengan MU
  → di montase bedakan lewat logo/aksen oranye). Persebaya: hijau 008000. Bali United: merah. Persiwa: hijau (+hitam).

## Aset yang sudah ada di repo
- Logo klub: `web/assets/klub/` (mu, persib, persebaya, baliutd = SVG; persija, persiwa = PNG) dari Wikipedia (non-free, pakai sesuai kebutuhan satir).
- Tekstur bumi: `web/tex/ep/earth_bluemarble.jpg` (NASA Blue Marble, domain publik, via Commons) untuk globe S02.
- Poly Haven CC0 baru: metal_office_desk, modern_arm_chair_01, projector_screen (slide THE REBUILD), fern_02, boulder_01.
  Ditolak: Camera_01 (Leica antik), classic_laptop (laptop 90-an), football (kempes), bangku gereja, pinus Poly Haven (465–914 MB).

## Sketchfab (CC-BY, diunduh agen di laptop: job `sfget`, daftar `sketchfab.json`, kredit di `web/models/sf/CREDITS.md`)
bus_tim (Hyundai Aero Space merah-putih), pesawat (B787 putih), koper_uang, mikrofon, trofi (piala antik), globe_kantor, ruang_ganti
(stylized locker room, dicat merah), tanaman_tropis. Ditolak: model Old Trafford (rip peta satelit, lisensi meragukan), honai (terlalu mainan).

## Megascans (Fab, gratis sejak Nov 2026, Fab Standard License)
Untuk medan pegunungan, batu, vegetasi. File hanya di laptop (`web/models/mega/`, sudah di .gitignore) — lisensi melarang disebar.

## Dibangun dengan kode
Stadion Pendidikan, ruang konpers, bandara Wamena (honai), globe, papan skor, klasemen, kontrak, pohon araucaria, medan lembah.
