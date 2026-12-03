@echo off
cd /d "%~dp0"
call _setup.bat || exit /b
git pull --rebase --quiet
echo.
echo === AGEN Kilas90Menit ===
echo Biarkan jendela ini terbuka. Claude memberi tugas (storyboard, render, kirim video) lewat GitHub.
echo Untuk berhenti: tutup jendela ini.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File tools\agen.ps1
pause
