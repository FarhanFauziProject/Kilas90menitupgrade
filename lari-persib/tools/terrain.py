# Builds the relief map data for "1 Laga Persib = Lari Sampai Mana?" (our own procedural relief, Ricks-Clips-like look).
# Coastlines, rivers and urban areas: Natural Earth 1:10m (public domain).
# Heights are procedural (coastal plain + hills + ranges) plus volcanoes/peaks at their real positions.
#   python tools/terrain.py /tmp/ne10   ->  web/terrain/*.bin, *.png, terrain.json
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

NE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ne10'
OUT = os.path.join(os.path.dirname(__file__), '..', 'web', 'terrain')
os.makedirs(OUT, exist_ok=True)
LAND = json.load(open(os.path.join(NE, 'ne_10m_land.geojson')))['features']
RIV = json.load(open(os.path.join(NE, 'ne_10m_rivers_lake_centerlines.geojson')))['features']
URB = json.load(open(os.path.join(NE, 'ne_10m_urban_areas.geojson')))['features']

# (lon, lat, height km, base radius km)
PEAKS = [
    # Java (west -> east)
    (106.40, -6.75, 1.9, 14), (106.73, -6.72, 2.2, 12), (106.98, -6.78, 2.96, 16), (107.40, -7.16, 2.43, 13), (107.53, -6.77, 2.05, 9),
    (107.60, -6.76, 2.08, 12), (107.75, -6.88, 1.82, 8), (107.63, -7.13, 2.34, 12), (107.73, -7.32, 2.66, 12), (107.84, -7.14, 2.25, 9),
    (107.86, -7.32, 2.82, 11), (108.06, -7.25, 2.17, 11), (108.40, -6.89, 3.08, 16), (109.21, -7.24, 3.43, 20), (109.92, -7.20, 2.57, 15),
    (109.99, -7.30, 3.15, 12), (110.07, -7.38, 3.37, 13), (110.44, -7.45, 3.14, 12), (110.44, -7.54, 2.93, 11), (110.80, -6.62, 1.6, 15),
    (111.19, -7.63, 3.27, 17), (111.76, -7.81, 2.56, 16), (112.31, -7.93, 1.73, 11), (112.59, -7.76, 3.34, 15), (112.92, -8.11, 3.68, 16),
    (112.95, -7.94, 2.33, 13), (113.57, -7.98, 3.09, 16), (114.04, -8.13, 3.33, 16), (114.24, -8.06, 2.80, 13),
    # Bali, Lombok, Nusa Tenggara
    (115.51, -8.34, 3.03, 14), (115.38, -8.24, 1.72, 10), (116.46, -8.41, 3.73, 18), (118.00, -8.25, 2.85, 22), (121.70, -8.53, 1.64, 12), (124.65, -9.9, 2.4, 20),
    # Sumatra (Bukit Barisan)
    (97.25, 3.75, 3.4, 30), (98.39, 3.17, 2.46, 14), (98.52, 3.23, 2.21, 12), (100.47, -0.38, 2.89, 14), (100.32, -0.08, 2.9, 14), (101.26, -1.70, 3.80, 22),
    (102.62, -3.52, 2.47, 16), (103.13, -4.03, 3.17, 18), (104.08, -5.07, 2.2, 15), (95.8, 5.25, 2.8, 20),
    # Sulawesi
    (120.00, -3.38, 3.48, 30), (119.95, -5.27, 2.87, 18), (120.6, -1.6, 2.6, 25), (124.84, 1.36, 2.0, 12), (121.4, 0.8, 2.0, 20),
    # Maluku / Halmahera
    (127.88, 1.69, 1.56, 12), (127.33, 0.80, 1.72, 10), (129.89, -3.29, 3.03, 22),
    # Kalimantan
    (116.55, 6.07, 4.10, 26), (114.0, 1.1, 2.1, 40), (115.5, 2.5, 2.0, 40), (113.2, -0.5, 1.6, 40), (115.6, -2.4, 1.0, 30),
    # Papua (central range)
    (137.16, -4.08, 4.88, 40), (138.6, -4.2, 4.5, 45), (139.9, -4.6, 3.9, 40), (136.0, -3.95, 4.0, 40), (135.0, -3.6, 3.2, 35),
    (141.0, -5.0, 3.6, 40), (133.9, -1.1, 2.9, 25), (132.3, -1.5, 2.0, 25), (140.5, -2.6, 1.8, 20),
]
# long mountain chains: (lon/lat polyline, height km, half width km)
RANGES = [
    ([(105.6, -6.75), (106.4, -6.85), (107.1, -7.05), (107.8, -7.15), (108.6, -7.2), (109.5, -7.3), (110.3, -7.45), (111.0, -7.7), (111.9, -7.9), (112.9, -8.05), (113.8, -8.1), (114.4, -8.2)], 0.75, 32),
    ([(95.5, 5.4), (97.5, 3.6), (99.0, 2.0), (100.4, 0.0), (101.5, -2.0), (103.0, -3.8), (104.6, -5.4)], 1.6, 30),
    ([(132.5, -1.4), (134.5, -3.4), (136.5, -3.9), (138.5, -4.1), (140.5, -4.7), (141.5, -5.2)], 3.0, 45),
    ([(119.9, -5.4), (120.1, -3.0), (120.6, -1.5), (121.3, 0.6), (123.0, 0.8), (124.8, 1.3)], 1.6, 28),
    ([(113.0, -0.3), (114.2, 1.0), (115.4, 2.5), (116.4, 4.5), (116.6, 6.0)], 1.2, 70),
]

def feats_polys(features, keep):
    out = []
    for f in features:
        g = f['geometry']
        if not g: continue
        P = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in P:
            ext = poly[0]; xs = [p[0] for p in ext]; ys = [p[1] for p in ext]
            if keep(min(xs), min(ys), max(xs), max(ys), sum(xs) / len(xs), sum(ys) / len(ys)): out.append(poly)
    return out

def raster(b, W, H, polys, ss=2):
    im = Image.new('L', (W * ss, H * ss), 0); d = ImageDraw.Draw(im)
    def px(p): return ((p[0] - b[0]) / (b[2] - b[0]) * W * ss, (b[3] - p[1]) / (b[3] - b[1]) * H * ss)
    for poly in polys:
        if len(poly[0]) > 2: d.polygon([px(p) for p in poly[0]], fill=255)
        for hole in poly[1:]:
            if len(hole) > 2: d.polygon([px(p) for p in hole], fill=0)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255.0

def lines_raster(b, W, H, features, width=1):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for f in features:
        g = f['geometry']
        if not g: continue
        L = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
        for line in L:
            pts = [((p[0] - b[0]) / (b[2] - b[0]) * W, (b[3] - p[1]) / (b[3] - b[1]) * H) for p in line]
            if len(pts) > 1: d.line(pts, fill=255, width=width)
    return np.asarray(im, np.float32) / 255.0

def value_noise(W, H, cell, seed):
    rng = np.random.default_rng(seed)
    gw, gh = int(W / cell) + 3, int(H / cell) + 3
    g = rng.random((gh, gw)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((int(gw * cell), int(gh * cell)), Image.BICUBIC), np.float32)[:H, :W]

def fbm(W, H, cell, oct=5, seed=1):
    s = np.zeros((H, W), np.float32); a = 0.5; tot = 0
    for o in range(oct):
        s += a * value_noise(W, H, max(2, cell / (2 ** o)), seed + o); tot += a; a *= 0.5
    return s / tot

PLATEAUS = [  # (lon, lat, radius km, height km): Priangan highlands around the Bandung basin
]
BASINS = [  # flat valley floors (lon, lat, radius km, floor height km): Bandung basin (GBLA, city)
    (107.62, -6.96, 17, 0.72),
]
def build(name, b, deg, keep_land, mesh_step, vex_note, sea_tex=False):
    W = int(round((b[2] - b[0]) / deg)); H = int(round((b[3] - b[1]) / deg))
    km = deg * 110.8
    lon = b[0] + (np.arange(W) + 0.5) * deg; lat = b[3] - (np.arange(H) + 0.5) * deg
    LON, LAT = np.meshgrid(lon, lat)
    polys = feats_polys(LAND, lambda x0, y0, x1, y1, cx, cy: x1 >= b[0] and x0 <= b[2] and y1 >= b[1] and y0 <= b[3] and keep_land(cx, cy, x0, y0, x1, y1))
    m = raster(b, W, H, polys)
    land = m > 0.5
    din = ndi.distance_transform_edt(land) * km
    dout = ndi.distance_transform_edt(~land) * km
    # --- land heights (km)
    hills = fbm(W, H, 60 / km * 1.0, 5, 7)
    hills2 = fbm(W, H, 14 / km, 4, 11)
    ridged = 1 - np.abs(2 * fbm(W, H, 22 / km, 5, 13) - 1)          # sharp crests for mountain country
    h = 0.04 + 0.30 * (1 - np.exp(-din / 10.0))
    h += (np.clip(hills - 0.45, 0, 1) * 1.6 + hills2 * 0.18) * np.clip((din - 2) / 30, 0, 1)
    for pts, Hk, hw in RANGES:
        dmin = np.full((H, W), 1e9, np.float32)
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            ax, ay = (LON - x0) * 110.8, (LAT - y0) * 110.8; bx, by = (x1 - x0) * 110.8, (y1 - y0) * 110.8
            t = np.clip((ax * bx + ay * by) / (bx * bx + by * by), 0, 1)
            dmin = np.minimum(dmin, np.hypot(ax - t * bx, ay - t * by))
        h += Hk * np.exp(-(dmin / hw) ** 2) * (0.45 + 0.75 * hills + 0.55 * ridged ** 2) * np.clip(din / 12, 0, 1)
    for x, y, R, floor in BASINS:
        if not (b[0] - 1 < x < b[2] + 1 and b[1] - 1 < y < b[3] + 1): continue
        r = np.hypot((LON - x) * 110.8, (LAT - y) * 110.8)
        w = np.clip((R - r) / (R * 0.55), 0, 1); w = w * w * (3 - 2 * w)
        h = h * (1 - w) + (floor + 0.04 * hills2) * w
    for x, y, Hk, R in PEAKS:
        if not (b[0] - 1 < x < b[2] + 1 and b[1] - 1 < y < b[3] + 1): continue
        dx, dy = (LON - x) * 110.8, (LAT - y) * 110.8
        r = np.hypot(dx, dy); ang = np.arctan2(dy, dx)
        Rv = R * 1.35
        iy, ix = int((b[3] - y) / deg), int((x - b[0]) / deg)
        base = float(h[min(max(iy, 0), H - 1), min(max(ix, 0), W - 1)])
        rel = max(Hk - base, 0.45 * Hk)                                   # summit ends near its real height
        u = np.clip(1 - r / Rv, 0, 1)
        cone = u ** 2.4 * (1 + 0.05 * np.sin(ang * 11 + 3.0 * hills2) * (1 - u))   # concave slopes, soft gullies
        crater = np.clip(1 - r / (R * 0.06), 0, 1) ** 2 * 0.08 * Hk
        h = h + rel * cone - crater
    h = np.where(h > 4.2, 4.2 + (h - 4.2) * 0.35, h)                      # soft cap (Puncak Jaya ~4.9 km)
    # --- sea floor (km, negative)
    sea = -(0.10 + np.minimum(dout * 0.035, 1.4) + np.clip((dout - 40) * 0.01, 0, 1.6))
    ms = np.clip((m - 0.25) / 0.5, 0, 1); ms = ms * ms * (3 - 2 * ms)
    hgt = ms * h + (1 - ms) * sea
    hgt = ndi.gaussian_filter(hgt, 0.6)
    # --- colour (albedo), Ricks-Clips-like saturated greens
    rng = np.random.default_rng(5)
    def C(hexs): return np.array([int(hexs[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255.0
    col = np.zeros((H, W, 3), np.float32)
    stops = [(0.00, C('#80c35d')), (0.25, C('#6fb755')), (0.6, C('#55a64a')), (1.1, C('#3e9444')), (2.0, C('#3a8a45')), (2.6, C('#6c8a55')), (3.1, C('#9a9078')), (5.0, C('#b9b2a4'))]
    hh = np.clip(h, 0, 5)
    for (a, ca), (bb, cb) in zip(stops[:-1], stops[1:]):
        t = np.clip((hh - a) / (bb - a), 0, 1)[..., None]
        sel = ((hh >= a) & (hh < bb))[..., None]
        col = np.where(sel, ca * (1 - t) + cb * t, col)
    col = np.where((hh >= stops[-1][0])[..., None], stops[-1][1], col)
    # patchwork farmland on the plains (stylised fields)
    cellpx = max(3, int(round(2.6 / km)))
    fy, fx = np.mgrid[0:H, 0:W].astype(np.float32)
    wx = (fbm(W, H, 9 / km, 3, 61) - 0.5) * cellpx * 1.4; wy = (fbm(W, H, 9 / km, 3, 67) - 0.5) * cellpx * 1.4
    fxw, fyw = (fx + wx) / cellpx, (fy + wy) / cellpx
    bx, by = np.floor(fxw), np.floor(fyw); u, v = fxw - bx, fyw - by
    hb = (np.sin(bx * 12.9898 + by * 78.233) * 43758.5453) % 1.0
    nsp = 1 + (hb * 3).astype(int); vert = ((hb * 7.3) % 1.0) < 0.5
    t = np.where(vert, u, v) * nsp; strip = np.floor(t)
    jit = (np.sin(bx * 39.3 + by * 11.7 + strip * 5.1) * 24634.6345) % 1.0
    fpal = np.array([C('#8fcc68'), C('#a6c95e'), C('#77b450'), C('#bcc06a'), C('#69a44c'), C('#98c45e'), C('#86b862')], np.float32)
    fcol = fpal[np.minimum((jit * len(fpal)).astype(int), len(fpal) - 1)]
    ew = 0.06
    edge = (np.minimum(u, 1 - u) < ew) | (np.minimum(v, 1 - v) < ew) | (np.minimum(t - strip, 1 - (t - strip)) < ew * nsp)
    fcol = np.where(edge[..., None], fcol * 0.85 + C('#d8cf9a') * 0.15, fcol)
    plain = (np.clip(1 - h / 0.5, 0, 1) * np.clip((din - 1.0) / 3, 0, 1))[..., None]
    col = col * (1 - plain * 0.75) + fcol * plain * 0.75
    # forest on hills: darker green with tree-clump speckle
    trees = fbm(W, H, 1.2 / km, 3, 51)
    forest = (np.clip((h - 0.35) / 0.5, 0, 1) * np.clip(1 - (h - 2.4) / 0.6, 0, 1))[..., None]
    col = col * (1 - forest * 0.25) + (C('#2f7d36') * (0.75 + 0.5 * trees[..., None])) * forest * 0.25
    col *= (0.9 + 0.2 * fbm(W, H, 25 / km, 4, 21))[..., None]
    gy, gx = np.gradient(h / km)
    slope = np.clip(np.hypot(gx, gy) * 6, 0, 1)[..., None]
    col = col * (1 - slope * 0.30) + C('#2f7a3a') * slope * 0.18
    # beaches
    beach = (np.clip(1 - din / 0.9, 0, 1) * land)[..., None]
    col = col * (1 - beach * 0.85) + C('#ecdcab') * beach * 0.85
    # urban areas and rivers
    urb = raster(b, W, H, feats_polys(URB, lambda x0, y0, x1, y1, cx, cy: x1 >= b[0] and x0 <= b[2] and y1 >= b[1] and y0 <= b[3]))[..., None]
    blocks = ((np.sin(np.floor((fy + wy * 0.3) / 2.5) * 91.7 + np.floor((fx + wx * 0.3) / 2.5) * 17.3) * 43758.5453) % 1.0)[..., None] * 0.6
    city = C('#d2c9b6') * (0.82 + 0.3 * blocks) * (0.95 + 0.1 * fbm(W, H, 2 / km, 3, 31))[..., None]
    col = col * (1 - urb * 0.8) + city * urb * 0.8
    riv = lines_raster(b, W, H, [f for f in RIV], width=max(1, int(round(0.5 / km))))[..., None] * land[..., None]
    col = col * (1 - riv * 0.9) + C('#3fa6d9') * riv * 0.9
    lum = (col * np.array([0.299, 0.587, 0.114], np.float32)).sum(-1, keepdims=True)
    col = col * 0.88 + lum * 0.12
    Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name + '_col.png'))
    # mesh heights at mesh_step
    hm = hgt[::mesh_step, ::mesh_step].astype(np.float32)
    hm.tofile(os.path.join(OUT, name + '_h.bin'))
    meta = dict(bbox=b, nx=int(hm.shape[1]), ny=int(hm.shape[0]), deg=deg * mesh_step, colW=W, colH=H)
    if sea_tex:
        # shallow water colours from the distance to any coast (incl. Java)
        allpolys = feats_polys(LAND, lambda x0, y0, x1, y1, cx, cy: x1 >= b[0] and x0 <= b[2] and y1 >= b[1] and y0 <= b[3])
        ma = raster(b, W, H, allpolys) > 0.5
        do = ndi.distance_transform_edt(~ma) * km
        deep, mid, shal, surf = C('#1c5fa8'), C('#2a8bd0'), C('#38c2d6'), C('#8fe5dc')
        t1 = np.clip(do / 45, 0, 1)[..., None]; t2 = np.clip(do / 9, 0, 1)[..., None]; t3 = np.clip(do / 2.2, 0, 1)[..., None]
        sc = deep * t1 + mid * (1 - t1); sc = sc * t2 + shal * (1 - t2); sc = sc * t3 + surf * (1 - t3)
        sc *= (0.94 + 0.12 * fbm(W, H, 40 / km, 4, 41))[..., None]
        Image.fromarray((np.clip(sc, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name + '_sea.png'))
    print(name, 'grid', hm.shape, 'col', (W, H), 'h range km', float(hm.min()), float(hm.max()))
    return meta

JAVA = (105.0, -8.95, 114.85, -5.75)
INDO = (94.5, -11.2, 141.5, 6.9)
def is_java(cx, cy, x0, y0, x1, y1): return 105.05 < cx < 114.7 and -8.9 < cy < -5.8 and x1 - x0 < 10.5
meta = {
    'java': build('java', JAVA, 0.003, is_java, 3, 'hi'),
    'indo': build('indo', INDO, 0.012, lambda cx, cy, x0, y0, x1, y1: not is_java(cx, cy, x0, y0, x1, y1), 4, 'lo', sea_tex=True),
}
json.dump(meta, open(os.path.join(OUT, 'terrain.json'), 'w'))
print('ok', OUT)
