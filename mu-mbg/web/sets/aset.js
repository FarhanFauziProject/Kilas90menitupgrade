// The shared Kilas90Menit asset library (../../aset3d, served at /aset3d/ by render.py): models, HDRIs and PBR textures.
//   await loadAset(['kalkulator_meja', ...], ['metal_plate', ...], ['newman_cafeteria'])   once, before the sets are built
//   put(parent, key, { h | w | fit, x, y, z, ry, tint, mat, cast })  a clone, scaled to a height / width in metres, standing on y
//   inst(parent, key, matrices, { h })                              the model as InstancedMeshes (one per primitive), for crowds of copies
//   pbrA(id, [rx, ry], { color, rough, metal, ns })                  a material from an aset3d/pht texture set
//   hdri(id)                                                         the equirectangular HDR texture (main.js turns it into the environment)
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { HDRLoader } from '../lib/HDRLoader.js';

const BASE = 'aset3d/';
let MAN = null; const M = {}, T = {}, H = {}, IM = {};
export const asetMan = () => MAN;
export async function loadAset(models = [], texs = [], hdris = [], imgs = []) {
  MAN = MAN || await (await fetch(BASE + 'MANIFEST.json')).json();
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), jobs = [];
  for (const k of models) if (!M[k]) { const e = MAN[k]; if (!e) { console.warn('aset: tidak ada di MANIFEST', k); continue; }
    jobs.push(gl.loadAsync(BASE + e.path.replace(/^aset3d\//, '')).then((g) => { M[k] = prep(g.scene); }).catch((er) => console.warn('aset ERR', k, er.message))); }
  for (const id of texs) for (const k of ['diff', 'nor_gl', 'rough', 'ao']) if (!T[id + ':' + k])
    jobs.push(tl.loadAsync(`${BASE}pht/${id}/${id}_${k}_2k.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.mimeType = 'image/jpeg'; if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace; T[id + ':' + k] = t; }).catch(() => {}));
  for (const id of hdris) if (!H[id]) jobs.push(new HDRLoader().loadAsync(`${BASE}hdri/${id}_2k.hdr`).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; H[id] = t; }));
  for (const id of imgs) if (!IM[id]) jobs.push(new Promise((ok) => { const im = new Image(); im.onload = () => { IM[id] = im; ok(); }; im.onerror = () => { console.warn('aset img ERR', id); ok(); }; im.src = BASE + id; }));
  await Promise.all(jobs);
}
export const img = (id) => IM[id];
export const hdri = (id) => H[id];
export const hasAset = (k) => !!M[k];

// bake every mesh's world matrix into a flat list: { geo, mat, m } relative to the model's base (centred in x/z, standing on y=0, 1 = its own units)
function prep(root) {
  root.updateMatrixWorld(true); const parts = [], box = new THREE.Box3(), bx = [];
  root.traverse((n) => { if (n.isMesh && n.visible) bx.push([n, new THREE.Box3().setFromObject(n, true)]); });
  // drop giant ground planes / skydomes (anything 60x bigger than the median part)
  const d = bx.map(([, b]) => b.getSize(new THREE.Vector3()).length()).sort((a, b) => a - b), med = d[d.length >> 1] || 1;
  for (const [n, b] of bx) { if (bx.length > 3 && b.getSize(new THREE.Vector3()).length() > 60 * med) continue; box.union(b); parts.push(n); }
  const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), base = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z);
  const out = parts.map((n) => { const m = n.material; if (m && m.map) m.map.anisotropy = 8;
    return { geo: n.geometry, mat: m, m: base.clone().multiply(n.matrixWorld), skinned: n.isSkinnedMesh }; });
  return { parts: out, size: s };
}
const scaleFor = (A, o) => o.s ?? (o.h ? o.h / A.size.y : o.w ? o.w / A.size.x : o.d ? o.d / A.size.z : o.fit ? o.fit / Math.max(A.size.x, A.size.y, A.size.z) : 1);
const matFor = (m, o) => { if (o.mat) return typeof o.mat === 'function' ? o.mat(m) : o.mat; if (!o.tint && o.rough == null && o.metal == null) return m;
  const c = m.clone(); if (o.tint) c.color.multiply(new THREE.Color(o.tint)); if (o.rough != null) c.roughness = o.rough; if (o.metal != null) c.metalness = o.metal; return c; };
export function size(key, o = {}) { const A = M[key]; return A ? A.size.clone().multiplyScalar(scaleFor(A, o)) : null; }
export function put(par, key, o = {}) {
  const A = M[key], G = new THREE.Group(); if (!A) { console.warn('aset belum dimuat', key); return G; }
  const s = scaleFor(A, o); G.position.set(o.x || 0, o.y || 0, o.z || 0); G.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); G.scale.setScalar(s); if (o.sy) G.scale.y *= o.sy;
  for (const p of A.parts) { const me = new THREE.Mesh(p.geo, matFor(p.mat, o)); me.matrixAutoUpdate = false; me.matrix.copy(p.m); me.castShadow = o.cast ?? true; me.receiveShadow = true; G.add(me); }
  par.add(G); return G;
}
export function inst(par, key, mats, o = {}) {
  const A = M[key], G = new THREE.Group(); if (!A) { console.warn('aset belum dimuat', key); return G; }
  const s = scaleFor(A, o), S = new THREE.Matrix4().makeScale(s, s, s);
  for (const p of A.parts) { const I = new THREE.InstancedMesh(p.geo, matFor(p.mat, o), mats.length); const loc = S.clone().multiply(p.m);
    mats.forEach((m, i) => I.setMatrixAt(i, m.clone().multiply(loc))); I.castShadow = o.cast ?? true; I.receiveShadow = true; G.add(I); }
  par.add(G); return G;
}
export function pbrA(id, rep = [1, 1], o = {}) {
  const c = (k) => { const t0 = T[id + ':' + k]; if (!t0) return null; const t = t0.clone(); t.needsUpdate = true; t.repeat.set(...rep); if (o.rot) { t.center.set(0.5, 0.5); t.rotation = o.rot; } return t; };
  const m = new THREE.MeshStandardMaterial({ map: o.flat ? null : c('diff'), normalMap: c('nor_gl'), roughnessMap: c('rough'), aoMap: o.ao ? c('ao') : null, color: o.color || '#ffffff',
    roughness: o.rough ?? 1, metalness: o.metal ?? 0, side: o.side || THREE.FrontSide });
  m.normalScale.set(o.ns ?? 1, o.ns ?? 1); return m;
}
