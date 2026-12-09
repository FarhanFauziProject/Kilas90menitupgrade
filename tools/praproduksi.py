"""Praproduksi Kilas90Menit: dari <folder>/shotlist.json membuat
   03_storyboard.md, lembar_storyboard.jpg, dan animatik.mp4 (540x960, 12 fps, dengan audio).
python tools/praproduksi.py mu-mbg/praproduksi mu-mbg/audio/mix.m4a [--fps 12]
Shot yang field wajibnya kosong ditolak (lihat .claude/skills/visual-storyboard-director)."""
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

WAJIB = ['id', 't0', 't1', 'set', 'vo', 'tujuan', 'fokus', 'aksi', 'reaksi', 'kamera', 'komposisi', 'lanjut', 'transisi', 'sketsa']
W, H = 540, 960
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONTB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
PAPER, INK, BLUE = (246, 241, 230), (40, 36, 34), (40, 90, 200)
TINT = {'UJANG': (214, 48, 40), 'BOS': (214, 190, 140)}


def f(size, bold=False): return ImageFont.truetype(FONTB if bold else FONT, size)


def cek(sl):
    err = []
    for s in sl['shots']:
        for k in WAJIB:
            v = s.get(k)
            if v in (None, '', [], {}) or (isinstance(v, str) and v.strip().lower() in ('informasi', 'info', 'tbd', '-') and k in ('tujuan', 'aksi', 'lanjut')):
                err.append(f"{s.get('id')}: field '{k}' kosong")
        if s['t1'] <= s['t0']: err.append(f"{s['id']}: t1 <= t0")
    ids = [s['id'] for s in sl['shots']]
    for a, b in zip(sl['shots'], sl['shots'][1:]):
        if abs(a['t1'] - b['t0']) > 0.02: err.append(f"{a['id']}->{b['id']}: celah/tumpang {b['t0'] - a['t1']:+.2f} dtk")
    if len(set(ids)) != len(ids): err.append('id ganda')
    return err


def wrap(d, text, font, width):
    out, line = [], ''
    for w in text.split():
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=font) > width and line: out.append(line); line = w
        else: line = t
    return out + ([line] if line else [])


def sketch(s, scale=1.0):
    """the shot's rough drawing on a canvas `scale` times the frame (for camera moves)"""
    cw, ch = int(W * scale), int(H * scale)
    im = Image.new('RGB', (cw, ch), PAPER); d = ImageDraw.Draw(im)
    for i in range(0, ch, 18): d.line([(0, i), (cw, i)], fill=(238, 232, 220))   # paper lines
    ox, oy = (cw - W) / 2, (ch - H) / 2
    P = lambda x, y: (ox + x * W, oy + y * H)
    for kind, x, y, w, h, lab in s['sketsa']:
        x0, y0 = P(x, y); x1, y1 = P(x + w, y + h)
        if kind == 'kotak':
            d.rounded_rectangle([x0, y0, x1, y1], radius=8, outline=INK, width=3, fill=(232, 226, 214))
        elif kind == 'lingkaran':
            d.ellipse([x0, y0, x1, y1], outline=INK, width=3, fill=(228, 222, 210))
        elif kind == 'orang':
            col = next((c for k, c in TINT.items() if k in lab.upper()), (170, 170, 170))
            hw = (x1 - x0); hr = min(hw * 0.28, (y1 - y0) * 0.18); cx = (x0 + x1) / 2
            d.rounded_rectangle([cx - hw * 0.3, y0 + hr * 2, cx + hw * 0.3, y1], radius=int(hr * 0.8), outline=INK, width=3, fill=col)
            d.ellipse([cx - hr, y0, cx + hr, y0 + hr * 2.1], outline=INK, width=3, fill=(251, 247, 240))
            if 'UJANG' in lab.upper(): d.chord([cx - hr, y0 - hr * 0.2, cx + hr, y0 + hr * 1.1], 180, 360, fill=(214, 48, 40), outline=INK, width=2)
        elif kind == 'panah':
            ax, ay = x0, y0; bx, by = P(x + w, y + h)
            d.line([ax, ay, bx, by], fill=BLUE, width=5); a = math.atan2(by - ay, bx - ax)
            for da in (2.6, -2.6): d.line([bx, by, bx + 20 * math.cos(a + da), by + 20 * math.sin(a + da)], fill=BLUE, width=5)
        elif kind == 'teks':
            d.text((x0, y0), lab, font=f(20, True), fill=BLUE); continue
        if lab and kind != 'panah': d.text(((x0 + x1) / 2, (y0 + y1) / 2), lab, font=f(17, True), fill=INK, anchor='mm', stroke_width=3, stroke_fill=PAPER)
        elif lab: d.text((x1 + 4, y1 + 4), lab, font=f(16, True), fill=BLUE)
    return im


def move(kamera, u):
    """camera move from the kamera text: (scale, dx, dy) at shot progress u (0..1)"""
    k = kamera.lower(); e = u * u * (3 - 2 * u)
    if 'whip' in k: e = min(1, u * 4)
    if 'push' in k: return 1.0 + 0.12 * e, 0, 0
    if 'pull' in k or 'mundur' in k: return 1.12 - 0.12 * e, 0, 0
    if 'crane' in k or 'tilt' in k: return 1.15, 0, (0.5 - e) * 0.12
    if 'track' in k or 'whip' in k or 'ikut' in k: return 1.15, (e - 0.5) * 0.12, 0
    if 'shake' in k and u < 0.25: return 1.04, 0.01 * math.sin(u * 90), 0
    return 1.0, 0, 0


def panel(s, u, t, babak, full=True):
    sc, dx, dy = move(s['kamera'], u)
    big = sketch(s, 1.2); cw, ch = big.size
    vw, vh = W * 1.2 / sc, H * 1.2 / sc
    cx, cy = cw / 2 + dx * W, ch / 2 + dy * H
    im = big.crop((int(cx - vw / 2), int(cy - vh / 2), int(cx + vw / 2), int(cy + vh / 2))).resize((W, H))
    d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle([0, 0, W, 54], fill=(28, 26, 30, 235))
    d.text((14, 27), f"{s['id']}  {s['t0']:.2f}–{s['t1']:.2f}  · {s['set']}", font=f(22, True), fill=(255, 220, 80), anchor='lm')
    d.text((W - 12, 27), babak, font=f(14), fill=(210, 210, 210), anchor='rm')
    y = H - 268; d.rectangle([0, y, W, H], fill=(28, 26, 30, 225))
    yy = y + 10
    for lab, txt, col, sz in (('KAMERA', s['kamera'], (140, 190, 255), 15), ('AKSI', s['aksi'], (255, 255, 255), 16), ('VO', s['vo'], (255, 220, 80), 17)):
        for i, ln in enumerate(wrap(d, (lab + ': ' if lab != 'VO' else '') + txt, f(sz, lab == 'VO'), W - 28)[:4 if lab == 'AKSI' else 2]):
            d.text((14, yy), ln, font=f(sz, lab == 'VO'), fill=col); yy += sz + 5
        yy += 4
    d.rectangle([0, H - 8, W * t / 59.25, H], fill=(255, 210, 60, 255))
    return im


def md(sl, folder):
    L = [f"# 03 · Storyboard shot-by-shot: {sl['judul']}", '', f"Dibuat dari `shotlist.json` oleh `tools/praproduksi.py`. {len(sl['shots'])} shot, {sl['durasi']} dtk.", '',
         'Lembar: `lembar_storyboard.jpg`. Animatik: `animatik.mp4` (540×960, dengan VO).', '']
    for b in sl['babak']:
        L += [f"## {b['nama']} ({b['t0']:.2f}–{b['t1']:.2f} dtk) · grade: {b['grade']}", '']
        for s in sl['shots']:
            if not (b['t0'] <= s['t0'] < b['t1']): continue
            c = s['komposisi']
            L += [f"### {s['id']} · {s['t0']:.2f}–{s['t1']:.2f} ({s['t1'] - s['t0']:.2f} dtk) · {s['set']}",
                  f"- **VO:** {s['vo']}", f"- **Tujuan:** {s['tujuan']}", f"- **Fokus visual:** {s['fokus']}", f"- **Aksi:** {s['aksi']}",
                  f"- **Reaksi:** {s['reaksi']}", f"- **Kamera:** {s['kamera']}", f"- **Komposisi:** FG {c['fg']} · MG {c['mg']} · BG {c['bg']}",
                  f"- **Kenapa terus menonton:** {s['lanjut']}", f"- **Transisi:** {s['transisi']}", '']
    open(os.path.join(folder, '03_storyboard.md'), 'w', encoding='utf-8').write('\n'.join(L))


def main():
    folder, audio = sys.argv[1], sys.argv[2]
    fps = int(sys.argv[sys.argv.index('--fps') + 1]) if '--fps' in sys.argv else 12
    sl = json.load(open(os.path.join(folder, 'shotlist.json'), encoding='utf-8'))
    err = cek(sl)
    if err: print('DITOLAK:\n  ' + '\n  '.join(err)); sys.exit(1)
    md(sl, folder)
    bab = lambda t: next((b['nama'] for b in sl['babak'] if b['t0'] <= t < b['t1']), '')
    # contact sheet: 6 columns, panels at their midpoint
    thumbs = [panel(s, 0.5, (s['t0'] + s['t1']) / 2, bab(s['t0'])).resize((270, 480)) for s in sl['shots']]
    cols = 6; rows = math.ceil(len(thumbs) / cols)
    sheet = Image.new('RGB', (cols * 270, rows * 480), (20, 20, 20))
    for i, th in enumerate(thumbs): sheet.paste(th, ((i % cols) * 270, (i // cols) * 480))
    sheet.save(os.path.join(folder, 'lembar_storyboard.jpg'), quality=88)
    # animatic
    out = os.path.join(folder, 'animatik.mp4'); n = int(sl['durasi'] * fps)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
                          '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-c:a', 'aac', '-b:a', '96k', '-shortest', out], stdin=subprocess.PIPE)
    shots = sl['shots']
    for i in range(n):
        t = i / fps; s = next((x for x in shots if x['t0'] <= t < x['t1']), shots[-1])
        p.stdin.write(panel(s, (t - s['t0']) / (s['t1'] - s['t0']), t, bab(s['t0'])).tobytes())
    p.stdin.close(); p.wait()
    print(f"ok: 03_storyboard.md, lembar_storyboard.jpg, animatik.mp4 ({len(shots)} shot, {n} frame)")


if __name__ == '__main__': main()
