# Sound for the rig test (rig): the two voice takes, real CC0 footsteps / sleeve rubs / chest pats on the frames where they
# happen (times come from web/shots_rig.js through node), a quiet courtyard bed. The effects duck under the voices. No music.
# python3 audio/rig_mix.py -> audio/rig_mix.m4a
import subprocess, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', 'web')
SFX = '/home/claude/kilas90menit/assets/sfx'; R, EL = SFX + '/real/', SFX + '/eleven/'
J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.abspath(os.path.join(WEB, 'shots_rig.js')) + "').then(m=>console.log(JSON.stringify({T:m.T,CUE:m.CUE})))"], stderr=subprocess.DEVNULL))
T, C = J['T'], J['CUE']; DUR = T['end']
# [at (s), file, gain, start in file (s), length (s), fade in, fade out]
VO = [[T['uj'], os.path.join(HERE, 'vo_ujang.mp3'), 1.0, 0.0, 4.3, 0.0, 0.05], [T['bos'], os.path.join(HERE, 'vo_bos.mp3'), 1.0, 0.0, 5.15, 0.0, 0.05],
      [T['he'], os.path.join(HERE, 'vo_ujang_hehe.mp3'), 0.85, 0.0, 2.4, 0.0, 0.08], [T['ha'], os.path.join(HERE, 'vo_bos_hadeuh.mp3'), 1.0, 0.0, 3.5, 0.0, 0.08]]
STONE = [0.35, 0.69, 1.54, 2.31, 3.085, 3.795, 5.975, 6.775, 7.57, 8.315, 9.105, 9.95]   # single steps in langkah-batu (shoe on stone)
CONC = [0.465, 1.535, 2.525, 3.16, 4.72, 5.355, 6.09, 7.52]                                # single steps in langkah-beton (shoe on concrete)
RUB = [1.375, 2.56, 3.49, 5.05, 5.875, 6.37, 7.165]                                         # sleeve rubs in jaket-gesek
FX = [[0.0, R + 'pedesaan-siang.mp3', 3.0, 89.5, DUR + 0.15, 0.05, 0.4]]   # a steady stretch of the bed: birds, no passing rumble
far = lambda t: 1.0 if t < 12.4 else max(0.3, 1 - 0.2 * (t - 12.4))   # his steps fade as he walks away into the yard
FX += [[t - 0.008, R + 'langkah-batu.mp3', (0.28 if t in C['ujLight'] else 0.5) * far(t), STONE[i % len(STONE)] - 0.008, 0.28, 0.004, 0.1] for i, t in enumerate(C['ujSteps'])]
FX += [[t - 0.008, R + 'langkah-beton.mp3', 0.7 if i == len(C['bosSteps']) - 1 else 0.42, (1.05 if i == len(C['bosSteps']) - 1 else CONC[i % len(CONC)]) - 0.008, 0.3, 0.004, 0.1] for i, t in enumerate(C['bosSteps'])]
FX += [[t, R + 'jaket-gesek.mp3', 0.32 * w, RUB[i % len(RUB)] - 0.02, 0.4, 0.03, 0.15] for i, (t, w) in enumerate(C['rub'])]
FX += [[t - 0.01, R + 'kain.mp3', 0.45, s - 0.01, 0.2, 0.004, 0.08] for t, s in zip(C['pat'], [0.105, 0.83])]
FX += [[C['thrust'] - 0.03, EL + 'whoosh.mp3', 0.14, 0.0, 0.35, 0.02, 0.15]]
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
