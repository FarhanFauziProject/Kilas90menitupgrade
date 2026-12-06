"""Runs inside Blender 5.3 (laptop: blender -b --python build.py -- <out/bl> <cek|full> <GPU|CPU>; cloud: python with the bpy module).
Builds the scene from the web engine's export and renders it with Cycles:
  world GLB (the gang) + sky HDRI (Poly Haven, CC0) whose sun is turned to our sun direction,
  camera with real lens blur and motion blur, 2D character cards as image sequences (they take light and cast shadows),
  the stopwatch rebuilt as real chrome, AgX colour, bloom and a light warm haze from the mist pass."""
import bpy, json, math, os, sys, time
from mathutils import Vector, Quaternion

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT, MODE, DEV = A[0], (A[1] if len(A) > 1 else 'cek'), (A[2] if len(A) > 2 else 'GPU')
RES = float(os.environ.get('BL_RES', '1')); SAMPLES = int(os.environ.get('BL_SAMPLES', '64' if MODE == 'cek' else '40'))
HERE = os.path.dirname(os.path.abspath(__file__))
info = json.load(open(os.path.join(OUT, 'info.json'))); anim = json.load(open(os.path.join(OUT, 'anim.json')))
FR = anim['frames']; FPS = anim['fps']
log = lambda *a: print('BL:', *a, flush=True)

C = Quaternion((1, 0, 0), math.radians(90))                          # three.js (y up) -> Blender (z up)
P = lambda v: Vector((v[0], -v[2], v[1]))
Q = lambda q: C @ Quaternion((q[3], q[0], q[1], q[2]))             # for objects whose local axes are three.js local axes

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = anim['n']
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'

# ---------------- world geometry ----------------
t0 = time.time(); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'scene.glb')); log(f'import {len(bpy.data.objects)} objects ({time.time() - t0:.0f}s)')
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            n.inputs['Emission Strength'].default_value = 0.0           # the roof "lift" was a trick for the web renderer; real bounce light does it here
            if n.inputs['Roughness'].default_value < 0.2 and n.inputs['Metallic'].default_value < 0.5: n.inputs['Roughness'].default_value = 0.25
# ---------------- PASS 1 (environment fidelity): bevelled edges + weathered materials on every imported surface ----------------
import bmesh
nb = 0
for o in list(bpy.data.objects):
    if o.type != 'MESH' or len(o.data.polygons) == 0: continue
    try:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0008); bm.to_mesh(o.data); bm.free()
        try: o.data.free_normals_split()
        except Exception: pass
        for pl_ in o.data.polygons: pl_.use_smooth = False
        if max(o.dimensions) > 0.25:
            md = o.modifiers.new('bevel', 'BEVEL'); md.width = float(os.environ.get('BL_BEVEL', '0.022')); md.segments = 2; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(35); md.harden_normals = False
            wn = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = False
            for pl_ in o.data.polygons: pl_.use_smooth = True
            nb += 1
    except Exception as e: log('bevel', o.name, repr(e))
log('bevelled meshes', nb)
PHT = os.path.join(os.path.expanduser('~'), 'Documents', 'PolyHaven', 'tekstur'); PHM = os.path.join(os.path.expanduser('~'), 'Documents', 'PolyHaven', 'model')
USED = set()
def ph_img(name, kind, colour=False):
    import glob
    fs = sorted(glob.glob(os.path.join(PHT, name, f'{name}_{kind}_*.*')))
    if not fs: return None
    im = bpy.data.images.load(fs[0], check_existing=True)
    if not colour: im.colorspace_settings.name = 'Non-Color'
    USED.add('tekstur:' + name); return im
# role -> (Poly Haven set, metres per tile, how the art-direction colour is kept)
#   'mul'  = our painted/flat colour x texture detail (keeps painted windows and the palette)   'tex' = texture colour, tinted
ROLES = {'R_ground': ('cobblestone_floor_04', 3.2, 'tex'), 'R_facade': ('white_plaster_rough_01', 2.4, 'mul'), 'R_plaster': ('white_plaster_rough_01', 2.4, 'mul'),
         'R_timber': ('medieval_wood', 1.6, 'mul'), 'R_plank': ('weathered_planks', 1.8, 'mul'), 'R_shutter': ('wood_shutter', 1.2, 'mul'),
         'R_roof': ('clay_roof_tiles_02', 3.0, 'roof'), 'R_stone': ('red_sandstone_wall', 5.0, 'stone'), 'R_plinth': ('medieval_blocks_05', 1.8, 'tex')}
# 'mul': painted/flat colour x (a..b) from the texture's luminance -> the palette (cream / ochre / white) stays, the texture is only surface detail
MULR = {'R_facade': (0.9, 1.04), 'R_plaster': (0.9, 1.04), 'R_timber': (0.72, 1.18), 'R_plank': (0.78, 1.18), 'R_shutter': (0.8, 1.14)}
NORS = {'R_ground': 0.65, 'R_roof': 0.4, 'R_stone': 0.6, 'R_plinth': 0.5}
def pbr(m):
    role = next((r for r in ROLES if m.name.startswith(r)), None)
    if role is None: return False
    name, size, mode = ROLES[role]; diff = ph_img(name, 'diff', True); nor = ph_img(name, 'nor_gl')
    if diff is None: log('tekstur tidak ada', name); return False
    nt = m.node_tree; N = nt.nodes; LK = nt.links; b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None: return False
    base = b.inputs['Base Color']; src = base.links[0].from_socket if base.is_linked else None; col0 = tuple(base.default_value)
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; LK.new(tc.outputs['Object'], mp.inputs['Vector'])
    def tex(im):
        t = N.new('ShaderNodeTexImage'); t.image = im; t.projection = 'BOX'; t.projection_blend = 0.25; LK.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    def hsv(sock, sat, val):
        h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; LK.new(sock, h.inputs['Color']); return h.outputs['Color']
    def mix(fac, a_, b_, blend='MIX'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = blend
        for i, v in ((0, fac), (6, a_), (7, b_)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            elif isinstance(v, tuple): x.inputs[i].default_value = v
            else: LK.new(v, x.inputs[i])
        return x.outputs[2]
    painted = src if src else col0
    td = tex(diff); colsock = td.outputs['Color']
    if role == 'R_ground':   # two cobble sets + large patches, then flattened toward one tone so it sits with the flat-shaded cast
        d2 = ph_img('cobblestone_05', 'diff', True) or diff; mp2 = N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1 / 4.1,) * 3; mp2.inputs['Rotation'].default_value[2] = 0.6; LK.new(tc.outputs['Object'], mp2.inputs['Vector'])
        t2 = N.new('ShaderNodeTexImage'); t2.image = d2; t2.projection = 'BOX'; t2.projection_blend = 0.25; LK.new(mp2.outputs['Vector'], t2.inputs['Vector'])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.16; nz.inputs['Detail'].default_value = 5; LK.new(tc.outputs['Object'], nz.inputs['Vector'])
        rmp = N.new('ShaderNodeMapRange'); rmp.inputs[1].default_value = 0.42; rmp.inputs[2].default_value = 0.6; LK.new(nz.outputs['Fac'], rmp.inputs[0])
        out = mix(float(os.environ.get('BL_FLAT', '0.32')), hsv(mix(rmp.outputs[0], colsock, t2.outputs['Color']), 0.75, 1.2), (0.52, 0.47, 0.43, 1))
    elif mode == 'mul':
        bw = N.new('ShaderNodeRGBToBW'); LK.new(colsock, bw.inputs[0]); rg = N.new('ShaderNodeMapRange'); rg.inputs[1].default_value = 0.2; rg.inputs[2].default_value = 0.8
        rg.inputs[3].default_value, rg.inputs[4].default_value = MULR[role]; LK.new(bw.outputs[0], rg.inputs[0])
        out = mix(1.0, painted, rg.outputs[0], 'MULTIPLY')
    elif mode == 'roof':     # muted clay: half our painted roof colour, half the tile texture with the orange pulled down
        out = mix(0.5, painted, hsv(colsock, 0.62, 0.95))
    elif mode == 'stone':    # sandstone blocks that read from far away, tinted by the painted front (windows, portals stay)
        bw = N.new('ShaderNodeRGBToBW'); LK.new(colsock, bw.inputs[0]); rg = N.new('ShaderNodeMapRange'); rg.inputs[1].default_value = 0.15; rg.inputs[2].default_value = 0.7; rg.inputs[3].default_value = 0.62; rg.inputs[4].default_value = 1.12; LK.new(bw.outputs[0], rg.inputs[0])
        out = mix(1.0, painted, rg.outputs[0], 'MULTIPLY')
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.11; nz.inputs['Detail'].default_value = 6; nz.inputs['Roughness'].default_value = 0.62; LK.new(tc.outputs['Object'], nz.inputs['Vector'])
        pr = N.new('ShaderNodeMapRange'); pr.inputs[1].default_value = 0.38; pr.inputs[2].default_value = 0.68; LK.new(nz.outputs['Fac'], pr.inputs[0])
        out = mix(pr.outputs[0], mix(1.0, out, (0.84, 0.78, 0.76, 1), 'MULTIPLY'), out)          # soot / rain-dark patches several metres across
        geo = N.new('ShaderNodeNewGeometry'); sx = N.new('ShaderNodeSeparateXYZ'); LK.new(geo.outputs['Position'], sx.inputs[0])
        hg = N.new('ShaderNodeMapRange'); hg.inputs[1].default_value = 0.0; hg.inputs[2].default_value = 70.0; hg.inputs[3].default_value = 0.78; hg.inputs[4].default_value = 1.12; LK.new(sx.outputs['Z'], hg.inputs[0])
        out = hsv(mix(1.0, out, hg.outputs[0], 'MULTIPLY'), 0.82, 1.0)                           # darker foot, lighter spire
        # Hybrid 4: block scale (ashlar courses, each block its own tone, fine joints), mineral hue drift, worn convex edges
        sxo = N.new('ShaderNodeSeparateXYZ'); LK.new(tc.outputs['Object'], sxo.inputs[0]); ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; LK.new(sxo.outputs['X'], ad.inputs[0]); LK.new(sxo.outputs['Y'], ad.inputs[1])
        cv = N.new('ShaderNodeCombineXYZ'); LK.new(ad.outputs[0], cv.inputs['X']); LK.new(sxo.outputs['Z'], cv.inputs['Y'])
        br = N.new('ShaderNodeTexBrick'); LK.new(cv.outputs['Vector'], br.inputs['Vector']); br.inputs['Scale'].default_value = 1.0; br.inputs['Brick Width'].default_value = 1.05; br.inputs['Row Height'].default_value = 0.42
        br.inputs['Mortar Size'].default_value = 0.01; br.inputs['Mortar Smooth'].default_value = 0.3; br.inputs['Bias'].default_value = 0.0
        br.inputs['Color1'].default_value = (1.0, 1.0, 1.0, 1); br.inputs['Color2'].default_value = (0.86, 0.83, 0.81, 1); br.inputs['Mortar'].default_value = (0.7, 0.64, 0.62, 1)
        out = mix(1.0, out, br.outputs['Color'], 'MULTIPLY')
        nm_ = N.new('ShaderNodeTexNoise'); nm_.inputs['Scale'].default_value = 0.38; nm_.inputs['Detail'].default_value = 2; LK.new(tc.outputs['Object'], nm_.inputs['Vector'])
        out = mix(1.0, out, mix(nm_.outputs['Fac'], (1.04, 0.97, 0.94, 1), (0.95, 0.95, 0.97, 1)), 'MULTIPLY')
        try:
            ao_e = N.new('ShaderNodeAmbientOcclusion'); ao_e.inside = True; ao_e.samples = 4; ao_e.inputs['Distance'].default_value = 0.1
            em = N.new('ShaderNodeMapRange'); em.inputs[1].default_value = 0.75; em.inputs[2].default_value = 0.3; em.inputs[3].default_value = 0.0; em.inputs[4].default_value = 0.35; LK.new(ao_e.outputs['AO'], em.inputs[0])
            out = mix(em.outputs[0], out, (0.86, 0.66, 0.58, 1))                                  # convex edges a little lighter and dustier
        except Exception as e: log('edge wear gagal', repr(e))
    else: out = hsv(colsock, 0.7, 1.1)
    if isinstance(out, tuple): base.default_value = out
    else: LK.new(out, base)
    if nor is not None and role in NORS:
        tn = tex(nor); nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = NORS[role]; LK.new(tn.outputs['Color'], nm.inputs['Color']); LK.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.82
    m['pbr'] = 1; m['role'] = role; return True
def weather(m):
    nt = m.node_tree; N = nt.nodes; LK = nt.links
    b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None: return
    base = b.inputs['Base Color']; src = base.links[0].from_socket if base.is_linked else None; col0 = tuple(base.default_value)
    tx = up_tex0(base)
    big = False
    if tx is not None and tx.inputs['Vector'].is_linked:
        mp = tx.inputs['Vector'].links[0].from_node
        try: big = mp.type == 'MAPPING' and max(mp.inputs['Scale'].default_value[:2]) > 20
        except Exception: big = False
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.5; ao.samples = 3
    gr = N.new('ShaderNodeMath'); gr.operation = 'POWER'; gr.inputs[1].default_value = 1.6 if m.name.startswith('R_stone') else 0.45 if m.name.startswith(('R_facade', 'R_plaster')) else float(os.environ.get('BL_GRIME', '0.8')); LK.new(ao.outputs['AO'], gr.inputs[0])
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.35; nz.inputs['Detail'].default_value = 6.0; LK.new(tc.outputs['Object'], nz.inputs['Vector'])
    nz2 = N.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 9.0; nz2.inputs['Detail'].default_value = 8.0; LK.new(tc.outputs['Object'], nz2.inputs['Vector'])
    var = N.new('ShaderNodeMapRange'); var.inputs[1].default_value = 0.3; var.inputs[2].default_value = 0.7; var.inputs[3].default_value = 0.86; var.inputs[4].default_value = 1.08; LK.new(nz.outputs['Fac'], var.inputs[0])
    m1 = N.new('ShaderNodeMix'); m1.data_type = 'RGBA'; m1.blend_type = 'MULTIPLY'; m1.inputs[0].default_value = 1.0
    if src: LK.new(src, m1.inputs[6])
    else: m1.inputs[6].default_value = col0
    LK.new(var.outputs[0], m1.inputs[7])
    m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MIX'; m2.inputs[6].default_value = (0.2, 0.1, 0.085, 1) if m.name.startswith('R_stone') else (0.36, 0.3, 0.26, 1)
    LK.new(gr.outputs[0], m2.inputs[0]); LK.new(m1.outputs[2], m2.inputs[7]); LK.new(m2.outputs[2], base)
    if m.get('pbr'): return
    rr = N.new('ShaderNodeMapRange'); rr.inputs[3].default_value = 0.55; rr.inputs[4].default_value = 0.92; LK.new(nz2.outputs['Fac'], rr.inputs[0]); LK.new(rr.outputs[0], b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35 if big else 0.25; bp.inputs['Distance'].default_value = 0.018 if big else 0.008
    if tx is not None:
        hv = N.new('ShaderNodeRGBToBW'); LK.new(tx.outputs['Color'], hv.inputs[0])
        ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; LK.new(hv.outputs[0], ad.inputs[0])
        sm = N.new('ShaderNodeMath'); sm.operation = 'MULTIPLY'; sm.inputs[1].default_value = 0.25; LK.new(nz2.outputs['Fac'], sm.inputs[0]); LK.new(sm.outputs[0], ad.inputs[1]); LK.new(ad.outputs[0], bp.inputs['Height'])
    else: LK.new(nz2.outputs['Fac'], bp.inputs['Height'])
    LK.new(bp.outputs['Normal'], b.inputs['Normal'])
def up_tex0(sock, depth=0):
    if not sock.is_linked or depth > 6: return None
    n = sock.links[0].from_node
    if n.type == 'TEX_IMAGE': return n
    for i in n.inputs:
        r = up_tex0(i, depth + 1)
        if r: return r
    return None
nw = 0
for m in list(bpy.data.materials):
    if not m.use_nodes: continue
    try:
        if os.environ.get('BL_HYBRID', '1') == '1': pbr(m)
        weather(m); nw += 1
    except Exception as e: log('weather', m.name, repr(e))
log('weathered materials', nw)
for m in bpy.data.materials:   # Hybrid 4: stained glass reads dark and rich from outside, never neon
    if not m.name.startswith('R_glass') or not m.use_nodes: continue
    try:
        nt_ = m.node_tree; b_ = next(n for n in nt_.nodes if n.type == 'BSDF_PRINCIPLED'); bc = b_.inputs['Base Color']
        if bc.is_linked:
            src_ = bc.links[0].from_socket; h_ = nt_.nodes.new('ShaderNodeHueSaturation'); h_.inputs['Saturation'].default_value = 0.62; h_.inputs['Value'].default_value = 0.55; nt_.links.new(src_, h_.inputs['Color']); nt_.links.new(h_.outputs['Color'], bc)
        b_.inputs['Roughness'].default_value = 0.14; b_.inputs['Specular IOR Level'].default_value = 0.6; m['pbr'] = 1
        if b_.inputs['Normal'].is_linked: nt_.links.remove(b_.inputs['Normal'].links[0])
    except Exception as e: log('kaca gagal', repr(e))
def img_mean(im):
    try:
        w_, h_ = im.size; px_ = np.empty(w_ * h_ * 4, dtype=np.float32); im.pixels.foreach_get(px_); a_ = px_.reshape(-1, 4)[::97, :3]; return [float(x) for x in a_.mean(axis=0)]
    except Exception: return None
import numpy as np
# ---------------- hybrid props: Poly Haven models (CC0, local library) replace the proxy barrels/crates and dress the hero area ----------------
def ph_model(name):
    import glob
    fs = glob.glob(os.path.join(PHM, name, '*.gltf'))
    if not fs: log('model tidak ada', name); return None
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=fs[0]); new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('ph_' + name, None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    USED.add('model:' + name); return root, [o for o in new if o.type == 'MESH']
def ph_place(name, pos3, rotz=0.0, scale=1.0, tilt=0.0):
    # instances share mesh data (one copy in VRAM per model)
    if name not in PHCACHE:
        r = ph_model(name)
        if r is None: return
        PHCACHE[name] = r; root = r[0]
        try:   # Hybrid 3: one material language - photoscanned props lose their micro detail (flat roughness, soft normals, calmer colour)
            mats = {sl.material for o in r[1] for sl in o.material_slots if sl.material}
            for m in mats:
                if m.get('styl'): continue
                m['styl'] = 1
                for n in m.node_tree.nodes:
                    if n.type == 'NORMAL_MAP': n.inputs['Strength'].default_value = 0.3
            harmonise(list(mats), sat=0.82, val=1.08)
            for m in mats:   # Hybrid 4: pull the photo texture 45 % toward its own average colour -> lower texture frequency, still reads as wood
                b_ = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); tx_ = up_tex0(b_.inputs['Base Color']) if b_ else None
                c_ = img_mean(tx_.image) if tx_ is not None and tx_.image is not None else None
                if c_ is None or not b_.inputs['Base Color'].is_linked: continue
                src_ = b_.inputs['Base Color'].links[0].from_socket; fl = m.node_tree.nodes.new('ShaderNodeMix'); fl.data_type = 'RGBA'; fl.inputs[0].default_value = float(os.environ.get('BL_PROPFLAT', '0.45'))
                m.node_tree.links.new(src_, fl.inputs[6]); fl.inputs[7].default_value = (c_[0], c_[1], c_[2], 1); m.node_tree.links.new(fl.outputs[2], b_.inputs['Base Color'])
        except Exception as e: log('stylise prop gagal:', repr(e))
    else:
        src_root, meshes = PHCACHE[name]; root = bpy.data.objects.new('ph_' + name, None); sc.collection.objects.link(root)
        for o in meshes:
            c = o.copy(); sc.collection.objects.link(c); c.parent = root; c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    root.location = P(pos3); root.rotation_euler = (tilt, 0, rotz); root.scale = (scale,) * 3
CACHE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'cache')
def sf_import(uid8):
    d = os.path.join(CACHE, 'sf_' + uid8); f = next((os.path.join(dp, x) for dp, _, fs in os.walk(d) for x in fs if x.lower().endswith(('.glb', '.gltf'))), None) if os.path.isdir(d) else None
    if not f: log('aset sketchfab belum ada di cache', uid8); return None
    before = set(bpy.data.objects); mb = set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('sf_' + uid8, None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    bpy.context.view_layer.update()
    meshes = [o for o in new if o.type == 'MESH']
    for o in list(meshes):   # drop presentation ground planes
        if len(o.data.vertices) <= 8 and o.dimensions.z < 0.05 * max(o.dimensions.x, o.dimensions.y, 1e-6): bpy.data.objects.remove(o, do_unlink=True); meshes.remove(o)
    USED.add('sketchfab:' + uid8); return root, meshes, [m for m in bpy.data.materials if m not in mb]
def robust(meshes, lo=1.5, hi=98.5):
    import numpy as np
    pts = []
    for o in meshes:
        n = len(o.data.vertices); a = np.empty(n * 3, 'f'); o.data.vertices.foreach_get('co', a); M = np.array(o.matrix_world); pts.append(a.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    A = np.concatenate(pts); return np.percentile(A, lo, axis=0), np.percentile(A, hi, axis=0)
def slate_to_clay(m, b):
    # Hybrid 4: a slate roof (dark, cool) becomes the street's clay tile, whether its colour is a texture or a flat value
    nt = m.node_tree; base = b.inputs['Base Color']; tx = up_tex0(base) if base.is_linked else None
    c = img_mean(tx.image) if tx is not None and tx.image is not None else list(base.default_value[:3]) if not base.is_linked else None
    if c is None: return False
    lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    if not (c[2] >= c[0] * 0.92 and lum < 0.33): return False
    if base.is_linked: nt.links.remove(base.links[0])
    base.default_value = (0.6, 0.36, 0.29, 1); m.name = 'R_roof_sf_' + m.name; pbr(m); log('slate -> genteng tanah liat:', m.name, [round(x, 2) for x in c]); return True
def harmonise(mats, tint=(1, 1, 1), sat=0.8, val=1.1, clay=False):
    for m in mats:
        if not m.use_nodes: continue
        nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b is None: continue
        if clay and slate_to_clay(m, b): continue
        base = b.inputs['Base Color']
        if base.is_linked:
            src = base.links[0].from_socket; h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; nt.links.new(src, h.inputs['Color'])
            mx_ = nt.nodes.new('ShaderNodeMix'); mx_.data_type = 'RGBA'; mx_.blend_type = 'MULTIPLY'; mx_.inputs[0].default_value = 1.0; mx_.inputs[7].default_value = (*tint, 1); nt.links.new(h.outputs['Color'], mx_.inputs[6]); nt.links.new(mx_.outputs[2], base)
            if clay:
                sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(src, sp.inputs[0]); d = nt.nodes.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; nt.links.new(sp.outputs[2], d.inputs[0]); nt.links.new(sp.outputs[0], d.inputs[1])
                k0 = nt.nodes.new('ShaderNodeMapRange'); k0.inputs[1].default_value = -0.02; k0.inputs[2].default_value = 0.012; nt.links.new(d.outputs[0], k0.inputs[0])
                bw0 = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(src, bw0.inputs[0]); dk = nt.nodes.new('ShaderNodeMapRange'); dk.inputs[1].default_value = 0.22; dk.inputs[2].default_value = 0.36; dk.inputs[3].default_value = 1.0; dk.inputs[4].default_value = 0.0; nt.links.new(bw0.outputs[0], dk.inputs[0])
                k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; nt.links.new(k0.outputs[0], k.inputs[0]); nt.links.new(dk.outputs[0], k.inputs[1])   # only dark, cool surfaces (slate) turn to clay
                bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(src, bw.inputs[0]); g_ = nt.nodes.new('ShaderNodeMapRange'); g_.inputs[1].default_value = 0.0; g_.inputs[2].default_value = 0.35; g_.inputs[3].default_value = 0.55; g_.inputs[4].default_value = 1.25; nt.links.new(bw.outputs[0], g_.inputs[0])
                cl = nt.nodes.new('ShaderNodeMix'); cl.data_type = 'RGBA'; cl.blend_type = 'MULTIPLY'; cl.inputs[0].default_value = 1.0; cl.inputs[6].default_value = (0.66, 0.4, 0.33, 1); nt.links.new(g_.outputs[0], cl.inputs[7])
                fx = nt.nodes.new('ShaderNodeMix'); fx.data_type = 'RGBA'; nt.links.new(k.outputs[0], fx.inputs[0]); nt.links.new(mx_.outputs[2], fx.inputs[6]); nt.links.new(cl.outputs[2], fx.inputs[7]); nt.links.new(fx.outputs[2], base)
        b.inputs['Roughness'].default_value = 0.85; b.inputs['Metallic'].default_value = 0.0
        if b.inputs['Roughness'].is_linked: nt.links.remove(b.inputs['Roughness'].links[0])
        if b.inputs['Metallic'].is_linked: nt.links.remove(b.inputs['Metallic'].links[0])
def sf_fit(uid8, width, front, parent=None, target=(0, 0, 0), back_gap=0.0, tint=(1, 1, 1), sat=0.8, val=1.1, clay=False):
    # front: '-Y' or '+Y' = which way the asset's main facade faces in its own file. The facade ends up facing -Y of `parent` (or of the world).
    # target = (x centre, y of the FRONT plane, z of the base) in that space.
    r = sf_import(uid8)
    if r is None: return None
    root, meshes, mats = r; lo, hi = robust(meshes); sc_ = width / max(1e-6, float(hi[0] - lo[0])); rz = 0.0 if front == '-Y' else math.pi; sg = 1.0 if front == '-Y' else -1.0
    cx = (lo[0] + hi[0]) / 2; fy = lo[1] if front == '-Y' else hi[1]
    if parent is not None: root.parent = parent
    root.rotation_euler = (0, 0, rz); root.scale = (sc_,) * 3
    root.location = (target[0] - sg * cx * sc_, target[1] - sg * fy * sc_, target[2] - float(lo[2]) * sc_)
    harmonise(mats, tint, sat, val, clay)
    log(f'sketchfab {uid8}: lebar {float(hi[0] - lo[0]):.1f} -> {width:.1f} m (x{sc_:.2f}), tinggi {float(hi[2] - lo[2]) * sc_:.1f} m, dalam {float(hi[1] - lo[1]) * sc_:.1f} m')
    return root
def kids(o):
    out = []
    for c in o.children: out.append(c); out += kids(c)
    return out
PHCACHE = {}
if os.environ.get('BL_HERO', '1') == '1':
    try:
        # 1) the real central portal of Strasbourg Cathedral (photogrammetry, CC BY Renaud Toussaint) on our west front. three.js: front wall at z = -103.68
        # 2) two hero houses replace the procedural houses nearest to these street positions (three.js x, z)
        emps = [o for o in bpy.data.objects if o.name.startswith('house_')]
        for uid8, front, (tx, tz), tint in (('55df0214', '+Y', (-5.2, -8.0), (1.0, 0.97, 0.9)), ('5fe4f1fd', '-Y', (5.2, -13.0), (1.0, 0.95, 0.88))):
            if not emps: break
            e = min(emps, key=lambda o: (o.matrix_world.translation.x - tx) ** 2 + (o.matrix_world.translation.y + tz) ** 2); emps.remove(e)
            ch = [c for c in kids(e) if c.type == 'MESH']; inv = e.matrix_world.inverted(); xs = [(inv @ (c.matrix_world @ Vector(v))).x for c in ch for v in c.bound_box]
            wdt = max(xs) - min(xs) if xs else 6.0
            for c in ch: bpy.data.objects.remove(c, do_unlink=True)
            sf_fit(uid8, wdt * 1.02, front, parent=e, target=((max(xs) + min(xs)) / 2 if xs else 0.0, -0.35, 0.0), tint=tint, sat=0.85, val=1.08, clay=True)
            log('rumah hero', uid8, 'menggantikan', e.name, f'lebar {wdt:.1f}')
    except Exception as e:
        import traceback; log('hero assets gagal:', traceback.format_exc()[-500:])
if os.environ.get('BL_HYBRID', '1') == '1':
    try:
        k = 0
        for o in list(bpy.data.objects):
            if o.type != 'MESH' or not (o.name.startswith('prop_barrel') or o.name.startswith('prop_crate')): continue
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8; z0 = min(v.z for v in bb); h = max(v.z for v in bb) - z0
            if o.name.startswith('prop_barrel'): ph_place('wine_barrel_01', (cx, z0, -cy), rotz=k * 1.3, scale=h / 0.87)
            else: ph_place('wooden_crate_01' if k % 2 else 'wooden_crate_02', (cx, z0, -cy), rotz=k * 0.9, scale=max(0.9, h / 0.46))
            bpy.data.objects.remove(o, do_unlink=True); k += 1
        # dressing around the hero mark (three.js coordinates: x, y up, z)
        for nm, pos, rz, scl, tl in [('wine_barrel_01', (-4.35, 0, -2.3), 0.4, 1.15, 0), ('wine_barrel_01', (-3.75, 0, -3.1), 2.1, 1.0, 0), ('wooden_crate_02', (-4.3, 0, -0.5), 0.3, 1.0, 0),
                                     ('wicker_basket_01', (-4.3, 0.47, -0.5), 0.8, 1.5, 0), ('wooden_bucket_01', (-3.3, 0, -1.5), 0, 1.0, 0), ('wooden_ladder', (-4.6, 0, -4.6), 1.57, 1.9, -0.18),
                                     ('wooden_broom', (-4.72, 0, 0.9), 1.2, 1.0, -0.2), ('wooden_crate_01', (4.2, 0, -5.5), 0.5, 1.2, 0), ('wine_barrel_01', (4.3, 0, -6.6), 1.0, 1.1, 0),
                                     ('wooden_bucket_01', (-15.2, 0, -20.4), 0.5, 1.0, 0), ('wicker_basket_01', (-8.6, 1.0, -15.5), 0.2, 1.6, 0), ('wooden_table_02', (-6.4, 0, -17.2), 0.3, 1.0, 0), ('jug_01', (-6.4, 0.8, -17.2), 0.6, 1.0, 0),
                                     ('wicker_basket_01', (4.35, 0.85, -2.6), 0.3, 1.3, 0), ('jug_01', (4.35, 0.85, -3.9), 1.0, 1.0, 0), ('wicker_basket_01', (3.9, 0, -4.9), 1.2, 1.5, 0), ('wicker_basket_01', (-4.35, 0.85, -12.0), 0.5, 1.3, 0),
                                     ('wooden_bucket_01', (-3.8, 0, -13.9), 0.2, 1.0, 0), ('wine_barrel_01', (4.3, 0, 6.9), 0.7, 1.1, 0), ('wicker_basket_01', (4.35, 0.85, 5.4), 0.9, 1.3, 0), ('wooden_crate_01', (-4.2, 0, -25.6), 0.4, 1.1, 0), ('wine_barrel_01', (1.55, 0, 6.75), 0.5, 1.15, 0), ('wicker_basket_01', (1.5, 1.05, 6.72), 0.8, 1.2, 0)]:
            ph_place(nm, pos, rz, scl, tl)
        log('hybrid: aset terpakai', sorted(USED))
    except Exception as e:
        import traceback; log('hybrid props gagal:', traceback.format_exc()[-400:])
# tagged groups from the web set (clothes lines, extra dressing): their meshes get hide_render keys per frame
TAGMESH = {}
for tg in info.get('tags', ['clothes']):
    TAGMESH[tg] = []
    for c in [o for o in bpy.data.objects if o.name.startswith(tg + '_')]:
        stack = [c]
        while stack:
            o = stack.pop(); stack += list(o.children)
            if o.type == 'MESH': TAGMESH[tg].append(o)

# ---------------- sky: HDRI per shot (noon / dusk), each turned so its sun comes from that shot's sun direction ----------------
import numpy as np
HDRI = {'noon': 'kloofendal_48d_partly_cloudy_puresky_2k.hdr', 'dusk': 'belfast_sunset_puresky_2k.hdr'}
def hdri_info(fn):
    im = bpy.data.images.load(os.path.join(HERE, '..', '..', 'sz-tes', 'blender', 'hdri', fn)); w, h = im.size; px = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    lum = px[..., 0] * 0.2126 + px[..., 1] * 0.7152 + px[..., 2] * 0.0722; j, i = np.unravel_index(np.argmax(lum), lum.shape)
    lon, lat = ((i + 0.5) / w - 0.5) * 2 * math.pi, ((j + 0.5) / h - 0.5) * math.pi
    sky = float(np.median(lum[h // 2 + h // 8:, :]))                  # typical sky brightness above the horizon (rows are bottom-up)
    return im, Vector((math.cos(lat) * math.cos(lon), -math.cos(lat) * math.sin(lon), math.sin(lat))), lat, sky
ENVS = {k: hdri_info(v) for k, v in HDRI.items() if os.path.exists(os.path.join(HERE, '..', '..', 'sz-tes', 'blender', 'hdri', v))}
used_env = sorted({(d.get('bl') or {}).get('env', 'noon') for d in FR} & set(ENVS)) or ['noon']
turn = lambda k, sun: math.atan2(ENVS[k][1].y, ENVS[k][1].x) - math.atan2(P(sun).y, P(sun).x)
for k in used_env: log(f"hdri {k}: sun elevation {math.degrees(ENVS[k][2]):.0f} deg, sky {ENVS[k][3]:.3f}")
wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord'); bg = nt.nodes.new('ShaderNodeBackground'); wo = nt.nodes.new('ShaderNodeOutputWorld')
NODES = {}
for k in used_env:
    mp = nt.nodes.new('ShaderNodeMapping'); env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = ENVS[k][0]
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
    gain = nt.nodes.new('ShaderNodeMix'); gain.data_type = 'RGBA'; gain.blend_type = 'MULTIPLY'; gain.inputs[0].default_value = 1.0
    norm = ENVS['noon'][3] / ENVS[k][3] if 'noon' in ENVS and k != 'noon' else 1.0          # dusk sky brought to a similar brightness
    dk = norm * float(os.environ.get('BL_DUSK', '2.0')); gain.inputs[7].default_value = (dk * 1.05, dk * 0.92, dk * 0.86, 1) if k != 'noon' else (1.0, 1.0, 1.0, 1)
    nt.links.new(env.outputs['Color'], gain.inputs[6]); NODES[k] = (mp, gain)
col = NODES[used_env[0]][1].outputs[2]; mixes = []
for k in used_env[1:]:   # chain: noon -> dusk with a keyed factor per frame
    mxe = nt.nodes.new('ShaderNodeMix'); mxe.data_type = 'RGBA'; nt.links.new(col, mxe.inputs[6]); nt.links.new(NODES[k][1].outputs[2], mxe.inputs[7]); col = mxe.outputs[2]; mixes.append((k, mxe))
bg.inputs['Strength'].default_value = float(os.environ.get('BL_SKY', '1.0'))
# camera sees a bluer, richer sky; lighting keeps the real HDRI. A soft blue fill (not seen by the camera) lifts the shadows blue-ish
lp = nt.nodes.new('ShaderNodeLightPath'); hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = float(os.environ.get('BL_SKYSAT', '1.35')); hs.inputs['Value'].default_value = 0.92
nt.links.new(col, hs.inputs['Color'])
mx_s = nt.nodes.new('ShaderNodeMix'); mx_s.data_type = 'RGBA'; nt.links.new(lp.outputs['Is Camera Ray'], mx_s.inputs[0]); nt.links.new(col, mx_s.inputs[6]); nt.links.new(hs.outputs['Color'], mx_s.inputs[7])
nt.links.new(mx_s.outputs[2], bg.inputs['Color'])
fill = nt.nodes.new('ShaderNodeBackground'); fill.inputs['Color'].default_value = (0.86, 0.84, 0.9, 1)
inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'; inv.inputs[1].default_value = -float(os.environ.get('BL_FILL', '0.35')); inv.inputs[2].default_value = float(os.environ.get('BL_FILL', '0.35'))
nt.links.new(lp.outputs['Is Camera Ray'], inv.inputs[0]); nt.links.new(inv.outputs[0], fill.inputs['Strength'])
addsh = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(bg.outputs['Background'], addsh.inputs[0]); nt.links.new(fill.outputs['Background'], addsh.inputs[1]); nt.links.new(addsh.outputs[0], wo.inputs['Surface'])
# per frame: which sky, and its turn so the sun comes from the shot's sun direction (held to the next key = a hard cut)
for d in FR:
    blk = d.get('bl') or {}; k = blk.get('env', 'noon'); k = k if k in NODES else used_env[0]; sun = blk.get('sun') or info['sun']
    for kk, (mp, _) in NODES.items():
        mp.inputs['Rotation'].default_value = (0, 0, turn(kk, sun)); mp.inputs['Rotation'].keyframe_insert('default_value', frame=d['f'])
    for kk, mxe in mixes:
        mxe.inputs[0].default_value = 1.0 if kk == k else 0.0; mxe.inputs[0].keyframe_insert('default_value', frame=d['f'])
# Hybrid 4 lighting alternatives for the day frames: BL_LOOK = warm (HDRI sun, warmer) | overcast (no sun disc, soft sky) | late (low warm key lamp)
LOOKV = os.environ.get('BL_LOOK', '')
if LOOKV in ('overcast', 'late') and 'noon' in NODES:
    try:   # clamp the HDRI for lighting rays so its sun disc disappears; the camera still sees the real sky
        mp0, g0 = NODES['noon']; env0 = next(n for n in nt.nodes if n.type == 'TEX_ENVIRONMENT' and n.image == ENVS['noon'][0])
        sep = nt.nodes.new('ShaderNodeSeparateColor'); com = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(env0.outputs['Color'], sep.inputs[0])
        cap = float(os.environ.get('BL_SUNCAP', '2.5')) * ENVS['noon'][3]
        for ch in range(3):
            mn = nt.nodes.new('ShaderNodeMath'); mn.operation = 'MINIMUM'; mn.inputs[1].default_value = cap; nt.links.new(sep.outputs[ch], mn.inputs[0]); nt.links.new(mn.outputs[0], com.inputs[ch])
        cs = nt.nodes.new('ShaderNodeMix'); cs.data_type = 'RGBA'; nt.links.new(lp.outputs['Is Camera Ray'], cs.inputs[0]); nt.links.new(com.outputs[0], cs.inputs[6]); nt.links.new(env0.outputs['Color'], cs.inputs[7])
        if LOOKV == 'overcast':   # grey-white cloud light, the camera sky a paler, flatter blue
            gy = nt.nodes.new('ShaderNodeMix'); gy.data_type = 'RGBA'; gy.inputs[0].default_value = 0.55; nt.links.new(cs.outputs[2], gy.inputs[6]); gy.inputs[7].default_value = (0.75, 0.77, 0.8, 1)
            nt.links.new(gy.outputs[2], g0.inputs[6]); bg.inputs['Strength'].default_value = float(os.environ.get('BL_OVC_SKY', '2.2')); hs.inputs['Saturation'].default_value = 0.7
        else: nt.links.new(cs.outputs[2], g0.inputs[6]); bg.inputs['Strength'].default_value = float(os.environ.get('BL_LATE_SKY', '0.7'))
        log('look', LOOKV, 'sun cap', round(cap, 3))
    except Exception as e: log('look gagal', repr(e))
if LOOKV == 'late':   # low warm key from the shot's sun azimuth, 18 deg above the horizon
    kl = bpy.data.lights.new('late_sun', 'SUN'); kl.color = (1.0, 0.78, 0.58); kl.angle = math.radians(1.5); kl.energy = float(os.environ.get('BL_LATE_SUN', '4.5'))
    ko = bpy.data.objects.new('late_sun', kl); sc.collection.objects.link(ko); ko.rotation_mode = 'QUATERNION'
    for d in FR:
        sv = P((d.get('bl') or {}).get('sun') or info['sun']).normalized(); hz = Vector((sv.x, sv.y, 0)).normalized(); el_ = math.radians(18)
        v = Vector((hz.x * math.cos(el_), hz.y * math.cos(el_), math.sin(el_))); ko.rotation_quaternion = (-v).normalized().to_track_quat('-Z', 'Y'); ko.keyframe_insert('rotation_quaternion', frame=d['f'])
if LOOKV == 'warm':
    try: NODES['noon'][1].inputs[7].default_value = (1.06, 0.99, 0.9, 1); log('look warm')
    except Exception as e: log('look warm gagal', repr(e))
# a warm low sun lamp for the dusk shots (the sunset sky alone is too blue and soft); off in the noon shots, whose HDRI has a strong sun
dl = bpy.data.lights.new('dusk_sun', 'SUN'); dl.color = (1.0, 0.8, 0.64); dl.angle = math.radians(1.2)
dsun = bpy.data.objects.new('dusk_sun', dl); sc.collection.objects.link(dsun); dsun.rotation_mode = 'QUATERNION'
for d in FR:
    blk = d.get('bl') or {}; on = blk.get('env') == 'dusk'; sun = blk.get('sun') or info['sun']
    dl.energy = float(os.environ.get('BL_DUSK_SUN', '3.2')) if on else 0.0; dl.keyframe_insert('energy', frame=d['f'])
    dsun.rotation_quaternion = (-P(sun)).normalized().to_track_quat('-Z', 'Y'); dsun.keyframe_insert('rotation_quaternion', frame=d['f'])
# ---------------- sz-look "Finalisasi": night (dark blue sky, moon, glowing windows, lanterns) ----------------
ENVOF = {d['f']: (d.get('bl') or {}).get('env', 'noon') for d in FR}
SKY0 = bg.inputs['Strength'].default_value
for f, e in ENVOF.items():
    bg.inputs['Strength'].default_value = float(os.environ.get('BL_NIGHT_SKY', '0.03')) if e == 'night' else SKY0; bg.inputs['Strength'].keyframe_insert('default_value', frame=f)
    fill.inputs['Color'].default_value = (0.08, 0.14, 0.42, 1) if e == 'night' else (0.86, 0.84, 0.9, 1); fill.inputs['Color'].keyframe_insert('default_value', frame=f)
ml = bpy.data.lights.new('moon', 'SUN'); ml.color = (0.55, 0.68, 1.0); ml.angle = math.radians(3)
moon = bpy.data.objects.new('moon', ml); sc.collection.objects.link(moon); moon.rotation_mode = 'QUATERNION'
for d in FR:
    sun = (d.get('bl') or {}).get('sun') or info['sun']
    ml.energy = float(os.environ.get('BL_MOON', '0.5')) if ENVOF[d['f']] == 'night' else 0.0; ml.keyframe_insert('energy', frame=d['f'])
    moon.rotation_quaternion = (-P(sun)).normalized().to_track_quat('-Z', 'Y'); moon.keyframe_insert('rotation_quaternion', frame=d['f'])
def up_tex(sock, depth=0):
    if not sock.is_linked or depth > 6: return None
    n = sock.links[0].from_node
    if n.type == 'TEX_IMAGE': return n
    for i in n.inputs:
        r = up_tex(i, depth + 1)
        if r: return r
    return None
ng_glow = 0
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type != 'BSDF_PRINCIPLED': continue
        tx = up_tex(n.inputs['Emission Color'])
        if tx is None: continue
        m.node_tree.links.new(tx.outputs['Color'], n.inputs['Emission Color']); ng_glow += 1
        for f, e in ENVOF.items():
            n.inputs['Emission Strength'].default_value = float(os.environ.get('BL_GLOW', '9')) if e == 'night' else 0.0; n.inputs['Emission Strength'].keyframe_insert('default_value', frame=f)
log('window glow materials', ng_glow)
for k, lp_ in enumerate(info.get('lanterns', [])):
    pl = bpy.data.lights.new(f'lantern{k}', 'POINT'); pl.color = (1.0, 0.62, 0.3); pl.shadow_soft_size = 0.12
    po = bpy.data.objects.new(f'lantern{k}', pl); sc.collection.objects.link(po); po.location = P(lp_)
    for f, e in ENVOF.items():
        pl.energy = float(os.environ.get('BL_LANTERN', '260')) if e == 'night' else 0.0; pl.keyframe_insert('energy', frame=f)
def all_fcurves(act):
    try: return list(act.fcurves)
    except Exception: return [fc for ly in act.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves]
for idb in (nt, dl, dsun):
    if idb.animation_data and idb.animation_data.action:
        for fc in all_fcurves(idb.animation_data.action):
            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
wd.mist_settings.start = 9; wd.mist_settings.depth = 130; wd.mist_settings.falloff = 'QUADRATIC'

# ---------------- keyframe helpers (cuts hold their values so motion blur never smears across a cut) ----------------
shot_of = {d['f']: d['shot'] for d in FR}
CUTS = [d['f'] for k, d in enumerate(FR) if k and FR[k - 1]['shot'] != d['shot'] and FR[k - 1]['f'] == d['f'] - 1]
def key(ob, path, f, val, idx=-1):
    """set + keyframe; ob is the ID that owns the animation (an object, or camera data for lens/DOF)"""
    target = ob
    for part in path.split('.')[:-1]: target = getattr(target, part)
    setattr(target, path.split('.')[-1], val); ob.keyframe_insert(path, frame=f, index=idx)
def smooth_quats(vals):
    """keep consecutive quaternions on the same hemisphere so interpolation never spins the long way"""
    prev = None
    for f in sorted(vals):
        q = vals[f]
        if prev is not None and prev.dot(q) < 0: q = -q; vals[f] = q
        prev = q
    return vals
def hold_cuts(ob, path, values):
    """values: {frame: value} — add keys just after the last frame of a shot and just before the first frame of the next"""
    for b in CUTS:
        a = b - 1
        if a in values: key(ob, path, a + 0.45, values[a])
        if b in values: key(ob, path, b - 0.45, values[b])

# ---------------- camera ----------------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cd = cam.data; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24.0; cd.sensor_width = 24.0 * 1080 / 1920; cd.clip_start = 0.04; cd.clip_end = 3000
cd.dof.use_dof = True; cam.rotation_mode = 'QUATERNION'
V = {'location': {}, 'rotation_quaternion': {}, 'data.lens': {}, 'data.dof.focus_distance': {}, 'data.dof.aperture_fstop': {}}
for d in FR:
    c = d['cam']; f = d['f']; lens = 12.0 / math.tan(math.radians(c['fov']) / 2); s = max(0.2, c['focus'])
    cinf = c['cinf'] * float(os.environ.get('BL_DOF', '1.0'))
    fstop = 40.0 * lens * lens / (cinf * (s * 1000 - lens)) if cinf > 0.3 else 64.0    # same blur at infinity as the web renderer's DOF
    V['location'][f] = P(c['pos']); V['rotation_quaternion'][f] = C @ Quaternion((c['quat'][3], c['quat'][0], c['quat'][1], c['quat'][2]))
    V['data.lens'][f] = lens; V['data.dof.focus_distance'][f] = s; V['data.dof.aperture_fstop'][f] = max(0.05, min(64.0, fstop))
smooth_quats(V['rotation_quaternion'])
for path, vals in V.items():
    own, pth = (cd, path[5:]) if path.startswith('data.') else (cam, path)
    for f, v in vals.items(): key(own, pth, f, v)
    hold_cuts(own, pth, vals)

# ---------------- moving set pieces (tanks): world position + yaw per frame from the web engine ----------------
MOV = {}
for d in FR:
    for k, v in (d.get('movers') or {}).items(): MOV.setdefault(k, {})[d['f']] = v
for k, vals in MOV.items():
    ob = bpy.data.objects.get(k)
    if ob is None: log('mover tidak ada di GLB:', k); continue
    if len({tuple(round(x, 4) for x in v['pos']) + (round(v.get('ry', 0), 4),) + tuple(round(x, 4) for x in (v.get('quat') or ())) for v in vals.values()}) < 2: continue   # never moves in this render
    mw = ob.matrix_world.copy(); ob.parent = None; ob.matrix_world = mw; ob.rotation_mode = 'QUATERNION'
    Ci = C.inverted()
    Lc = {f: P(v['pos']) for f, v in vals.items()}
    Rc = smooth_quats({f: (C @ Quaternion((v['quat'][3], v['quat'][0], v['quat'][1], v['quat'][2])) @ Ci) if v.get('quat') else Quaternion((0, 0, 1), v['ry']) for f, v in vals.items()})
    for f in vals: key(ob, 'location', f, Lc[f]); key(ob, 'rotation_quaternion', f, Rc[f])
    hold_cuts(ob, 'location', Lc); hold_cuts(ob, 'rotation_quaternion', Rc); log('mover', k, len(vals), 'keys')
    # wheels (child nodes wheel_*): roll about the model's local z (three.js) = Blender local -Y after the importer's axis swap
    WN = {n for v in vals.values() for n in (v.get('wheels') or {})}
    for n in sorted(WN):
        wob = next((c for c in ob.children_recursive if c.name == n or c.name.startswith(n + '.')), None)
        if wob is None: log('roda tidak ada:', n); continue
        wob.rotation_mode = 'QUATERNION'
        for f, v in vals.items():
            th = (v.get('wheels') or {}).get(n, 0.0); key(wob, 'rotation_quaternion', f, C @ Quaternion((math.cos(th / 2), 0, 0, math.sin(th / 2))) @ Ci)
    if WN: log('roda', k, len(WN))

# ---------------- character cards: planes in the cards' own (three.js) local axes, image sequence per actor ----------------
def card_material(name, folder, emis):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    files = sorted(os.listdir(folder)); im = bpy.data.images.load(os.path.join(folder, files[0])); im.source = 'SEQUENCE'; im.alpha_mode = 'STRAIGHT'
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; tx.interpolation = 'Linear'; tx.extension = 'CLIP'
    u = tx.image_user; u.frame_start = 1; u.frame_offset = 0; u.frame_duration = anim['n']; u.use_auto_refresh = True
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], b.inputs['Alpha'])
    nt.links.new(tx.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emis
    b.inputs['Roughness'].default_value = 0.9; b.inputs['Specular IOR Level'].default_value = 0.1
    return m
def plane(name, w, h, y0=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, y0, 0), (w / 2, y0, 0), (w / 2, y0 + h, 0), (-w / 2, y0 + h, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new();
    for k, co in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[k].uv = co
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.rotation_mode = 'QUATERNION'; return ob
EMIS = float(os.environ.get('BL_CARD_EMIS', '0.55'))
for aid in anim['actors']:
    any_d = next(a for d in FR for a in d['actors'] if a['id'] == aid)
    ob = plane('card_' + aid, any_d['w'], any_d['h']); ob.data.materials.append(card_material('mat_' + aid, os.path.join(OUT, 'cards', aid), EMIS))
    ob.visible_shadow = True
    loc, rot, scl, hid = {}, {}, {}, {}
    for d in FR:
        a = next((x for x in d['actors'] if x['id'] == aid), None); f = d['f']; hid[f] = a is None
        if a: loc[f] = P(a['pos']); rot[f] = Q(a['quat']); scl[f] = Vector(a['scale'])
        key(ob, 'hide_render', f, a is None)
    smooth_quats(rot)
    for f in loc: key(ob, 'location', f, loc[f]); key(ob, 'rotation_quaternion', f, rot[f]); key(ob, 'scale', f, scl[f])
    hold_cuts(ob, 'location', loc); hold_cuts(ob, 'rotation_quaternion', smooth_quats(rot)); hold_cuts(ob, 'scale', scl)

# Hybrid 4: soft contact shadow under every character (ambient grounding the sun shadow alone does not give)
cm_ = bpy.data.materials.new('contact_shadow'); cm_.use_nodes = True; cn = cm_.node_tree; cn.nodes.clear()
gr_ = cn.nodes.new('ShaderNodeTexGradient'); gr_.gradient_type = 'SPHERICAL'; tco = cn.nodes.new('ShaderNodeTexCoord'); mpp = cn.nodes.new('ShaderNodeMapping'); mpp.inputs['Location'].default_value = (0, 0, 0)
cn.links.new(tco.outputs['Object'], mpp.inputs['Vector']); cn.links.new(mpp.outputs['Vector'], gr_.inputs['Vector'])
rmp_ = cn.nodes.new('ShaderNodeMapRange'); rmp_.inputs[1].default_value = 0.0; rmp_.inputs[2].default_value = 1.0; rmp_.inputs[3].default_value = 0.0; rmp_.inputs[4].default_value = float(os.environ.get('BL_CONTACT', '0.42')); cn.links.new(gr_.outputs['Fac'], rmp_.inputs[0])
tr_ = cn.nodes.new('ShaderNodeBsdfTransparent'); dk_ = cn.nodes.new('ShaderNodeBsdfDiffuse'); dk_.inputs['Color'].default_value = (0.05, 0.035, 0.03, 1)
ms_ = cn.nodes.new('ShaderNodeMixShader'); cn.links.new(rmp_.outputs[0], ms_.inputs[0]); cn.links.new(tr_.outputs[0], ms_.inputs[1]); cn.links.new(dk_.outputs[0], ms_.inputs[2])
oo_ = cn.nodes.new('ShaderNodeOutputMaterial'); cn.links.new(ms_.outputs[0], oo_.inputs['Surface'])
try: cm_.blend_method = 'BLEND'
except Exception: pass
for aid in anim['actors']:
    me_ = bpy.data.meshes.new('contact_' + aid); r_ = 1.0; me_.from_pydata([(-r_, -r_, 0), (r_, -r_, 0), (r_, r_, 0), (-r_, r_, 0)], [], [(0, 1, 2, 3)]); me_.materials.append(cm_)
    co_ = bpy.data.objects.new('contact_' + aid, me_); sc.collection.objects.link(co_); co_.visible_shadow = False
    for d in FR:
        a = next((x for x in d['actors'] if x['id'] == aid), None); f = d['f']; key(co_, 'hide_render', f, a is None)
        if a and P(a['pos']).z > 0.2 and abs(P(a['pos']).z - 1.04) > 0.12: key(co_, 'hide_render', f, True); a = None   # seated on the wagon: no ground shadow
        if a:
            pp = P(a['pos']); s_ = abs(a['scale'][1]) * a['h'] * 0.19; key(co_, 'location', f, Vector((pp.x, pp.y, pp.z + 0.012))); key(co_, 'scale', f, Vector((s_ * 1.25, s_ * 0.85, 1)))
# ---------------- stopwatch: real chrome, face as an image sequence, hand turned per frame ----------------
def add(op, **kw):
    getattr(bpy.ops.mesh, op)(**kw); o = bpy.context.active_object; return o
chrome = bpy.data.materials.new('chrome'); chrome.use_nodes = True; cb = chrome.node_tree.nodes['Principled BSDF']
cb.inputs['Base Color'].default_value = (0.86, 0.88, 0.9, 1); cb.inputs['Metallic'].default_value = 1.0; cb.inputs['Roughness'].default_value = 0.16
red = bpy.data.materials.new('hand'); red.use_nodes = True; red.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.69, 0.04, 0.03, 1); red.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.35
dark = bpy.data.materials.new('cap'); dark.use_nodes = True; dark.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.03, 0.03, 0.035, 1)
root = bpy.data.objects.new('watch', None); sc.collection.objects.link(root); root.rotation_mode = 'QUATERNION'
parts = []
def part(o, m):
    o.data.materials.append(m); o.parent = root; bpy.ops.object.shade_smooth(); parts.append(o); return o
R = 0.3
part(add('primitive_cylinder_add', radius=R, depth=0.09, vertices=96), chrome)
part(add('primitive_torus_add', major_radius=R - 0.012, minor_radius=0.026, major_segments=96, minor_segments=18, location=(0, 0, 0.045)), chrome)
part(add('primitive_cylinder_add', radius=0.04, depth=0.07, vertices=24, location=(0, R + 0.03, 0), rotation=(math.pi / 2, 0, 0)), chrome)
part(add('primitive_cylinder_add', radius=0.068, depth=0.07, vertices=32, location=(0, R + 0.09, 0), rotation=(math.pi / 2, 0, 0)), chrome)
part(add('primitive_torus_add', major_radius=0.075, minor_radius=0.018, major_segments=40, minor_segments=12, location=(0, R + 0.19, 0)), chrome)
for s in (-1, 1):
    a = s * 0.75; part(add('primitive_cylinder_add', radius=0.028, depth=0.07, vertices=16, location=(math.sin(a) * (R + 0.03), math.cos(a) * (R + 0.03), 0), rotation=(math.pi / 2, 0, -a)), chrome)
face = add('primitive_circle_add', vertices=96, radius=R - 0.03, fill_type='NGON', location=(0, 0, 0.046)); face.parent = root; parts.append(face)
me = face.data; uv = me.uv_layers.new()
for poly in me.polygons:
    for li in poly.loop_indices: co = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (co.x / (2 * (R - 0.03)) + 0.5, co.y / (2 * (R - 0.03)) + 0.5)
face.data.materials.append(card_material('watchface', os.path.join(OUT, 'watch'), 0.35))
hm = bpy.data.meshes.new('hand'); pts = [(-0.016, -0.05), (0.016, -0.05), (0.009, 0.2), (0, 0.225), (-0.009, 0.2)]
hm.from_pydata([(x, y, 0) for x, y in pts] + [(x, y, 0.008) for x, y in pts], [], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(k, (k + 1) % 5, (k + 1) % 5 + 5, k + 5) for k in range(5)])
hand = bpy.data.objects.new('hand', hm); sc.collection.objects.link(hand); hand.parent = root; hand.location = (0, 0, 0.05); hand.data.materials.append(red); parts.append(hand)
part(add('primitive_cylinder_add', radius=0.024, depth=0.02, vertices=24, location=(0, 0, 0.062)), dark)
for o in parts: o.visible_shadow = False
wl, wr, ws, wh = {}, {}, {}, {}
for d in FR:
    f, wdat = d['f'], d['watch']
    for o in [root] + parts: key(o, 'hide_render', f, wdat is None)
    if wdat:
        wl[f] = P(wdat['pos']); wr[f] = Q(wdat['quat']); ws[f] = Vector([wdat['scale']] * 3); wh[f] = -wdat['min'] / 60 * 2 * math.pi
smooth_quats(wr)
for f in wl: key(root, 'location', f, wl[f]); key(root, 'rotation_quaternion', f, wr[f]); key(root, 'scale', f, ws[f]); key(hand, 'rotation_euler', f, (0, 0, wh[f]))
hold_cuts(root, 'location', wl); hold_cuts(root, 'rotation_quaternion', wr); hold_cuts(root, 'scale', ws)

# ---------------- hidden set dressing per frame (clothes lines in the running shot) ----------------
for d in FR:
    for tg, obs in TAGMESH.items():
        for o in obs: key(o, 'hide_render', d['f'], tg in d['hide'])

# ---------------- render settings ----------------
sc.render.engine = 'CYCLES'; cy = sc.cycles
if DEV == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences; ok = False
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            pr.compute_device_type = t; pr.refresh_devices(); devs = [x for x in pr.devices if x.type == t]
            if devs:
                for x in pr.devices: x.use = x.type == t
                ok = True; log('GPU:', t, [x.name for x in devs]); break
        except Exception: pass
    cy.device = 'GPU' if ok else 'CPU'
else: cy.device = 'CPU'
cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
try: cy.denoising_use_gpu = cy.device == 'GPU'
except Exception: pass
cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 8.0; cy.caustics_reflective = False; cy.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = int(1080 * RES), int(1920 * RES), 100
sc.render.use_persistent_data = True
sc.render.use_motion_blur = MODE == 'full' or os.environ.get('BL_MB') == '1'; sc.render.motion_blur_shutter = 0.5
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'AgX'
for lk in (os.environ.get('BL_LOOK', 'Punchy'), 'AgX - ' + os.environ.get('BL_LOOK', 'Punchy')):
    try: sc.view_settings.look = lk; log('look', lk); break
    except Exception: pass
sc.view_settings.exposure = float(os.environ.get('BL_EXPO', '0.75'))

# ---------------- compositor: bloom + warm haze from the mist pass + split tone ----------------
vl = sc.view_layers[0]; vl.use_pass_mist = True; vl.use_pass_normal = True; vl.use_pass_z = True
try: vl.pass_alpha_threshold = 0.5
except Exception as e: log('alpha threshold', e)
# Hybrid 3 root cause: the Z pass is neither anti-aliased nor lens-blurred, so ink built from it was jagged, speckled where the lens
# is soft (noisy per-sample depth) and left a grey halo around defocused silhouettes. Depth now comes from a shader AOV, which is
# filtered and defocused exactly like the beauty pass: lines are smooth and fade by themselves where the picture is soft.
# The cards write a second AOV (their alpha) so no compositor line is added on top of the characters' own drawn outline.
INKSRC = os.environ.get('BL_INK_SRC', 'aov')
if INKSRC == 'aov':
    try:
        for nm in ('inkz', 'inkm'):
            a_ = vl.aovs.add(); a_.name = nm; a_.type = 'VALUE'
        for m in bpy.data.materials:
            if not m.use_nodes or m.node_tree is None: continue
            nt = m.node_tree; iscard = m.name.startswith('mat_') or m.name.startswith('watchface')
            ao_ = nt.nodes.new('ShaderNodeOutputAOV'); ao_.aov_name = 'inkm' if iscard else 'inkz'
            if iscard:
                tx_ = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
                if tx_: nt.links.new(tx_.outputs['Alpha'], ao_.inputs['Value'])
                else: ao_.inputs['Value'].default_value = 1.0
            else:
                cdn = nt.nodes.new('ShaderNodeCameraData'); lg_ = nt.nodes.new('ShaderNodeMath'); lg_.operation = 'LOGARITHM'; lg_.inputs[1].default_value = 2.0
                ad_ = nt.nodes.new('ShaderNodeMath'); ad_.operation = 'ADD'; ad_.inputs[1].default_value = 8.0
                nt.links.new(cdn.outputs['View Z Depth'], lg_.inputs[0]); nt.links.new(lg_.outputs[0], ad_.inputs[0]); nt.links.new(ad_.outputs[0], ao_.inputs['Value'])
        try:   # the sky writes a far depth, so a distant silhouette gets a fine line instead of a full-strength step
            wn = sc.world.node_tree; wa = wn.nodes.new('ShaderNodeOutputAOV'); wa.aov_name = 'inkz'; wa.inputs['Value'].default_value = float(os.environ.get('BL_INK_SKY', '16.0'))
        except Exception as e: log('ink AOV langit gagal:', repr(e))
        log('ink AOV: on')
    except Exception as e: log('ink AOV gagal:', repr(e)); INKSRC = 'z'
ng = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); sc.compositing_node_group = ng
ng.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
rl = ng.nodes.new('CompositorNodeRLayers'); out = ng.nodes.new('NodeGroupOutput')
gl = ng.nodes.new('CompositorNodeGlare')
for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', 0.9), ('Strength', 0.5), ('Size', 0.55)):
    try: gl.inputs[k].default_value = v
    except Exception as e: log('glare', k, e)
mu = ng.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = float(os.environ.get('BL_HAZE', '0.4'))
mx = ng.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MIX'; mx.inputs[7].default_value = (0.97, 0.87, 0.74, 1)
cbn = ng.nodes.new('CompositorNodeColorBalance')
try:
    cbn.inputs['Type'].default_value = 'Offset/Power/Slope (ASC-CDL)'
except Exception:
    pass
L = ng.links
L.new(rl.outputs['Image'], gl.inputs['Image']); L.new(gl.outputs['Image'], mx.inputs[6])
# ---- sz-look "Finalisasi": ink lines from the normal + depth passes (cards are cut out by the alpha threshold), drawn before the bloom ----
try:
    def sobel(src, kind='Sobel'):
        fn = ng.nodes.new('CompositorNodeFilter')
        try: fn.inputs['Type'].default_value = kind
        except Exception: fn.filter_type = kind.upper()
        L.new(src, fn.inputs['Image']); return fn.outputs['Image']
    def gain(src, g):
        mn = ng.nodes.new('ShaderNodeMath'); mn.operation = 'MULTIPLY'; mn.use_clamp = True; mn.inputs[1].default_value = g; L.new(src, mn.inputs[0]); return mn.outputs[0]
    dz = rl.outputs.get('Depth') or rl.outputs.get('Z'); nr = rl.outputs.get('Normal')
    lg = ng.nodes.new('ShaderNodeMath'); lg.operation = 'LOGARITHM'; lg.inputs[1].default_value = 2.0; L.new(dz, lg.inputs[0])
    e_n = gain(sobel(nr), float(os.environ.get('BL_INK_N', '0.75')))
    aovz = rl.outputs.get('inkz') if INKSRC == 'aov' else None; aovm = rl.outputs.get('inkm') if INKSRC == 'aov' else None
    log('ink source:', 'AOV' if aovz is not None else 'Z pass')
    ab = ng.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sobel(aovz if aovz is not None else lg.outputs[0], 'Laplace'), ab.inputs[0]); e_d = gain(ab.outputs[0], float(os.environ.get('BL_INK_D', '5')))
    mxm = ng.nodes.new('ShaderNodeMath'); mxm.operation = 'MAXIMUM'; L.new(e_n, mxm.inputs[0]); L.new(e_d, mxm.inputs[1])
    thr = ng.nodes.new('ShaderNodeMath'); thr.operation = 'SMOOTHSTEP' if False else 'SUBTRACT'; thr.use_clamp = True; thr.inputs[1].default_value = 0.35; L.new(mxm.outputs[0], thr.inputs[0])
    eo = thr.outputs[0]
    try:   # R9: thicker lines (dilate the edge mask by ~1 px)
        dn = ng.nodes.new('CompositorNodeDilateErode')
        try: dn.inputs['Size'].default_value = int(os.environ.get('BL_INK_PX', '1'))
        except Exception: dn.distance = int(os.environ.get('BL_INK_PX', '1'))
        src_in = dn.inputs.get('Mask') or dn.inputs[0]; L.new(eo, src_in); eo = dn.outputs[0]; log('ink dilate: on')
    except Exception as e: log('ink dilate gagal:', repr(e))
    # R10: ink only where the lens is sharp. Out-of-focus areas have noisy depth/normal passes (speckled fringes in R9),
    # so the lines fade with the blur circle: fac = 1 - clamp(K * |1/focus - 1/z|), K from the shot's blur size, keyed per frame.
    def mth(op, a=None, b=None, clamp=False):
        n = ng.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in ((0, a), (1, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n
    invz = mth('DIVIDE', 1.0, dz); kF = mth('ADD', 0.2, 0.0); kK = mth('ADD', 0.0, 0.0)
    for d in FR:
        c = d['cam']; kF.inputs[0].default_value = 1.0 / max(0.3, c['focus']); kF.inputs[0].keyframe_insert('default_value', frame=d['f'])
        kK.inputs[0].default_value = float(os.environ.get('BL_INK_DOF', '0.6')) * c.get('cinf', 0); kK.inputs[0].keyframe_insert('default_value', frame=d['f'])
    blur = mth('MULTIPLY', mth('ABSOLUTE', mth('SUBTRACT', invz.outputs[0], kF.outputs[0]).outputs[0]).outputs[0], kK.outputs[0], True)
    sharp = mth('SUBTRACT', 1.0, blur.outputs[0], True)
    if aovz is None: eo = mth('MULTIPLY', eo, sharp.outputs[0]).outputs[0]
    if aovm is not None:   # keep the compositor line off the characters (they carry their own drawn outline)
        try:
            dm = ng.nodes.new('CompositorNodeDilateErode')
            try: dm.inputs['Size'].default_value = 3
            except Exception: dm.distance = 3
            L.new(mth('GREATER_THAN', aovm, 0.02).outputs[0], dm.inputs.get('Mask') or dm.inputs[0]); eo = mth('MULTIPLY', eo, mth('SUBTRACT', 1.0, dm.outputs[0], True).outputs[0]).outputs[0]
        except Exception as e: log('ink mask gagal:', repr(e))
    try:   # anti-alias the line mask
        bl_ = ng.nodes.new('CompositorNodeBlur')
        try: bl_.inputs['Size'].default_value = (1.2, 1.2)
        except Exception:
            try: bl_.size_x = 1; bl_.size_y = 1
            except Exception: pass
        L.new(eo, bl_.inputs['Image']); eo = bl_.outputs['Image']; log('ink blur: on')
    except Exception as e: log('ink blur gagal:', repr(e))
    edge = gain(eo, 3.0 * float(os.environ.get('BL_INK', '0.9')))
    ink = ng.nodes.new('ShaderNodeMix'); ink.data_type = 'RGBA'; ink.blend_type = 'MIX'; ink.inputs[7].default_value = (*[float(x) for x in os.environ.get('BL_INK_COL', '0.06,0.032,0.022').split(',')], 1)
    L.new(edge, ink.inputs[0]); L.new(rl.outputs['Image'], ink.inputs[6]); L.new(ink.outputs[2], gl.inputs['Image']); log('ink: on')
except Exception as e:
    log('ink gagal:', repr(e))
mist = rl.outputs.get('Mist')
if mist:   # haze on the set only: the sky (mist = 1) keeps its blue
    sky_m = ng.nodes.new('ShaderNodeMath'); sky_m.operation = 'LESS_THAN'; sky_m.inputs[1].default_value = 0.995
    mm = ng.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
    L.new(mist, sky_m.inputs[0]); L.new(mist, mu.inputs[0]); L.new(mu.outputs[0], mm.inputs[0]); L.new(sky_m.outputs[0], mm.inputs[1]); L.new(mm.outputs[0], mx.inputs[0])
else: mx.inputs[0].default_value = 0.0; log('no mist output')
# warm sun / cool shade split tone + a little more colour, like the reference
cbal = ng.nodes.new('CompositorNodeColorBalance'); cbal.inputs['Type'].default_value = 'Lift/Gamma/Gain'
for nm, col in (('Lift', (1.0, 0.985, 0.97, 1)), ('Gamma', (1.0, 0.99, 0.97, 1)), ('Gain', (1.1, 1.0, 0.89, 1))):
    for sk in cbal.inputs:
        if sk.name == nm and sk.type == 'RGBA': sk.default_value = col
hsat = ng.nodes.new('CompositorNodeHueSat'); hsat.inputs['Saturation'].default_value = float(os.environ.get('BL_SAT', '1.02'))
L.new(mx.outputs[2], cbal.inputs['Image']); L.new(cbal.outputs['Image'], hsat.inputs['Image']); L.new(hsat.outputs['Image'], out.inputs[0])
if os.environ.get('BL_RAW') == '1': L.new(rl.outputs['Image'], out.inputs[0]); log('RAW: beauty pass straight to the output (no ink, haze, bloom, grade)')
# exposure and colour per sky: the noon shots a little brighter and calmer in colour, the dusk shots as they are (held per shot)
EXPO = {'noon': float(os.environ.get('BL_EXPO', '0.95')), 'dusk': float(os.environ.get('BL_EXPO_DUSK', '0.6')), 'night': float(os.environ.get('BL_EXPO_NIGHT', '0.4'))}
SAT = {'noon': float(os.environ.get('BL_SAT', '0.86')), 'dusk': float(os.environ.get('BL_SAT_DUSK', '1.0')), 'night': float(os.environ.get('BL_SAT_NIGHT', '1.15'))}
for d in FR:
    k = (d.get('bl') or {}).get('env', 'noon'); k = k if k in EXPO else 'noon'
    ov = d.get('bl') or {}
    sc.view_settings.exposure = ov.get('expo') if ov.get('expo') is not None else EXPO[k]; sc.keyframe_insert('view_settings.exposure', frame=d['f'])
    hsat.inputs['Saturation'].default_value = ov.get('sat') if ov.get('sat') is not None else SAT[k]; hsat.inputs['Saturation'].keyframe_insert('default_value', frame=d['f'])
# R9 night grade: no warm haze, cool gain (the warm split tone turned the night brown)
gsock = next((sk for sk in cbal.inputs if sk.name == 'Gain' and sk.type == 'RGBA'), None)
for d in FR:
    nightf = (d.get('bl') or {}).get('env') == 'night'
    envf = (d.get('bl') or {}).get('env', 'noon')
    # R12 air: blue haze by day (depth), warm at dusk, dark blue at night so far buildings sink into the sky
    mu.inputs[1].default_value = float(os.environ.get('BL_HAZE_NIGHT', '0.85')) if nightf else float(os.environ.get('BL_HAZE', '0.4')); mu.inputs[1].keyframe_insert('default_value', frame=d['f'])
    mx.inputs[7].default_value = (0.03, 0.045, 0.12, 1) if nightf else (0.97, 0.87, 0.74, 1) if envf == 'dusk' else (0.70, 0.82, 1.0, 1); mx.inputs[7].keyframe_insert('default_value', frame=d['f'])
    if gsock: gsock.default_value = (0.78, 0.92, 1.25, 1) if nightf else (1.1, 1.0, 0.89, 1); gsock.keyframe_insert('default_value', frame=d['f'])
for idb in (sc, ng):
    if idb.animation_data and idb.animation_data.action:
        for fc in all_fcurves(idb.animation_data.action):
            if 'exposure' in fc.data_path or 'Saturation' in fc.data_path or 'inputs' in fc.data_path:
                for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'

# ---------------- render ----------------
os.makedirs(os.path.join(OUT, 'frames'), exist_ok=True)
t0 = time.time()
ONLY = [int(x) for x in os.environ.get('BL_ONLY', '').split(',') if x]
if os.environ.get('BL_DRY'): log('DRY RUN OK: scene built, stopping before render'); LOGF.flush() if 'LOGF' in globals() else None; raise SystemExit(0)
sc.render.use_persistent_data = len(FR) > 40   # Hybrid 4 motion previews: keep the BVH/textures between frames
if MODE == 'cek':
    for d in FR:
        if ONLY and d['f'] not in ONLY: continue
        sc.frame_set(d['f']); sc.render.filepath = os.path.join(OUT, 'frames', f"{d['f']:04d}.png"); bpy.ops.render.render(write_still=True)
        log(f"frame {d['f']} {d['shot']} ({time.time() - t0:.0f}s)")
else:
    sc.render.filepath = os.path.join(OUT, 'frames', '####'); bpy.ops.render.render(animation=True)
log(f'render selesai ({time.time() - t0:.0f}s)')
