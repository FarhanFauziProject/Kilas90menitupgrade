"""Renderer for gaya-final "Gaji Ronaldo = berapa Aerox?" (Kilas90Menit), 1080x1920. Same engine as sz-tes; the page is served from the
project root so web/ can load the cleaned sprites in assets/*/fixed/.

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
FPS = int(ARGS[ARGS.index('--fps') + 1]) if '--fps' in ARGS else 30
ARGS = [a for i, a in enumerate(ARGS) if a not in ('--gpu', '--fps') and not (i > 0 and ARGS[i - 1] == '--fps')]
MODE = ARGS[0] if ARGS else 'sheet'
ONLY = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
ARGS = [a for a in ARGS if a != '--only' and not (ONLY and a == ','.join(sorted(ONLY))) and not (ONLY and set(a.split(',')) == ONLY)]

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/web/index.html?fps={FPS}' + (f"&msaa={os.environ['MSAA']}" if os.environ.get('MSAA') else '') + ('&nolod=1' if os.environ.get('NOLOD') else '') + (f"&look={os.environ['LOOK']}" if os.environ.get('LOOK') else '') + (('&' + os.environ['XQ']) if os.environ.get('XQ') else '') + (f"&cardtex={os.environ['CARDTEX']}" if os.environ.get('CARDTEX') else '') + (f"&layer={os.environ['LAYER']}" if os.environ.get('LAYER') else '') + (f"&ss={os.environ['SS']}" if os.environ.get('SS') else '') + (f"&cam={os.environ['CAM']}" if os.environ.get('CAM') else '') + ('&model=1' if os.environ.get('MODEL') else '') + ('&sprites=1' if os.environ.get('SPRITES') else '') + (f"&boneka={os.environ['BONEKA']}" if os.environ.get('BONEKA') else '') + (f"&shots={os.environ['SHOTS']}" if os.environ.get('SHOTS') else '') + (f"&shotfile={os.environ['SHOTFILE']}" if os.environ.get('SHOTFILE') else '') + ('&bench=1' if os.environ.get('BENCH') else '') + ('&nostyle=1' if os.environ.get('NOSTYLE') else '')
GRAB = "(t)=>{const id=window.renderAt(t);return [id, document.getElementById('c').toDataURL('image/jpeg',0.93)]}"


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
        elif MODE == 'gm':   # golden masters: python render.py gm <outdir> after-A=0 after-B=27.75 ... -> <outdir>/after-A.jpg ... (+ timing log)
            od = ARGS[1]; os.makedirs(od, exist_ok=True); log = []
            for a in ARGS[2:]:
                nm, t = a.split('='); t0 = time.time(); sid, jpg = grab(page, float(t)); open(os.path.join(od, nm + '.jpg'), 'wb').write(jpg)
                log.append(f'{nm} t={float(t):.2f} {sid} {time.time() - t0:.2f}s'); print('gm', log[-1], flush=True)
            # a second pass of the same frames, timed, once everything is warm (the first grab includes shader compiles)
            for a in ARGS[2:]:
                nm, t = a.split('='); t0 = time.time(); grab(page, float(t)); log.append(f'warm {nm} {time.time() - t0:.2f}s')
            info = page.evaluate("(() => { const d = document.createElement('canvas').getContext('webgl2'); const e = d && d.getExtension('WEBGL_debug_renderer_info'); return e ? d.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()")
            open(os.path.join(od, 'render-log.txt'), 'w').write(f'GPU: {info}\n' + '\n'.join(log) + '\n')
        elif MODE == 'bench':   # R9 profiling: python render.py bench <out.json> <t0> <t1> <n>  (needs BENCH=1 so the page measures)
            out, t0, t1, n = ARGS[1], float(ARGS[2]), float(ARGS[3]), int(ARGS[4]); ts = [t0 + (t1 - t0) * i / max(1, n - 1) for i in range(n)]
            for t in ts[:3]: grab(page, t)   # warm-up (shader compiles), not measured
            page.evaluate("(() => { const P = window.__PERF; for (const k in P) P[k] = 0; window.__CANVAS_PX = 0; window.__CANVAS_MS = 0; })()")
            wall_render, wall_grab = [], []
            for t in ts:
                ta = time.time(); page.evaluate('(t) => window.renderAt(t)', t); tb = time.time(); grab(page, t); tc = time.time()
                wall_render.append(tb - ta); wall_grab.append(tc - tb)
            rep = page.evaluate('window.perfReport()')
            info = page.evaluate("(() => { const d = document.createElement('canvas').getContext('webgl2'); const e = d && d.getExtension('WEBGL_debug_renderer_info'); return e ? d.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()")
            import statistics as stt
            res = {'gpu': info, 'range_s': [t0, t1], 'frames': n, 'ss': os.environ.get('SS', '2'), 'shotfile': os.environ.get('SHOTFILE', 'ujang'),
                   'ms_renderAt_wall_mean': 1000 * stt.mean(wall_render), 'ms_renderAt_wall_p95': 1000 * sorted(wall_render)[int(0.95 * n) - 1],
                   'ms_grab_full_mean (renderAt + JPEG encode + transfer)': 1000 * stt.mean(wall_grab), 'fps_grab': 1 / stt.mean(wall_grab), **rep}
            os.makedirs(os.path.dirname(out) or '.', exist_ok=True); json.dump(res, open(out, 'w'), indent=1); print('bench', out, 'fps_grab', round(res['fps_grab'], 2), flush=True)
        elif MODE == 'seq':   # R10: a native 1080x1920 excerpt WITH the final audio: python render.py seq <out.mp4> <t0> <t1> --fps 30
            out, t0s, t1s = ARGS[1], float(ARGS[2]), float(ARGS[3]); tmp = os.path.join(OUT, 'seq_noaudio.mp4'); T0 = time.time()
            ff = subprocess.Popen([ffmpeg(), '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
            n = 0
            for f in range(round(t0s * FPS), round(t1s * FPS)): _, jpg = grab(page, f / FPS); ff.stdin.write(jpg); n += 1
            ff.stdin.close(); ff.wait()
            mix = '' if os.environ.get('NOAUDIO') else os.path.join(ROOT, os.environ['AUDIO']) if os.environ.get('AUDIO') else os.path.join(ROOT, 'audio', JOBW['audio']) if JOBW.get('audio') else next((os.path.join(ROOT, 'audio', nm) for nm in ('mix.wav', 'mix.m4a') if os.path.exists(os.path.join(ROOT, 'audio', nm))), '')
            os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
            if mix: subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-i', tmp, '-ss', str(t0s), '-t', str(t1s - t0s), '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out])
            else: shutil.copy(tmp, out)
            print(f'seq: {n} frames in {time.time() - T0:.0f}s, audio: {mix or "none"}', flush=True); open(out + '.log.txt', 'w').write(f'{n} frames {time.time() - T0:.0f}s audio={mix}\n')
        elif MODE == 'clip':   # a preview of a few cuts only: python render.py clip --only S01,S15,S16 -> out/clip.mp4 (silent)
            ff = subprocess.Popen([ffmpeg(), '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', os.path.join(OUT, 'clip.mp4')], stdin=subprocess.PIPE)
            t0 = time.time(); n = 0
            for s in shots:
                if ONLY and s['id'] not in ONLY: continue
                SLOW = float(os.environ.get('SLOW') or 1)   # R9: slow motion (SLOW=4 -> 4x as many frames over the same cut)
                for f in range(round(s['t0'] * FPS * SLOW), round(s['t1'] * FPS * SLOW)): _, jpg = grab(page, f / (FPS * SLOW)); ff.stdin.write(jpg); n += 1
            ff.stdin.close(); ff.wait(); print(f'clip: {n} frames in {time.time() - t0:.0f}s ({n / max(1e-3, time.time() - t0):.1f} fps)', flush=True)
            open(os.path.join(OUT, 'clip-log.txt'), 'w').write(f'{n} frames in {time.time() - t0:.0f}s\n')
        elif MODE in ('sheet', 'contact'):
            if MODE == 'sheet':
                jobs = []
                us = [float(x) for x in os.environ.get('SHEET_U', '0.5').split(',')]   # storyboard: one still per cut
                jobs.append((0.0, 'COVER'))   # frame 0 = the cover/poster inside the video
                for s in shots:
                    for u in ([s['su']] if 'su' in s and len(us) == 1 else us): jobs.append((s['t0'] + (s['t1'] - s['t0']) * u, s['id']))
            else:
                jobs = [(t + 0.5, None) for t in range(int(total))]
            tw, th = 360, 640; cols = int(os.environ.get('COLS', 8 if MODE == 'sheet' else 10))
            tiles = []
            try:
                font = ImageFont.truetype(os.path.join(WEB, 'fonts', 'manrope-800.ttf'), 19)
            except Exception:
                font = ImageFont.load_default()
            for k, (t, sid0) in enumerate(jobs):
                t0 = time.time(); sid, jpg = grab(page, t)
                im = Image.open(io.BytesIO(jpg)).convert('RGB').resize((tw, th), Image.LANCZOS)
                d = ImageDraw.Draw(im); d.rectangle([0, 0, tw, 30], fill='#000'); d.text((6, 4), (f'{k + 1}. COVER (frame 0)' if sid0 == 'COVER' else f'{k + 1}. {sid}  {t:.1f}s'), fill='#ffd84a', font=font)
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
                                       '-c:v', 'libx264', '-crf', '16', '-preset', 'medium' if GPU else 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
                t0 = time.time()
                for f in range(n0, n1):
                    _, jpg = grab(page, f / FPS); ff.stdin.write(jpg)
                ff.stdin.close(); ff.wait()
                if ff.returncode != 0: print('ffmpeg failed on', s['id']); sys.exit(1)
                os.replace(tmp, part); parts.append(part); print(f"{s['id']}: {n1 - n0} frames in {time.time() - t0:.0f}s", flush=True)
            lst = os.path.join(OUT, 'parts.txt'); open(lst, 'w').write(''.join(f"file '{os.path.basename(x)}'\n" for x in parts))
            silent = os.path.join(OUT, 'video_noaudio.mp4')
            subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent])
            mix = os.path.join(ROOT, os.environ['AUDIO']) if os.environ.get('AUDIO') else os.path.join(ROOT, 'audio', JOBW['audio']) if JOBW.get('audio') else next((os.path.join(ROOT, 'audio', n) for n in ('mix.wav', 'mix.m4a') if os.path.exists(os.path.join(ROOT, 'audio', n))), '')
            final = os.path.join(OUT, 'video.mp4')
            if mix:
                subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-i', silent, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final])
            else:
                shutil.copy(silent, final)
            print('done', final)
        b.close()


if __name__ == '__main__':
    try:
        main()
    except BaseException as e:   # R9: keep the reason when a job fails (bench exited 1 after writing its JSON)
        import traceback; tb = traceback.format_exc()
        if MODE == 'bench' and len(ARGS) > 1:
            try: open(ARGS[1] + '.err.txt', 'w', encoding='utf-8').write(tb)
            except Exception: pass
        print(tb, flush=True); raise
