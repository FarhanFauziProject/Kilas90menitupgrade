@echo off
cd /d %~dp0
python render.py video --gpu --fps 60
start out\video.mp4
pause
