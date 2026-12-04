# Sound for the action test (aksi): real CC0 recordings on the things that happen on screen, a quiet yard bed. No music.
# Every cue is cut from its recording at the exact transient, so it lands on the frame: the times come from the scene
# itself (web/shots_aksi.js: T, STEPS, LAUGH_FROM), read through node.
# python3 audio/aksi_mix.py -> audio/aksi_mix.m4a
import subprocess, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', 'web')
SFX = '/home/claude/kilas90menit/assets/sfx'; R, EL = SFX + '/real/', SFX + '/eleven/'
J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.abspath(os.path.join(WEB, 'shots_aksi.js')) + "').then(m=>console.log(JSON.stringify({T:m.T,STEPS:m.STEPS,LF:m.LAUGH_FROM})))"], stderr=subprocess.DEVNULL))
T, STEPS, LF = J['T'], J['STEPS'], J['LF']; DUR = T['end']
# [at (s), file, gain, start in file (s), length (s), fade in, fade out]
STEP_AT = [2.145, 4.43, 6.585, 1.145, 3.085]   # single gravel steps inside langkah-kerikil.mp3
CUES = [[0.0, R + 'pedesaan-siang.mp3', 1.4, 2.0, DUR, 0.05, 0.3]]
CUES += [[t - 0.01, R + 'langkah-kerikil.mp3', 0.5 if i < len(STEPS) - 1 else 0.32, STEP_AT[i % 5] - 0.01, 0.3, 0.005, 0.1] for i, t in enumerate(STEPS)]
CUES += [[t - 0.01, R + 'pukulan.mp3', 0.2, 0.115, 0.4, 0.005, 0.15] for t in T['tap']]           # hammer patted into the palm
CUES += [
    [2.7, EL + 'whoosh.mp3', 0.12, 0.0, 0.6, 0.05, 0.3],                 # hammer raised
    [T['swing'] - 0.01, EL + 'whoosh.mp3', 0.5, 0.0, T['hit'] - T['swing'], 0.01, 0.03],   # the swing, cut by the hit
    [T['hit'] - 0.01, R + 'palu-landasan.mp3', 0.95, 1.385, 1.0, 0.003, 0.3],   # hammer on armour, rings
    [T['cough'][0] - 0.01, R + 'diesel-besar.mp3', 0.55, 0.21, 1.15, 0.005, 0.35],   # sputter, sputter, catches, roars (the tank lurches)
    [T['revStop'] + 0.1, R + 'diesel-besar.mp3', 0.18, 2.0, DUR - T['revStop'] - 0.1, 0.3, 0.3],   # then idles
    [T['leap'] - 0.01, R + 'lompat-rumput.mp3', 0.5, 0.86, 0.4, 0.005, 0.15],   # he leaps
    [T['revStop'] - 0.01, R + 'pintu-banting.mp3', 0.35, 0.0, 0.5, 0.005, 0.2],   # the tank stops dead (clunk)
    [T['revStop'], R + 'kriet-pintu.mp3', 0.28, 1.4, T['edge'] - T['revStop'] + 0.05, 0.02, 0.08],   # the crate scrapes along the deck
    [T['land'] - 0.01, R + 'langkah-kerikil.mp3', 0.6, 4.42, 0.3, 0.005, 0.1],   # he lands
    [T['edge'] + 0.04, R + 'lantai-kriet.mp3', 0.5, 5.61, 0.38, 0.01, 0.1],   # the crate creaks, teetering
    [T['thud'] - 0.01, R + 'jatuh-berat.mp3', 1.0, 0.16, 1.3, 0.003, 0.4],   # THUD at his toes
    [T['laugh'], R + 'tawa-1.mp3', 0.95, LF, DUR - T['laugh'], 0.02, 0.2],   # the boss laughs (his body moves on these beats)
    [T['whip'] - 0.02, EL + 'whoosh.mp3', 0.4, 0.0, 0.4, 0.01, 0.2],   # whip pan
]
CUES += [[t - 0.01, R + 'pukulan-2.mp3', 0.28, 0.1, 0.35, 0.005, 0.12] for t in T['slap']]       # knee slaps
inputs, filt = [], []
for k, (t, f, g, ss, L, fi, fo) in enumerate(CUES):
    inputs += ['-i', f]; d = max(0, int(round(t * 1000)))
    filt.append(f'[{k}:a]atrim={ss}:{ss + L},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,afade=t=in:d={fi},afade=t=out:st={max(0, L - fo):.3f}:d={fo},volume={g},adelay={d}|{d}[a{k}]')
filt.append(''.join(f'[a{k}]' for k in range(len(CUES))) + f'amix=inputs={len(CUES)}:normalize=0,loudnorm=I=-16:TP=-1.5,apad=whole_dur={DUR},atrim=0:{DUR}[out]')
wav = os.path.join(HERE, 'aksi_mix.wav'); m4a = os.path.join(HERE, 'aksi_mix.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(filt), '-map', '[out]', '-ar', '48000', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', m4a])
os.remove(wav); print('ok', m4a, len(CUES), 'cues', DUR, 's')
