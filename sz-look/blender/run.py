"""Blender path for the Segment-Zero-style test (Kilas90Menit).

  python blender/run.py cek      -> 21 storyboard frames rendered in Blender  -> out/bl/storyboard.jpg
  python blender/run.py full     -> every frame at 30 fps                     -> out/video.mp4 (+ audio/mix.m4a)
  add --cpu to run without the NVIDIA GPU (cloud tests); BL_RES=0.5 / BL_SAMPLES=24 make test renders quicker.

1) the web engine (web/) exports the world as GLB, per frame the camera, the character cards (PNG) and the stopwatch,
   and an overlay PNG per frame with the effects (X, checks, counter, bursts, smoke) and the text (subtitle, end card, logo)
2) Blender (Cycles) renders the frames: real bounce light, soft sun shadows, lens blur and motion blur
3) the overlay goes on top and the sound is added (ffmpeg)
Everything is logged to out/bl/run.log (the laptop agent sends that file back when something fails)."""
import sys, os, io, glob, json, time, shutil, base64, functools, threading, subprocess, http.server

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB, OUT = os.path.join(ROOT, 'web'), os.path.join(ROOT, 'out', 'bl')
MODE = next((a for a in sys.argv[1:] if not a.startswith('--')), 'cek')
CPU = '--cpu' in sys.argv
FPS = 30
os.makedirs(OUT, exist_ok=True)
LOGF = open(os.path.join(OUT, 'run.log'), 'w', encoding='utf-8')
# optional per-job settings committed next to this script: {"shots": "match", "u": [0.5], "env": {"BL_EXPO": "0.5"}}
JOB = json.load(open(os.path.join(ROOT, 'blender', 'job.json'))) if os.path.exists(os.path.join(ROOT, 'blender', 'job.json')) else {}
os.environ.update({k: str(v) for k, v in JOB.get('env', {}).items()})


def log(*a):
    m = ' '.join(str(x) for x in a); print(m, flush=True); LOGF.write(m + '\n'); LOGF.flush()


def ffmpeg():
    return shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()


def find_blender():
    """Blender on the laptop (Windows) or, for cloud tests, a Python that has the bpy module."""
    if os.environ.get('BLENDER'): return [os.environ['BLENDER'], '-b', '--python']
    if os.environ.get('BPY_PYTHON'): return [os.environ['BPY_PYTHON']]
    c = []
    w = shutil.which('blender')
    if w: c.append(w)
    for pat in [r'C:\Program Files\Blender Foundation\Blender*\blender.exe', os.path.expanduser(r'~\AppData\Local\Programs\Blender Foundation\Blender*\blender.exe'),
                r'C:\Program Files (x86)\Steam\steamapps\common\Blender\blender.exe', r'D:\Program Files\Blender Foundation\Blender*\blender.exe',
                r'C:\Program Files\Blender Foundation\*\blender.exe', os.path.expanduser(r'~\Downloads\blender*\blender.exe'), os.path.expanduser(r'~\Desktop\blender*\blender.exe')]:
        c += sorted(glob.glob(pat), reverse=True)
    if c: return [c[0], '-b', '--python']
    if os.path.exists('/tmp/blv/bin/python'): return ['/tmp/blv/bin/python']
    raise SystemExit('Blender tidak ditemukan. Isi variabel BLENDER dengan lokasi blender.exe.')


def frames_for(shots, total):
    if JOB.get('epvideo'):   # episode video: every frame of the VO
        return list(range(round(total * FPS)))
    if JOB.get('motion'):   # Hybrid 4 motion preview: every frame of the clip
        return list(range(round(JOB['motion'].get('dur', 10) * FPS)))
    if MODE == 'cek' and JOB.get('pick'):
        fs = []
        for s in shots:
            if s['id'] not in JOB['pick']: continue
            for u in JOB.get('u', (0.12, 0.5, 0.88)): fs.append(round((s['t0'] + (s['t1'] - s['t0']) * u) * FPS))
        return sorted(set(fs))
    if MODE == 'cek':
        fs = []
        for s in shots:
            for u in JOB.get('u', (0.12, 0.5, 0.88)): fs.append(round((s['t0'] + (s['t1'] - s['t0']) * u) * FPS))
        return sorted(set(fs))
    return list(range(round(total * FPS)))


def export():
    from playwright.sync_api import sync_playwright
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=WEB); handler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?fps={FPS}' + (f"&shots={JOB['shots']}" if JOB.get('shots') else '')
    if JOB.get('motion'): M = JOB['motion']; url += f"&mo={M['framing']}&dur={M.get('dur', 10)}&t0={M.get('t0', 0)}"
    if JOB.get('episode'): url += '&ep=1'
    for d in ('cards', 'watch', 'ov', 'frames'):
        shutil.rmtree(os.path.join(OUT, d), ignore_errors=True); os.makedirs(os.path.join(OUT, d))
    with sync_playwright() as p:
        if CPU:
            b = p.chromium.launch(headless=True, executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=['--ignore-gpu-blocklist'])
        else:
            args = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu', '--window-position=-2400,0', '--window-size=1100,1960']
            try: b = p.chromium.launch(channel='chrome', headless=False, args=args)
            except Exception: b = p.chromium.launch(headless=False, args=args)
        page = b.new_page(viewport={'width': 1080, 'height': 1920})
        page.on('pageerror', lambda e: log('PAGE ERROR:', e))
        page.goto(url); page.wait_for_function('window.ready || window.err', timeout=600000)
        if page.evaluate('window.err'): raise SystemExit('web error: ' + str(page.evaluate('window.err')))
        info = page.evaluate('blInfo()'); json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'))
        t0 = time.time(); glb = page.evaluate('blScene()'); open(os.path.join(OUT, 'scene.glb'), 'wb').write(base64.b64decode(glb))
        log(f'scene.glb {len(glb) * 3 // 4 / 1e6:.1f} MB ({time.time() - t0:.0f}s)')
        fs = frames_for(info['shots'], info['total']); anim = {'fps': FPS, 'mode': MODE, 'n': round(info['total'] * FPS), 'frames': []}
        if MODE == 'cek' and JOB.get('mb'):   # motion blur on single frames: export the neighbours too, render only the chosen frames
            os.environ['BL_ONLY'] = ','.join(str(f + 1) for f in fs); os.environ['BL_MB'] = '1'
            fs = sorted(set(g for f in fs for g in (f - 1, f, f + 1) if 0 <= g < anim['n']))
        blank = os.path.join(OUT, 'blank.png')
        from PIL import Image
        Image.new('RGBA', (2, 2), (0, 0, 0, 0)).save(blank)
        ids = set()
        t0 = time.time()
        for k, f in enumerate(fs):
            d = page.evaluate(f'blFrame({f / FPS})')
            for a in d['actors']:
                ids.add(a['id']); os.makedirs(os.path.join(OUT, 'cards', a['id']), exist_ok=True)
                open(os.path.join(OUT, 'cards', a['id'], f'{f + 1:04d}.png'), 'wb').write(base64.b64decode(a.pop('png').split(',')[1]))
            if d['watch']: open(os.path.join(OUT, 'watch', f'{f + 1:04d}.png'), 'wb').write(base64.b64decode(d['watch'].pop('png').split(',')[1]))
            ovp = page.evaluate(f'blOverlay({f / FPS})'); open(os.path.join(OUT, 'ov', f'{f + 1:04d}.png'), 'wb').write(base64.b64decode(ovp.split(',')[1]))
            d['f'] = f + 1; anim['frames'].append(d)
            if k % 25 == 0: log(f'export {k + 1}/{len(fs)} ({time.time() - t0:.0f}s)')
        # every sequence needs a file on every rendered frame: an empty 2x2 PNG where an actor / the stopwatch is not in shot
        for f in fs:
            for i in ids:
                fn = os.path.join(OUT, 'cards', i, f'{f + 1:04d}.png')
                if not os.path.exists(fn): shutil.copy(blank, fn)
            fn = os.path.join(OUT, 'watch', f'{f + 1:04d}.png')
            if not os.path.exists(fn): shutil.copy(blank, fn)
        anim['actors'] = sorted(ids)
        json.dump(anim, open(os.path.join(OUT, 'anim.json'), 'w'))
        b.close()
    srv.shutdown()
    return info, fs


def blender():
    cmd = find_blender() + [os.path.join(ROOT, 'blender', 'build.py'), '--', OUT, MODE, 'CPU' if CPU else 'GPU']
    log('blender:', ' '.join(cmd)); t0 = time.time()
    pr = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    VR = {'peak': 0, 'base': None, 'total': 0}
    def _vram():   # Hybrid 3: sample the GPU memory while Blender renders (nvidia-smi), for the review package
        while pr.poll() is None:
            try:
                u, t = [int(x) for x in subprocess.check_output(['nvidia-smi', '--query-gpu=memory.used,memory.total', '--format=csv,noheader,nounits'], text=True, timeout=5).splitlines()[0].split(',')]
                VR['base'] = u if VR['base'] is None else VR['base']; VR['peak'] = max(VR['peak'], u); VR['total'] = t
            except Exception: pass
            time.sleep(1.5)
    threading.Thread(target=_vram, daemon=True).start()
    for line in pr.stdout:
        line = line.rstrip()
        if line and not line.startswith('Fra:') or 'Finished' in line: log('  ' + line[:300])
    pr.wait(); log(f'blender selesai ({time.time() - t0:.0f}s), kode {pr.returncode}')
    log(f"VRAM GPU: puncak {VR['peak']} MiB dari {VR['total']} MiB (sebelum render {VR['base']} MiB)")
    if pr.returncode != 0: raise SystemExit('Blender gagal, lihat run.log')


def finish(info, fs):
    from PIL import Image, ImageDraw, ImageFont
    if JOB.get('epvideo'):   # episode video with the VO, + a contact sheet of one frame per second
        mp4 = os.path.join(OUT, 'episode.mp4'); au = os.path.join(ROOT, 'audio', JOB.get('audio', 'vo.mp3'))
        subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(OUT, 'frames', '%04d.png'), '-i', au, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
                               '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-shortest', mp4])
        fl = sorted(glob.glob(os.path.join(OUT, 'frames', '*.png')))[::FPS]; tw, th, cols = 216, 384, 10
        sheet = Image.new('RGB', (cols * tw, ((len(fl) + cols - 1) // cols) * th), '#111')
        for k, fn in enumerate(fl): sheet.paste(Image.open(fn).convert('RGB').resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
        sheet.save(os.path.join(OUT, 'storyboard.jpg'), quality=85); log('selesai', mp4)
        if JOB.get('tag'): kd = os.path.join(ROOT, 'out', 'keep', JOB['tag']); os.makedirs(kd, exist_ok=True); shutil.copy(mp4, kd)
        return
    if JOB.get('motion'):   # Hybrid 4: motion preview -> mp4 + a contact sheet of every 10th frame (the sheet is what the agent sends back)
        mp4 = os.path.join(OUT, 'motion.mp4')
        subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(OUT, 'frames', '%04d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
                               '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', mp4])
        fl = sorted(glob.glob(os.path.join(OUT, 'frames', '*.png')))[::10]; tw, th, cols = 216, 384, 10
        sheet = Image.new('RGB', (cols * tw, ((len(fl) + cols - 1) // cols) * th), '#111')
        for k, fn in enumerate(fl): sheet.paste(Image.open(fn).convert('RGB').resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
        sheet.save(os.path.join(OUT, 'storyboard.jpg'), quality=85); log('selesai', mp4, len(fl), 'tiles')
        return
    if MODE == 'cek':
        tw, th, cols = 300, 533, 7; tiles = []
        try: font = ImageFont.truetype(os.path.join(WEB, 'fonts', 'manrope-800.ttf'), 19)
        except Exception: font = ImageFont.load_default()
        shots = info['shots']
        only = [int(x) - 1 for x in os.environ.get('BL_ONLY', '').split(',') if x]
        for f in (only or fs):
            fr = os.path.join(OUT, 'frames', f'{f + 1:04d}.png')
            if not os.path.exists(fr): log('frame hilang', fr); continue
            im = Image.open(fr).convert('RGBA').resize((1080, 1920))
            im.alpha_composite(Image.open(os.path.join(OUT, 'ov', f'{f + 1:04d}.png')).convert('RGBA'))
            im = im.convert('RGB').resize((tw, th), Image.LANCZOS); t = f / FPS
            sid = next((s['id'] for s in shots if s['t0'] <= t < s['t1']), shots[-1]['id'])
            dr = ImageDraw.Draw(im); dr.rectangle([0, 0, tw, 30], fill='#000'); dr.text((6, 4), f'{len(tiles) + 1}. {sid}  {t:.1f}s  BLENDER', fill='#ffd84a', font=font)
            tiles.append(im)
        rows = (len(tiles) + cols - 1) // cols; sheet = Image.new('RGB', (cols * tw, rows * th), '#111')
        for k, im in enumerate(tiles): sheet.paste(im, ((k % cols) * tw, (k // cols) * th))
        fn = os.path.join(OUT, 'storyboard.jpg'); sheet.save(fn, quality=88); log('selesai', fn)
    else:
        silent = os.path.join(OUT, 'video_noaudio.mp4')
        subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(OUT, 'frames', '%04d.png'), '-framerate', str(FPS), '-i', os.path.join(OUT, 'ov', '%04d.png'),
                               '-filter_complex', '[0:v]scale=1080:1920:flags=lanczos[b];[b][1:v]overlay=format=auto,format=yuv420p', '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-r', str(FPS), silent])
        mix = os.path.join(ROOT, 'audio', JOB['audio']) if JOB.get('audio') else next((os.path.join(ROOT, 'audio', n) for n in ('mix.wav', 'mix.m4a') if os.path.exists(os.path.join(ROOT, 'audio', n))), '')
        final = os.path.join(ROOT, 'out', 'video.mp4')
        if mix: subprocess.check_call([ffmpeg(), '-v', 'error', '-y', '-i', silent, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final])
        else: shutil.copy(silent, final)
        log('selesai', final)


if __name__ == '__main__':
    try:
        if JOB.get('mode') == 'aset':   # sz-look hybrid assets: fetch + evaluation sheet instead of a shot render
            sys.path.insert(0, os.path.join(ROOT, 'blender')); import aset; os.makedirs(OUT, exist_ok=True); aset.run(log, find_blender); LOGF.flush(); os._exit(0)
        t0 = time.time(); info, fs = export(); log(f'ekspor {len(fs)} frame ({time.time() - t0:.0f}s)')
        if '--export-only' not in sys.argv: blender(); finish(info, fs)
        if JOB.get('tag') and '--export-only' not in sys.argv:   # Hybrid 4: keep every job's frames, clip and log apart (the next job wipes out/bl)
            kd = os.path.join(ROOT, 'out', 'keep', JOB['tag']); shutil.rmtree(kd, ignore_errors=True); shutil.copytree(os.path.join(OUT, 'frames'), os.path.join(kd, 'frames'))
            for fn in ('motion.mp4', 'storyboard.jpg', 'run.log'):
                if os.path.exists(os.path.join(OUT, fn)): shutil.copy(os.path.join(OUT, fn), kd)
            log('disimpan di', kd)
    except SystemExit as e:
        log('GAGAL:', e); sys.exit(1)
    except Exception as e:
        import traceback; log('GAGAL:', traceback.format_exc()); sys.exit(1)
