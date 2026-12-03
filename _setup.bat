@echo off
python --version >nul 2>&1 || (echo Python belum terpasang. Install dari python.org, centang "Add python.exe to PATH", lalu jalankan lagi. & pause & exit /b 1)
python -c "import playwright, imageio_ffmpeg, PIL, numpy" >nul 2>&1 && exit /b 0
echo === Pasang alat render (sekali saja, butuh internet) ===
python -m pip install --quiet playwright imageio-ffmpeg pillow numpy || (echo Gagal pip install. & pause & exit /b 1)
python -m playwright install chromium
exit /b 0
