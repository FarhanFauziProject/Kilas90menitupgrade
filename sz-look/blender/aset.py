# sz-look hybrid assets, step 1: fetch licensed external models and render an evaluation sheet.
# Run by run.py when job.json has "mode": "aset" (system Python). Nothing here goes into a final shot yet.
# - Sketchfab models are downloaded with the token that stays on this laptop (never printed, never committed),
#   and only when the model's licence allows commercial use without share-alike/no-derivatives.
# - Poly Haven models come from the local library (Documents\PolyHaven, CC0).
# Downloads are cached in sz-look/assets/cache (git-ignored).
import os, sys, json, zipfile, urllib.request, subprocess, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'assets', 'cache'); OUT = os.path.join(ROOT, 'out', 'bl')
PH = os.path.join(os.path.expanduser('~'), 'Documents', 'PolyHaven', 'model')
TOKEN_FILE = os.path.join(os.path.expanduser('~'), 'Documents', 'FortuneFolly', 'sketchfab_token.txt')
CAND = json.load(open(os.path.join(ROOT, 'assets', 'kandidat.json'), encoding='utf-8'))
JOBP = json.load(open(os.path.join(ROOT, 'blender', 'job.json')))


def ok_licence(label):
    l = (label or '').lower()
    if 'cc0' in l or 'public domain' in l: return True
    return 'attribution' in l and not any(b in l for b in ('noncommercial', 'non-commercial', 'sharealike', 'share-alike', 'noderiv', 'no-deriv'))


SCHEME = ['Token']
def api(url, token=None):
    rq = urllib.request.Request(url, headers={'User-Agent': 'sz-look/1.0', **({'Authorization': SCHEME[0] + ' ' + token} if token else {})})
    with urllib.request.urlopen(rq, timeout=60) as r: return json.load(r)


def read_token(log):
    # the file may hold just the token, or a line like TOKEN=xxxx / "xxxx"; never print it
    if not os.path.exists(TOKEN_FILE): return ''
    raw = open(TOKEN_FILE, encoding='utf-8-sig', errors='ignore').read().strip()
    cand = [w.strip('"\' ,;') for ln in raw.splitlines() for w in ln.replace('=', ' ').replace(':', ' ').split()]
    cand = [w for w in cand if len(w) >= 20 and w.isalnum()]
    tok = max(cand, key=len) if cand else raw
    for sch in ('Token', 'Bearer'):
        SCHEME[0] = sch
        try: me = api('https://api.sketchfab.com/v3/me', tok); log('sketchfab login ok, skema', sch, '| panjang token', len(tok)); return tok
        except Exception as e: log('sketchfab login gagal dengan skema', sch, '->', type(e).__name__, str(e)[:60], '| panjang token', len(tok), '| baris file', len(raw.splitlines()))
    return ''


def fetch_sketchfab(log):
    token = read_token(log)
    log('sketchfab token:', 'valid' if token else 'TIDAK VALID / TIDAK ADA (lewati unduhan)')
    got = []
    for c in CAND['sketchfab']:
        uid = c['uid']; d = os.path.join(CACHE, 'sf_' + uid[:8]); meta_fn = os.path.join(d, 'meta.json')
        try:
            m = api('https://api.sketchfab.com/v3/models/' + uid)
            lic = (m.get('license') or {}).get('label') or ''
            meta = {'id': 'sf_' + uid[:8], 'uid': uid, 'name': m.get('name'), 'author': (m.get('user') or {}).get('displayName') or (m.get('user') or {}).get('username'),
                    'source': m.get('viewerUrl') or ('https://sketchfab.com/3d-models/' + uid), 'license': lic, 'faces': m.get('faceCount'), 'role': c.get('role'), 'downloadable': m.get('isDownloadable')}
            if not ok_licence(lic): log('LEWATI (lisensi):', meta['name'], '|', lic); meta['status'] = 'ditolak: lisensi'; got.append(meta); continue
            if not m.get('isDownloadable'): log('LEWATI (tidak bisa diunduh):', meta['name']); meta['status'] = 'ditolak: tidak downloadable'; got.append(meta); continue
            model = next((os.path.join(dp, f) for dp, _, fs in os.walk(d) for f in fs if f.lower().endswith(('.glb', '.gltf'))), None) if os.path.isdir(d) else None
            if not model:
                if not token: meta['status'] = 'belum diunduh: token tidak ada'; got.append(meta); continue
                dl = api('https://api.sketchfab.com/v3/models/' + uid + '/download', token)
                src = dl.get('glb') or dl.get('gltf')
                if not src: meta['status'] = 'tidak ada format gltf/glb'; got.append(meta); continue
                if src.get('size', 0) > 450e6: meta['status'] = f"terlalu besar ({src['size'] / 1e6:.0f} MB)"; got.append(meta); continue
                os.makedirs(d, exist_ok=True); isglb = src is dl.get('glb'); fn = os.path.join(d, 'model.glb' if isglb else 'model.zip')
                t0 = time.time(); urllib.request.urlretrieve(src['url'], fn)
                if not isglb:
                    with zipfile.ZipFile(fn) as z: z.extractall(d)
                    os.remove(fn)
                log(f"unduh {meta['name']} {src.get('size', 0) / 1e6:.0f} MB ({time.time() - t0:.0f}s)")
                model = next((os.path.join(dp, f) for dp, _, fs in os.walk(d) for f in fs if f.lower().endswith(('.glb', '.gltf'))), None)
            meta['file'] = model; meta['status'] = 'ok' if model else 'gagal: tidak ada file model'
            json.dump(meta, open(meta_fn, 'w', encoding='utf-8'), indent=1)
        except Exception as e:
            meta = {'id': 'sf_' + uid[:8], 'uid': uid, 'role': c.get('role'), 'status': 'gagal: ' + type(e).__name__ + ' ' + str(e)[:120]}
            log('GAGAL', uid[:8], meta['status'])
        got.append(meta)
    return got


def local_polyhaven():
    res = []
    for c in CAND['polyhaven']:
        d = os.path.join(PH, c['id']); f = next((os.path.join(d, x) for x in (os.listdir(d) if os.path.isdir(d) else []) if x.lower().endswith('.gltf')), None)
        res.append({'id': 'ph_' + c['id'], 'name': c['id'], 'author': 'Poly Haven', 'source': 'https://polyhaven.com/a/' + c['id'], 'license': 'CC0', 'role': c.get('role'), 'file': f, 'status': 'ok' if f else 'tidak ada di pustaka lokal'})
    return res


def run(log, find_blender):
    os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.join(OUT, 'aset'), exist_ok=True)
    items = fetch_sketchfab(log) + local_polyhaven()
    todo = [i for i in items if i.get('status') == 'ok']
    probe = JOBP.get('probe')
    if probe:   # orientation probe: views from -Y (label mY), +X (pX), +Y (pY), -X (mX), slightly above
        sel = [i for i in todo if i['id'] in probe]; todo = []; items = []
        for i in sel:
            for lab, v in (('mY', (0, -1, 0.25)), ('pX', (1, 0, 0.25)), ('pY', (0, 1, 0.25)), ('mX', (-1, 0, 0.25))):
                j = dict(i); j['view'] = v; j['tile'] = i['id'] + '_' + lab; todo.append(j); k = dict(j); k['id'] = j['tile']; k['role'] = 'lihat dari ' + lab; items.append(k)
    json.dump(todo, open(os.path.join(OUT, 'aset', 'todo.json'), 'w', encoding='utf-8'))
    cmd = find_blender() + [os.path.join(ROOT, 'blender', 'aset_sheet.py'), '--', os.path.join(OUT, 'aset')]
    pr = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace'); stats = {}
    for line in pr.stdout:
        line = line.rstrip()
        if line.startswith('ASET '): s = json.loads(line[5:]); stats[s['id']] = s
        elif line and not line.startswith('Fra:') and ('Error' in line or 'rror:' in line or line.startswith('SHEET')): log('  ' + line[:240])
    pr.wait()
    from PIL import Image, ImageDraw, ImageFont
    tw, cols = 420, (4 if JOBP.get('probe') else 5); tiles = []
    try: font = ImageFont.truetype(os.path.join(ROOT, 'web', 'fonts', 'manrope-800.ttf'), 15)
    except Exception: font = ImageFont.load_default()
    for it in items:
        st = stats.get(it['id'], {}); it.update({k: st[k] for k in ('tris', 'dims', 'lo', 'tex', 'mats') if k in st})
        im = Image.new('RGB', (tw, tw + 64), '#15151a'); fn = os.path.join(OUT, 'aset', it['id'] + '.png')
        if os.path.exists(fn): im.paste(Image.open(fn).convert('RGB').resize((tw, tw)), (0, 0))
        dr = ImageDraw.Draw(im)
        dr.text((6, tw + 2), f"{it['id']}  [{it.get('role', '')}]", fill='#ffd84a', font=font)
        dr.text((6, tw + 22), (str(it.get('name')) + ' / ' + str(it.get('author')))[:52], fill='#ddd', font=font)
        dr.text((6, tw + 42), (f"{it.get('license', '')} | {st.get('tris', '?')} tri | tex {st.get('tex', '?')}" if it.get('status') == 'ok' else str(it.get('status')))[:56], fill='#9fd' if it.get('status') == 'ok' else '#f88', font=font)
        tiles.append(im)
    rows = (len(tiles) + cols - 1) // cols; sheet = Image.new('RGB', (cols * tw, rows * (tw + 64)), '#111')
    for k, im in enumerate(tiles): sheet.paste(im, ((k % cols) * tw, (k // cols) * (tw + 64)))
    sheet.save(os.path.join(OUT, 'storyboard.jpg'), quality=88)
    for it in items:
        it.pop('file', None); log('PUSTAKA ' + json.dumps(it, ensure_ascii=False))
    log('selesai lembar aset', len(items), 'kandidat,', len(stats), 'dirender')
