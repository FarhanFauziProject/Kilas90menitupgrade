// The MBG ompreng, modelled in-house (no free five-compartment stainless tray exists on Sketchfab / Fab / Poly Haven):
// a 36 x 27 cm pressed stainless tray, rounded corners, rolled rim, five pressed wells (rice | chicken / vegetables | tempe / banana).
// The top is one heightfield (smooth fillets for good reflections) + a tapered side wall; the food is a second heightfield that sits in the wells,
// textured with foodTex() by tray coordinates. Levels of detail: omprengGeo(n) with n = grid cells along x (hero 200, mid 56).
// The tray sits on y = 0, centred on x/z; +x = right, +z = toward the viewer (rice on the left).
import * as THREE from '../lib/three.module.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

export const TW = 0.36, TD = 0.27, TOP = 0.032, FLOOR = 0.005;
const px = (x) => x / 512 * TW - TW / 2, pz = (z) => z / 384 * TD - TD / 2;
// wells in the foodTex pixel layout, so the painted food lines up: [x0, z0, x1, z1, fill height, mound]
export const WELLS = {
  rice: [px(16), pz(16), px(252), pz(368), 0.05, 1],
  chicken: [px(268), pz(16), px(496), pz(182), 0.014, 0.3],
  veg: [px(268), pz(198), px(376), pz(368), 0.02, 0.8],
  tempe: [px(388), pz(198), px(496), pz(276), 0.012, 0.15],
  banana: [px(388), pz(290), px(496), pz(368), 0.01, 0.1],
};
const W = Object.values(WELLS);
// signed distance to a rounded rectangle (negative inside)
function sdRR(x, z, cx, cz, hx, hz, r) { const qx = Math.abs(x - cx) - hx + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; }
const sdWell = (x, z, w) => sdRR(x, z, (w[0] + w[2]) / 2, (w[1] + w[3]) / 2, (w[2] - w[0]) / 2, (w[3] - w[1]) / 2, 0.014);
const sdOut = (x, z) => sdRR(x, z, 0, 0, TW / 2, TD / 2, 0.03);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function nearestWell(x, z) { let best = 1e9, bw = null; for (const w of W) { const d = sdWell(x, z, w); if (d < best) { best = d; bw = w; } } return [best, bw]; }
// height of the pressed tray top
function trayH(x, z) {
  const [d] = nearestWell(x, z); let h = TOP - (TOP - FLOOR) * ss(-0.0012, 0.0075, -d);
  const o = sdOut(x, z); if (o > -0.005) h -= 0.005 * (1 - Math.sqrt(Math.max(0, 1 - ((o + 0.005) / 0.005) ** 2)));   // rolled rim
  return h;
}
// height of the food surface inside a well (or below the tray outside the wells)
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
export function foodH(x, z, seed = 0) {
  const [d, w] = nearestWell(x, z); if (d > -0.0005) return FLOOR - 0.004;
  const inner = ss(0.0, 0.022, -d), cx = (w[0] + w[2]) / 2, cz = (w[1] + w[3]) / 2, hx = (w[2] - w[0]) / 2, hz = (w[3] - w[1]) / 2;
  const r = Math.min(1, Math.hypot((x - cx) / hx, (z - cz) / hz)), mound = Math.cos(Math.min(1, r) * Math.PI / 2);
  const n = Math.sin(x * 900 + seed) * Math.sin(z * 760 + seed * 2) * 0.0012 + Math.sin(x * 330 - z * 270 + seed) * 0.0016;
  return FLOOR + 0.002 + inner * (w[4] * (1 - w[5]) * 0.6 + w[4] * w[5] * Math.pow(mound, 0.7)) + n * inner;
}
function grid(n, fH, keep) {
  const nx = n, nz = Math.round(n * TD / TW), pos = [], uv = [], idx = [], inside = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = -TW / 2 + TW * i / nx, z = -TD / 2 + TD * j / nz;
    const o = sdOut(x, z); inside.push(o <= 0); if (o > 0) { const e = 1e-4, gx = (sdOut(x + e, z) - sdOut(x - e, z)) / (2 * e), gz = (sdOut(x, z + e) - sdOut(x, z - e)) / (2 * e); x -= gx * o; z -= gz * o; }
    pos.push(x, fH(x, z), z); uv.push((x + TW / 2) / TW, 1 - (z + TD / 2) / TD); }
  const k = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k(i, j), b = k(i + 1, j), c = k(i, j + 1), d = k(i + 1, j + 1);
    for (const t of [[a, c, b], [b, c, d]]) if (keep(t, pos, inside)) idx.push(...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
function sideWall(seg = 96) {
  // ring along the outline (rounded rect, r = 0.03): top at the rim's outer edge, bottom inset 8 mm at y = 0.002
  const ring = []; const hx = TW / 2 - 0.03, hz = TD / 2 - 0.03, per = seg / 4;
  for (const [cx, cz, a0] of [[hx, hz, 0], [-hx, hz, Math.PI / 2], [-hx, -hz, Math.PI], [hx, -hz, Math.PI * 1.5]]) for (let i = 0; i < per; i++) { const a = a0 + (Math.PI / 2) * i / (per - 1); ring.push([cx, cz, Math.cos(a), Math.sin(a)]); }
  const pos = [], idx = [], N = ring.length;
  for (const [cx, cz, c, s] of ring) { pos.push(cx + c * 0.03, TOP - 0.005, cz + s * 0.03); pos.push(cx + c * 0.022, 0.002, cz + s * 0.022); }
  for (let i = 0; i < N; i++) { const a = 2 * i, b = 2 * ((i + 1) % N); idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const CACHE = {};
export function omprengGeo(n = 56) {
  if (CACHE[n]) return CACHE[n];
  const top = grid(n, trayH, () => true), side = sideWall(n > 100 ? 160 : 64);
  const tray = mergeGeometries([top, side]);
  const food = grid(n, foodH, (t, pos) => t.some((v) => pos[v * 3 + 1] > FLOOR - 0.003));
  return (CACHE[n] = { tray, food });
}
// stainless: polished, a faint brushed anisotropy faked with a stretched roughness noise
let RT = null;
function brushTex() { if (RT) return RT; const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  for (let y = 0; y < 64; y++) { const v = 170 + Math.floor(Math.random() * 30); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 512, 1); }
  for (let i = 0; i < 300; i++) { const v = 150 + Math.floor(Math.random() * 70); g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(Math.random() * 512, Math.random() * 64, 40 + Math.random() * 200, 1); }
  RT = new THREE.CanvasTexture(c); RT.wrapS = RT.wrapT = THREE.RepeatWrapping; RT.repeat.set(1, 6); RT.colorSpace = THREE.NoColorSpace; return RT; }
export function steelMat(o = {}) { let t = brushTex(); if (o.rep) { t = t.clone(); t.needsUpdate = true; t.repeat.set(...o.rep); }
  return new THREE.MeshStandardMaterial({ color: o.color || '#dfe3e7', metalness: o.metal ?? 1, roughness: o.rough ?? 0.24, roughnessMap: t, envMapIntensity: o.env ?? 1 }); }
// points on the rice surface, for instanced grains (hero trays only)
export function riceGrains(count, seed = 1) {
  const w = WELLS.rice, out = []; let s = seed * 9301 + 49297;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  while (out.length < count) { const x = w[0] + 0.004 + r() * (w[2] - w[0] - 0.008), z = w[1] + 0.004 + r() * (w[3] - w[1] - 0.008); const y = foodH(x, z, seed);
    if (y < FLOOR + 0.004) continue; out.push([x, y + 0.0008, z, r() * Math.PI * 2, (r() - 0.5) * 0.9, (r() - 0.5) * 0.6]); }
  return out;
}
