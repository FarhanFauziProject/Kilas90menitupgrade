# Sound for the action test (aksi): real CC0 sounds on the things that happen on screen, a quiet yard bed. No music.
# python3 audio/aksi_mix.py -> audio/aksi_mix.m4a (8.0 s)
import subprocess, os
HERE = os.path.dirname(os.path.abspath(__file__)); SFX = '/home/claude/kilas90menit/assets/sfx'
R, E = SFX + '/real/', SFX + '/eleven/'
DUR = 8.0
STEPS = [0.28, 0.62, 0.95, 1.28, 1.6, 1.92, 2.18]
CUES = [[0.0, R + 'pedesaan-siang.mp3', 1.6, 8.0]] + [[t, R + 'langkah-kerikil.mp3', 0.55, 0.28] for t in STEPS] + [
    [3.08, E + 'whoosh.mp3', 0.5, None],            # the swing
    [3.22, R + 'palu-landasan.mp3', 0.9, None],     # hammer on armour
    [3.55, R + 'diesel-besar.mp3', 0.22, 0.35],     # the engine coughs
    [3.8, R + 'diesel-besar.mp3', 0.34, 3.6],       # and roars, the tank lurches
    [4.9, R + 'lompat-rumput.mp3', 0.7, None],      # Ujang jumps back
    [4.98, R + 'jatuh-berat.mp3', 1.0, None],       # the crate hits the ground
    [5.27, R + 'lompat-rumput.mp3', 0.6, None],     # he lands
]
inputs, filt = [], []
for k, (t, f, g, L) in enumerate(CUES):
    inputs += ['-i', f]; d = int(t * 1000)
    if L: filt.append(f'[{k}:a]aloop=loop=-1:size=2e9,atrim=0:{L},afade=t=in:d=0.04,afade=t=out:st={max(0, L - 0.2)}:d=0.2,volume={g},adelay={d}|{d}[a{k}]')
    else: filt.append(f'[{k}:a]atrim=0:2.5,afade=t=out:st=2.1:d=0.4,volume={g},adelay={d}|{d}[a{k}]')
filt.append(''.join(f'[a{k}]' for k in range(len(CUES))) + f'amix=inputs={len(CUES)}:normalize=0,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5,apad=whole_dur={DUR},atrim=0:{DUR}[out]')
wav = os.path.join(HERE, 'aksi_mix.wav'); m4a = os.path.join(HERE, 'aksi_mix.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(filt), '-map', '[out]', '-ar', '48000', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', m4a])
print('ok', m4a)
