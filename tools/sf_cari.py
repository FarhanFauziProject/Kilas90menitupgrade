"""Cari model Sketchfab tanpa token dan tandai mana yang bisa diambil dari arsip Objaverse (cloud) atau perlu laptop.
python tools/sf_cari.py "old trafford" "fried chicken" ...   -> daftar: uid, lisensi, face, objv?, judul, pembuat"""
import json, os, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from sketchfab_get import objv_paths

UA = {'User-Agent': 'kilas-asset-search/1.0'}
OPEN = ('cc0', 'by')


def search(q, n=24):
    u = 'https://api.sketchfab.com/v3/search?' + urllib.parse.urlencode({'type': 'models', 'q': q, 'downloadable': 'true', 'count': n, 'sort_by': '-likeCount'})
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60)).get('results', [])


if __name__ == '__main__':
    paths = objv_paths()
    for q in sys.argv[1:]:
        print(f'\n## {q}')
        for m in search(q):
            ok = m['uid'] in paths   # search results carry no licence; sketchfab_get checks it (CC0/CC-BY only) before download
            if not ok and '--all' not in sys.argv: continue
            print(f"{m['uid']} | {m.get('faceCount', 0):>7} | {'OBJV' if ok else 'tok '} | {m['publishedAt'][:10]} | {m['name'][:50]} | {m['user']['username']}")
