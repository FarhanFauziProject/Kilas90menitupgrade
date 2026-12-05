# Sound for "Gaji Haye vs UMK": the 12 dialogue takes (one per line) + real CC0 effects (BigSoundBank, audio/sfx/INDEX.json) on the
# frames where they happen (times from web/shots.js through node). No music. Effects duck under the voices; loudness ~ -15 LUFS.
#   python3 tools/mixdown.py -> audio/mix.m4a   (needs node + ffmpeg)
import subprocess, os, json
import numpy as np
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(H, 'audio'); X = os.path.join(A, 'sfx')
J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.join(H, 'web', 'shots.js').replace('\\', '/') + "').then(m=>console.log(JSON.stringify({T:m.T,CUE:m.CUE})))"]))
T, C = J['T'], J['CUE']; DUR = T['end']
def onset(fn):   # first moment the effect is actually audible (skip leading silence)
    a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', fn, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-']), np.float32)
    pk = np.abs(a).max() or 1; i = np.argmax(np.abs(a) > pk * 0.08); return max(0, i / 16000 - 0.01)
SF = {k: os.path.join(X, k + '.mp3') for k in ['jam-detak', 'jatuh-berat', 'ting', 'whoosh-a', 'whoosh-b', 'whoosh-c', 'koran-halaman', 'koin', 'lompat-rumput', 'angin']}
ON = {k: onset(f) for k, f in SF.items()}
fx = lambda t, k, g, L, fi=0.004, fo=0.1, ss=None: [t, SF[k], g, ON[k] if ss is None else ss, L, fi, fo]
VO = [[T[k], os.path.join(A, k + '.mp3'), 1.0, 0.0, json.load(open(os.path.join(A, 'takes.json')))[k]['dur'], 0.0, 0.05] for k in sorted(k for k in T if k.startswith('l'))]
FX = [[0.0, SF['angin'], 0.06, 2.0, DUR + 0.15, 0.3, 0.6]]                                                   # a very quiet room tone
FX += [fx(C['press'], 'jatuh-berat', 0.35, 0.35), fx(C['press'] + 0.05, 'whoosh-c', 0.25, 0.8, 0.02, 0.5)]  # the press lid thunks open, steam hiss
FX += [fx(t, 'whoosh-a', 0.3, 0.6, 0.02, 0.2) for t in C['whip']] + [fx(t - 0.08, 'whoosh-b', 0.18, 0.5, 0.02, 0.2) for t in (8.0, 21.6, 43.6)]
FX += [fx(C['shock'] + 0.27, 'jatuh-berat', 0.55, 0.5)]                                                       # the boss lands from his jump on "JUTA?!"
FX += [fx(C['clock'][0], 'jam-detak', 0.55, C['clock'][1] - C['clock'][0], 0.02, 0.2, ss=ON['jam-detak'])]    # the clock races 4 h 52 min
FX += [fx(C['fall'], 'koran-halaman', 0.4, 0.55, 0.01, 0.2), fx(C['land'], 'ting', 0.45, 1.2, 0.002, 0.6)]     # the slip flutters down, ting
rows = [C['wall'][0] + (C['wall'][1] - C['wall'][0]) * min(1, (12 * r / 147.8)) ** (1 / 1.6) for r in range(1, 13)]
FX += [fx(t, 'koran-halaman', 0.22, 0.25, 0.005, 0.1) for t in rows] + [fx(t, 'koin', 0.18, 0.4, 0.003, 0.2) for t in rows[::3]] + [fx(C['wall'][1], 'ting', 0.5, 1.4, 0.002, 0.8)]
FX += [fx(C['glare'], 'whoosh-a', 0.25, 0.5, 0.02, 0.2)] + [fx(C[k], 'ting', 0.35, 0.9, 0.002, 0.5) for k in ('pollA', 'pollB', 'pollC')]
FX += [fx(t, 'lompat-rumput', 0.4, 0.4, 0.004, 0.15) for t in C['hopsC']]
def chain(cues, tag):
    out = []
    for k, (t, f, g, ss, L, fi, fo) in enumerate(cues):
        d = max(0, int(round(t * 1000)))
        out.append(f'[{tag}{k}]atrim={ss:.3f}:{ss + L:.3f},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo:sample_rates=48000,afade=t=in:d={fi},afade=t=out:st={max(0, L - fo):.3f}:d={fo},volume={g},adelay={d}|{d}[{tag}o{k}]')
    return out
inputs = []
for c in VO + FX: inputs += ['-i', c[1]]
fv = [x.replace(f'[v{k}]', f'[{k}:a]', 1) for k, x in enumerate(chain(VO, 'v'))]
ff = [x.replace(f'[f{k}]', f'[{len(VO) + k}:a]', 1) for k, x in enumerate(chain(FX, 'f'))]
filt = fv + ff
filt.append(''.join(f'[vo{k}]' for k in range(len(VO))) + f'amix=inputs={len(VO)}:normalize=0,apad=whole_dur={DUR + 0.15},asplit=2[voA][voB]')
filt.append(''.join(f'[fo{k}]' for k in range(len(FX))) + f'amix=inputs={len(FX)}:normalize=0[fxs]')
filt.append('[fxs][voA]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=320:makeup=1[fxd]')
filt.append(f'[fxd][voB]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5,apad=whole_dur={DUR + 0.15},atrim=0:{DUR + 0.15}[out]')
wav = os.path.join(A, 'mix.wav'); m4a = os.path.join(A, 'mix.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(filt), '-map', '[out]', '-ar', '48000', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', m4a]); os.remove(wav)
print('ok', m4a, len(VO), 'voices', len(FX), 'effects', DUR, 's')
