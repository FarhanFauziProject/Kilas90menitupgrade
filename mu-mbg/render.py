"""Renderer for the Segment-Zero-style test (Kilas90Menit), 1080x1920.

  python render.py stills 1.5 12 30          -> out/still_001.50.jpg ...
  python render.py sheet                     -> out/storyboard.jpg (one still per cut, labelled)
  python render.py contact                   -> out/contact.jpg (one still per second)
  python render.py video [--fps 60]          -> out/video.mp4 (one file per shot, joined; + audio/vo.mp3 and audio/sfx.wav if present)
  add --gpu on the laptop (Chrome window with the NVIDIA GPU); without it Chrome runs headless on the CPU (SwiftShader).
"""
import sys, os, io, base64, json, time, shutil, functools, threading, subprocess, http.server

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB, OUT = os.path.join(ROOT, 'web'), os.path.join(ROOT, 'out')
os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[1:]
# the Blender test job (blender/job.json) can also pick the shot list and the sound for the web renders, so the laptop agent's jobs follow it
_JOB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender', 'job.json')
JOBW = json.load(open(_JOB)) if os.path.exists(_JOB) else {}
if JOBW.get('shots') and not os.environ.get('SHOTS'): os.environ['SHOTS'] = JOBW['shots']
GPU = '--gpu' in ARGS
if GPU and not os.environ.get('SS'): os.environ['SS'] = '3'   # quality: 3x supersampling on the laptop GPU (cloud CPU stays at 2)
FPS = int(ARGS[ARGS.index('--fps') + 1]) if '--fps' in ARGS else 30
if JOBW.get('fps'): FPS = int(JOBW['fps'])   # the job can pin the frame rate (the final MU-MBG export stays at 30 fps)
ARGS = [a for i, a in enumerate(ARGS) if a not in ('--gpu', '--fps') and not (i > 0 and ARGS[i - 1] == '--fps')]
MODE = ARGS[0] if ARGS else 'sheet'
ONLY = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
ARGS = [a for a in ARGS if a != '--only' and not (ONLY and a == ','.join(sorted(ONLY))) and not (ONLY and set(a.split(',')) == ONLY)]

ASET = os.path.normpath(os.path.join(ROOT, '..', 'aset3d'))   # the shared asset library, served at /aset3d/


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?', 1)[0].split('#', 1)[0]
        if p.startswith('/aset3d/'): return os.path.join(ASET, *[x for x in p[len('/aset3d/'):].split('/') if x not in ('', '.', '..')])
        return super().translate_path(path)


handler = functools.partial(Handler, directory=WEB)
handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?fps={FPS}' + (f"&layer={os.environ['LAYER']}" if os.environ.get('LAYER') else '') + (f"&ss={os.environ['SS']}" if os.environ.get('SS') else '') + (f"&cam={os.environ['CAM']}" if os.environ.get('CAM') else '') + ('&model=1' if os.environ.get('MODEL') else '') + ('&sprites=1' if os.environ.get('SPRITES') else '') + (f"&boneka={os.environ['BONEKA']}" if os.environ.get('BONEKA') else '') + (f"&shots={os.environ['SHOTS']}" if os.environ.get('SHOTS') else '') + ('&nosub=1' if os.environ.get('NOSUB') else '')
GRAB = "(t)=>{const id=window.renderAt(t);return [id, document.getElementById('c').toDataURL('image/jpeg',0.97)]}"


def ffmpeg():
    return shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()


def open_page(p):
    if GPU:
        args = ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization', '--use-angle=d3d11', '--force_high_performance_gpu',
                '--window-position=-2400,0', '--window-size=1100,1960']
        try:
            b = p.chromium.launch(channel='chrome', headless=False, args=args)
        except Exception:
            b = p.chromium.launch(headless=False, args=args)
    else:
        exe = shutil.which('google-chrome') or shutil.which('chromium')
        b = p.chromium.launch(headless=True, executable_path=exe, args=['--ignore-gpu-blocklist'])
    page = b.new_page(viewport={'width': 1080, 'height': 1920})
    page.on('console', lambda m: print('console:', m.text, flush=True) if ('ERR' in m.text or 'rror' in m.text or m.text.startswith('T:')) else None)
    page.on('pageerror', lambda e: print('PAGE ERROR:', e))
    page.goto(URL)
    page.wait_for_function('window.ready || window.err', timeout=600000)
    if page.evaluate('window.err'):
        print('Error:', page.evaluate('window.err')); sys.exit(1)
    return b, page


def grab(page, t):
    sid, data = page.evaluate(GRAB, t)
    return sid, base64.b64decode(data.split(',')[1])


def main():
    from playwright.sync_api import sync_playwright
    from PIL import Image, ImageDraw, ImageFont
    with sync_playwright() as p:
        b, page = open_page(p)
        shots = page.evaluate('window.SHOTS_INFO'); total = page.evaluate('window.TOTAL_SEC'); json.dump(shots, open(os.path.join(OUT, 'shots.json'), 'w'))
        if MODE == 'stills':
            for a in ARGS[1:]:
                t = float(a); sid, jpg = grab(page, t); fn = os.path.join(OUT, f'still_{t:06.2f}.jpg'); open(fn, 'wb').write(jpg); print('still', t, sid, fn, flush=True)
        elif MODE in ('sheet', 'contact'):
            if MODE == 'sheet':
                jobs = []
                us = [float(x) for x in os.environ.get('SHEET_U', '0.12,0.5,0.88').split(',')]
                for s in shots:
                    for u in us: jobs.append((s['t0'] + (s['t1'] - s['t0']) * u, s['id']))
            else:
                jobs = [(t + 0.5, None) for t in range(int(total))]
            tw, th = 300, 533; cols = int(os.environ.get('COLS', 12 if MODE == 'sheet' else 10))
            tiles = []
            try:
                font = ImageFont.truetype(os.path.join(WEB, 'fonts', 'manrope-800.ttf'), 19)
            except Exception:
                font = ImageFont.load_default()
            for k, (t, sid0) in enumerate(jobs):
                t0 = time.time(); sid, jpg = grab(page, t)
                im = Image.open(io.BytesIO(jpg)).convert('RGB').resize((tw, th), Image.LANCZOS)
                d = ImageDraw.Draw(im); d.rectangle([0, 0, tw, 30], fill='#000'); d.text((6, 4), f'{k + 1}. {sid}  {t:.1f}s', fill='#ffd84a', font=font)
                tiles.append(im); print(f'{MODE} {k + 1}/{len(jobs)} {sid} t={t:.2f} ({time.time() - t0:.1f}s)', flush=True)
            rows = (len(tiles) + cols - 1) // cols
            sheet = Image.new('RGB', (cols * tw, rows * th), '#111')
            for k, im in enumerate(tiles): sheet.paste(im, ((k % cols) * tw, (k // cols) * th))
            fn = os.path.join(OUT, os.environ.get('SHEET_NAME', 'storyboard.jpg' if MODE == 'sheet' else 'contact.jpg')); sheet.save(fn, quality=88); print('done', fn)
        elif MODE == 'video':
            parts = []
            for s in shots:
                n0, n1 = round(s['t0'] * FPS), round(s['t1'] * FPS)
                part = os.path.join(OUT, f"part_{s['id']}.mp4"); tmp = part + '.tmp.mp4'
                if ONLY is not None and s['id'] not in ONLY and os.path.exists(part):
                    parts.append(part); continue
                ff = subprocess.Popen([ffmpeg(), '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-',
                                       '-c:v', 'libx264', '-crf', '13' if GPU else '16', '-preset', 'slow' if GPU else 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
                t0 = time.time()
                for f in range(n0, n1):
                    _, jpg = grab(page, f / FPS); ff.stdin.write(jpg)
                ff.stdin.close(); ff.wait()
                if ff.returncode != 0: print('ffmpeg failed on', s['id']); sys.exit(1)
                os.replace(tmp, part); parts.append(part); print(f"{s['id']}: {n1 - n0} frames in {time.time() - t0:.0f}s", flush=True)
            lst = os.path.join(OUT, 'parts.txt'); open(lst, 'w').write(''.join(f"file '{os.path.basename(x)}'\n" for x in parts))
            silent = os.path.join(OUT, 'video_noaudio.mp4')
            subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent])
            mix = os.path.join(ROOT, 'audio', JOBW['audio']) if JOBW.get('audio') else next((os.path.join(ROOT, 'audio', n) for n in ('mix.wav', 'mix.m4a') if os.path.exists(os.path.join(ROOT, 'audio', n))), '')
            final = os.path.join(OUT, 'video.mp4')
            if mix:
                subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-i', silent, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final])
            else:
                shutil.copy(silent, final)
            print('done', final)
        b.close()


if __name__ == '__main__':
    main()
