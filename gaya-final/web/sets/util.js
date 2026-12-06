// Shared helpers for the sets: materials, meshes, canvas textures, in-world text, geometry merging, noise, sun light.
import * as THREE from '../lib/three.module.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mcache = {};
export function mat(color, o = {}) { const k = color + JSON.stringify(o); return mcache[k] || (mcache[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, ...o })); }
export function mesh(geo, m, x = 0, y = 0, z = 0, o = {}) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = o.cast ?? true; me.receiveShadow = o.recv ?? true; return me; }
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.userData.canvas = c; t.userData.g = g; return t;
}
// in-world text / printed graphics. alphaTest + map => the clay layer keeps them readable.
export function textPlane(w, h, draw, o = {}) {
  const pw = o.pw || 1024, ph = o.ph || Math.max(8, Math.round(pw * h / w));
  const t = canvasTex(pw, ph, draw);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: o.rough ?? 0.8, side: o.double ? THREE.DoubleSide : THREE.FrontSide, emissive: o.emissive || '#000000', emissiveMap: o.emissive ? t : null, emissiveIntensity: o.ei ?? 1 });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.castShadow = !!o.cast; me.receiveShadow = true; me.userData.text = true; return me;
}
// redraw a textPlane's canvas
export function redraw(me, draw) { const t = me.material.map, g = t.userData.g, c = t.userData.canvas; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }

// merge many small geometries (with transforms) into one non-indexed geometry (position, normal, optional color)
export class Merger {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.useColor = false; this.useUv = false; }
  add(geo, matrix, color) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(matrix); if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    const col = color ? new THREE.Color(color) : null; if (col) this.useColor = true;
    const VC = !col && g.attributes.color ? g.attributes.color.array : null; if (VC) this.useColor = true;   // R8: keep a part's own vertex colours
    for (let i = 0; i < P.length / 3; i++) { if (VC) { this.c.push(VC[i * 3], VC[i * 3 + 1], VC[i * 3 + 2]); continue; } const cc = col || new THREE.Color(1, 1, 1); this.c.push(cc.r, cc.g, cc.b); }
    const UV = g.attributes.uv ? g.attributes.uv.array : null; if (UV) this.useUv = true; for (let i = 0; i < P.length / 3; i++) this.uv.push(UV ? UV[i * 2] : 0, UV ? UV[i * 2 + 1] : 0);
    g.dispose(); return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    if (this.useColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.useUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.computeBoundingSphere(); return g; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 10); return g; })();
// a beam from a to b (box w x w)
export function beamMatrix(a, b, w, d = w) { const dir = b.clone().sub(a), L = dir.length(); _q.setFromUnitVectors(_up, dir.normalize()); _s.set(w, L, d); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), _q, _s); }
export function boxMatrix(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)); }

// deterministic random + value noise
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash2 = (x, y) => { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
export function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1); return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1; }
export function fbm(x, y, oct = 5) { let s = 0, w = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += w * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; w *= 0.5; } return s; }
export function ridged(x, y, oct = 5) { let s = 0, w = 0.5, f = 1, prev = 1; for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(vnoise(x * f + i * 31.7, y * f + i * 7.7)); n = n * n; s += n * w * prev; prev = Math.min(1, n * 1.6); f *= 2.1; w *= 0.5; } return s; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// key light with a shadow map
export function sun(set, pos, ext, o = {}) {
  const s = new THREE.DirectionalLight(o.color || '#fff1dc', o.i ?? 2.6); s.position.set(...pos); s.castShadow = true;
  s.shadow.mapSize.set(o.map || 4096, o.map || 4096); s.shadow.bias = o.bias ?? -0.0003; s.shadow.normalBias = o.nb ?? 0.04;
  const c = s.shadow.camera; Object.assign(c, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: o.far || 3000 }); c.updateProjectionMatrix();
  set.add(s, s.target); set.userData.sun = s; set.userData.sunHome = { pos, ext, far: o.far || 3000 }; return s;
}

// Chile / Mexico / Italy flags (canvas)
export function flagTex(kind = 'chile', w = 300, h = 200) {
  return canvasTex(w, h, (g) => {
    if (kind === 'chile') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#d52b1e'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = '#0039a6'; g.fillRect(0, 0, w / 3, h / 2);
      g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * 0.06 : h * 0.15; g.lineTo(w / 6 + Math.cos(a) * r, h / 4 + Math.sin(a) * r); } g.fill(); }
    if (kind === 'mexico') { g.fillStyle = '#006847'; g.fillRect(0, 0, w / 3, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = '#ce1126'; g.fillRect(2 * w / 3, 0, w / 3, h); g.fillStyle = '#8a6a2a'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.12, 0, 7); g.fill(); }
    if (kind === 'italia') { g.fillStyle = '#009246'; g.fillRect(0, 0, w / 3, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = '#ce2b37'; g.fillRect(2 * w / 3, 0, w / 3, h); }
    if (kind === 'uk') { g.fillStyle = '#012169'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = h * 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); g.strokeStyle = '#c8102e'; g.lineWidth = h * 0.07; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = h * 0.33; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.strokeStyle = '#c8102e'; g.lineWidth = h * 0.2; g.stroke(); }
  });
}
// a flag cloth with a baked wave (PlaneGeometry bent along x), hinge at x=0
export function flagGeo(w, h, amp = 0.12, seg = 12) { const g = new THREE.PlaneGeometry(w, h, seg, 2); g.translate(w / 2, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x / w * Math.PI * 1.6) * amp * (x / w)); } g.computeVertexNormals(); return g; }
