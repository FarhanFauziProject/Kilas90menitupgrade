"""Clean Farhan's Ronaldo + Aerox pack for the gaya-final rig (originals are never touched).

  python gaya-final/tools/prep_aset.py   ->  gaya-final/assets/ronaldo/fixed/*.png, gaya-final/assets/aerox/fixed/*.png, gaya-final/web/gf/rig_meta.json

Ronaldo: arms and head are taken off the body views (front, 3/4) so the rig can draw rubber-hose arms with the pack's hands and swap the
pack's heads; sleeves are kept as their own layer (drawn over the arm roots); the 3/4 boots lose their swoosh-like mark; the seated rider is
cut from G_motor/side (no scooter), turned to face left and its half "7" painted out. Aerox: the white floor baked under the wheels is
removed (flood from outside through light, grey pixels only, so brake discs stay). Every sprite gets a smoothed alpha edge.
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R, AX = os.path.join(ROOT, 'assets', 'ronaldo'), os.path.join(ROOT, 'assets', 'aerox')
OR, OA = os.path.join(R, 'fixed'), os.path.join(AX, 'fixed')
os.makedirs(OR, exist_ok=True); os.makedirs(OA, exist_ok=True)
META = {}


def load(p): return Image.open(p).convert('RGBA')


def smooth(im, r=1.1, lo=0.38, hi=0.62):
    """round off the stair-stepped edge of an upscaled cut-out: blur the alpha a little, then sharpen it back with a soft ramp"""
    a = np.asarray(im.getchannel('A')).astype(np.float32) / 255
    b = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
    t = np.clip((b - lo) / (hi - lo), 0, 1); t = t * t * (3 - 2 * t)
    out = np.asarray(im).copy(); out[..., 3] = (t * 255).astype(np.uint8)
    return Image.fromarray(out)


SKIN0 = np.array([252, 198, 130], np.float32)   # the pack's skin tone (same in every file)
SKIN1 = np.array([255, 221, 186], np.float32)   # lighter cream skin: reads as skin next to the yellow shirt, not as a sleeve


def reskin(im):
    """shift skin pixels (same hue as SKIN0, any shade) to SKIN1, keeping the shading; shirt, hair, blush, ink untouched"""
    a = np.asarray(im).astype(np.float32); rgb = a[..., :3]
    ch = rgb / (rgb.sum(-1, keepdims=True) + 1e-3); d = np.sqrt(((ch - SKIN0 / SKIN0.sum()) ** 2).sum(-1))
    w = np.clip(1 - d / 0.035, 0, 1) * np.clip((rgb.mean(-1) - 50) / 40, 0, 1)
    k = (rgb @ SKIN0) / (SKIN0 @ SKIN0); a[..., :3] = rgb * (1 - w[..., None]) + (k[..., None] * SKIN1) * w[..., None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def reskin_hex(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)[None, None]; c = np.dstack([c, [[255]]]).astype(np.uint8)
    r = np.asarray(reskin(Image.fromarray(c, 'RGBA')))[0, 0]; return '#%02x%02x%02x' % tuple(int(v) for v in r[:3])


INKC = np.array([22, 15, 14], np.float32)


def clean_edge(im, sigma):
    """redraw the outer silhouette of an upscaled drawing as a smooth curve: blur the alpha by sigma (kills the stair steps,
    keeps curls and fingers), threshold with a ~1 px anti-aliased ramp, and paint any pixel the new edge takes in with the ink colour"""
    from scipy import ndimage
    a = np.asarray(im).astype(np.float32); A = a[..., 3] / 255
    As = ndimage.gaussian_filter(A, sigma); dl = 0.2 / sigma
    t = np.clip((As - (0.5 - dl)) / (2 * dl), 0, 1); t = t * t * (3 - 2 * t)
    new = (t > 0) & (A < 0.9); a[new, :3] = INKC; a[..., 3] = t * 255
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def mask(size, polys):
    m = Image.new('L', size, 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon([tuple(v) for v in p], fill=255)
    return np.asarray(m) > 0


def erase(im, polys):
    a = np.asarray(im).copy(); a[mask(im.size, polys), 3] = 0; return Image.fromarray(a)


def keep(im, polys):
    a = np.asarray(im).copy(); a[~mask(im.size, polys), 3] = 0; return Image.fromarray(a)


def largest(im, k=1, thr=40):
    """drop specks: keep the k biggest opaque blobs"""
    from scipy import ndimage
    a = np.asarray(im).copy(); lab, n = ndimage.label(a[..., 3] > thr)
    if n <= k: return im
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); keepid = np.argsort(sizes)[::-1][:k] + 1
    a[~np.isin(lab, keepid) & (lab > 0), 3] = 0; return Image.fromarray(a)


def trim(im, pad=6):
    a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 8)
    x0, y0, x1, y1 = max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)
    return im.crop((x0, y0, x1, y1)), (x0, y0)


def color_mask(im, fn, box=None):
    a = np.asarray(im).astype(np.int32); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = fn(r, g, b) & (al > 20)
    if box: bm = np.zeros_like(m); bm[box[1]:box[3], box[0]:box[2]] = True; m &= bm
    return m


def sample(im, pts):
    a = np.asarray(im).astype(np.int32); c = np.mean([a[y, x, :3] for x, y in pts], 0); return '#%02x%02x%02x' % tuple(int(v) for v in c)


# ------------------------------------------------------------------ Ronaldo bodies
BLUE = lambda r, g, b: (b > r + 40) & (b > g + 15)
DARK = lambda r, g, b: (r + g + b) < 150
YEL = lambda r, g, b: (r > 170) & (g > 140) & (b < 120)
SKIN = lambda r, g, b: (r > 190) & (g > 140) & (g < 215) & (b > 90) & (b < 190) & (r - b > 50)

BODIES = {
    # arms: polygons to erase (below the sleeve hem, outside shirt + shorts); head: everything above the collar line
    # sleeves: boxes; the sleeve layer = blue + outline pixels in the box; pivot = shoulder joint the drawn arm turns around
    'front': dict(src='A_body/front.png',
                  armL=[(0, 400), (92, 416), (132, 428), (166, 441), (166, 470), (152, 520), (136, 560), (130, 600), (126, 722), (0, 722)],
                  armR=[(392, 448), (448, 431), (470, 429), (558, 429), (558, 722), (420, 722), (420, 600), (404, 560), (397, 520), (393, 470)],
                  head=[(0, 0), (558, 0), (558, 296), (0, 296)],
                  sleeveL=(80, 300, 186, 470), sleeveR=(372, 300, 478, 470),
                  pivL=(150, 398), pivR=(410, 398), handL=(70, 590), handR=(490, 590), neck=(278, 300), neckW=92, headAt=(279, 4), headW=280,
                  zones=[[(0, 380), (176, 380), (176, 760), (0, 760)], [(384, 380), (558, 380), (558, 760), (384, 760)]]),
    'r45': dict(src='A_body/right_45.png',
                armL=[(0, 410), (85, 428), (120, 433), (150, 444), (166, 456), (164, 470), (160, 520), (150, 565), (140, 600), (130, 722), (0, 722)],
                armR=[(370, 450), (398, 444), (420, 448), (537, 448), (537, 722), (405, 722), (405, 565), (390, 545), (378, 500), (374, 455)],
                head=[(0, 0), (537, 0), (537, 290), (345, 288), (318, 302), (298, 318), (250, 300), (205, 286), (175, 286), (0, 286)],
                sleeveL=(84, 290, 236, 475), sleeveR=(356, 300, 446, 456),
                pivL=(150, 400), pivR=(388, 400), handL=(90, 600), handR=(470, 600), neck=(250, 300), neckW=66, headAt=(292, 0), headW=268,
                zones=[[(0, 380), (168, 380), (168, 760), (0, 760)], [(366, 380), (537, 380), (537, 760), (366, 760)]]),
}


def arm_remnants(im, zones):
    """skin left from the erased arms (any shade of the cream skin) inside the arm zones, plus the ink lines that only border that skin;
    the shirt/sleeve outlines stay because they touch yellow or blue"""
    from scipy import ndimage
    a = np.asarray(im).copy(); rgb = a[..., :3].astype(np.float32); al = a[..., 3] > 40; z = mask(im.size, zones)
    r, g, b = [a[..., i].astype(np.int32) for i in range(3)]; dark = al & ((r + g + b) < 210)
    rb = b / np.maximum(r, 1); skin = al & z & (r > 90) & (r >= g) & (g >= b) & (rb > 0.25) & (rb < 0.86) & (g / np.maximum(r, 1) < 0.93)   # cream skin and its orange shadow tones (not the yellow shirt)
    keepn = ndimage.binary_dilation(al & (YEL(r, g, b) | BLUE(r, g, b)), iterations=4)
    kill = skin | (dark & z & ndimage.binary_dilation(skin, iterations=12) & ~keepn)
    a[kill, 3] = 0; return Image.fromarray(a)


def body(view):
    B = BODIES[view]; im = reskin(load(os.path.join(R, B['src'])))
    if view == 'r45':   # boots: paint the swoosh-like blue marks on the uppers white (soles stay blue)
        a = np.asarray(im).copy(); m = color_mask(im, BLUE, (120, 925, 520, 988)); a[m, :3] = (244, 246, 250); im = Image.fromarray(a)
    skin = sample(im, [(B['neck'][0], B['neck'][1] + 18), (B['neck'][0] - 10, B['neck'][1] + 22)]) if view == 'front' else '#ffdcb7'
    sleeves = {}
    for s in 'LR':
        from scipy import ndimage
        x0, y0, x1, y1 = B['sleeve' + s]; bl = color_mask(im, BLUE, (x0, y0, x1, y1)); dk = color_mask(im, DARK, (x0, y0, x1, y1))
        m = bl | (dk & ndimage.binary_dilation(bl, iterations=9))
        m &= ~mask(im.size, [B['head']]); a = np.asarray(im).copy(); a[~m, 3] = 0; sleeves[s] = smooth(Image.fromarray(a), 0.8)
    out = erase(im, [B['armL'], B['armR'], B['head']]); out = arm_remnants(out, B['zones']); out = largest(out, 1); out = smooth(out)
    out.save(os.path.join(OR, f'body_{view}.png'))
    for s in 'LR': sleeves[s].save(os.path.join(OR, f'sleeve{s}_{view}.png'))
    nums = {'r45': [(276, 366, 344, 474), (334, 623, 375, 686)]}.get(view, [])
    META['body_' + view] = dict(nums=nums, w=im.width, h=im.height, pivL=B['pivL'], pivR=B['pivR'], handL=B['handL'], handR=B['handR'], neck=B['neck'], neckW=B['neckW'], headAt=B['headAt'], headW=B['headW'], skin=skin)


# ------------------------------------------------------------------ heads, hands, siuu, rider
def back():
    im = smooth(largest(reskin(load(os.path.join(R, 'A_body', 'back.png'))), 1)); im, _ = trim(im, 2); im.save(os.path.join(OR, 'body_back.png'))
    a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 128); META['body_back'] = dict(w=im.width, h=im.height, foot=int(ys.max()))


def heads():
    for view, src in (('front', 'front'), ('r45', 'right_45'), ('side', 'side'), ('back', 'back')):
        for ex in ('neutral', 'smile', 'smug', 'shout'):
            p = os.path.join(R, 'B_heads', f'{src}_{ex}.png')
            if not os.path.exists(p): continue
            im = largest(reskin(load(p)), 1); a = np.asarray(im).astype(np.int32); gr = (a[..., 1] > a[..., 0] + 22) & (a[..., 1] > a[..., 2] + 22) & (a[..., 3] > 0)
            a[gr, 3] = 0; im = Image.fromarray(a.astype(np.uint8))   # green speckles left from the sheet background
            im, _ = trim(clean_edge(im, 7.0), 2); im.save(os.path.join(OR, f'head_{view}_{ex}.png'))
            META[f'head_{view}_{ex}'] = dict(w=im.width, h=im.height)
    # "kaget": front head with the pack's big round eyes and an O mouth over the neutral face (old eyes + mouth painted skin first)
    base = load(os.path.join(OR, 'head_front_neutral.png')); W, H = base.size; skin = sample(base, [(int(W * 0.5), int(H * 0.55)), (int(W * 0.35), int(H * 0.66))])
    d = ImageDraw.Draw(base)
    for cx in (0.355, 0.64): d.ellipse([W * cx - W * 0.1, H * 0.48, W * cx + W * 0.1, H * 0.66], fill=skin)
    d.ellipse([W * 0.38, H * 0.74, W * 0.62, H * 0.86], fill=skin)
    eyes = load(os.path.join(R, 'D_eyes', 'surprise.png')); eyes = eyes.crop((0, int(eyes.height * 0.3), eyes.width, eyes.height))
    ew = int(W * 0.56); eyes = eyes.resize((ew, int(eyes.height * ew / eyes.width)), Image.LANCZOS)
    base.alpha_composite(eyes, (int(W * 0.5 - ew / 2), int(H * 0.47)))
    mo = load(os.path.join(R, 'C_mouth', 'o.png')); mw = int(W * 0.14); mo = mo.resize((mw, int(mo.height * mw / mo.width)), Image.LANCZOS)
    base.alpha_composite(mo, (int(W * 0.5 - mw / 2), int(H * 0.72)))
    base.save(os.path.join(OR, 'head_front_kaget.png')); META['head_front_kaget'] = dict(w=W, h=H)


HANDS = {   # wrist point (px in the trimmed image is recomputed) and the wrist->fingers direction in the source image
    'open': dict(wrist=(300, 590), dir=(0, -1)), 'point': dict(wrist=(660, 330), dir=(-1, 0)),
    'thumb': dict(wrist=(120, 600), dir=(0.3, -1)), 'fist': dict(wrist=(300, 560), dir=(0, -1)),
}


def hands():
    for k, h in HANDS.items():
        im = clean_edge(largest(reskin(load(os.path.join(R, 'E_parts', f'hand_{k}.png'))), 1), 5.0); im, (ox, oy) = trim(im, 2); im.save(os.path.join(OR, f'hand_{k}.png'))
        META['hand_' + k] = dict(w=im.width, h=im.height, wrist=(h['wrist'][0] - ox, h['wrist'][1] - oy), dir=h['dir'])


def siuu():
    for k in ('ready', 'jump', 'siuu'):
        im = clean_edge(largest(reskin(load(os.path.join(R, 'F_siuu', f'{k}.png'))), 1), 4.5); im, _ = trim(im, 2); im.save(os.path.join(OR, f'siuu_{k}.png'))
        a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 128)
        META['siuu_' + k] = dict(w=im.width, h=im.height, foot=int(ys.max()))


def rider():
    im = reskin(load(os.path.join(R, 'G_motor', 'side.png')))
    poly = [(300, 0), (560, 0), (566, 238), (530, 282), (500, 345), (530, 356), (560, 366), (600, 370), (630, 368), (650, 374), (675, 385), (697, 398),
            (700, 422), (690, 446), (660, 451), (620, 443), (580, 447), (540, 445), (510, 449), (497, 463), (500, 500), (570, 514), (610, 509), (650, 514),
            (671, 545), (669, 600), (661, 618), (663, 700), (656, 742), (706, 748), (716, 775), (706, 803), (640, 816), (577, 806), (571, 770), (588, 744),
            (596, 700), (594, 630), (585, 616), (555, 614), (470, 586), (400, 561), (368, 541), (345, 531), (334, 470), (334, 330), (298, 252)]
    out = largest(keep(im, [poly]), 1)
    a = np.asarray(out).copy(); m = color_mask(out, lambda r, g, b: BLUE(r, g, b) | ((r + g + b) < 420), (347, 318, 380, 420)); a[m, :3] = (252, 214, 26); out = Image.fromarray(a)   # half "7" on the back
    out = clean_edge(out, 3.0).transpose(Image.FLIP_LEFT_RIGHT); out, (ox, oy) = trim(out, 2); out.save(os.path.join(OR, 'ride_side.png'))
    W0 = im.width
    def P(x, y): return (W0 - 1 - x - ox, y - oy)
    META['ride_side'] = dict(w=out.width, h=out.height, seat=P(430, 560), grip=P(675, 420), foot=P(640, 815), hip=P(420, 520))


# ------------------------------------------------------------------ Aerox
CLEAR = {   # (cx, cy, rx, ry) ellipses inside the blue rims (source px) + boxes of frame gaps: pure-white background seen through them
    'side_left': [('e', 146, 602, 92, 95), ('e', 866, 601, 82, 94), ('b', 700, 355, 832, 458)],
    'tq_left': [('e', 201, 798, 88, 140), ('e', 804, 840, 45, 36)],
    'tq_right': [('e', 772, 802, 96, 138), ('e', 143, 798, 58, 64)],
    'front': [], 'rear': []}
AEROX = {'side_left': 'A_body/side_left.png', 'tq_left': 'A_body/three_quarter_left.png', 'tq_right': 'A_body/three_quarter_right.png',
         'front': 'A_body/front.png', 'rear': 'A_body/rear.png'}


def aerox():
    from scipy import ndimage
    for k, src in AEROX.items():
        im = load(os.path.join(AX, src)); a = np.asarray(im).astype(np.int32); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); lum = (r + g + b) / 3
        floor = (al > 0) & (lum > 92) & ((mx - mn) < 34)
        floor[: int(im.height * 0.62)] = False                                                    # only under the bike
        outside = al < 20; seed = outside | np.pad(np.zeros((im.height - 2, im.width), bool), ((1, 1), (0, 0)), constant_values=True)
        lab, n = ndimage.label(floor | outside); keepl = np.unique(lab[seed & (lab > 0)])
        reach = np.isin(lab, keepl) & floor
        reach = ndimage.binary_dilation(reach, iterations=2) & floor | reach
        out = a.copy(); out[reach, 3] = 0
        yy, xx = np.mgrid[0:im.height, 0:im.width]; white = (lum > 212) & ((mx - mn) < 36)
        for c in CLEAR[k]:
            reg = ((xx - c[1]) / c[3]) ** 2 + ((yy - c[2]) / c[4]) ** 2 <= 1 if c[0] == 'e' else (xx >= c[1]) & (xx <= c[3]) & (yy >= c[2]) & (yy <= c[4])
            out[reg & white, 3] = 0
        im2 = largest(Image.fromarray(out.astype(np.uint8)), 1); im2 = smooth(im2, 0.9); im2, (ox, oy) = trim(im2, 3)
        im2.save(os.path.join(OA, f'aerox_{k}.png'))
        A2 = np.asarray(im2)[..., 3]; ys, xs = np.nonzero(A2 > 128)
        META['aerox_' + k] = dict(w=im2.width, h=im2.height, bottom=int(ys.max()), x0=int(xs.min()), x1=int(xs.max()), top=int(ys.min()))
        if k == 'side_left':   # rim openings (source px) -> trimmed px; radius = rim + spokes, the tyre stays still
            META['aerox_' + k]['wheels'] = [[c[1] - ox, c[2] - oy, int(max(c[3], c[4]) * 1.08)] for c in CLEAR[k] if c[0] == 'e']


if __name__ == '__main__':
    body('front'); body('r45'); back(); heads(); hands(); siuu(); rider(); aerox()
    out = os.path.join(ROOT, 'web', 'gf'); os.makedirs(out, exist_ok=True)
    json.dump(META, open(os.path.join(out, 'rig_meta.json'), 'w'), indent=1, default=lambda v: v.item() if hasattr(v, 'item') else v)
    print('ok', len(META), 'items')
