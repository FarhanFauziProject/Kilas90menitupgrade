"""Download Poly Haven models (CC0) as glTF 1k into web/models/ph/<id>/ (gltf + bin + textures), for the Ujang world.
    python gaya-final/tools/ph_models.py [id ...]      (no ids = the list below)"""
import json, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'web', 'models', 'ph')
IDS = ['rollershutter_door', 'metal_tool_chest', 'tool_cart', 'bench_vice_01', 'worn_metal_rack', 'Shelf_01', 'old_tyre', 'rusted_wheel_rim_01',
       'Barrel_01', 'barrel_03', 'metal_jerrycan', 'plastic_jerrycan', 'oil_tin', 'small_oil_can_01', 'lubricant_spray', 'tire_pump',
       'wall_clock', 'mounted_fluorescent_lights', 'caged_hanging_light', 'plastic_monobloc_chair_01', 'plastic_crate_01', 'plastic_crate_02',
       'WoodenTable_01', 'combination_wrench', 'ratchet_wrench', 'power_box_01', 'modular_electricity_poles', 'street_lamp_01',
       'modular_chainlink_fence', 'potted_plant_01', 'potted_plant_02', 'tree_small_02', 'island_tree_01', 'metal_trash_can', 'cardboard_box_01',
       'hand_truck', 'old_military_compressor', 'portable_generator', 'utility_box_01', 'trashbag']


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'kilas90menit-asset-fetch/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r: return r.read()


def fetch(pid):
    files = json.loads(get(f'https://api.polyhaven.com/files/{pid}'))
    g = files['gltf']['1k']['gltf']; d = os.path.join(OUT, pid); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, os.path.basename(g['url'])), 'wb').write(get(g['url'])); n = 1
    for rel, inc in g.get('include', {}).items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(inc['url'])); n += 1
    return n, os.path.basename(g['url'])


if __name__ == '__main__':
    ids = sys.argv[1:] or IDS
    for pid in ids:
        try: n, fn = fetch(pid); print('ok', pid, n, 'files', fn, flush=True)
        except Exception as e: print('FAIL', pid, e, flush=True)
