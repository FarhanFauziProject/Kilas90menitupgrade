"""Kilas90Menit asset library: CC0 assets from Poly Haven (models, HDRIs) and ambientCG (PBR materials) into aset3d/.
Runs in the cloud or on the laptop (no login):
    python tools/aset3d_cc0.py                -> everything in WANT below
    python tools/aset3d_cc0.py ph:bananas acg:Tiles107 hdri:newman_cafeteria
Models: aset3d/ph/<id>/<id>.gltf (+bin, 1k/2k JPG textures). HDRIs: aset3d/hdri/<id>_<res>.hdr. Textures: aset3d/pht/<id>/<id>_{diff,nor_gl,rough,ao,disp,arm}_2k.jpg (Poly Haven); aset3d/acg/<id>/ (ambientCG, laptop) <id>_{Color,NormalGL,Roughness,AmbientOcclusion,Metalness,Displacement}.jpg
Every asset gets a row in aset3d/MANIFEST.json + MANIFEST.md (same file the Sketchfab downloader writes)."""
import io, json, os, sys, urllib.request, zipfile

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); LIB = os.path.join(ROOT, 'aset3d')
UA = {'User-Agent': 'kilas90menit-asset-fetch/1.0'}
WANT = {
    'ph': {  # Poly Haven models (CC0), resolution
        'bananas': ('1k', 'banana in the MBG tray'), 'steel_frame_shelves_01': ('1k', 'kitchen storage shelves'), 'steel_frame_shelves_03': ('1k', 'kitchen storage shelves'),
        'cement_bag': ('1k', 'rice sacks (recoloured white)'), 'plastic_crate_01': ('1k', 'vegetable crates'), 'plastic_crate_03': ('1k', 'vegetable crates'),
        'small_lpg_tank': ('1k', 'LPG cylinder by the burners'), 'pot_enamel_01': ('1k', 'cooking pot'), 'metal_jug': ('1k', 'kitchen jug'),
        'mounted_fluorescent_lights': ('1k', 'kitchen ceiling lights'), 'hanging_industrial_lamp': ('1k', 'kitchen lamps'),
        'modular_airduct_rectangular_01': ('1k', 'exhaust hood duct'), 'industrial_storage_cart': ('1k', 'tray trolley'), 'WetFloorSign_01': ('1k', 'kitchen floor sign'),
        'metal_trash_can': ('1k', 'kitchen bin'), 'plastic_container': ('1k', 'food containers'), 'rollershutter_door': ('1k', 'kitchen building door'),
        'modular_factory_facade': ('1k', 'kitchen building facade'), 'exterior_aircon_unit': ('1k', 'building detail'), 'wooden_cutting_board': ('1k', 'prep table'),
        'flood_lights': ('1k', 'stadium floodlights'), 'street_lamp_01': ('1k', 'streets between kitchen buildings'),
    },
    'hdri': {'newman_cafeteria': ('2k', 'kitchen interior lighting and reflections'), 'empty_warehouse_01': ('2k', 'kitchen alt'),
             'kloofendal_48d_partly_cloudy_puresky': ('2k', 'stadium and aerial sky'), 'kloofendal_overcast_puresky': ('2k', 'Manchester overcast sky')},
    'pht': {'long_white_tiles': 'kitchen wall tiles', 'anti_skid_tiles': 'kitchen floor', 'concrete_floor_painted': 'kitchen floor alt', 'white_plaster_02': 'kitchen upper wall',
            'metal_plate': 'stainless base (tables, hood)', 'corrugated_iron_02': 'building roofs', 'box_profile_metal_sheet': 'building cladding', 'asphalt_02': 'roads',
            'aerial_grass_rock': 'fields between kitchens (aerial)', 'concrete_floor_01': 'plaza / stadium concourse', 'factory_brick': 'stadium brick base'},
    'acg': {'Tiles107': 'kitchen wall tiles', 'Tiles036': 'kitchen floor tiles', 'Concrete047A': 'kitchen floor / plaza', 'PaintedPlaster017': 'kitchen upper wall',
            'Metal009': 'brushed stainless (tables, trays)', 'Metal012': 'brushed stainless alt', 'CorrugatedSteel005': 'building roofs', 'Asphalt031': 'roads',
            'Grass004': 'fields between kitchens', 'Concrete048': 'stadium concrete', 'MetalPlates003': 'stadium facade cladding'},
}


def get(url, js=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r: b = r.read()
    return json.loads(b) if js else b


def save(path, data): os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(data)


def ph_model(pid, res, use, man):
    f = get(f'https://api.polyhaven.com/files/{pid}', True)['gltf'][res]['gltf']; d = os.path.join(LIB, 'ph', pid)
    save(os.path.join(d, os.path.basename(f['url'])), get(f['url']))
    for rel, inc in f.get('include', {}).items(): save(os.path.join(d, rel), get(inc['url']))
    info = get(f'https://api.polyhaven.com/info/{pid}', True)
    man[pid] = {'judul': info.get('name', pid), 'pembuat': ', '.join(info.get('authors', {}).keys()), 'lisensi': 'CC0', 'url': f'https://polyhaven.com/a/{pid}',
                'path': os.path.relpath(os.path.join(d, os.path.basename(f['url'])), ROOT).replace(os.sep, '/'), 'untuk': use, 'sumber': 'Poly Haven'}


def ph_hdri(pid, res, use, man):
    f = get(f'https://api.polyhaven.com/files/{pid}', True)['hdri'][res]['hdr']; p = os.path.join(LIB, 'hdri', f'{pid}_{res}.hdr'); save(p, get(f['url']))
    info = get(f'https://api.polyhaven.com/info/{pid}', True)
    man['hdri_' + pid] = {'judul': info.get('name', pid), 'pembuat': ', '.join(info.get('authors', {}).keys()), 'lisensi': 'CC0', 'url': f'https://polyhaven.com/a/{pid}',
                          'path': os.path.relpath(p, ROOT).replace(os.sep, '/'), 'untuk': use, 'sumber': 'Poly Haven'}


def ph_tex(pid, use, man):
    f = get(f'https://api.polyhaven.com/files/{pid}', True); d = os.path.join(LIB, 'pht', pid)
    for key, nm in (('Diffuse', 'diff'), ('nor_gl', 'nor_gl'), ('Rough', 'rough'), ('AO', 'ao')):
        if key in f and '2k' in f[key] and 'jpg' in f[key]['2k']: save(os.path.join(d, f'{pid}_{nm}_2k.jpg'), get(f[key]['2k']['jpg']['url']))
    info = get(f'https://api.polyhaven.com/info/{pid}', True)
    man['pht_' + pid] = {'judul': info.get('name', pid), 'pembuat': ', '.join(info.get('authors', {}).keys()), 'lisensi': 'CC0', 'url': f'https://polyhaven.com/a/{pid}',
                         'path': os.path.relpath(d, ROOT).replace(os.sep, '/') + '/', 'untuk': use, 'sumber': 'Poly Haven'}


def acg(aid, use, man):   # ambientCG (laptop: its download host is not allowed in the cloud environment)
    z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={aid}_2K-JPG.zip'))); d = os.path.join(LIB, 'acg', aid)
    for n in z.namelist():
        if n.endswith('.jpg') and any(k in n for k in ('Color', 'NormalGL', 'Roughness', 'AmbientOcclusion', 'Metalness', 'Displacement')):
            save(os.path.join(d, n.replace('_2K-JPG', '')), z.read(n))
    man['acg_' + aid] = {'judul': aid, 'pembuat': 'Lennart Demes (ambientCG)', 'lisensi': 'CC0', 'url': f'https://ambientcg.com/view?id={aid}',
                         'path': os.path.relpath(d, ROOT).replace(os.sep, '/') + '/', 'untuk': use, 'sumber': 'ambientCG'}


def main(args):
    mp = os.path.join(LIB, 'MANIFEST.json'); man = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    jobs = []
    if args:
        for a in args:
            k, v = a.split(':', 1)
            jobs.append((k, v, WANT.get(k, {}).get(v, ('1k' if k == 'ph' else '2k', '')) if k not in ('acg', 'pht') else WANT[k].get(v, '')))
    else:
        jobs = [(k, v, u) for k in ('ph', 'hdri', 'pht') for v, u in WANT[k].items()]
    for k, v, u in jobs:
        try:
            if k == 'ph': ph_model(v, u[0], u[1], man)
            elif k == 'hdri': ph_hdri(v, u[0], u[1], man)
            elif k == 'pht': ph_tex(v, u, man)
            else: acg(v, u, man)
            print('ok', k, v, flush=True)
        except Exception as e: print('GAGAL', k, v, e, flush=True)
    json.dump(man, open(mp, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sketchfab_get import write_md; write_md(man)


if __name__ == '__main__':
    main(sys.argv[1:])
