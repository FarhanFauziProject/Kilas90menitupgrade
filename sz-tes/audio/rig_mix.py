# Sound for the rig test (rig): the two voice takes, real CC0 effects on the frames where they happen (times come from
# web/shots_rig.js through node): hand pats and light steps on the tank's steel deck, the stomp, the boss's steps in the mud of
# the factory yard, Ujang's jump down behind the tank and his tiptoe away, sleeve rubs, chest pats, the whip pan; under it all a
# quiet yard bed. The effects duck under the voices. No music.
# python3 audio/rig_mix.py -> audio/rig_mix.m4a
import subprocess, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', 'web')
SFX = '/home/claude/kilas90menit/assets/sfx'; R, EL = SFX + '/real/', SFX + '/eleven/'
J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.abspath(os.path.join(WEB, 'shots_rig.js')) + "').then(m=>console.log(JSON.stringify({T:m.T,CUE:m.CUE})))"], stderr=subprocess.DEVNULL))
T, C = J['T'], J['CUE']; DUR = T['end']
# [at (s), file, gain, start in file (s), length (s), fade in, fade out]
VO = [[T['uj'], os.path.join(HERE, 'vo_ujang.mp3'), 1.0, 0.0, 4.3, 0.0, 0.05], [T['bos'], os.path.join(HERE, 'vo_bos.mp3'), 1.0, 0.0, 5.15, 0.0, 0.05],
      [T['he'], os.path.join(HERE, 'vo_ujang_hehe.mp3'), 0.85, 0.0, 2.4, 0.0, 0.08], [T['ha'], os.path.join(HERE, 'vo_bos_hadeuh.mp3'), 1.0, 0.0, 3.5, 0.0, 0.08]]
CONC = [0.465, 1.535, 2.525, 3.16, 4.72, 5.355, 6.09, 7.52]                         # single steps in langkah-beton (shoe on concrete: thick steel sounds as dull)
MUD = [1.23, 2.045, 2.655, 3.315, 4.025, 4.655, 6.485, 7.805, 8.245, 8.47]         # single steps in langkah-lumpur (steps in the mud)
SLAP = [0.265, 2.045, 2.945, 3.93]                                                  # single slaps in tamparan
LID = [0.28, 1.68, 3.82]                                                            # metal ticks in tutup-kotak-logam (a quiet file)
RUB = [1.375, 2.56, 3.49, 5.05, 5.875, 6.37, 7.165]                                 # sleeve rubs in jaket-gesek
FX = [[0.0, R + 'pedesaan-siang.mp3', 3.0, 89.5, DUR + 0.15, 0.05, 0.4]]   # a steady stretch of the bed: birds, no passing rumble
# Ujang on the deck: the spanner ratcheting a bolt, the spanner slipped into his pocket, light steps, the stomp on "di sini!"
FX += [[0.0, R + 'ratchet-kecil.mp3', 2.6, 2.24, 0.46, 0.005, 0.08], [C['pocket'] - 0.05, R + 'kain.mp3', 0.4, 0.105 - 0.01, 0.2, 0.004, 0.08]]
FX += [[t - 0.008, R + 'langkah-beton.mp3', 0.3, CONC[i % len(CONC)] - 0.008, 0.25, 0.004, 0.1] for i, t in enumerate(C['deckStep'])]
FX += [[C['stomp'] - 0.01, R + 'langkah-beton.mp3', 0.75, 1.05 - 0.01, 0.3, 0.003, 0.12], [C['stomp'] - 0.004, R + 'tutup-kotak-logam.mp3', 6.0, LID[2] - 0.004, 0.3, 0.002, 0.12]]
# the boss in the mud: his steps as he comes round the tank, the stomp on "KA-MU!"
FX += [[t - 0.01, R + 'langkah-lumpur.mp3', 0.75 if i == len(C['bosSteps']) - 1 else 0.42, (7.99 if i == len(C['bosSteps']) - 1 else MUD[i % len(MUD)]) - 0.01, 0.24, 0.004, 0.08] for i, t in enumerate(C['bosSteps'])]
# Ujang's jump off the far side, the landing in the mud behind the tank, then a tiptoe away
far = lambda t: max(0.4, 1 - 0.35 * (t - C['land']))
FX += [[C['jump'] - 0.02, R + 'lompat-rumput.mp3', 0.35, 0.86, 0.35, 0.005, 0.15], [C['land'] - 0.01, R + 'langkah-lumpur.mp3', 0.6, 7.99 - 0.01, 0.3, 0.004, 0.12]]
# the flashback (yesterday): a soft whoosh in and out, the crate creaks on the edge, falls, THUD in the mud, the lid slaps down
K = C['crate']
FX += [[K['start'] - 0.06, EL + 'whoosh.mp3', 0.22, 0.0, 0.4, 0.02, 0.2], [K['end'] - 0.12, EL + 'whoosh.mp3', 0.16, 0.0, 0.35, 0.02, 0.2],
       [K['creak'], R + 'kriet-pintu.mp3', 0.3, 1.3, 0.3, 0.01, 0.1], [K['thud'] - 0.01, R + 'jatuh-berat.mp3', 0.95, 0.105 - 0.01, 0.9, 0.003, 0.35],
       [K['lid'] - 0.01, R + 'jatuh-berat.mp3', 0.35, 0.76 - 0.01, 0.4, 0.003, 0.15]]
FX += [[t - 0.01, R + 'langkah-lumpur.mp3', 0.26 * far(t), MUD[(i + 3) % len(MUD)] - 0.01, 0.22, 0.004, 0.08] for i, t in enumerate(C['ujSteps'])]
FX += [[t, R + 'jaket-gesek.mp3', 0.32 * w, RUB[i % len(RUB)] - 0.02, 0.4, 0.03, 0.15] for i, (t, w) in enumerate(C['rub'])]
FX += [[t - 0.01, R + 'kain.mp3', 0.45, s - 0.01, 0.2, 0.004, 0.08] for t, s in zip(C['pat'], [0.105, 0.83])]
FX += [[C['whip'] - 0.05, EL + 'whoosh.mp3', 0.3, 0.0, 0.4, 0.02, 0.18], [C['thrust'] - 0.03, EL + 'whoosh.mp3', 0.14, 0.0, 0.35, 0.02, 0.15]]
def chain(cues, tag):
    out = []
    for k, (t, f, g, ss, L, fi, fo) in enumerate(cues):
        d = max(0, int(round(t * 1000)))
        out.append(f'[{tag}{k}]atrim={ss}:{ss + L},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,afade=t=in:d={fi},afade=t=out:st={max(0, L - fo):.3f}:d={fo},volume={g},adelay={d}|{d}[{tag}o{k}]')
    return out
inputs, filt, idx = [], [], 0
for k, c in enumerate(VO + FX): inputs += ['-i', c[1]]
# label inputs: voices first, then effects
lab = [f'{i}:a' for i in range(len(VO) + len(FX))]
fv = chain(VO, 'v'); ff = chain(FX, 'f')
fv = [x.replace(f'[v{k}]', f'[{k}:a]', 1) for k, x in enumerate(fv)]
ff = [x.replace(f'[f{k}]', f'[{len(VO) + k}:a]', 1) for k, x in enumerate(ff)]
filt += fv + ff
filt.append(''.join(f'[vo{k}]' for k in range(len(VO))) + f'amix=inputs={len(VO)}:normalize=0,apad=whole_dur={DUR + 0.15},asplit=2[voA][voB]')   # padded: the ducker stops when its key stream ends
filt.append(''.join(f'[fo{k}]' for k in range(len(FX))) + f'amix=inputs={len(FX)}:normalize=0[fxs]')
filt.append('[fxs][voA]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=320:makeup=1[fxd]')
filt.append(f'[fxd][voB]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5,apad=whole_dur={DUR + 0.15},atrim=0:{DUR + 0.15}[out]')
wav = os.path.join(HERE, 'rig_mix.wav'); m4a = os.path.join(HERE, 'rig_mix.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(filt), '-map', '[out]', '-ar', '48000', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', m4a])
os.remove(wav); print('ok', m4a, len(VO) + len(FX), 'cues', DUR, 's')
