// Ready-made Poly Haven models (CC0), glTF 1k in models/ph/<id>/ (fetched by tools/ph_models.py), loaded once and cloned per use.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

const PH = (s) => `models/ph/${s}/${s}_1k.gltf`;
export const MODELS = Object.fromEntries(['rollershutter_door', 'metal_tool_chest', 'tool_cart', 'bench_vice_01', 'worn_metal_rack', 'Shelf_01', 'old_tyre', 'rusted_wheel_rim_01',
  'Barrel_01', 'barrel_03', 'metal_jerrycan', 'plastic_jerrycan', 'oil_tin', 'small_oil_can_01', 'lubricant_spray', 'tire_pump', 'wall_clock', 'mounted_fluorescent_lights',
  'caged_hanging_light', 'plastic_monobloc_chair_01', 'plastic_crate_01', 'plastic_crate_02', 'WoodenTable_01', 'combination_wrench', 'ratchet_wrench', 'power_box_01',
  'street_lamp_01', 'potted_plant_01', 'potted_plant_02', 'metal_trash_can', 'cardboard_box_01', 'hand_truck', 'old_military_compressor', 'portable_generator',
  'utility_box_01', 'trashbag'].map((k) => [k, PH(k)]));
const LIB = {};
export async function loadModels() {
  const L = new GLTFLoader();
  await Promise.all(Object.entries(MODELS).map(async ([k, url]) => {
    const g = await L.loadAsync(url);
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(g.scene); g.scene.userData.size = box.getSize(new THREE.Vector3()).toArray(); g.scene.userData.min = box.min.toArray();
    LIB[k] = g.scene;
  }));
  return Object.keys(LIB).length;
}
export const size = (key) => LIB[key].userData.size;
// a brighter / warmer copy of a texture (a prop whose photo texture is darker than our sunny world wants)
const BRIGHT = new Map();
function brightTex(t, k = 1.4, warm = 1.05) {
  const ck = t.uuid + k + warm; if (BRIGHT.has(ck)) return BRIGHT.get(ck);
  const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k * warm); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k / warm); }
  g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.SRGBColorSpace; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.anisotropy = 8;
  BRIGHT.set(ck, n); return n;
}
// place a clone: o.s scale (o.sy extra height), o.bright photo brightness, o.tint colour multiply, o.rx/o.rz tilt, o.hide [mesh names], o.name
export function place(par, key, x, y, z, ry = 0, o = {}) {
  const m = LIB[key].clone(true); m.position.set(x, y, z); m.rotation.set(o.rx || 0, ry, o.rz || 0, 'YXZ'); m.scale.set(o.s || 1, (o.s || 1) * (o.sy || 1), (o.s || 1) * (o.sz || 1));
  if (o.bright || o.tint) m.traverse((c) => { if (c.isMesh) { const n = c.material.clone(); if (o.bright && c.material.map) n.map = brightTex(c.material.map, o.bright, o.warm || 1.05); if (o.tint) n.color = new THREE.Color(o.tint); c.material = n; } });
  if (o.hide) m.traverse((c) => { if (o.hide.includes(c.name)) c.visible = false; });
  if (o.cast === false) m.traverse((c) => { if (c.isMesh) c.castShadow = false; });
  if (o.name) m.name = o.name; par.add(m); return m;
}
export const lib = (key) => LIB[key];
