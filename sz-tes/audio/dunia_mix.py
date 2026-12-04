# Sound for the world test (dunia): one ambience bed per zone, a few real sounds where something happens on screen. No music.
# python3 audio/dunia_mix.py  -> audio/dunia_mix.m4a (11.3 s, -16 LUFS)
import subprocess, os
HERE = os.path.dirname(os.path.abspath(__file__)); SFX = '/home/claude/kilas90menit/assets/sfx'
R, E = SFX + '/real/', SFX + '/eleven/'
DUR = 11.3
# [start, file, gain, length or None (one-shot)]
CUES = [
    [0.0, R + 'pedesaan-siang.mp3', 2.5, 1.35],      # courtyard: countryside air
    [1.25, R + 'pedesaan-siang.mp3', 1.8, 3.5],      # factory yard
    [1.25, R + 'diesel-besar.mp3', 0.17, 3.5],        #   tanks idling in the yard
    [1.48, E + 'whoosh.mp3', 0.38, None],             #   whip pan
    [1.86, R + 'pukulan.mp3', 1.0, None],            #   the hammer hit (burst)
    [4.65, R + 'pedesaan-siang.mp3', 2.8, 1.4],      # wheat field
    [4.65, R + 'diesel-besar.mp3', 0.28, 1.4],        #   the tank on the road
    [5.95, E + 'whoosh.mp3', 0.36, None],              # into the frost field
    [6.0, R + 'angin-rumput.mp3', 5.8, 5.3],          # frost field: wind in the grass
    [6.05, R + 'jam-detak.mp3', 0.5, 1.05],          #   the stopwatch ticking
    [9.9, E + 'stamp.mp3', 0.4, None],               # end card lands
]
inputs, filt = [], []
for k, (t, f, g, L) in enumerate(CUES):
    inputs += ['-i', f]; d = int(t * 1000)
    if L: filt.append(f'[{k}:a]aloop=loop=-1:size=2e9,atrim=0:{L},afade=t=in:d=0.25,afade=t=out:st={max(0, L - 0.35)}:d=0.35,volume={g},adelay={d}|{d}[a{k}]')
    else: filt.append(f'[{k}:a]atrim=0:2.5,afade=t=out:st=2.1:d=0.4,volume={g},adelay={d}|{d}[a{k}]')
filt.append(''.join(f'[a{k}]' for k in range(len(CUES))) + f'amix=inputs={len(CUES)}:normalize=0,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5,apad=whole_dur={DUR},atrim=0:{DUR}[out]')
wav = os.path.join(HERE, 'dunia_mix.wav'); m4a = os.path.join(HERE, 'dunia_mix.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(filt), '-map', '[out]', '-ar', '48000', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', m4a])
print('ok', m4a)
