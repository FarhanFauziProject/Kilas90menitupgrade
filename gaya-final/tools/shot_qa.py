"""Shot quality review for Kilas90Menit renders (R7 production standard). Reads JPG / MP4 the laptop rendered; renders nothing.

  python tools/shot_qa.py stills <dir> <round> [prev_round]   -> <dir>/qa-<round>.md
      per still: black / white clipping, mean luminance, warm-brown cast, "dead area" (share of the frame that is flat,
      low-detail and low-contrast; reported for the bottom third, where empty ground hides), subtitle band busy-ness,
      and visual regression vs the previous round (mean abs diff + changed-area share) so a round that changed nothing
      (or broke something) shows up.
  python tools/shot_qa.py clip <video.mp4> [out.md]
      frame by frame: frame-to-frame change; flags spikes (popping, a jump) and high-frequency flicker in still parts of the
      frame (outline / shadow flicker), and freezes (a held frame with no change = a dead, non-moving hold).

Numbers are evidence for review, not a score: a person still looks at every frame.
"""
import os, sys, subprocess, shutil, glob
import numpy as np
from PIL import Image, ImageFilter

def load(p, w=540):
    im = Image.open(p).convert('RGB'); h = round(im.height * w / im.width); return np.asarray(im.resize((w, h), Image.BILINEAR)).astype(np.float32) / 255

def lum(a): return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114

def dead_share(a):
    """share of the frame that is one big uniform area at a coarse scale (a wall, empty ground): the picture is shrunk to
    ~1/16 so fine texture (concrete grain) does not count as content, then local contrast over 3x3 coarse cells is tested"""
    h, w = a.shape[:2]; im = Image.fromarray((a * 255).astype(np.uint8)).resize((max(8, w // 16), max(8, h // 16)), Image.BOX)
    c = np.asarray(im).astype(np.float32) / 255; L = lum(c); pad = np.pad(L, 1, mode='edge'); st = np.zeros_like(L)
    for y in range(L.shape[0]):
        for x in range(L.shape[1]): st[y, x] = pad[y:y + 3, x:x + 3].std()
    ch = np.pad(c.std(axis=2), 1, mode='edge'); return float(((st < 0.025)).mean())

def still_report(p, prev=None):
    a = load(p); L = lum(a); H = a.shape[0]
    r, g, b = a[..., 0].mean(), a[..., 1].mean(), a[..., 2].mean()
    out = {'black clip %': 100 * float((L < 0.02).mean()), 'white clip %': 100 * float((L > 0.98).mean()), 'mean luma': float(L.mean()),
           'warm cast (R-B)': float(r - b), 'dead area bottom third %': 100 * dead_share(a[2 * H // 3:]), 'dead area whole %': 100 * dead_share(a),
           'subtitle band detail': float(np.abs(np.diff(L[int(H * 0.68):int(H * 0.75)], axis=1)).mean() * 100)}
    if prev and os.path.exists(prev):
        b2 = load(prev); hh = min(b2.shape[0], a.shape[0]); d = np.abs(a[:hh] - b2[:hh]).mean(axis=2)
        out['diff vs prev (mean)'] = float(d.mean() * 100); out['changed area vs prev %'] = float((d > 0.06).mean() * 100)
    return out

def stills(d, rnd, prev=None):
    rows = []
    for p in sorted(glob.glob(os.path.join(d, f'*-{rnd}.jpg'))):
        nm = os.path.basename(p)[:-len(f'-{rnd}.jpg')]; pp = os.path.join(d, f'{nm}-{prev}.jpg') if prev else None
        rows.append((nm, still_report(p, pp)))
    keys = list(rows[0][1].keys()) if rows else []
    md = [f'# Shot QA {rnd}' + (f' (vs {prev})' if prev else ''), '', '| still | ' + ' | '.join(keys) + ' |', '|---|' + '---:|' * len(keys)]
    for nm, r in rows: md.append(f'| {nm} | ' + ' | '.join(f'{r.get(k, float("nan")):.2f}' for k in keys) + ' |')
    md += ['', 'Guide: clip % > 1 = lost detail; warm cast > 0.08 = brown frame; dead area bottom third > 45 % = empty ground;',
           'changed area vs prev < 3 % = the round changed (almost) nothing in that shot.']
    fn = os.path.join(d, f'qa-{rnd}.md'); open(fn, 'w').write('\n'.join(md) + '\n'); print('\n'.join(md)); return fn

def clip(v, out=None):
    ff = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
    W, H = 270, 480
    raw = subprocess.run([ff, '-v', 'error', '-i', v, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32) / 255; n = len(F)
    d = np.array([np.abs(F[i] - F[i - 1]).mean() for i in range(1, n)]) * 100
    med = float(np.median(d)) if len(d) else 0
    spikes = [i + 1 for i in range(len(d)) if d[i] > max(4 * med, 3.0) and not (i > 0 and d[i - 1] > max(4 * med, 3.0))]
    # flicker: pixels that go up, down, up between 3 frames by more than a threshold while the region is otherwise still
    flick = []
    for i in range(2, n):
        a, b, c = F[i - 2], F[i - 1], F[i]; s1, s2 = b - a, c - b; f = ((np.abs(s1) > 0.08) & (np.abs(s2) > 0.08) & (np.sign(s1) != np.sign(s2)) & (np.abs(c - a) < 0.03)).mean()
        flick.append(float(f * 100))
    holds = [i + 1 for i in range(len(d)) if d[i] < 0.02]
    md = [f'# Clip QA {os.path.basename(v)}', '', f'frames {n}, median change {med:.2f} %/frame', '',
          f'- jumps (cuts or pops) at frames: {spikes[:40]}', f'- worst flicker frames: {sorted(range(len(flick)), key=lambda k: -flick[k])[:8]} (max {max(flick) if flick else 0:.3f} % of pixels)',
          f'- frozen frames (no change at all): {len(holds)}' + (f' e.g. {holds[:12]}' if holds else ''), '',
          'Jumps at cut points are expected; a jump inside a cut is a pop. Flicker > 0.05 % in a static shot = outline / shadow shimmer.']
    txt = '\n'.join(md) + '\n'; print(txt)
    if out: open(out, 'w').write(txt)

if __name__ == '__main__':
    m = sys.argv[1]
    if m == 'stills': stills(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else None)
    elif m == 'clip': clip(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
