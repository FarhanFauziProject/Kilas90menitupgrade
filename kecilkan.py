# Kecilkan video (lebar 540) supaya bisa di-push ke GitHub dan dicek Claude.  python kecilkan.py <masuk.mp4> <keluar.mp4>
import os, subprocess, sys, shutil
src, dst = sys.argv[1], sys.argv[2]
ff = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
subprocess.run([ff, '-y', '-loglevel', 'error', '-stats', '-i', src, '-vf', 'scale=540:-2', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', dst], check=True)
mb = os.path.getsize(dst) / 1e6; print(f'Hasil: {dst} ({mb:.1f} MB)')
if mb > 95: sys.exit('Terlalu besar untuk GitHub (maks 100 MB).')
