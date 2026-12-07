# HarusJadiAnimasi lewat AGEN: langkah tetap (bukan perintah bebas) untuk studio three.js + Remotion
# (gaya Ricks Clips, skill Mr omi) yang ada di repo FarhanFauziProject/HarusJadiAnimasi.
#   powershell -File tools\hja.ps1 semua|setup|stills|full
# Repo HJA di-clone ke folder sebelah: C:\Users\<user>\HarusJadiAnimasi. Hasil kecil + log ke qa\hja\.
param([string]$langkah = 'semua')
$ErrorActionPreference = 'Continue'
$ROOT = Split-Path $PSScriptRoot -Parent
$HJA = Join-Path (Split-Path $ROOT -Parent) 'HarusJadiAnimasi'
$QA = Join-Path $ROOT 'qa\hja'
New-Item -ItemType Directory -Force $QA | Out-Null
$LOG = Join-Path $QA 'log.txt'
function Log($m) { $l = '[{0}] {1}' -f (Get-Date -Format 'HH:mm:ss'), $m; Write-Host $l; Add-Content -Path $LOG -Value $l -Encoding UTF8 }
function Jalan($nama, [scriptblock]$b) {
  Log "== $nama"
  $t0 = Get-Date
  $global:LASTEXITCODE = 0
  & $b *>&1 | ForEach-Object { "$_" } | ForEach-Object { Write-Host $_; Add-Content -Path $LOG -Value $_ -Encoding UTF8 }
  $ok = $?; if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { $ok = $false }
  Log ("   {0} dalam {1:n0} detik" -f ($(if ($ok) { 'OK' } else { "GAGAL (exit $LASTEXITCODE)" }), ((Get-Date) - $t0).TotalSeconds))
  if (-not $ok) { exit 1 }
}
Set-Content -Path $LOG -Encoding UTF8 -Value "HarusJadiAnimasi - langkah: $langkah - $(Get-Date -Format s)"

# 1. repo HJA
Jalan 'tarik repo HarusJadiAnimasi' {
  if (Test-Path (Join-Path $HJA '.git')) { git -C $HJA pull --ff-only }
  else { git clone https://github.com/FarhanFauziProject/HarusJadiAnimasi $HJA }
}

# ffmpeg: pakai yang di PATH, kalau tidak ada pakai bawaan imageio-ffmpeg (sudah terpasang untuk render.py)
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  $bin = Join-Path $HJA '.bin'; New-Item -ItemType Directory -Force $bin | Out-Null
  $src = python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"
  if ($src -and (Test-Path $src)) { Copy-Item $src (Join-Path $bin 'ffmpeg.exe') -Force; $env:PATH = "$bin;$env:PATH"; Log "ffmpeg dari imageio-ffmpeg: $src" }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Log 'GAGAL: Node.js belum terpasang. Farhan perlu memasang Node.js LTS sekali (nodejs.org atau: winget install OpenJS.NodeJS.LTS), lalu tugas diulang.'
  exit 1
}
Log "node $(node --version)"

# 2. setup sekali (npm + model Kenney + REMOTION_TMP), referensi lokal
$studio = Join-Path $HJA 'studio'
if ($langkah -in 'semua', 'setup' -or -not (Test-Path (Join-Path $studio 'node_modules'))) {
  Jalan 'setup.ps1 (npm, model Kenney, REMOTION_TMP)' { powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $HJA 'setup.ps1') }
}
$sheets = Join-Path $HJA 'references\sheets'
if (-not (Test-Path $sheets) -or -not (Get-ChildItem $sheets -Filter *.jpg -ErrorAction SilentlyContinue)) {
  Jalan 'ambil-referensi.ps1 (frame Ricks Clips, lokal saja)' { powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $HJA 'ambil-referensi.ps1') }
}
$tmp = [Environment]::GetEnvironmentVariable('REMOTION_TMP', 'User'); if ($tmp) { $env:REMOTION_TMP = $tmp }

Push-Location $studio
# 3. still + lembar banding (baris atas: kita, baris bawah: referensi)
if ($langkah -in 'semua', 'stills') {
  # komposisi + frame dari studio\hja_job.json kalau ada (diisi Claude), selain itu contoh jembatan
  $comp = 'BridgeShort'; $frames = '150,500,900,1300,1700,1950'; $name = 'bridge'
  $cfg = Join-Path $studio 'hja_job.json'
  if (Test-Path $cfg) { $j = Get-Content $cfg -Raw | ConvertFrom-Json; $comp = $j.komposisi; $frames = $j.frames; $name = $j.nama }
  Log "still: $comp frame $frames"
  Remove-Item out\st -Recurse -Force -ErrorAction SilentlyContinue
  Jalan "render still $comp (GPU)" { node scripts/bridge-stills.mjs out/st/f $frames 0.5 $comp }
  $ours = $frames.Split(',') | ForEach-Object { "out/st/f$_.jpg" }
  $all = Get-ChildItem (Join-Path $HJA 'references\frames') -Filter *.jpg | Sort-Object Name
  $ref = for ($i = 0; $i -lt 6 -and $all.Count; $i++) { $all[[math]::Floor($i * $all.Count / 6)].FullName }
  Get-ChildItem $QA -Filter "$name-*.jpg" -ErrorAction SilentlyContinue | Remove-Item -Force
  Jalan 'lembar banding' { python scripts/sbs_sheet.py (Join-Path $QA "$name-banding.jpg") --ours @ours --ref @ref --h 640 }
  foreach ($o in $ours) { Copy-Item $o (Join-Path $QA ("$name-" + (Split-Path $o -Leaf))) -Force }
}
# 4. video penuh BridgeShort (tanpa suara: stem audio contoh tidak ikut di repo)
if ($langkah -in 'semua', 'full') {
  Jalan 'render video penuh BridgeShort (GPU, 1080x1920 30 fps, 2 tab, timeout 180 dtk)' { npx remotion render src/index.ts BridgeShort out/bridge.mp4 --gl=angle --concurrency=2 --timeout=180000 }
  Jalan 'kecilkan untuk GitHub' { python (Join-Path $ROOT 'kecilkan.py') out\bridge.mp4 (Join-Path $QA 'bridge_kecil.mp4') }
  Log "Video penuh di laptop: $studio\out\bridge.mp4"
}
Pop-Location
Log 'SELESAI'
