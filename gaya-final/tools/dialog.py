"""Dialogue for the Ujang version of "Gaji Ronaldo = berapa Aerox?": ElevenLabs eleven_v4 takes, one take per line
(Ujang = Gunawan Bg6KNp66MkNAZdWJECjU, Bos = Agus hTrWlhYMcFyGnJtLQRmv), word times from the Scribe pass on each take.

    python gaya-final/tools/dialog.py

Per line: trim the silence at both ends, shorten long pauses inside the line to a cap, speed it up a little (atempo, pitch kept),
re-time the words onto the voiced phrases of the take (Scribe's times are good inside a phrase but can drift across a pause),
measure the loudness envelope (mouth size), then place the line on the timeline.
Writes audio/dialog/<k>.wav (edited takes), audio/vo.wav (all lines at their times; local, see .gitignore) and
web/gf/dialog.json (per line: who, t0, dur, words [[w, s, e]] in line time, env = 100/s of dB+40 as chars from '0')."""
import json, os, re, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); A = os.path.join(ROOT, 'audio', 'dialog')
SR = 48000
# key, who, tempo, pause cap (s), gap before the line (s, from the end of the previous voice; negative = cuts in)
# gaps carry the acting beats: the truck pulling up (u9), the yard filling (b12), the year-long crane (u13), the faint (u14)
LINES = [
    ('u1', 'uj', 1.14, 0.14, 0.0),    # hook (frame 0 = cover)
    ('b2', 'bos', 1.18, 0.12, -0.22),  # Bos cuts in
    ('u3', 'uj', 1.10, 0.16, 0.02),   # CTA
    ('b4', 'bos', 1.08, 0.24, 0.63),  # the newspaper (the gap holds the later lines where they were when the hook got tighter)
    ('u5', 'uj', 1.08, 0.22, 0.12),   # calculator
    ('b6', 'bos', 1.06, 0.2, 0.05),   # "Terus?"
    ('u7', 'uj', 1.08, 0.2, 0.05),    # price tag, the clock
    ('b8', 'bos', 1.06, 0.3, 0.25),    # looks at his watch... gasp: the truck's horn
    ('u9', 'uj', 1.08, 0.22, 0.55),   # the first bike rolls off the truck, then fifteen
    ('b10', 'bos', 1.06, 0.2, 0.05),
    ('u11', 'uj', 1.06, 0.2, 0.05),
    ('b12', 'bos', 1.06, 0.2, 0.55),  # the yard fills
    ('u13', 'uj', 1.08, 0.32, 0.3),   # a year: 28 pitches, the toll road
    ('u14', 'uj', 1.0, 0.2, 0.7),     # Bos faints first, then SIUU
    ('b15', 'bos', 1.06, 0.34, 0.35),
    ('u16', 'uj', 1.1, 0.28, 0.3),   # poll
]
END_HOLD = 1.1   # after the last word


def load(fn):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def db10(a):   # dBFS per 10 ms
    hop = SR // 100; n = len(a) // hop
    return np.array([20 * np.log10(np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12)) for i in range(n)])


def voiced(a, below=35, merge=0.07, blip=0.04):
    db = db10(a); v = db > db.max() - below; segs = []; i = 0
    while i < len(v):
        if v[i]:
            j = i
            while j < len(v) and v[j]: j += 1
            segs.append([i / 100, j / 100]); i = j
        else: i += 1
    m = []
    for s in segs:
        if m and s[0] - m[-1][1] < merge: m[-1][1] = s[1]
        else: m.append(s)
    return [s for s in m if s[1] - s[0] >= blip]


SOUNDS = ('[scoffs]', '[gasps]', '[laughs]', '[sighs]')


def syll(w): return max(1, len(re.findall(r'[aiueo]+', w.lower())))


def align(words, segs, gapmin=0.2):
    """words [[w, s, e]] from Scribe (tags dropped), segs voiced segments -> words re-timed onto the voiced phrases."""
    reg = [list(segs[0])]
    for s in segs[1:]:
        if s[0] - reg[-1][1] < gapmin: reg[-1][1] = s[1]
        else: reg.append(list(s))
    while len(reg) > len(words):   # more phrases than words: join across the shortest pause
        k = min(range(len(reg) - 1), key=lambda i: reg[i + 1][0] - reg[i][1]); reg[k][1] = reg[k + 1][1]; del reg[k + 1]
    G = len(reg) - 1; N = len(words)
    # choose the word boundary for each pause (dynamic programming): near Scribe's time, preferring punctuation
    bt = [(words[i][2] + words[i + 1][1]) / 2 for i in range(N - 1)]
    pun = [1 if re.search(r'[.,!?…]$', words[i][0]) else 0 for i in range(N - 1)]
    cen = [(reg[j][1] + reg[j + 1][0]) / 2 for j in range(G)]
    INF = 1e9; best = {}

    def f(j, lo):   # min cost to place pauses j.. with boundaries >= lo
        if j == G: return 0, []
        key = (j, lo)
        if key in best: return best[key]
        r = (INF, [])
        for b in range(lo, N - 1 - (G - 1 - j)):
            c = abs(bt[b] - cen[j]) - 0.6 * pun[b]
            sub, path = f(j + 1, b + 1)
            if c + sub < r[0]: r = (c + sub, [b] + path)
        best[key] = r; return r
    _, bnd = f(0, 0)
    groups = []; i0 = 0
    for b in bnd: groups.append(list(range(i0, b + 1))); i0 = b + 1
    groups.append(list(range(i0, N)))
    out = []
    for g, (r0, r1) in zip(groups, reg):
        wt = [0.5 * syll(words[i][0]) / sum(syll(words[k][0]) for k in g) + 0.5 * min(0.6, max(0.06, words[i][2] - words[i][1])) / sum(min(0.6, max(0.06, words[k][2] - words[k][1])) for k in g) for i in g]
        t = r0
        for i, w in zip(g, wt):
            d = (r1 - r0) * w; out.append([words[i][0], round(t, 3), round(t + d, 3)]); t += d
    return out


def process(k, tempo, cap):
    a = load(os.path.join(A, k + '.mp3')); segs = voiced(a)
    t0, t1 = max(0, segs[0][0] - 0.03), min(len(a) / SR, segs[-1][1] + 0.07)
    # audible tags (a scoff, a gasp) take part in the alignment as sounds of their own, then are dropped; direction tags are silent
    W = [w for w in json.load(open(os.path.join(A, 'words_raw.json')))[k] if w[0] in SOUNDS or not (w[0].startswith('[') or w[0].endswith(']') or w[0] == 'with')]
    words = [w for w in align(W, segs) if w[0] not in SOUNDS]
    # cut list: keep [t0, t1] minus the middle of every pause longer than cap (10 ms crossfades)
    keep = []; cur = t0
    for i in range(len(segs) - 1):
        g0, g1 = segs[i][1], segs[i + 1][0]
        if g1 - g0 > cap:
            m0, m1 = g0 + cap / 2, g1 - cap / 2; keep.append([cur, m0]); cur = m1
    keep.append([cur, t1])
    xf = int(0.01 * SR); parts = []
    for s, e in keep:
        seg = a[int(s * SR):int(e * SR)].copy()
        if len(seg) > 2 * xf: seg[:xf] *= np.linspace(0, 1, xf); seg[-xf:] *= np.linspace(1, 0, xf)
        parts.append(seg)
    b = np.concatenate(parts)

    def tmap(t):   # original take time -> edited time (before tempo)
        acc = 0.0
        for s, e in keep:
            if t <= s: return acc
            if t <= e: return acc + (t - s)
            acc += e - s
        return acc
    tmp = os.path.join(A, k + '_cut.wav'); out = os.path.join(A, k + '.wav')
    write_wav(tmp, b)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', f'atempo={tempo}', '-ar', str(SR), '-ac', '1', out], check=True); os.remove(tmp)
    c = load(out); dur = len(c) / SR
    words2 = [[w, round(tmap(s) / tempo, 3), round(tmap(e) / tempo, 3)] for w, s, e in words]
    env = ''.join(chr(48 + int(max(0, min(60, v + 40)))) for v in db10(c))
    vs = voiced(c)
    return {'dur': round(dur, 3), 'v0': vs[0][0], 'v1': vs[-1][1], 'words': words2, 'env': env, 'audio': c}


def write_wav(fn, a):
    import wave
    with wave.open(fn, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    res = {}; t = 0.0; prev_v1 = None
    for k, who, tempo, cap, gap in LINES:
        r = process(k, tempo, cap)
        t0 = 0.0 if prev_v1 is None else prev_v1 + gap - r['v0']   # the voice starts `gap` after the previous voice ends
        r['t0'] = round(max(0.0, t0), 3); r['who'] = who; prev_v1 = r['t0'] + r['v1']; res[k] = r
    total = round(prev_v1 + END_HOLD, 2)
    vo = np.zeros(int((total + 0.5) * SR), np.float32)
    for k, r in res.items():
        i = int(r['t0'] * SR); a = r.pop('audio'); vo[i:i + len(a)] += a * (0.9 if r['who'] == 'bos' else 1.0)
    write_wav(os.path.join(ROOT, 'audio', 'vo.wav'), vo[:int(total * SR)])
    js = {'total': total, 'lines': {k: {kk: r[kk] for kk in ('who', 't0', 'dur', 'words', 'env')} for k, r in res.items()}}
    json.dump(js, open(os.path.join(ROOT, 'web', 'gf', 'dialog.json'), 'w'), ensure_ascii=False)
    for k, r in res.items():
        print(f"{k:4s} {r['who']:3s} t0 {r['t0']:6.2f}  voice {r['t0'] + r['v0']:6.2f}-{r['t0'] + r['v1']:6.2f}  " + ' '.join(f"{w}@{r['t0'] + s:.2f}" for w, s, e in r['words']))
    print('total', total)


if __name__ == '__main__':
    main()
