"""Kilas90Menit asset library: download Sketchfab models into aset3d/ (the permanent library shared by every episode).
Runs on Farhan's LAPTOP (the Sketchfab token lives only there, never pushed):
    python tools/sketchfab_get.py aset3d/sketchfab_daftar.json
List entries: {"nama": "...", "uid": "...", "untuk": "...", "teks": 2048}.
  - CC0 / CC Attribution          -> aset3d/sf/<nama>/<nama>.glb     (pushed: licence allows redistribution, credit in MANIFEST)
  - Sketchfab Standard / Free Std  -> aset3d/lokal/<nama>/<nama>.glb  (laptop only, gitignored: licence allows use in videos, not redistribution)
  - anything else (NC, ND, SA, Editorial) is refused.
Each download is packed to one GLB with WebP textures (gltf-transform through npx, max 'teks' px); if that fails the raw glTF is kept.
Writes aset3d/MANIFEST.json + MANIFEST.md, out/sf_files.txt (files for the agent to commit) and out/sf_log.txt.
Without a token (cloud): python tools/sketchfab_get.py <list> --objaverse  takes the same models from the Objaverse archive of Sketchfab
(allenai/objaverse on HuggingFace, 2023 snapshot); licence is still checked live on Sketchfab, only CC0 / CC-BY are taken."""
import io, json, os, shutil, subprocess, sys, time, urllib.request, zipfile

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LIB = os.path.join(ROOT, 'aset3d'); OUTD = os.path.join(ROOT, 'out'); API = 'https://api.sketchfab.com/v3/models/'
OPEN = ('CC0 Public Domain', 'CC Attribution'); STD = ('Standard', 'Free Standard')
MAX_BYTES = 450 * 1024 * 1024
AUTH = {'skema': 'Token'}


def token():
    home = os.path.expanduser('~')
    for p in [os.path.join(home, 'Documents', 'FortuneFolly', 'sketchfab_token.txt'), os.path.join(home, 'OneDrive', 'Documents', 'FortuneFolly', 'sketchfab_token.txt')]:
        if os.path.exists(p):
            t = open(p, encoding='utf-8-sig').read().strip().strip('"\'')
            for pre in ('Token ', 'Bearer ', 'token=', 'SKETCHFAB_TOKEN=', 'api_token='):
                if t.lower().startswith(pre.lower()): t = t[len(pre):].strip()
            return t.splitlines()[0].strip() if t else t
    sys.exit('Token Sketchfab tidak ditemukan (Documents\\FortuneFolly\\sketchfab_token.txt).')


def get(url, tok=None, raw=False):
    h = {'User-Agent': 'kilas90menit-asset-fetch/1.0'}
    if tok: h['Authorization'] = AUTH['skema'] + ' ' + tok
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=600) as r:
        return r.read() if raw else json.loads(r.read())


def login(tok):
    for sk in ('Token', 'Bearer'):
        try:
            AUTH['skema'] = sk; me = get('https://api.sketchfab.com/v3/me', tok); print('login Sketchfab ok:', me.get('username'), sk); return True
        except Exception as e: print('login', sk, '->', e)
    return False


def pack(src_dir, glb, size):
    """scene.gltf -> one GLB, WebP textures capped at `size` px. Returns '' on success, else the error text."""
    src = os.path.join(src_dir, 'scene.gltf')
    cmd = f'npx --yes @gltf-transform/cli@4 optimize "{src}" "{glb}" --compress false --texture-compress webp --texture-size {size} --simplify false'
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=1800)
        if r.returncode == 0 and os.path.exists(glb) and os.path.getsize(glb) > 1000: return ''
        return (r.stderr or r.stdout or 'gagal')[-600:]
    except Exception as e: return str(e)


def write_md(man):
    L = ['# aset3d: pustaka aset 3D Kilas90Menit\n', 'Satu baris per aset: sumber, pembuat, lisensi, lokasi, kegunaan. CC-BY wajib dicantumkan di deskripsi video yang memakainya.',
         '`lokal/` = lisensi Sketchfab Standard / Fab: hanya di laptop (tidak di-push, repo publik), boleh dipakai di video.\n',
         '| nama | judul | pembuat | lisensi | path | dipakai untuk | sumber |', '|---|---|---|---|---|---|---|']
    for k in sorted(man):
        m = man[k]; L.append(f"| {k} | {m.get('judul', '')} | {m.get('pembuat', '')} | {m.get('lisensi', '')} | {m.get('path', '')} | {m.get('untuk', '')} | {m.get('url', '')} |")
    open(os.path.join(LIB, 'MANIFEST.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')


OBJV = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'


def objv_paths():
    import gzip
    p = os.path.join(os.path.expanduser('~'), '.objv', 'object-paths.json.gz')
    if not os.path.exists(p): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(OBJV + 'object-paths.json.gz', raw=True))
    return json.load(gzip.open(p))


def main_objv(listfile):
    paths = objv_paths(); items = json.load(open(listfile, encoding='utf-8')); log = []
    mp = os.path.join(LIB, 'MANIFEST.json'); man = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    for it in items:
        nama, uid, size = it['nama'], it['uid'], int(it.get('teks', 2048))
        try:
            if uid not in paths: raise RuntimeError('tidak ada di arsip Objaverse (perlu token Sketchfab di laptop)')
            m = get(API + uid); lic = (m.get('license') or {}).get('label', '')
            if lic not in OPEN: raise RuntimeError('lisensi ' + repr(lic) + ' (arsip hanya untuk CC0/CC-BY)')
            d = os.path.join(LIB, 'sf', nama); glb = os.path.join(d, nama + '.glb'); os.makedirs(d, exist_ok=True)
            if not os.path.exists(glb):
                raw = os.path.join(d, '_raw.glb'); open(raw, 'wb').write(get(OBJV + paths[uid], raw=True))
                cmd = f'npx --yes @gltf-transform/cli@4 optimize "{raw}" "{glb}" --compress false --texture-compress webp --texture-size {size} --simplify false'
                r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=1800)
                if r.returncode != 0 or not os.path.exists(glb): shutil.move(raw, glb); log.append(f'{nama}: optimasi gagal, GLB asli dipakai ({(r.stderr or "")[-160:]})')
                else: os.remove(raw)
            mb = os.path.getsize(glb) / 1e6
            man[nama] = {'judul': m['name'], 'pembuat': f"{m['user']['displayName']} ({m['user']['username']})", 'lisensi': lic, 'url': m['viewerUrl'],
                         'path': os.path.relpath(glb, ROOT).replace(os.sep, '/'), 'untuk': it.get('untuk', ''), 'face': m.get('faceCount'), 'mb': round(mb, 1), 'sumber': 'Sketchfab (via arsip Objaverse)'}
            log.append(f'ok {nama}: {lic} {mb:.1f} MB')
        except Exception as e: log.append(f'GAGAL {nama}: {e}')
        print(log[-1], flush=True)
    json.dump(man, open(mp, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); write_md(man)


def main(listfile):
    os.makedirs(OUTD, exist_ok=True); tok = token(); items = json.load(open(listfile, encoding='utf-8'))
    log, files = [], []
    if not login(tok):
        open(os.path.join(OUTD, 'sf_log.txt'), 'w', encoding='utf-8').write('gagal: token Sketchfab ditolak. Buat token baru di sketchfab.com/settings/password, simpan di Documents\\FortuneFolly\\sketchfab_token.txt\n')
        open(os.path.join(OUTD, 'sf_files.txt'), 'w').write(''); return 1
    mp = os.path.join(LIB, 'MANIFEST.json'); man = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    for it in items:
        nama, uid, size = it['nama'], it['uid'], int(it.get('teks', 2048)); t0 = time.time()
        try:
            m = get(API + uid); lic = (m.get('license') or {}).get('label', '')
            if lic in OPEN: sub = 'sf'
            elif lic in STD: sub = 'lokal'
            else: raise RuntimeError('lisensi ditolak: ' + repr(lic))
            d = os.path.join(LIB, sub, nama); glb = os.path.join(d, nama + '.glb'); rel = os.path.relpath(glb, ROOT).replace(os.sep, '/')
            if not (os.path.exists(glb) or os.path.exists(os.path.join(d, 'scene.gltf'))):
                info = get(API + uid + '/download', tok)['gltf']
                if info.get('size', 0) > MAX_BYTES: raise RuntimeError('terlalu besar %.0f MB' % (info['size'] / 1e6))
                z = zipfile.ZipFile(io.BytesIO(get(info['url'], raw=True))); raw = os.path.join(d, '_raw')
                for n in z.namelist():
                    if n.endswith('/') or '..' in n or n.startswith('/'): continue
                    p = os.path.join(raw, n); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(z.read(n))
                err = pack(raw, glb, size)
                if err: rel = os.path.relpath(os.path.join(raw, 'scene.gltf'), ROOT).replace(os.sep, '/'); log.append(f'{nama}: GLB gagal, glTF mentah disimpan ({err.strip()[:200]})')
                else: shutil.rmtree(raw, ignore_errors=True)
            mb = sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(d) for f in fs) / 1e6
            man[nama] = {'judul': m['name'], 'pembuat': f"{m['user']['displayName']} ({m['user']['username']})", 'lisensi': lic, 'url': m['viewerUrl'], 'path': rel,
                         'untuk': it.get('untuk', ''), 'face': m.get('faceCount'), 'mb': round(mb, 1), 'sumber': 'Sketchfab'}
            if sub == 'sf':
                for a, _, fs in os.walk(d):
                    for f in fs: files.append(os.path.relpath(os.path.join(a, f), ROOT).replace(os.sep, '/'))
            log.append(f'ok {nama}: {lic} -> {sub} {mb:.1f} MB, {m.get("faceCount")} face, {time.time() - t0:.0f}s')
        except Exception as e:
            log.append(f'GAGAL {nama}: {e}')
        print(log[-1], flush=True)
    json.dump(man, open(mp, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); write_md(man)
    files += ['aset3d/MANIFEST.json', 'aset3d/MANIFEST.md']
    open(os.path.join(OUTD, 'sf_files.txt'), 'w', encoding='utf-8').write('\n'.join(files) + '\n')
    open(os.path.join(OUTD, 'sf_log.txt'), 'w', encoding='utf-8').write('\n'.join(log) + '\n')
    return 0 if any(l.startswith('ok') for l in log) else 1


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; lf = a[0] if a else os.path.join(LIB, 'sketchfab_daftar.json')
    sys.exit(main_objv(lf) if '--objaverse' in sys.argv else main(lf))
