"""Tighten the one VO take (Mangili, ElevenLabs eleven_v4) to fit 60 s: long pauses are shortened to MAXGAP and the
whole take is sped up a little (TEMPO, pitch kept). Word timings from the transcript are mapped through the same edit.
  python vo_edit.py  ->  vo.wav (48 kHz mono), words.json [[text, start, end], ...] in the edited timeline
"""
import json, subprocess, sys, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR, MAXGAP, TEMPO, FADE = 48000, 0.24, 1.06, 0.012
src = os.path.join(HERE, 'vo_mangili.mp3')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).copy()

# silent stretches: 10 ms frames below -38 dBFS for at least 0.18 s
hop = SR // 100
rms = np.sqrt(np.convolve(x * x, np.ones(hop) / hop, 'same'))[::hop]
quiet = rms < 10 ** (-38 / 20)
sil, i = [], 0
while i < len(quiet):
    if quiet[i]:
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        if (j - i) / 100 >= 0.18: sil.append((i / 100, j / 100))
        i = j
    else: i += 1

# cut the middle of every pause longer than MAXGAP
cuts = []
for a, b in sil:
    if a < 0.05 or b > len(x) / SR - 0.05: continue
    d = b - a
    if d > MAXGAP: m = (a + b) / 2; cuts.append((m - (d - MAXGAP) / 2, m + (d - MAXGAP) / 2))
keep, t = [], 0.0
for a, b in cuts: keep.append((t, a)); t = b
keep.append((t, len(x) / SR))
parts = []
for k, (a, b) in enumerate(keep):
    seg = x[int(a * SR):int(b * SR)].copy(); n = int(FADE * SR)
    if k > 0: seg[:n] *= np.linspace(0, 1, n)
    if k < len(keep) - 1: seg[-n:] *= np.linspace(1, 0, n)
    parts.append(seg)
y = np.concatenate(parts)

def mapt(t):   # source time -> edited time (before tempo)
    out = 0.0
    for a, b in keep:
        if t <= a: return out
        if t <= b: return out + (t - a)
        out += b - a
    return out

tight = os.path.join(HERE, 'vo_tight.f32')
y.astype(np.float32).tofile(tight)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tight, '-af', f'atempo={TEMPO}', '-c:a', 'pcm_s16le', os.path.join(HERE, 'vo.wav')], check=True)
os.remove(tight)
W = json.load(open(os.path.join(HERE, 'words_raw.json')))['words']
words = [[w['text'], round(mapt(w['start']) / TEMPO, 3), round(mapt(w['end']) / TEMPO, 3)] for w in W if w.get('type') == 'word' and not w['text'].startswith('[')]
json.dump(words, open(os.path.join(HERE, 'words.json'), 'w'), ensure_ascii=False, indent=0)
print(f'pauses {len(sil)}, cut {len(cuts)} ({sum(b - a for a, b in cuts):.2f}s), source {len(x) / SR:.2f}s -> {len(y) / SR / TEMPO:.2f}s; {len(words)} words, last ends {words[-1][2]}')
