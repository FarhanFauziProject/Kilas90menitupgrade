# Sound for "Klub MU = Berapa Dapur MBG?": the 12 dialogue takes + real CC0 effects (BigSoundBank, audio/sfx/INDEX.json)
# on the frames where they happen (times from web/shots.js through node). No music. Effects duck under the voices; loudness ~ -15 LUFS.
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
TK = json.load(open(os.path.join(A, 'takes.json')))
VO = [[T[k], os.path.join(A, k + '.mp3'), 1.0, 0.0, TK[k]['dur'], 0.0, 0.05] for k in sorted(k for k in T if k.startswith('l'))]
FX = [[0.0, SF['angin'], 0.05, 2.0, DUR + 0.15, 0.3, 0.6]]                                                     # quiet kitchen air
a, b = C['calcType']; FX += [fx(a + (b - a) * i / 9, 'jam-detak', 0.25, 0.12, 0.003, 0.05) for i in range(10)]   # calculator keys
FX += [fx(C['calcEq'], 'ting', 0.35, 0.8, 0.002, 0.4)]
FX += [fx(C['shock'] + 0.27, 'jatuh-berat', 0.55, 0.5)]                                                         # the boss lands on "TRILIUN?!"
FX += [fx(t, 'whoosh-a', 0.3, 0.6, 0.02, 0.2) for t in C['whip']]
def pour(a, b, n, g):                                                                                          # trays clatter in, thicker then thinning
    return [fx(a + (b - a) * (r / n) ** 1.4, 'koin', g, 0.35, 0.003, 0.15) for r in range(n)]
FX += pour(*C['cash'], 12, 0.22) + [fx(C['cash'][0], 'whoosh-c', 0.3, 1.6, 0.05, 0.6), fx(C['cash'][0], 'koran-halaman', 0.3, 1.2, 0.02, 0.4)]   # the money cube rises
FX += [fx(C['grow'][0], 'whoosh-c', 0.3, 2.0, 0.05, 0.8), fx(C['grow'][0] + 0.3, 'angin', 0.3, 3.0, 0.3, 0.8, ss=1.0)]   # the field of kitchens
FX += pour(*C['fill'], 16, 0.24) + [fx(C['fill'][0], 'whoosh-c', 0.3, 2.0, 0.05, 0.8)]
FX += [fx(C['days'][1], 'ting', 0.35, 0.9, 0.002, 0.5)]
FX += [fx(C['twin'][0], 'whoosh-b', 0.35, 1.6, 0.05, 0.6), fx(C['twin'][1] - 0.3, 'jatuh-berat', 0.35, 0.6)]
FX += [fx(C[k], 'ting', 0.35, 0.9, 0.002, 0.5) for k in ('pollA', 'pollB', 'pollC')]
FX += [fx(C['bos'] - 0.1, 'lompat-rumput', 0.4, 0.4, 0.004, 0.15)]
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
