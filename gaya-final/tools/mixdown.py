"""VO + real SFX (CC0, audio/sfx, see audio/sfx/INDEX.json) from audio/cues.json -> audio/mix.m4a (no music).
   python gaya-final/tools/mixdown.py [cues.json vo out.m4a]   (default: audio/cues.json, audio/vo.wav = audio/vo_edit.py output, audio/mix.m4a)
Cue: [t, name, gain] one-shot | [t, name, gain, dur] trimmed (fades in/out, looped if short) | + {"ss": start in file, "tempo": x}.
VO is kept on top: SFX are ducked by the VO (sidechain), then -15 LUFS, true peak -1.5 dB."""
import json, os, subprocess, sys
import numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); FF = 'ffmpeg'
AR = sys.argv[1:] + [None] * 3; c = json.load(open(AR[0] or os.path.join(A, 'cues.json'))); D = c['dur']; cues = c['cues']
ins = ['-i', AR[1] or os.path.join(A, 'vo.wav')]; fl = []
for i, q in enumerate(cues):
    t, f, g = q[:3]; d = q[3] if len(q) > 3 and not isinstance(q[3], dict) else None; o = q[-1] if isinstance(q[-1], dict) else {}
    ins += (['-stream_loop', '-1'] if d else []) + (['-ss', str(o['ss'])] if 'ss' in o else []) + ['-i', os.path.join(A, 'sfx', f + '.mp3')]
    tp = f",atempo={o['tempo']}" if 'tempo' in o else ''
    amb = f',atrim=0:{d},afade=t=in:d={min(0.6, d / 4):.2f},afade=t=out:st={max(0, d - min(0.8, d / 3)):.2f}:d={min(0.8, d / 3):.2f}' if d else ''
    fl.append(f'[{i + 1}:a]aresample=48000,aformat=channel_layouts=stereo{tp}{amb},volume={g},adelay={int(t * 1000)}|{int(t * 1000)}[a{i}]')
fl.append(f'[0:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={D},asplit[v1][v2]')
fl.append(''.join(f'[a{i}]' for i in range(len(cues))) + f'amix=inputs={len(cues)}:normalize=0[sfx]')
fl.append('[sfx][v1]sidechaincompress=threshold=0.05:ratio=3:attack=15:release=300[sd]')
fl.append('[v2]volume=1.15[vo];[vo][sd]amix=inputs=2:normalize=0,alimiter=limit=0.95,loudnorm=I=-15:TP=-1.5:LRA=11[o]')
out = AR[2] or os.path.join(A, 'mix.m4a')
subprocess.run([FF, '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[o]', '-t', str(D), '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', out], check=True)
raw = subprocess.run([FF, '-v', 'error', '-i', out, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(float) / 32768; L = [20 * np.log10(np.sqrt((a[i:i + 24000] ** 2).mean()) + 1e-9) for i in range(0, len(a) - 24000, 24000)]
med = float(np.median(L)); print('ok', len(cues), 'cues', D, 's'); print('level per 3 dtk:', ' '.join(f'{v:.0f}' for v in L))
bad = [i * 3 for i, v in enumerate(L) if v > med + 5]; print('PERIKSA (terlalu keras):', bad) if bad else print('level rata, aman')
