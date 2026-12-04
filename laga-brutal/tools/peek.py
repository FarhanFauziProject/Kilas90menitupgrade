"""Render the middle frame (or given u) of chosen shots and tile them: python tools/peek.py S01 S11 ... [--u 0.5] -> out/peek.jpg"""
import sys, os, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]; u = 0.5
if '--u' in args: i = args.index('--u'); u = float(args[i + 1]); args = args[:i] + args[i + 2:]
env0 = dict(os.environ); env0.setdefault('LAYER', 'world'); env0.setdefault('SS', '1')
subprocess.run([sys.executable, os.path.join(ROOT, 'render.py'), 'stills'], env=env0, capture_output=True)
info = json.load(open(os.path.join(ROOT, 'out', 'shots.json')))
ts = []
for a in args:
    for s in info:
        if s['id'].startswith(a): ts.append(round(s['t0'] + (s['t1'] - s['t0']) * u, 3)); break
env = dict(os.environ); env.setdefault('LAYER', 'world'); env.setdefault('SS', '1')
out = subprocess.run([sys.executable, os.path.join(ROOT, 'render.py'), 'stills'] + [str(t) for t in ts], env=env, capture_output=True, text=True)
from PIL import Image
ims = [Image.open(os.path.join(ROOT, 'out', f'still_{t:06.2f}.jpg')).resize((432, 768)) for t in ts]
cols = min(len(ims), 5); rows = (len(ims) + cols - 1) // cols
sh = Image.new('RGB', (cols * 432, rows * 768), '#111')
for k, im in enumerate(ims): sh.paste(im, ((k % cols) * 432, (k // cols) * 768))
sh.save(os.path.join(ROOT, 'out', 'peek.jpg'), quality=86); print('peek', ts, out.stderr[-300:] if out.returncode else '')
