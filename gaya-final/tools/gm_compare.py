"""Before / after contact sheet for the golden masters (no rendering: it only lays out JPGs the laptop rendered).
  python tools/gm_compare.py <qa/gaya-final-gm> <round> [out.jpg]
  -> rows A, B, C; columns BEFORE | AFTER-<round>; same framing, labelled.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

d, rnd = sys.argv[1], sys.argv[2]
out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(d, f'compare-{rnd}.jpg')
here = os.path.dirname(os.path.abspath(__file__))
try:
    font = ImageFont.truetype(os.path.join(here, '..', 'web', 'fonts', 'manrope-800.ttf'), 30)
except Exception:
    font = ImageFont.load_default()
tw, th, pad = 540, 960, 12
names = [('A', 'Cover / frame 0'), ('B', 'S15 dealer wide'), ('C', 'S16 close-up')]
sheet = Image.new('RGB', (2 * tw + 3 * pad, len(names) * (th + 48) + pad), '#111')
dr = ImageDraw.Draw(sheet)
for r, (k, label) in enumerate(names):
    y = pad + r * (th + 48)
    for c, fn in enumerate([f'before-{k}.jpg', f'after-{k}-{rnd}.jpg']):
        p = os.path.join(d, fn)
        x = pad + c * (tw + pad)
        if os.path.exists(p):
            sheet.paste(Image.open(p).convert('RGB').resize((tw, th), Image.LANCZOS), (x, y + 44))
        dr.text((x + 4, y + 6), f'{k} {label} — {"BEFORE" if c == 0 else "AFTER " + rnd}', fill='#ffd84a', font=font)
sheet.save(out, quality=90)
print(out)
