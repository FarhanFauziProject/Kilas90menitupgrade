"""Unduh model Sketchfab (hanya CC0 / CC-BY, yang boleh diunduh) sebagai glTF ke web/models/sf/<nama>/ dan tulis CREDITS.md.
Jalan di LAPTOP Farhan (token Sketchfab hanya ada di sana, tidak pernah di-push):
    python gaya-final/tools/sketchfab_get.py gaya-final/ep-mu/sketchfab.json
Daftar: [{"nama": "bus_tim", "uid": "...", "untuk": "..."}]. Token dibaca dari Documents\\FortuneFolly\\sketchfab_token.txt.
Menulis out/sf_files.txt = daftar file baru (relatif ke root repo, garis miring '/') untuk di-commit oleh agen."""
import io, json, os, sys, urllib.request, zipfile

HERE = os.path.dirname(os.path.abspath(__file__)); GF = os.path.normpath(os.path.join(HERE, '..')); ROOT = os.path.normpath(os.path.join(GF, '..'))
OUT = os.path.join(GF, 'web', 'models', 'sf'); API = 'https://api.sketchfab.com/v3/models/'
OK_LIC = ('CC0 Public Domain', 'CC Attribution')
MAX_BYTES = 120 * 1024 * 1024


def token():
    home = os.path.expanduser('~')
    for p in [os.path.join(home, 'Documents', 'FortuneFolly', 'sketchfab_token.txt'),
              os.path.join(home, 'OneDrive', 'Documents', 'FortuneFolly', 'sketchfab_token.txt')]:
        if os.path.exists(p):
            t = open(p, encoding='utf-8-sig').read().strip().strip('"\'')
            for pre in ('Token ', 'Bearer ', 'token=', 'SKETCHFAB_TOKEN=', 'api_token='):
                if t.lower().startswith(pre.lower()): t = t[len(pre):].strip()
            t = t.splitlines()[0].strip() if t else t
            print('token dibaca: panjang', len(t), 'karakter (isi tidak ditampilkan)')
            return t
    sys.exit('Token Sketchfab tidak ditemukan (Documents\\FortuneFolly\\sketchfab_token.txt).')


AUTH = {'skema': 'Token'}


def cek_token(tok):
    """Sketchfab API token pakai 'Token', token OAuth pakai 'Bearer'; coba keduanya di /v3/me."""
    for sk in ('Token', 'Bearer'):
        try:
            req = urllib.request.Request('https://api.sketchfab.com/v3/me', headers={'Authorization': sk + ' ' + tok, 'User-Agent': 'kilas90menit-asset-fetch/1.0'})
            with urllib.request.urlopen(req, timeout=60) as r: me = json.loads(r.read())
            AUTH['skema'] = sk; print('login Sketchfab ok sebagai', me.get('username'), '(' + sk + ')'); return True
        except Exception as e: print('cek', sk, '->', e)
    return False


def get(url, tok=None, raw=False):
    h = {'User-Agent': 'kilas90menit-asset-fetch/1.0'}
    if tok: h['Authorization'] = AUTH['skema'] + ' ' + tok
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=300) as r:
        return r.read() if raw else json.loads(r.read())


def main(listfile):
    tok = token(); items = json.load(open(listfile, encoding='utf-8')); os.makedirs(OUT, exist_ok=True)
    if not cek_token(tok):
        os.makedirs(os.path.join(GF, 'out'), exist_ok=True)
        open(os.path.join(GF, 'out', 'sf_log.txt'), 'w', encoding='utf-8').write('gagal: token Sketchfab ditolak (401) untuk Token maupun Bearer. Token di Documents\\FortuneFolly\\sketchfab_token.txt kedaluwarsa/salah; buat baru di sketchfab.com/settings/password (API token).\n')
        open(os.path.join(GF, 'out', 'sf_files.txt'), 'w').write(''); return 1
    credits_p = os.path.join(OUT, 'CREDITS.md'); credits = open(credits_p, encoding='utf-8').read() if os.path.exists(credits_p) else \
        '# Model Sketchfab yang dipakai (wajib dicantumkan untuk lisensi CC-BY)\n\n'
    new, gagal = [], []
    for it in items:
        nama, uid = it['nama'], it['uid']; d = os.path.join(OUT, nama)
        try:
            m = get(API + uid); lic = (m.get('license') or {}).get('label', '')
            if lic not in OK_LIC: raise RuntimeError('lisensi ' + repr(lic))
            if os.path.exists(os.path.join(d, 'scene.gltf')): print('sudah ada', nama); continue
            info = get(API + uid + '/download', tok)['gltf']
            if info.get('size', 0) > MAX_BYTES: raise RuntimeError('terlalu besar %.0f MB' % (info['size'] / 1e6))
            z = zipfile.ZipFile(io.BytesIO(get(info['url'], raw=True)))
            for n in z.namelist():
                if n.endswith('/') or '..' in n or n.startswith('/'): continue
                p = os.path.join(d, n); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(z.read(n))
                new.append(os.path.relpath(p, ROOT).replace(os.sep, '/'))
            line = f"- **{nama}** — \"{m['name']}\" oleh {m['user']['displayName']} ({m['user']['username']}), {lic}, {m['viewerUrl']} — untuk: {it.get('untuk', '')}\n"
            if uid not in credits: credits += line
            print('ok', nama, lic, len(z.namelist()), 'file')
        except Exception as e:
            gagal.append(f'{nama}: {e}'); print('GAGAL', nama, e)
    open(credits_p, 'w', encoding='utf-8').write(credits); new.append(os.path.relpath(credits_p, ROOT).replace(os.sep, '/'))
    os.makedirs(os.path.join(GF, 'out'), exist_ok=True)
    open(os.path.join(GF, 'out', 'sf_files.txt'), 'w', encoding='utf-8').write('\n'.join(new) + '\n')
    open(os.path.join(GF, 'out', 'sf_log.txt'), 'w', encoding='utf-8').write('\n'.join(['gagal: ' + g for g in gagal] or ['semua ok']) + '\n')
    return 1 if gagal and len(gagal) == len(items) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(GF, 'ep-mu', 'sketchfab.json')))
