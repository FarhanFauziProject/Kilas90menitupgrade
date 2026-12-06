# Blender side of the asset evaluation: import each candidate, measure it, render one neutral tile.
import bpy, sys, os, json, math
from mathutils import Vector
D = sys.argv[sys.argv.index('--') + 1]
todo = json.load(open(os.path.join(D, 'todo.json'), encoding='utf-8'))
for it in todo:
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
        bpy.ops.import_scene.gltf(filepath=it['file'])
        meshes = [o for o in sc.objects if o.type == 'MESH']
        if not meshes: print('SHEET kosong', it['id']); continue
        lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3); tris = 0
        for o in meshes:
            o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
        size = hi - lo; ctr = (lo + hi) / 2; R = max(size) or 1
        tex = max([max(i.size) for i in bpy.data.images if i.size[0]] or [0])
        print('ASET ' + json.dumps({'id': it.get('tile', it['id']), 'tris': tris, 'dims': [round(v, 2) for v in size], 'lo': [round(v, 2) for v in lo], 'tex': tex, 'mats': len(bpy.data.materials)}), flush=True)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
        dirv = Vector(it.get('view') or (0.75, -1.0, 0.45)).normalized(); cam.location = ctr + dirv * R * 2.6; cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.clip_end = R * 20; cam.data.clip_start = R * 0.01
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.5; sun.data.angle = math.radians(4); sun.rotation_euler = (math.radians(50), 0, math.radians(35)); sc.collection.objects.link(sun)
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.7, 0.85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
        bpy.ops.mesh.primitive_plane_add(size=R * 30, location=(ctr.x, ctr.y, lo.z))
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
        try:
            pf = bpy.context.preferences.addons['cycles'].preferences
            for t in ('OPTIX', 'CUDA'):
                try: pf.compute_device_type = t; break
                except Exception: pass
            pf.get_devices()
            for dv in pf.devices: dv.use = True
            sc.cycles.device = 'GPU'
        except Exception as e: print('SHEET gpu', e)
        sc.render.resolution_x = sc.render.resolution_y = 480; sc.render.filepath = os.path.join(D, it.get('tile', it['id']) + '.png'); sc.view_settings.view_transform = 'AgX'
        bpy.ops.render.render(write_still=True)
    except Exception as e:
        print('SHEET gagal', it['id'], repr(e)[:200], flush=True)
