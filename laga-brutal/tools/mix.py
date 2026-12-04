"""VO + real SFX (CC0, BigSoundBank / ElevenLabs set from the Kilas90Menit repo) -> audio/mix.m4a. No music. python tools/mix.py"""
import json, os, subprocess, sys, shutil
import numpy as np
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'audio')
FF = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
c = json.load(open(os.path.join(A, 'cues.json'))); D = c['dur']; cues = c['cues']
ins = ['-i', os.path.join(A, 'vo.wav')]; fl = []
for i, q in enumerate(cues):
    t, f, g = q[:3]; d = q[3] if len(q) > 3 else None
    ins += (['-stream_loop', '-1'] if d else []) + ['-i', os.path.join(A, 'sfx', f + '.mp3')]
    amb = f',atrim=0:{d},afade=t=in:d=0.3,afade=t=out:st={max(0, d - .5):.2f}:d=0.5' if d else ''
    fl.append(f'[{i+1}:a]aresample=44100,aformat=channel_layouts=stereo{amb},volume={g},adelay={int(t*1000)}|{int(t*1000)}[a{i}]')
fl.append(f'[0:a]aresample=44100,aformat=channel_layouts=stereo,apad=whole_dur={D},asplit[v1][v2]')
fl.append(''.join(f'[a{i}]' for i in range(len(cues))) + f'amix=inputs={len(cues)}:normalize=0[sfx]')
fl.append('[sfx][v1]sidechaincompress=threshold=0.08:ratio=2:attack=40:release=600[sd]')
fl.append('[v2]volume=1.15[vo];[vo][sd]amix=inputs=2:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11[o]')
out = os.path.join(A, 'mix.m4a')
subprocess.run([FF, '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[o]', '-t', str(D), '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', out], check=True)
raw = subprocess.run([FF, '-v', 'error', '-i', out, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(float) / 32768; L = [20 * np.log10(np.sqrt((a[i:i + 24000] ** 2).mean()) + 1e-9) for i in range(0, len(a) - 24000, 24000)]
med = float(np.median(L)); print('level per 3 dtk:', ' '.join(f'{v:.0f}' for v in L)); bad = [i * 3 for i, v in enumerate(L) if v > med + 5]
print('PERIKSA (terlalu keras):', bad) if bad else print('level rata, aman', out)
