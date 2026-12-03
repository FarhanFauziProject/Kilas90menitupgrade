# AGEN Kilas90Menit - pekerja otomatis di laptop Farhan (pola sama dengan FortuneFolly).
# Tiap 45 detik cek GitHub. Kalau Claude menaruh tugas baru di jobs/antrian.json, agen menjalankannya
# (hanya tugas di daftar bawah, bukan perintah bebas), lalu mengirim hasilnya balik ke GitHub.
#   {"id": "...", "job": "cek" | "detik" | "full", "proyek": "lari-persib" | "."}
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
$ROOT = Get-Location
$Host.UI.RawUI.WindowTitle = 'AGEN Kilas90Menit - jangan ditutup'
$script:mutex = New-Object System.Threading.Mutex($false, 'Global\Kilas90Agen')
if (-not $script:mutex.WaitOne(0)) { Write-Host 'AGEN sudah jalan di jendela lain. Jendela ini ditutup saja.' -ForegroundColor Yellow; Start-Sleep 8; exit }
New-Item -ItemType Directory -Force out, qa | Out-Null
$doneFile = 'out\.agen_done'
$script:selfHash = (Get-FileHash $PSCommandPath).Hash
function Log($m) { $l = '[{0}] {1}' -f (Get-Date -Format 'HH:mm:ss'), $m; Write-Host $l; Add-Content -Path 'out\agen.log' -Value $l }
function Kirim($msg, $files) {
  git add -- $files
  git -c user.name=Farhan -c user.email=farhan@users.noreply.github.com commit -q -m $msg
  git pull --rebase --quiet origin main
  git push --quiet
  if (-not $?) { Log 'Push gagal, coba lagi...'; git pull --rebase --quiet origin main; git push --quiet }
}
function Status($id, $job, $state) {
  [ordered]@{ id = $id; job = $job; status = $state; waktu = (Get-Date -Format s) } | ConvertTo-Json | Set-Content 'qa\agen_status.json' -Encoding UTF8
}
Log 'Agen jalan. Biarkan jendela ini terbuka dan laptop tetap menyala (colok charger).'
while ($true) {
  git fetch -q origin main 2>$null
  $raw = git show origin/main:jobs/antrian.json 2>$null
  if ($raw) {
    $j = ($raw -join "`n") | ConvertFrom-Json
    $done = if (Test-Path $doneFile) { (Get-Content $doneFile -Raw).Trim() } else { '' }
    if ($j.id -and $done -ne $j.id) {
      Log "Tugas baru dari Claude: $($j.job) $($j.proyek) ($($j.id))"
      git pull --rebase --quiet
      if ((Get-FileHash $PSCommandPath).Hash -ne $script:selfHash) {
        Log 'Agen diperbarui, membuka ulang...'; $script:mutex.ReleaseMutex()
        Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath; exit
      }
      Set-Content $doneFile $j.id
      Status $j.id $j.job 'jalan'; Kirim "agen: mulai $($j.job)" @('qa/agen_status.json')
      $p = if ($j.proyek) { $j.proyek } else { '.' }; $tag = if ($p -eq '.') { 'rekor' } else { $p }
      $ok = $false; $files = @()
      Push-Location $p
      switch ($j.job) {
        'cek'   { python render.py sheet --gpu; $ok = $?; if ($ok) { Copy-Item out\storyboard.jpg "$ROOT\qa\$tag-storyboard.jpg" -Force; $files = @("qa/$tag-storyboard.jpg") } }
        'detik' { python render.py contact --gpu; $ok = $?; if ($ok) { Copy-Item out\contact.jpg "$ROOT\qa\$tag-contact.jpg" -Force; $files = @("qa/$tag-contact.jpg") } }
        'full'  { if (Test-Path tools\mix.py) { python tools\mix.py }; python render.py video --gpu --fps 60; $ok = $?; if ($ok) { python "$ROOT\kecilkan.py" out\video.mp4 "$ROOT\qa\$tag-video_kecil.mp4"; $ok = $?; $files = @("qa/$tag-video_kecil.mp4") } }
        default { Log "Tugas tidak dikenal, dilewati: $($j.job)" }
      }
      Pop-Location
      $state = if ($ok) { 'selesai' } else { 'gagal' }
      Status $j.id $j.job $state
      Kirim "agen: $($j.job) $tag $state" (@('qa/agen_status.json') + $files)
      Log "Tugas $($j.job): $state. Menunggu tugas berikutnya..."
    }
  }
  Start-Sleep -Seconds 45
}
