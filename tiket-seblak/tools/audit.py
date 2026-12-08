# glitch audit: python tools/audit.py -> list of findings grouped by shot (see web/main.js window.audit)
import os, sys, json, functools, threading, http.server, shutil, collections
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT); h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/web/index.html?ss=1')
    pg.wait_for_function('window.ready || window.err', timeout=600000)
    r = pg.evaluate('window.audit(30)'); b.close()
G = collections.OrderedDict()
for x in r: G.setdefault((x['shot'], x['kind'], x['who']), []).append(x['t'])
for (s, k, w), ts in G.items(): print(f'{s:4} {k:32} {w:36} {len(ts):4}x  {ts[0]:.2f}-{ts[-1]:.2f}')
print('TOTAL', len(r), 'temuan dalam', int(max([x['t'] for x in r] or [0]) * 30), 'frame')
