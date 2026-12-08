"""Contact sheet of the aset3d library (every GLB/glTF in MANIFEST.json, HDRI-lit) -> out/aset3d_preview.jpg
    python tools/aset3d_preview.py [--hdri newman_cafeteria] [--only a,b,c] [--gpu]"""
import base64, functools, http.server, os, shutil, sys, threading

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
A = sys.argv[1:]
opt = lambda k, d='': A[A.index(k) + 1] if k in A else d
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT); h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/aset3d/preview.html?hdri={opt("--hdri", "newman_cafeteria")}&only={opt("--only")}'
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    if '--gpu' in A: b = p.chromium.launch(channel='chrome', headless=False, args=['--ignore-gpu-blocklist', '--use-angle=d3d11'])
    else: b = p.chromium.launch(headless=True, executable_path=shutil.which('google-chrome') or shutil.which('chromium') or None, args=['--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader'])
    pg = b.new_page(); pg.on('pageerror', lambda e: print('PAGE ERROR:', e)); pg.on('console', lambda m: print('console:', m.text) if 'rror' in m.text else None)
    pg.goto(url); pg.wait_for_function('window.ready', timeout=900000)
    os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True); o = os.path.join(ROOT, 'out', 'aset3d_preview.jpg')
    open(o, 'wb').write(base64.b64decode(pg.evaluate('window.sheet').split(',')[1])); print(o); b.close()
