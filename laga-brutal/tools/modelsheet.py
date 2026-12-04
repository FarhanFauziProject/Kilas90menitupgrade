"""Render the 3D cast as a lineup (front / 3-4 / side) and put it under Farhan's reference sheet: python tools/modelsheet.py -> out/modelsheet.jpg"""
import os, sys, json, subprocess
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env = dict(os.environ, LAYER=os.environ.get('LAYER', 'chars'), SS='2', MODEL='1')
subprocess.run([sys.executable, os.path.join(ROOT, 'render.py'), 'stills'], env=env, capture_output=True)
info = json.load(open(os.path.join(ROOT, 'out', 'shots.json')))
ts = [round(s['t0'] + 0.5, 2) for s in info]
r = subprocess.run([sys.executable, os.path.join(ROOT, 'render.py'), 'stills'] + [str(t) for t in ts], env=env, capture_output=True, text=True)
crop = lambda im: im.crop((170, 120, 910, 1860))       # 740 x 1740 around the character
tiles = {s['id']: crop(Image.open(os.path.join(ROOT, 'out', f'still_{t:06.2f}.jpg'))) for s, t in zip(info, ts)}
ids = list(dict.fromkeys(i.split(':')[0] for i in tiles))
names = ['SANCHEZ', 'CHILE PLAYER', 'MASCHIO', 'FERRINI', 'DAVID', 'KEN ASTON', 'CARABINERO', 'CHILEAN FAN 1962']
tw, th = 192, 451
font = ImageFont.truetype(os.path.join(ROOT, 'web', 'fonts', 'anton.ttf'), 22)
ref = Image.open(os.path.join(ROOT, 'refs', 'char_lineup_v2.png')).convert('RGB'); ref = ref.resize((tw * 8, int(ref.height * tw * 8 / ref.width)))
rows = [('front', 'TAMPAK DEPAN (3D)'), ('3-4', 'TAMPAK 3/4 (3D)'), ('side', 'TAMPAK SAMPING (3D)')]
sheet = Image.new('RGB', (tw * 8, ref.height + len(rows) * (th + 30)), '#dcdcde'); sheet.paste(ref, (0, 0)); d = ImageDraw.Draw(sheet)
for k, (vn, label) in enumerate(rows):
    y0 = ref.height + k * (th + 30); d.rectangle((0, y0, tw * 8, y0 + 28), fill='#2a2a2c'); d.text((10, y0 + 1), label, font=font, fill='#ffd84a')
    for i, cid in enumerate(ids):
        sheet.paste(tiles[cid + ':' + vn].resize((tw, th)), (i * tw, y0 + 30))
# faces row: reference heads vs 3D heads, enlarged
refo = Image.open(os.path.join(ROOT, 'refs', 'char_lineup_v2.png')).convert('RGB'); cxs = [124, 310, 487, 665, 845, 1018, 1205, 1395]
fs = 192; face = Image.new('RGB', (tw * 8, fs * 2 + 30), '#dcdcde'); fd = ImageDraw.Draw(face); fd.rectangle((0, 0, tw * 8, 28), fill='#2a2a2c'); fd.text((10, 1), 'WAJAH: ATAS = LINEUP, BAWAH = 3D', font=font, fill='#ffd84a')
for i, cid in enumerate(ids):
    face.paste(refo.crop((cxs[i] - 92, 240, cxs[i] + 92, 424)).resize((fs, fs)), (i * tw, 30))
    st = Image.open(os.path.join(ROOT, 'out', f"still_{ts[[s['id'] for s in info].index(cid + ':front')]:06.2f}.jpg")); face.paste(st.crop((250, 150, 830, 730)).resize((fs, fs)), (i * tw, 30 + fs))
out = Image.new('RGB', (sheet.width, sheet.height + face.height), '#dcdcde'); out.paste(sheet, (0, 0)); out.paste(face, (0, sheet.height))
out.save(os.path.join(ROOT, 'out', 'modelsheet.jpg'), quality=88); print('ok', out.size)
