// Ready-made models (loaded once, cloned per use). Poly Haven props are CC0; the tank is "Panzer IV Medium Tank - Toshueyi"
// by Joanthan To (Sketchfab, CC-BY 4.0), normalised to metres with its gun along +x (see CREDITS).
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

const PH = (s) => `models/ph/${s}/${s}_1k.gltf`;
export const MODELS = {
  tank: 'models/tank_tiger.glb', tiger: 'models/tank_tiger.glb', t34: 'models/tank_t34.glb', t34r: 'models/tank_t34_rig.glb',
  crateMil: PH('old_military_crate'), crate: PH('wooden_crate_02'), table: PH('WoodenTable_01'), jerry: PH('metal_jerrycan_green'),
  tyre: PH('old_tyre'), barrel: PH('Barrel_01'), ladder: PH('wooden_ladder'),
};
const LIB = {};
export async function loadModels() {
  const L = new GLTFLoader();
  await Promise.all(Object.entries(MODELS).map(async ([k, url]) => {
    const g = await L.loadAsync(url);
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(g.scene); g.scene.userData.size = box.getSize(new THREE.Vector3()).toArray(); g.scene.userData.min = box.min.toArray();
    LIB[k] = g.scene;
  }));
  return Object.fromEntries(Object.entries(LIB).map(([k, s]) => [k, s.userData.size.map((v) => +v.toFixed(2))]));
}
export const size = (key) => LIB[key].userData.size;

// a greyscale copy of a texture (keeps the panel lines and dirt) so one tank can be painted in several colours
const GREY = new Map();
function greyTex(t, k = 1.15, base = 0.62) {
  const ck = t.uuid + k + base; if (GREY.has(ck)) return GREY.get(ck);
  const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const y = (0.3 * p[i] + 0.55 * p[i + 1] + 0.15 * p[i + 2]) / 255, v = Math.max(0, Math.min(1, base + (y - 0.42) * k)) * 255; p[i] = p[i + 1] = p[i + 2] = v; }
  g.putImageData(d, 0, 0);
  const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.SRGBColorSpace; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.anisotropy = 8; n.userData.mimeType = 'image/jpeg';
  GREY.set(ck, n); return n;
}
const PAINT = new Map();
function painted(m, col) {
  const key = m.uuid + col; if (PAINT.has(key)) return PAINT.get(key);
  if (!/tank_material|chassis|turret|body|p4_/i.test(m.name || '')) return m;   // only the hull paint: tyres, glass, lights keep their own colour
  const track = m.map && m.map.image && m.map.image.width <= 256;   // the small texture is the track links: keep them dark steel
  const light = new THREE.Color(col).getHSL({}).l > 0.85; const n = m.clone(); if (m.map) n.map = light && !track ? greyTex(m.map, 0.7, 0.86) : greyTex(m.map); else n.color.set(col); n.color.set(track ? '#57534c' : col); n.roughness = track ? 0.6 : 0.72; n.metalness = track ? 0.3 : 0.05; PAINT.set(key, n); return n;
}
// a brighter / warmer copy of a texture (for a prop whose photo texture is darker than our world wants)
const BRIGHT = new Map();
function brightTex(t, k = 1.5, warm = 1.06) {
  const ck = t.uuid + k + warm; if (BRIGHT.has(ck)) return BRIGHT.get(ck);
  const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k * warm); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k / warm); }
  g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.SRGBColorSpace; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.anisotropy = 8; n.userData.mimeType = 'image/jpeg';
  BRIGHT.set(ck, n); return n;
}
// place a clone: o.s scale (o.sy extra height), o.paint colour (tank), o.bright photo brightness, o.rx/o.rz tilt, o.name for tags
export function place(par, key, x, y, z, ry = 0, o = {}) {
  const m = LIB[key].clone(true); m.position.set(x, y, z); m.rotation.set(o.rx || 0, ry, o.rz || 0, 'YXZ'); m.scale.set(o.s || 1, (o.s || 1) * (o.sy || 1), o.s || 1);
  if (o.paint) m.traverse((c) => { if (c.isMesh) c.material = painted(c.material, o.paint); });
  if (o.bright) m.traverse((c) => { if (c.isMesh && c.material.map) { const n = c.material.clone(); n.map = brightTex(c.material.map, o.bright, o.warm || 1.06); c.material = n; } });
  if (o.name) m.name = o.name; par.add(m); return m;
}
