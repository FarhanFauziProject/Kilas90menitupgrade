# AGEN Kilas90Menit - pekerja otomatis di laptop Farhan (pola sama dengan FortuneFolly).
# Tiap 45 detik cek GitHub. Kalau Claude menaruh tugas baru di jobs/antrian.json, agen menjalankannya
# (hanya tugas di daftar bawah, bukan perintah bebas), lalu mengirim hasilnya balik ke GitHub.
#   {"id": "...", "job": "cek" | "detik" | "full" | "blcek" | "blfull", "proyek": "lari-persib" | "sz-tes" | "."}
#   "posting" (proyek "."): Claude Code di laptop ini (MCP zernio1/zernio2) mengerjakan tugas aktif di POSTING.md. Perintahnya tetap
#   (tertulis di sini, bukan diambil dari GitHub) dan alatnya dibatasi; Farhan menyetujui tiap video di chat, dicatat di POSTING.md.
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
function Sinkron() {
  # never get stuck: drop any half-finished rebase/merge and follow GitHub exactly (results are always pushed right away)
  git rebase --abort 2>$null; git merge --abort 2>$null
  git fetch -q origin main 2>$null; git reset -q --hard origin/main
}
function Kirim($msg, $files) {
  foreach ($try in 1..3) {
    $keep = @{}; foreach ($f in $files) { if (Test-Path $f) { $keep[$f] = [IO.File]::ReadAllBytes((Resolve-Path $f)) } }
    Sinkron
    foreach ($f in $keep.Keys) { New-Item -ItemType Directory -Force (Split-Path $f -Parent) | Out-Null; [IO.File]::WriteAllBytes((Join-Path (Get-Location) $f), $keep[$f]) }
    git add -- $files
    git -c user.name=Farhan -c user.email=farhan@users.noreply.github.com commit -q -m $msg
    git push -q origin HEAD:main
    if ($?) { return }
    Log "Push gagal (percobaan $try), coba lagi..."; Start-Sleep 5
  }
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
      Sinkron
      if ((Get-FileHash $PSCommandPath).Hash -ne $script:selfHash) {
        Log 'Agen diperbarui, membuka ulang...'; $script:mutex.ReleaseMutex()
        Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath; exit
      }
      Set-Content $doneFile $j.id
      Status $j.id $j.job 'jalan'; Kirim "agen: mulai $($j.job)" @('qa/agen_status.json')
      $p = if ($j.proyek) { $j.proyek } else { '.' }; $tag = if ($p -eq '.') { 'rekor' } else { $p }
      $ok = $false; $files = @()
      Push-Location $p
      $list = if ($j.job -eq 'batch') { @($j.jobs) } else { @($j) }; $allOk = $true; $allFiles = @(); $failList = @()
      foreach ($jj in $list) { $j0 = $j; $j = $jj; if (-not $j.job) { continue }
      switch ($j.job) {
        'cek'   { python render.py sheet --gpu; $ok = $?; if ($ok) { Copy-Item out\storyboard.jpg "$ROOT\qa\$tag-storyboard.jpg" -Force; $files = @("qa/$tag-storyboard.jpg") } }
        'detik' { python render.py contact --gpu; $ok = $?; if ($ok) { Copy-Item out\contact.jpg "$ROOT\qa\$tag-contact.jpg" -Force; $files = @("qa/$tag-contact.jpg") } }
        'full'  { if (Test-Path tools\mix.py) { python tools\mix.py }; $env:SHOTFILE = $j.shotfile; $env:AUDIO = $j.audio; python render.py video --gpu --fps 60; $ok = $?; $env:SHOTFILE = $null; $env:AUDIO = $null; if ($ok) { python "$ROOT\kecilkan.py" out\video.mp4 "$ROOT\qa\$tag-video_kecil.mp4"; $ok = $?; $files = @("qa/$tag-video_kecil.mp4") } }
        # Blender: web engine exports the scene, Blender (Cycles, GPU) renders it, the log always comes back to qa/
        'blcek'  { python blender\run.py cek; $ok = $?; Copy-Item out\bl\run.log "$ROOT\qa\$tag-bl-log.txt" -Force -ErrorAction SilentlyContinue; $files = @("qa/$tag-bl-log.txt")
                   if ($ok) { Copy-Item out\bl\storyboard.jpg "$ROOT\qa\$tag-bl-storyboard.jpg" -Force; $files += "qa/$tag-bl-storyboard.jpg" } }
        'blfull' { if (Test-Path tools\mix.py) { python tools\mix.py }; python blender\run.py full; $ok = $?; Copy-Item out\bl\run.log "$ROOT\qa\$tag-bl-log.txt" -Force -ErrorAction SilentlyContinue; $files = @("qa/$tag-bl-log.txt")
                   if ($ok) { python "$ROOT\kecilkan.py" out\video.mp4 "$ROOT\qa\$tag-video_kecil.mp4"; $ok = $?; $files += "qa/$tag-video_kecil.mp4" } }
        # golden masters (overhaul): named stills at given seconds -> qa/<dir>/<name>.jpg + render-log.txt (GPU, seconds per frame)
        #   {"job": "gm", "proyek": "gaya-final", "dir": "gaya-final-gm", "stills": ["after-A=0", "after-B=27.75"]}
        'gm'    { $d = if ($j.dir) { $j.dir } else { "$tag-gm" }; $env:SHOTFILE = $j.shotfile; $env:NOSTYLE = $j.nostyle; $env:MSAA = $j.msaa; $env:NOLOD = $j.nolod; $env:CARDTEX = $j.cardtex; $env:LOOK = $j.look; $env:XQ = $j.xq; python render.py gm "$ROOT\qa\$d" @($j.stills) --gpu; $ok = $?; $env:SHOTFILE = $null; $env:NOSTYLE = $null; $env:MSAA = $null; $env:NOLOD = $null; $env:CARDTEX = $null; $env:LOOK = $null; $env:XQ = $null
                  $files = @("qa/$d/render-log.txt"); foreach ($s in $j.stills) { $files += "qa/$d/$(($s -split '=')[0]).jpg" } }
        # R9 profiling: {"job": "bench", "proyek": "gaya-final", "dir": "gaya-final-perf", "nama": "r8-lab8", "shotfile": "lab8", "t0": 0, "t1": 30, "n": 120}
        'bench' { $d = if ($j.dir) { $j.dir } else { "$tag-perf" }; $env:SHOTFILE = $j.shotfile; $env:BENCH = '1'; $env:NOSTYLE = $j.nostyle; $env:MSAA = $j.msaa; $env:NOLOD = $j.nolod; $env:CARDTEX = $j.cardtex; $env:LOOK = $j.look; $env:XQ = $j.xq
                  # R11: "ref": "checkpoint/gaya-final-r10" benches that branch from a git worktree in the SAME session (same laptop state)
                  if ($j.ref) { $wt = Join-Path (Split-Path $ROOT -Parent) ("wt-" + ($j.ref -replace '[^A-Za-z0-9]', '-')); git -C $ROOT fetch -q origin $j.ref
                    if (-not (Test-Path $wt)) { git -C $ROOT worktree add -f $wt "origin/$($j.ref)" | Out-Null } else { git -C $wt checkout -q -f "origin/$($j.ref)" }
                    Push-Location (Join-Path $wt 'gaya-final'); python render.py bench "$ROOT\qa\$d\$($j.nama).json" $j.t0 $j.t1 $j.n --gpu; $ok = $?; Pop-Location }
                  else { python render.py bench "$ROOT\qa\$d\$($j.nama).json" $j.t0 $j.t1 $j.n --gpu; $ok = $? } $env:SHOTFILE = $null; $env:BENCH = $null; $env:NOSTYLE = $null; $env:MSAA = $null; $env:NOLOD = $null; $env:CARDTEX = $null; $env:LOOK = $null; $env:XQ = $null; $files = @("qa/$d/$($j.nama).json"); if (Test-Path "$ROOT\qa\$d\$($j.nama).json.err.txt") { $files += "qa/$d/$($j.nama).json.err.txt" } }
        # a silent preview of a few cuts (motion check): {"job": "gmclip", "proyek": "gaya-final", "dir": "...", "only": "S01,S15,S16", "nama": "clip-r1"}
        'gmclip' { $d = if ($j.dir) { $j.dir } else { "$tag-gm" }; $n = if ($j.nama) { $j.nama } else { 'clip' }; $env:SHOTFILE = $j.shotfile; $env:SLOW = $j.slow; $env:LOOK = $j.look; python render.py clip --gpu --fps 30 --only $j.only; $ok = $?; $env:SHOTFILE = $null; $env:SLOW = $null; $env:LOOK = $null
                   if ($ok) { New-Item -ItemType Directory -Force "$ROOT\qa\$d" | Out-Null; python "$ROOT\kecilkan.py" out\clip.mp4 "$ROOT\qa\$d\$n.mp4"; $ok = $?; Copy-Item out\clip-log.txt "$ROOT\qa\$d\$n-log.txt" -Force; $files = @("qa/$d/$n.mp4", "qa/$d/$n-log.txt") } }
        # R10: native excerpt with final audio: {"job": "seq", "proyek": "gaya-final", "dir": "...", "nama": "seq", "t0": 24.4, "t1": 41.0, "look": "C"}
        'seq' { $d = $j.dir; $env:LOOK = $j.look; $env:SHOTFILE = $j.shotfile; $env:NOAUDIO = $j.noaudio; $env:AUDIO = $j.audio; New-Item -ItemType Directory -Force "$ROOT\qa\$d" | Out-Null; python render.py seq "$ROOT\qa\$d\$($j.nama).mp4" $j.t0 $j.t1 --gpu --fps 30; $ok = $?; $env:LOOK = $null; $env:SHOTFILE = $null; $env:NOAUDIO = $null
                $files = @("qa/$d/$($j.nama).mp4", "qa/$d/$($j.nama).mp4.log.txt") }
        # ep-mu: unduh model Sketchfab (CC0/CC-BY) dengan token di laptop: {"job": "sfget", "proyek": "gaya-final", "daftar": "ep-mu/sketchfab.json"}
        'sfget' { $dl = if ($j.daftar) { $j.daftar } else { 'ep-mu/sketchfab.json' }; python tools\sketchfab_get.py $dl; $ok = $?
                  Copy-Item out\sf_log.txt "$ROOT\qa\$tag-sf-log.txt" -Force -ErrorAction SilentlyContinue; $files = @("qa/$tag-sf-log.txt")
                  if (Test-Path out\sf_files.txt) { $files += @(Get-Content out\sf_files.txt | Where-Object { $_ }) } }
        # HarusJadiAnimasi (three.js + Remotion, gaya Ricks Clips): {"job": "hja", "proyek": ".", "langkah": "semua" | "setup" | "stills" | "full"}
        #   langkah tetap di tools\hja.ps1 (repo HJA di folder sebelah); hasil kecil + log ke qa/hja/
        'hja'   { $lk = if ($j.langkah) { $j.langkah } else { 'semua' }; powershell -NoProfile -ExecutionPolicy Bypass -File "$ROOT\tools\hja.ps1" $lk; $ok = ($LASTEXITCODE -eq 0)
                  $files = @(Get-ChildItem "$ROOT\qa\hja" -File -ErrorAction SilentlyContinue | ForEach-Object { "qa/hja/$($_.Name)" }) }
        'posting' { $prompt = 'Kerjakan tugas aktif di POSTING.md (bagian paling atas) persis seperti tertulis; Farhan sudah menyetujuinya untuk video itu (lihat catatan di POSTING.md). Jangan kerjakan tugas di bagian Arsip. Jangan ubah atau commit file apa pun. Di akhir, tulis ID/link jadwal keempat postingan, atau error-nya kalau gagal.'
                    claude -p $prompt --max-turns 60 --allowedTools 'Read' 'Glob' 'Grep' 'Bash(git pull:*)' 'Bash(ffprobe:*)' 'Bash(curl:*)' 'mcp__zernio1' 'mcp__zernio2' 2>&1 | Tee-Object -FilePath out\posting.log
                    $ok = ($LASTEXITCODE -eq 0); Copy-Item out\posting.log "$ROOT\qa\posting.txt" -Force -ErrorAction SilentlyContinue; $files = @("qa/posting.txt") }
        default { Log "Tugas tidak dikenal, dilewati: $($j.job)" }
      }
      if (-not $ok) { $failList += "$($j.job) $($j.nama) $($j.dir) exit=$LASTEXITCODE" }
      $allOk = $allOk -and $ok; $allFiles += $files; $ok = $false; $files = @(); $j = $j0 }
      $ok = $allOk; $files = $allFiles
      if ($failList.Count) { $failList | Set-Content "$ROOT\qa\agen_gagal.txt"; $files += 'qa/agen_gagal.txt' }   # R9: which subjob failed
      Pop-Location
      $state = if ($ok) { 'selesai' } else { 'gagal' }
      Status $j.id $j.job $state
      Kirim "agen: $($j.job) $tag $state" (@('qa/agen_status.json') + $files)
      Log "Tugas $($j.job): $state. Menunggu tugas berikutnya..."
    }
  }
  Start-Sleep -Seconds 45
}
