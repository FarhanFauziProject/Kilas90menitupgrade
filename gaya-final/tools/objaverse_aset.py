"""Cari & unduh model 3D tanpa login dari arsip Objaverse (allenai/objaverse di HuggingFace: ±800 rb model Sketchfab berlisensi CC).
Hanya CC BY dan CC0 yang dipakai (NC/SA dilewati karena kanal dimonetisasi). Jalan di cloud atau laptop.
    python gaya-final/tools/objaverse_aset.py indeks                 # sekali: unduh metadata (±550 MB) -> ~/.objv/index.jsonl
    python gaya-final/tools/objaverse_aset.py cari "banana tree|banana plant" [maks_face]
    python gaya-final/tools/objaverse_aset.py ambil nama uid         # -> web/models/sf/<nama>/<nama>.glb + baris CREDITS.md
Setelah ambil: gltf-transform optimize <glb> <glb> --compress false --texture-compress webp --texture-size 1024 (tekstur 1k, webp)."""
import gzip, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
HF = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'; CACHE = os.path.expanduser('~/.objv'); IDX = os.path.join(CACHE, 'index.jsonl')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'models', 'sf'); LIC = {'by': 'CC BY 4.0', 'cc0': 'CC0'}


def get(url, path):
    if not os.path.exists(path): urllib.request.urlretrieve(url, path)
    return path


def indeks():
    os.makedirs(os.path.join(CACHE, 'meta'), exist_ok=True)
    fs = [f'000-{i:03d}' for i in range(160)]
    with ThreadPoolExecutor(12) as ex: list(ex.map(lambda f: get(HF + f'metadata/{f}.json.gz', os.path.join(CACHE, 'meta', f + '.json.gz')), fs))
    with open(IDX, 'w', encoding='utf-8') as o:
        for f in fs:
            for u, m in json.load(gzip.open(os.path.join(CACHE, 'meta', f + '.json.gz'))).items():
                o.write(json.dumps({'u': u, 'n': m.get('name', ''), 't': [t['name'] for t in m.get('tags', [])], 'l': m.get('license') or '',
                                    'f': m.get('faceCount'), 'k': m.get('likeCount', 0), 'a': (m.get('user') or {}).get('username', '')}, ensure_ascii=False) + '\n')


def cari(q, maxf=300000, n=12):
    terms = [t.strip().lower() for t in q.split('|')]; R = []
    for l in open(IDX, encoding='utf-8'):
        m = json.loads(l)
        if m['l'] not in LIC or not (0 < (m['f'] or 0) <= maxf): continue
        hay = (m['n'] + ' ' + ' '.join(m['t'])).lower()
        if any(re.search(r'\b' + re.escape(t) + r'\b', hay) for t in terms): R.append(m)
    for m in sorted(R, key=lambda m: -m['k'])[:n]: print(m['u'], LIC[m['l']], m['f'], 'face', m['k'], 'suka', m['n'][:60], f"https://sketchfab.com/3d-models/{m['u']}")


def ambil(nama, uid):
    m = next(json.loads(l) for l in open(IDX, encoding='utf-8') if l.startswith('{"u": "' + uid))
    assert m['l'] in LIC, 'lisensi ' + m['l']
    paths = json.load(gzip.open(get(HF + 'object-paths.json.gz', os.path.join(CACHE, 'object-paths.json.gz'))))
    d = os.path.join(OUT, nama); os.makedirs(d, exist_ok=True); get(HF + paths[uid], os.path.join(d, nama + '.glb'))
    with open(os.path.join(OUT, 'CREDITS.md'), 'a', encoding='utf-8') as c:
        c.write(f"- **{nama}** — \"{m['n']}\" oleh {m['a']}, {LIC[m['l']]}, https://sketchfab.com/3d-models/{uid} ({m['f']} face)\n")
    print('ok', nama)


if __name__ == '__main__':
    a = sys.argv[1:]
    {'indeks': lambda: indeks(), 'cari': lambda: cari(a[1], int(a[2]) if len(a) > 2 else 300000), 'ambil': lambda: ambil(a[1], a[2])}[a[0]]()
