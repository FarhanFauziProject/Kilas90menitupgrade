"""Potong lembar boneka kertas dari ChatGPT jadi 8 bagian siap pakai.

python tools/potong_boneka.py <lembar.png> <id>
  -> web/boneka/<id>/head_front.png ... body_back.png, meta.json, _debug.jpg

Lembar yang diharapkan (prompt ke Farhan): latar putih polos, baris atas 4 kepala, baris bawah 4 badan,
urutan kiri ke kanan: depan, 3/4 menghadap kanan, samping menghadap kanan, belakang.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIEWS = ['front', 'q', 'side', 'back']


def load_rgb(path):
    im = Image.open(path)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
    return np.asarray(im.convert('RGB')).astype(np.int16)


def background(a):
    lo, hi = a.min(2), a.max(2)
    white = (lo > 226) & (hi - lo < 22)                       # near-white, neutral
    lab, n = ndi.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(edge))                           # only white that touches the border is background


def pieces(fg, min_frac=0.0015):
    near = ndi.binary_dilation(fg, iterations=6)              # glue a hat brim / loose curl to its piece
    lab, n = ndi.label(near, structure=np.ones((3, 3)))
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = (lab[sl] == i) & fg[sl]
        if m.sum() < min_frac * fg.size: continue
        ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min() + sl[0].start, ys.max() + sl[0].start + 1, xs.min() + sl[1].start, xs.max() + sl[1].start + 1
        out.append({'box': (x0, y0, x1, y1), 'lab': i, 'cx': (x0 + x1) / 2, 'cy': (y0 + y1) / 2})
    return out, lab


def rows(ps):
    ps = sorted(ps, key=lambda p: p['cy'])
    gaps = [ps[i + 1]['cy'] - ps[i]['cy'] for i in range(len(ps) - 1)]
    k = int(np.argmax(gaps)) + 1
    return sorted(ps[:k], key=lambda p: p['cx']), sorted(ps[k:], key=lambda p: p['cx'])


def skin_box(rgb, alpha):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    m = alpha & (r > 195) & (g > 135) & (b > 85) & (r - b > 38) & (r - g > 12) & (r - g < 85)
    lab, n = ndi.label(m)
    if n == 0: return None
    big = np.argmax(ndi.sum(m, lab, range(1, n + 1))) + 1
    ys, xs = np.nonzero(lab == big)
    if len(xs) < 50: return None
    return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]


def main(src, pid):
    a = load_rgb(src); H, W = a.shape[:2]
    fg = ~background(a)
    fg = ndi.binary_opening(fg, iterations=1)
    ps, lab = pieces(fg)
    if len(ps) != 8:
        print(f'GAGAL: ketemu {len(ps)} bagian, harusnya 8 (4 kepala + 4 badan).'); dbg(a, ps, pid); sys.exit(1)
    heads, bodies = rows(ps)
    if len(heads) != 4 or len(bodies) != 4:
        print(f'GAGAL: baris atas {len(heads)}, baris bawah {len(bodies)}.'); dbg(a, ps, pid); sys.exit(1)
    out = os.path.join(ROOT, 'web', 'boneka', pid); os.makedirs(out, exist_ok=True)
    meta = {'src': os.path.basename(src), 'sheet': [W, H], 'pieces': {}}
    for kind, row in (('head', heads), ('body', bodies)):
        for v, p in zip(VIEWS, row):
            x0, y0, x1, y1 = p['box']; pad = 6
            X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
            sel = (lab[Y0:Y1, X0:X1] == p['lab']) & fg[Y0:Y1, X0:X1]      # inner whites (collar, shorts) are kept: only border-white is background
            sel = ndi.binary_erosion(sel, iterations=1)                      # drop the white-blended rim
            rgb = a[Y0:Y1, X0:X1].astype(np.uint8)
            rgba = np.dstack([rgb, (sel * 255).astype(np.uint8)])
            name = f'{kind}_{v}.png'; Image.fromarray(rgba, 'RGBA').save(os.path.join(out, name))
            info = {'file': name, 'w': int(X1 - X0), 'h': int(Y1 - Y0)}
            if kind == 'head': info['skin'] = skin_box(rgb.astype(np.int16), sel)
            meta['pieces'][f'{kind}_{v}'] = info
    json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'), indent=1)
    dbg(a, ps, pid, meta)
    print('ok', pid, {k: (v['w'], v['h'], v.get('skin')) for k, v in meta['pieces'].items()})


def dbg(a, ps, pid, meta=None):
    out = os.path.join(ROOT, 'web', 'boneka', pid); os.makedirs(out, exist_ok=True)
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im)
    for i, p in enumerate(ps): d.rectangle(p['box'], outline=(255, 0, 0), width=4); d.text((p['box'][0] + 6, p['box'][1] + 6), str(i), fill=(255, 0, 0))
    im.thumbnail((1200, 1200)); im.save(os.path.join(out, '_debug.jpg'), quality=85)


if __name__ == '__main__':
    if len(sys.argv) != 3: print(__doc__); sys.exit(2)
    main(sys.argv[1], sys.argv[2])
