# Kecilkan video (lebar 540) supaya bisa di-push ke GitHub dan dicek Claude.  python kecilkan.py <masuk.mp4> <keluar.mp4>
import os, subprocess, sys, shutil
src, dst = sys.argv[1], sys.argv[2]
ff = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
# a project's blender/job.json may ask for the full-size copy instead ("kecil_lebar": 1080): the final export comes back through qa/ at full resolution
import json
_j = os.path.join(os.getcwd(), 'blender', 'job.json'); LW = (json.load(open(_j)).get('kecil_lebar') if os.path.exists(_j) else None) or 540
for crf in ([28] if LW <= 540 else [19, 22, 25]):
    subprocess.run([ff, '-y', '-loglevel', 'error', '-stats', '-i', src, '-vf', f'scale={LW}:-2', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast' if LW <= 540 else 'medium', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k' if LW <= 540 else '192k', '-movflags', '+faststart', dst], check=True)
    if os.path.getsize(dst) / 1e6 <= 90: break
mb = os.path.getsize(dst) / 1e6; print(f'Hasil: {dst} ({mb:.1f} MB)')
if mb > 95: sys.exit('Terlalu besar untuk GitHub (maks 100 MB).')
