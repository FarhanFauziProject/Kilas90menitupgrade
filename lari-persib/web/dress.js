// Set dressing: rounded detailed vehicles, clutter, background extras and ambient motion,
// so every set reads as a lived-in world instead of grey boxes.
import * as THREE from './lib/three.module.js';
import * as C from './cast.js';
import { add, box, toon, glow, M, ctex, sign, rnd } from './sets.js';

// ---------- rounded geometry ----------
const gcache = new Map();
export function rbox(w, h, d, r = 0.03, seg = 3) {
  r = Math.max(0.002, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
  const k = [w, h, d, r, seg].map((v) => v.toFixed(3)).join('|'); if (gcache.has(k)) return gcache.get(k);
  const iw = w - 2 * r, ih = h - 2 * r, cr = Math.min(r * 0.6, iw / 2, ih / 2) * 0.999;
  const s = new THREE.Shape(); const x = -iw / 2, y = -ih / 2;
  s.moveTo(x + cr, y); s.lineTo(x + iw - cr, y); s.quadraticCurveTo(x + iw, y, x + iw, y + cr); s.lineTo(x + iw, y + ih - cr); s.quadraticCurveTo(x + iw, y + ih, x + iw - cr, y + ih);
  s.lineTo(x + cr, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - cr); s.lineTo(x, y + cr); s.quadraticCurveTo(x, y, x + cr, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); gcache.set(k, g); return g;
}
const cyl = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
const grp = (P, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; P.add(g); return g; };
const R = (geo, mat, x, y, z, P, rx = 0, ry = 0, rz = 0) => { const m = add(geo, mat, x, y, z, P); m.rotation.set(rx, ry, rz); return m; };
const tm = {}; const col = (c) => tm[c] || (tm[c] = toon({ color: c }));
const glowM = {}; const gl = (c) => glowM[c] || (glowM[c] = glow(c));
const noInk = (m) => { m.userData.noInk = true; return m; };

// ---------- billboard background extras ----------
const blobT = ctex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(20,14,30,.5)'); r.addColorStop(1, 'rgba(20,14,30,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const CM = 1.85; const exGeo = new THREE.PlaneGeometry(CM * 0.6, CM); exGeo.translate(0, CM / 2 - CM * 0.02, 0);
export function extra(G, o, x, z, s = 1, { y = 0, kind = 'person', ry } = {}) {
  const c = document.createElement('canvas'); c.width = 450; c.height = 750; const g = c.getContext('2d'); g.setTransform(0.75, 0, 0, 0.75, 0, 0);
  if (kind === 'hen') C.hen(g, o); else C.person(g, { expr: 'neutral', arms: { L: [8, 6], R: [8, 6] }, ...o });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(exGeo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.scale.setScalar(s); m.userData.ndSkip = true; m.userData.bill = ry === undefined; if (ry !== undefined) m.rotation.y = ry; G.add(m);
  if (!y) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * s, 0.5 * s), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.012, z); b.userData.ndSkip = true; G.add(b); m.userData.blob = b; }
  const ph = rnd() * 6; anim(G, (f) => { m.scale.y = s * (1 + 0.01 * Math.sin(f * 0.08 + ph)); });
  (G.userData.bill || (G.userData.bill = [])).push(m); return m;
}
const anim = (G, fn) => (G.userData.anims || (G.userData.anims = [])).push(fn);

// ---------- generic props ----------
const wheel = (P, x, y, z, r, w, hub = '#b9bec4', tyre = '#1d1f22') => { const g = grp(P, x, y, z); R(cyl(r, r, w, 24), col(tyre), 0, 0, 0, g, 0, 0, Math.PI / 2); R(cyl(r * 0.55, r * 0.55, w + 0.02, 18), col(hub), 0, 0, 0, g, 0, 0, Math.PI / 2); R(cyl(r * 0.18, r * 0.18, w + 0.05, 10), col('#5a6066'), 0, 0, 0, g, 0, 0, Math.PI / 2); return g; };
export const mug = (P, x, y, z, c = '#c42b22') => { const g = grp(P, x, y, z); add(cyl(0.04, 0.035, 0.09, 16), col(c), 0, 0.045, 0, g); R(new THREE.TorusGeometry(0.025, 0.007, 6, 12), col(c), 0.045, 0.05, 0, g); const cof = add(cyl(0.036, 0.036, 0.005, 16), col('#3a2414'), 0, 0.085, 0, g, false); return g; };
const steam = (G, P, x, y, z, s = 1) => { const puffs = []; const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }); for (let i = 0; i < 6; i++) { const m = add(new THREE.SphereGeometry(0.025 * s, 8, 6), mat.clone(), x, y, z, P, false); m.userData.ndSkip = true; puffs.push(m); }
  anim(G, (f) => puffs.forEach((m, i) => { const k = ((f * 0.012 + i / 6) % 1); m.position.set(x + Math.sin(f * 0.05 + i) * 0.02 * s, y + k * 0.32 * s, z); m.scale.setScalar(1 + k * 2.2); m.material.opacity = 0.32 * (1 - k); })); };
export const bin = (P, x, z, c = '#5a6a78') => { const g = grp(P, x, 0, z); add(cyl(0.2, 0.17, 0.5, 20), col(c), 0, 0.25, 0, g); add(new THREE.TorusGeometry(0.2, 0.015, 6, 20), col('#3c4148'), 0, 0.5, 0, g).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) add(new THREE.IcosahedronGeometry(0.06, 0), col('#f4f0e2'), (rnd() - 0.5) * 0.15, 0.5, (rnd() - 0.5) * 0.15, g); return g; };
export const extinguisher = (P, x, y, z, ry = 0) => { const g = grp(P, x, y, z, ry); add(rbox(0.25, 0.3, 0.04, 0.01), col('#e9e2cc'), 0, 0.55, -0.03, g); add(cyl(0.075, 0.075, 0.48, 18), col('#c3231c'), 0, 0.3, 0.06, g); add(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), col('#c3231c'), 0, 0.54, 0.06, g); add(box(0.04, 0.08, 0.04), col('#2b2f33'), 0, 0.6, 0.06, g); R(cyl(0.012, 0.012, 0.3, 6), col('#1d1f22'), 0.07, 0.42, 0.1, g, 0, 0, 0.2); return g; };
export const wallClock = (P, x, y, z, ry = 0, frame = '#2b2f33') => { const g = grp(P, x, y, z, ry); R(cyl(0.2, 0.2, 0.05, 32), col(frame), 0, 0, 0, g, Math.PI / 2); const face = R(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ map: ctex(128, 128, (c, w, h) => { c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c120e'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillRect(64 + Math.cos(a) * 52 - 3, 64 + Math.sin(a) * 52 - 3, 6, 6); } }) }), 0, 0, 0.027, g); const hands = []; for (const [l, w] of [[0.1, 0.012], [0.14, 0.007]]) { const h = grp(g, 0, 0, 0.03); add(box(w, l, 0.004), col('#1c120e'), 0, l / 2, 0, h, false); hands.push(h); }
  g.tick = (f) => { hands[1].rotation.z = -f * 0.01; hands[0].rotation.z = -f * 0.01 / 12 - 1.2; }; return g; };
export const poster = (P, x, y, z, w, h, ry, draw) => { const m = R(new THREE.PlaneGeometry(w, h), toon({ map: ctex(256, Math.round(256 * h / w), draw) }), x, y, z, P, 0, ry); m.castShadow = false; return m; };
export const plant = (P, x, z, s = 1, y = 0) => { const g = grp(P, x, y, z); g.scale.setScalar(s); add(cyl(0.16, 0.12, 0.3, 16), col('#b5552e'), 0, 0.15, 0, g); add(cyl(0.15, 0.15, 0.02, 16), col('#3a2414'), 0, 0.29, 0, g); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = R(new THREE.SphereGeometry(0.09, 8, 6), col(i % 2 ? '#3f7a3c' : '#4f9446'), Math.cos(a) * 0.12, 0.42 + (i % 3) * 0.09, Math.sin(a) * 0.12, g); l.scale.set(0.6, 1.7, 0.6); l.rotation.set(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); } return g; };
export const cone = (P, x, z) => { const g = grp(P, x, 0, z); add(rbox(0.36, 0.04, 0.36, 0.01), col('#e0571f'), 0, 0.02, 0, g); add(cyl(0.03, 0.13, 0.55, 18), col('#e8641f'), 0, 0.31, 0, g); add(cyl(0.085, 0.105, 0.1, 18), col('#f2f2ea'), 0, 0.33, 0, g); return g; };
export const books = (P, x, y, z, len, ry = 0, cols = ['#7a1e2a', '#1f3d7a', '#3d6b4a', '#a8742c', '#4a2e1a', '#2b2f35']) => { const g = grp(P, x, y, z, ry); let u = -len / 2; let i = 0; while (u < len / 2 - 0.05) { const w = 0.035 + rnd() * 0.04, h = 0.2 + rnd() * 0.08; const b = add(rbox(w, h, 0.18, 0.006, 1), col(cols[i++ % cols.length]), u + w / 2, h / 2, 0, g); if (rnd() < 0.12) b.rotation.z = 0.25; u += w + 0.004; } return g; };
export const bookcase = (P, x, z, ry, w = 1.6, h = 2.2, wood = '#4a2e1a') => { const g = grp(P, x, 0, z, ry); const m = col(wood); add(box(w, h, 0.05), m, 0, h / 2, -0.17, g); for (const s of [-1, 1]) add(box(0.05, h, 0.38), m, s * w / 2, h / 2, 0, g); const n = Math.round(h / 0.4); for (let i = 0; i <= n; i++) { add(box(w, 0.04, 0.38), m, 0, 0.05 + i * (h - 0.08) / n, 0, g); if (i < n) books(g, 0, 0.07 + i * (h - 0.08) / n, 0, w - 0.1); } return g; };
export const pendant = (G, P, x, y, z, len = 0.8, c = '#2b2f33', lightCol = '#ffd89a', k = 1) => { const g = grp(P, x, y, z); add(cyl(0.006, 0.006, len, 4), col('#1d1f22'), 0, -len / 2, 0, g, false); const sh = add(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true), col(c), 0, -len - 0.05, 0, g, false); sh.material = sh.material.clone(); sh.material.side = THREE.DoubleSide; const b = noInk(add(new THREE.SphereGeometry(0.06, 12, 8), gl('#fff1c8'), 0, -len - 0.13, 0, g, false)); const L = new THREE.PointLight(lightCol, 2.2 * k, 5, 1.6); L.position.set(0, -len - 0.2, 0); g.add(L);
  anim(G, (f) => { g.rotation.z = Math.sin(f * 0.02 + x) * 0.025; g.rotation.x = Math.sin(f * 0.017 + z) * 0.02; }); return g; };
export const radiator = (P, x, y, z, ry = 0, n = 10) => { const g = grp(P, x, y, z, ry); for (let i = 0; i < n; i++) add(rbox(0.07, 0.55, 0.1, 0.03), col('#e9e5da'), -n * 0.04 + i * 0.08, 0.3, 0, g); add(cyl(0.015, 0.015, n * 0.08 + 0.1, 8), col('#d9d4c8'), 0, 0.06, 0, g).rotation.z = Math.PI / 2; return g; };
export const crate = (P, x, y, z, s = 0.5, ry = 0) => { const g = grp(P, x, y, z, ry); add(rbox(s, s, s, 0.01), M.pallet, 0, s / 2, 0, g); for (const u of [-1, 1]) { add(box(s + 0.01, 0.05, s + 0.01), col('#6b4a2c'), 0, s / 2 + u * s * 0.4, 0, g); } return g; };
export const handTruck = (P, x, z, ry = 0) => { const g = grp(P, x, 0, z, ry); for (const s of [-1, 1]) R(cyl(0.015, 0.015, 1.25, 8), col('#c3231c'), s * 0.18, 0.68, -0.08, g, -0.15); add(box(0.42, 0.02, 0.22), col('#9aa0a6'), 0, 0.03, 0.06, g); for (let i = 0; i < 3; i++) R(cyl(0.01, 0.01, 0.36, 6), col('#c3231c'), 0, 0.35 + i * 0.32, -0.04 - i * 0.05, g, 0, 0, Math.PI / 2); for (const s of [-1, 1]) wheel(g, s * 0.24, 0.1, -0.1, 0.1, 0.06); return g; };
export const barrier = (P, x, z, len = 1.6, ry = 0) => { const g = grp(P, x, 0, z, ry); for (const s of [-1, 1]) { add(cyl(0.05, 0.05, 1.0, 14), col('#e6b21e'), s * len / 2, 0.5, 0, g); add(cyl(0.11, 0.11, 0.04, 14), col('#2b2f33'), s * len / 2, 0.02, 0, g); } const rail = R(cyl(0.04, 0.04, len, 14), toon({ map: ctex(256, 32, (c, w, h) => { for (let x = 0; x < w; x += 32) { c.fillStyle = (x / 32) % 2 ? '#1c1c1c' : '#f2c21b'; c.fillRect(x, 0, 32, h); } }) }), 0, 0.92, 0, g, 0, 0, Math.PI / 2); return g; };
const stripeTex = (a, b, n = 8, vert = false) => ctex(128, 128, (c, w, h) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? a : b; if (vert) c.fillRect(i * w / n, 0, w / n, h); else c.fillRect(0, i * h / n, w, h / n); } });

// ---------- vehicles ----------
export function forklift(G, P, x, z, ry, { load = false, beacon = true } = {}) {
  const g = grp(P, x, 0, z, ry), Y = col('#e6b21e'), B = col('#22262a'), D = col('#3a3f45');
  add(rbox(1.2, 0.75, 2.0, 0.12), Y, 0, 0.62, 0, g);                                   // chassis
  add(rbox(1.24, 0.75, 0.55, 0.18), Y, 0, 0.95, -0.85, g);                              // counterweight
  add(rbox(1.0, 0.08, 0.9, 0.03), B, 0, 1.03, 0.05, g);                                 // floor plate
  add(rbox(0.5, 0.12, 0.45, 0.05), col('#2b2f33'), 0, 1.25, -0.3, g); add(rbox(0.5, 0.5, 0.1, 0.05), col('#2b2f33'), 0, 1.5, -0.52, g); // seat
  R(cyl(0.02, 0.02, 0.45, 8), B, 0, 1.3, 0.4, g, -0.5); R(new THREE.TorusGeometry(0.15, 0.02, 8, 20), B, 0, 1.52, 0.5, g, -1.0);   // steering
  for (const [sx, sz] of [[-0.52, -0.6], [0.52, -0.6], [-0.52, 0.62], [0.52, 0.62]]) add(rbox(0.06, 1.25, 0.06, 0.02), B, sx, 1.65, sz, g);    // overhead guard
  add(rbox(1.14, 0.06, 1.34, 0.02), B, 0, 2.28, 0.01, g); for (let i = -2; i <= 2; i++) add(box(0.03, 0.03, 1.3), D, i * 0.2, 2.3, 0.01, g);
  const mast = grp(g, 0, 0, 1.12); for (const s of [-1, 1]) { add(rbox(0.1, 2.6, 0.12, 0.02), B, s * 0.38, 1.35, 0, mast); add(rbox(0.06, 2.4, 0.08, 0.02), D, s * 0.26, 1.3, 0.05, mast); }
  add(box(0.86, 0.08, 0.1), B, 0, 2.6, 0, mast); const car = grp(mast, 0, load ? 0.25 : 0.12, 0.12); add(rbox(0.86, 0.5, 0.06, 0.02), D, 0, 0.3, 0, car);
  for (const s of [-1, 1]) { add(rbox(0.1, 0.05, 1.1, 0.015), col('#2f3338'), s * 0.25, 0.04, 0.55, car); add(box(0.1, 0.45, 0.05), col('#2f3338'), s * 0.25, 0.25, 0.02, car); }
  if (load) { add(box(1.1, 0.12, 1.0), M.pallet, 0, 0.13, 0.6, car); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(box(0.5, 0.4, 0.46), M.box, -0.27 + (i % 2) * 0.54, 0.4 + Math.floor(i / 2) * 0.41, 0.36 + j * 0.48, car); }
  for (const [sx, sz, r] of [[-0.6, 0.55, 0.3], [0.6, 0.55, 0.3], [-0.58, -0.62, 0.24], [0.58, -0.62, 0.24]]) wheel(g, sx, r, sz, r, 0.24, '#e6b21e');
  for (const s of [-1, 1]) { noInk(add(cyl(0.06, 0.06, 0.04, 14), gl('#fff6d0'), s * 0.5, 2.18, 0.66, g, false)).rotation.x = Math.PI / 2; add(cyl(0.075, 0.075, 0.04, 14), D, s * 0.5, 2.18, 0.64, g).rotation.x = Math.PI / 2; }
  add(rbox(0.32, 0.12, 0.02, 0.01), toon({ map: sign(3.2, 1.2, '#22262a', '#f2c21b', [{ t: 'FL-07', size: 100 }], false) }), 0, 0.9, -1.14, g).rotation.y = Math.PI;
  if (beacon) { add(cyl(0.05, 0.06, 0.04, 12), D, 0, 2.34, -0.55, g); const bm = noInk(add(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gl('#ffae2a'), 0, 2.36, -0.55, g, false)); const bl = new THREE.PointLight('#ffa21e', 0, 4, 2); bl.position.set(0, 2.5, -0.55); g.add(bl); anim(G, (f) => { const on = (f % 24) < 12; bm.material = on ? gl('#ffb43a') : col('#a8641a'); bl.intensity = on ? 1.6 : 0; }); }
  g.mast = mast; g.car = car; return g;
}
export function fireEngine(G, P, x, z, ry = 0) {
  const g = grp(P, x, 0, z, ry), red = col('#c3231c'), redD = col('#9e1a15'), chrome = col('#d9dee2'), blk = col('#1d1f22');
  // body (rear z<0) and cab (front, +z)
  add(rbox(2.4, 1.55, 5.0, 0.12), red, 0, 1.45, -0.9, g); add(rbox(2.42, 0.18, 5.1, 0.05), chrome, 0, 0.72, -0.9, g);
  add(rbox(2.4, 1.9, 1.9, 0.28), red, 0, 1.75, 2.45, g); add(rbox(2.3, 0.9, 0.6, 0.15), red, 0, 1.05, 3.4, g);
  noInk(add(rbox(2.1, 0.75, 0.04, 0.03), toon({ color: '#5a7c98' }), 0, 2.25, 3.41, g, false)); add(box(0.05, 0.75, 0.05), blk, 0, 2.25, 3.42, g);
  for (const s of [-1, 1]) { noInk(R(rbox(1.2, 0.6, 0.04, 0.03), toon({ color: '#5a7c98' }), s * 1.21, 2.25, 2.55, g, 0, Math.PI / 2)); add(box(0.06, 0.32, 0.12), blk, s * 1.32, 2.15, 3.35, g); add(box(0.04, 0.25, 0.16), chrome, s * 1.35, 2.1, 3.35, g); }
  add(rbox(1.6, 0.5, 0.06, 0.03), toon({ map: ctex(256, 96, (c, w, h) => { c.fillStyle = '#c9cfd4'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2f33'; for (let x = 10; x < w; x += 18) c.fillRect(x, 8, 8, h - 16); }) }), 0, 1.15, 3.71, g);
  add(rbox(2.5, 0.22, 0.25, 0.08), chrome, 0, 0.62, 3.75, g);
  for (const s of [-1, 1]) { add(cyl(0.13, 0.13, 0.06, 18), chrome, s * 0.95, 1.2, 3.72, g).rotation.x = Math.PI / 2; noInk(add(cyl(0.1, 0.1, 0.07, 18), gl('#fff6d0'), s * 0.95, 1.2, 3.74, g, false)).rotation.x = Math.PI / 2; }
  // light bar
  add(rbox(1.8, 0.1, 0.3, 0.04), blk, 0, 2.75, 2.7, g); const beacons = []; for (let i = 0; i < 4; i++) beacons.push(noInk(add(rbox(0.36, 0.14, 0.24, 0.05), gl('#ff3a2a'), -0.66 + i * 0.44, 2.86, 2.7, g, false)));
  const bl = new THREE.PointLight('#ff2a1a', 0, 9, 1.4); bl.position.set(0, 3.2, 3.2); g.add(bl);
  // side compartments with roll-up doors + gold stripe + lettering
  const roll = toon({ map: stripeTex('#c2c8cd', '#9aa2a9', 14) });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const d = R(rbox(1.3, 1.0, 0.04, 0.02), roll, s * 1.22, 1.5, -2.6 + i * 1.45, g, 0, Math.PI / 2); add(box(0.05, 0.05, 0.25), chrome, s * 1.25, 1.05, -2.6 + i * 1.45, g); }
    R(new THREE.PlaneGeometry(4.9, 0.12), col('#e9c44a'), s * 1.215, 0.92, -0.9, g, 0, s * Math.PI / 2);
    R(new THREE.PlaneGeometry(1.5, 0.42), toon({ map: sign(5, 1.4, '#c3231c', '#f2d35a', [{ t: 'LIVERMORE', size: 120, y: 0.4 }, { t: 'FIRE DEPT', size: 70, y: 0.78 }], false) }), s * 1.215, 1.75, 2.45, g, 0, s * Math.PI / 2);
    for (let i = 0; i < 2; i++) add(rbox(0.5, 0.06, 0.25, 0.02), chrome, s * 1.25, 0.45 + i * 0.3, 1.45, g); }
  // ladder on top
  const lad = grp(g, 0, 2.3, -0.9); for (const s of [-1, 1]) add(rbox(0.08, 0.12, 5.6, 0.03), col('#c9ced3'), s * 0.42, 0, 0.3, lad); for (let i = 0; i < 16; i++) R(cyl(0.02, 0.02, 0.84, 8), col('#c9ced3'), 0, 0, -2.3 + i * 0.36, lad, 0, 0, Math.PI / 2);
  add(rbox(0.3, 0.3, 0.3, 0.05), blk, 0, -0.12, -2.4, lad);
  // hose reel at rear
  const reel = R(new THREE.TorusGeometry(0.42, 0.16, 12, 24), col('#d8c79a'), 0, 1.4, -3.42, g); add(cyl(0.2, 0.2, 0.5, 16), chrome, 0, 1.4, -3.42, g).rotation.x = Math.PI / 2;
  for (const [sz, r] of [[2.35, 0.52], [-1.4, 0.52], [-2.6, 0.52]]) for (const s of [-1, 1]) { wheel(g, s * 1.1, r, sz, r, 0.38, '#d9dee2', '#1a1c1f'); add(rbox(0.3, 0.12, 1.3, 0.05), redD, s * 1.12, 1.08, sz, g); }
  anim(G, (f) => { const ph = Math.floor(f / 6) % 2; beacons.forEach((b, i) => { b.material = (i % 2) === ph ? gl('#ff4a32') : col('#7a1a14'); }); bl.intensity = 1.6 + Math.sin(f * 0.5) * 0.6; });
  return g;
}
function cargoJet(G) {
  const pl = G.userData.planeGroup; if (!pl) return;
  const skin = M.planeSkin, grey = col('#c9cfd4'), dk = col('#2b2f35');
  for (const s of [-1, 1]) { const e = grp(pl, s * 6.5, 2.5, 3.0); R(rbox(1.9, 1.9, 4.2, 0.9, 4), grey, 0, 0, 0, e); noInk(R(cyl(0.75, 0.75, 0.05, 24), col('#24282e'), 0, 0, 2.12, e, Math.PI / 2)); R(cyl(0.2, 0.05, 0.6, 12), col('#d9dee2'), 0, 0, 2.3, e, Math.PI / 2); add(box(0.25, 0.9, 1.4), grey, 0, 0.9, 0.3, e); }
  for (const s of [-1, 1]) { const st = add(rbox(7.5, 0.3, 2.8, 0.12), skin, s * 4.2, 5.9, -19.2, pl); st.rotation.y = s * 0.25; }
  noInk(add(rbox(2.5, 0.42, 0.9, 0.18), col('#26323c'), 0, 5.95, 16.9, pl, false)).rotation.x = -0.55;
  for (const [gx, gz] of [[0, 12.5], [-2.4, 0.5], [2.4, 0.5]]) { add(cyl(0.12, 0.12, 2.3, 10), grey, gx, 1.4, gz, pl); for (const s of [-1, 1]) wheel(pl, gx + s * 0.32, 0.5, gz, 0.5, 0.36); }
  add(rbox(0.12, 2.2, 3.0, 0.05), col('#1f6fb0'), 2.25, 4.3, 7, pl); R(new THREE.PlaneGeometry(9, 1.2), toon({ map: sign(9, 1.2, '#f2f4f6', '#1f6fb0', [{ t: 'AERO CARGO', size: 110 }], false) }), 2.22, 4.75, -3, pl, 0, Math.PI / 2);
  const nav = [[-12.7, '#ff3a2a'], [12.7, '#3aff6a']].map(([nx, c]) => noInk(add(new THREE.SphereGeometry(0.12, 10, 8), gl(c), nx, 3.45, 1, pl, false)));
  const strobe = noInk(add(new THREE.SphereGeometry(0.16, 10, 8), gl('#ff5040'), 0, 6.75, 2, pl, false));
  anim(G, (f) => { strobe.visible = (f % 30) < 4; });
}

// ====================================================================
// per-set dressing
// ====================================================================
function dressWarehouse(G) {
  const W = G.userData;
  // hide the old box forklift and build a real one in the same spot
  if (W.oldFork) W.oldFork.visible = false;
  forklift(G, G, 3.6, -9, -0.6);
  // a second forklift working the centre aisle in the background with a load + driver
  const mover = grp(G, 0, 0, -20); const fl = forklift(G, mover, 0, 0, Math.PI, { load: true });
  const drv = extra(G, { skin: '#c48a64', top: '#e8641f', pants: '#2c3440', hair: C.hairShort('#1a120e'), expr: 'neutral' }, 0, 0, 0.78, { y: 1.15 }); G.remove(drv); mover.add(drv); drv.position.set(0, 1.15, -0.3); drv.userData.local = true;
  anim(G, (f) => { const k = (f % 900) / 900, p = k < 0.5 ? k * 2 : 2 - k * 2, e = p * p * (3 - 2 * p); mover.position.z = -15 - e * 16; mover.rotation.y = 0; fl.car.position.y = 0.25 + Math.max(0, Math.sin(f * 0.006)) * 0.3; });
  // overhead ducts + cable trays along the hall
  for (const x of [-4.8, 4.8]) { R(cyl(0.45, 0.45, 46, 20), col('#b9c1c6'), x, 8.6, -17, G, Math.PI / 2); for (let z = 4; z > -40; z -= 3) add(new THREE.TorusGeometry(0.46, 0.04, 6, 20), col('#8a9298'), x, 8.6, z, G); }
  for (const x of [-10.5, 10.5]) { add(box(0.5, 0.06, 46), col('#6a7076'), x, 7.8, -17, G); }
  // pallet racking along the back wall
  const back = -38.6;
  for (let i = -3; i <= 3; i++) { const x = i * 3.6; for (let l = 0; l < 4; l++) { add(box(3.5, 0.12, 1.4), col('#e0571f'), x, 0.3 + l * 2.1, back, G); if (l < 3) for (let b = 0; b < 3; b++) if (rnd() > 0.2) add(rbox(0.95, 0.8 + rnd() * 0.4, 1.1, 0.03), b % 2 ? M.box : col('#a9b4bd'), x - 1.1 + b * 1.1, 0.8 + l * 2.1, back, G); } for (const s of [-1, 1]) add(box(0.1, 8.4, 1.4), col('#1f5a9a'), x + s * 1.75, 4.2, back, G); }
  // signage on walls
  poster(G, -13.93, 2.6, -2, 1.1, 1.1, Math.PI / 2, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c42b22'; c.lineWidth = 22; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#1c120e'; c.fillRect(60, 120, 110, 18); c.fillStyle = '#e0571f'; c.fillRect(170, 120, 20, 18); c.strokeStyle = '#c42b22'; c.beginPath(); c.moveTo(55, 55); c.lineTo(200, 200); c.stroke(); });
  poster(G, -13.93, 2.6, -8, 1.6, 0.9, Math.PI / 2, (c, w, h) => { c.fillStyle = '#f2c21b'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c120e'; c.font = 'bold 34px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('ACHTUNG', w / 2, 52); c.font = 'bold 22px Arial'; c.fillText('STAPLERVERKEHR', w / 2, 96); c.fillText('FORKLIFTS', w / 2, 126); });
  const ex = poster(G, -13.92, 4.2, -14, 1.4, 0.5, Math.PI / 2, (c, w, h) => { c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 40px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('NOTAUSGANG →', w / 2, h / 2 + 14); }); ex.material = new THREE.MeshBasicMaterial({ map: ex.material.map }); ex.userData.noInk = true;
  add(box(0.1, 2.3, 1.2), col('#5a6a78'), -13.95, 1.15, -14, G);
  for (const z of [-4, -16, -28]) extinguisher(G, -13.3, 0.9, z + 0.6, Math.PI / 2);
  { const wc = wallClock(G, -13.92, 5.5, -6, Math.PI / 2); anim(G, (f) => wc.tick(f)); }
  // door area: cones, barrier, hand truck, bins, crates
  for (const [x, z] of [[12.4, -11.2], [12.9, -10.6], [12.4, -25], [13, -24.6]]) cone(G, x, z);
  barrier(G, 11.2, -9.5, 1.8, 0.2); barrier(G, -10.5, 3.2, 1.8, 0.2);
  handTruck(G, 4.6, -4.3, -0.9); bin(G, 4.4, -2.4, '#3d6b4a'); bin(G, -12.8, -6, '#5a6a78');
  crate(G, 12.6, 0, -6.0, 0.7, 0.3); crate(G, 12.6, 0.7, -6.0, 0.55, 0.9); crate(G, 12.0, 0, -6.9, 0.6, -0.2);
  // office cabin with window glow at back-left
  const cab = grp(G, -12.4, 0, -36); add(rbox(2.8, 3.0, 2.6, 0.05), col('#d9dde0'), 0, 1.5, 0, cab); noInk(add(box(1.3, 1.0, 0.05), gl('#ffe7b0'), -0.45, 1.9, 1.31, cab, false)); add(box(2.9, 0.15, 2.7), col('#5a6a78'), 0, 3.05, 0, cab); add(box(0.8, 2.0, 0.05), col('#5a6a78'), 0.85, 1.0, 1.31, cab);
  poster(cab, 0, 2.7, 1.33, 2.0, 0.4, 0, (c, w, h) => { c.fillStyle = '#1f5a3f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.fillText('ZOLLBÜRO', w / 2, h / 2 + 10); });
  // background staff
  extra(G, { skin: '#d9a17b', top: '#3d5c49', pants: '#2c3a32', belt: true, badge: true, hat: C.capCustoms, propL: C.clipboardProp, arms: { L: [30, 60], R: [8, 6] } }, -3.2, -22, 1);
  extra(G, { skin: '#8d5a3c', top: '#e8641f', pants: '#2c3440', hair: C.hairShort('#1a120e'), arms: { L: [8, 6], R: [70, 40] } }, 3.4, -27, 1);
  extra(G, { skin: '#e2a982', top: '#3d5c49', pants: '#2c3a32', belt: true, badge: true, hair: C.hairBun('#5a3420'), look: 0.6 }, 12.3, -17.5, 1);
  // apron outside: ground crew + tug train + lighting masts + skyline
  cargoJet(G);
  const train = grp(G, 0, 0, -3.5); const tug = grp(train, 0, 0, 0, Math.PI / 2); add(rbox(1.6, 0.8, 2.4, 0.15), col('#e6b21e'), 0, 0.6, 0, tug); add(rbox(1.3, 0.9, 0.9, 0.12), col('#2b2f33'), 0, 1.3, -0.4, tug); for (const [sx, sz] of [[-0.75, 0.8], [0.75, 0.8], [-0.75, -0.8], [0.75, -0.8]]) wheel(tug, sx, 0.3, sz, 0.3, 0.22);
  for (let i = 1; i <= 3; i++) { const d = grp(train, -i * 2.9, 0, 0, Math.PI / 2); add(box(1.6, 0.12, 2.4), col('#5a6066'), 0, 0.42, 0, d); add(rbox(1.5, 1.5, 2.1, 0.06), i % 2 ? col('#a9b4bd') : M.box, 0, 1.25, 0, d); for (const [sx, sz] of [[-0.7, 0.9], [0.7, 0.9], [-0.7, -0.9], [0.7, -0.9]]) wheel(d, sx, 0.22, sz, 0.22, 0.16); }
  anim(G, (f) => { train.position.x = 16 + ((f * 0.03) % 40); });
  for (const [x, z] of [[20, -32], [62, -6], [30, -52], [64, -42]]) { add(cyl(0.18, 0.25, 18, 10), col('#9aa0a6'), x, 9, z, G); add(box(2.4, 0.6, 0.6), col('#2b2f33'), x, 18, z, G); noInk(add(box(2.2, 0.4, 0.05), gl('#fff3d0'), x, 17.9, z + 0.32, G, false)); }
  for (let i = 0; i < 9; i++) { const x = 70 + i * 14, h = 8 + (i * 37 % 11); add(box(12, h, 10), col(i % 2 ? '#8e979e' : '#a3acb3'), x, h / 2, -60 - (i % 3) * 8, G); }
  const tw = grp(G, 95, 0, -30); add(cyl(1.4, 1.8, 26, 16), col('#c9cfd4'), 0, 13, 0, tw); noInk(add(cyl(3.2, 2.6, 3, 16), col('#3a5a78'), 0, 27.5, 0, tw)); add(cyl(3.5, 3.5, 0.5, 16), col('#e9edf0'), 0, 29.2, 0, tw);
  for (let i = 0; i < 6; i++) { const x = 18 + i * 3.5; cone(G, x, -6.5 - (i % 2)); }
  for (let z = 4; z > -60; z -= 4) add(box(0.25, 0.01, 2), col('#e8c21c'), 24, 0.01, z, G);
  for (let i = 0; i < 3; i++) extra(G, { skin: ['#c48a64', '#e2a982', '#8d5a3c'][i], top: '#f2d01b', pants: '#2c3440', hair: C.hairShort('#2a1b14'), arms: { L: [8, 6], R: [i * 50, 30] } }, 26 + i * 4.5, -6 - i * 2.5, 1);
  // birds over the apron
  const birds = []; for (let i = 0; i < 6; i++) { const b = grp(G, 0, 0, 0); for (const s of [-1, 1]) { const w = add(box(0.7, 0.04, 0.18), col('#2b2f33'), s * 0.33, 0, 0, b, false); w.userData.s = s; } birds.push(b); }
  anim(G, (f) => birds.forEach((b, i) => { const k = f * 0.0016 + i * 0.13; b.position.set(20 + ((k * 60) % 120), 22 + Math.sin(k * 5 + i) * 1.5 + i * 0.8, -40 + i * 3); b.children.forEach((w) => { w.rotation.z = w.userData.s * Math.sin(f * 0.3 + i) * 0.5; }); }));
}

function dressWorkshop(G) {
  // wall shelves (left wall) with jars, cans, boxes
  const sh = grp(G, -4.28, 0, -3.7, Math.PI / 2);
  for (let l = 0; l < 3; l++) { add(box(2.2, 0.04, 0.35), M.woodMid, 0, 1.3 + l * 0.5, 0, sh); for (let i = 0; i < 7; i++) { const t = (i + l) % 3, xx = -0.95 + i * 0.3; if (t === 0) add(cyl(0.07, 0.07, 0.2, 14), col(['#c42b22', '#2f5d7a', '#e0b02a'][i % 3]), xx, 1.42 + l * 0.5, 0, sh); else if (t === 1) add(rbox(0.22, 0.18, 0.25, 0.01), M.box, xx, 1.41 + l * 0.5, 0, sh); else { add(cyl(0.06, 0.06, 0.16, 14), M.glass, xx, 1.4 + l * 0.5, 0, sh); bulbsIn(sh, xx, 1.36 + l * 0.5, 0); } } }
  for (const s of [-1, 1]) add(box(0.04, 1.6, 0.36), M.woodDark, s * 1.1, 1.9, 0, sh);
  // filing cabinet, radiator, bin, plant on sill
  const fc = grp(G, -3.6, 0, -4.5); add(rbox(0.55, 1.3, 0.6, 0.02), col('#7d8a8e'), 0, 0.65, 0, fc); for (let i = 0; i < 4; i++) { add(box(0.5, 0.02, 0.02), col('#5a6266'), 0, 0.3 + i * 0.31, 0.31, fc); add(rbox(0.14, 0.03, 0.03, 0.01), col('#d9dee2'), 0, 0.42 + i * 0.31, 0.31, fc); }
  radiator(G, -4.4, 0.25, -1.2, Math.PI / 2, 12); plant(G, -4.25, -1.9, 0.7, 1.2);
  bin(G, 1.9, -2.3, '#4a5560');
  // workbench clutter: drill, toolbox, cable spool, bulbs in egg tray
  const tb = grp(G, -0.2, 0.93, -4.35); add(rbox(0.5, 0.22, 0.25, 0.03), col('#c42b22'), 0, 0.11, 0, tb); add(rbox(0.3, 0.04, 0.04, 0.015), col('#2b2f33'), 0, 0.27, 0, tb);
  const dr = grp(G, -1.6, 0.93, -4.25, 0.4); add(rbox(0.26, 0.1, 0.08, 0.03), col('#e0b02a'), 0, 0.2, 0, dr); add(rbox(0.07, 0.18, 0.07, 0.03), col('#2b2f33'), -0.06, 0.08, 0, dr); R(cyl(0.01, 0.01, 0.12, 6), M.metal, 0.18, 0.2, 0, dr, 0, 0, Math.PI / 2);
  const spool = grp(G, 1.3, 0, -3.9); for (const s of [-1, 1]) R(cyl(0.3, 0.3, 0.04, 20), M.woodMid, 0, 0.3, s * 0.15, spool, Math.PI / 2); R(cyl(0.18, 0.18, 0.28, 20), col('#2b2f33'), 0, 0.3, 0, spool, Math.PI / 2);
  const tray = grp(G, 0.2, 0.93, -4.2); add(rbox(0.36, 0.04, 0.24, 0.01), col('#d9c8a0'), 0, 0.02, 0, tray); for (let i = 0; i < 6; i++) bulbsIn(tray, -0.12 + (i % 3) * 0.12, 0.01, -0.06 + Math.floor(i / 3) * 0.12);
  // cables from rigs to a wall box
  add(rbox(0.4, 0.5, 0.15, 0.02), col('#9aa0a6'), 3.9, 2.4, -4.9, G); noInk(add(box(0.06, 0.06, 0.02), gl('#3aff6a'), 3.9, 2.55, -4.82, G, false));
  for (let i = 0; i < 3; i++) { const c = R(cyl(0.012, 0.012, 0.9, 6), col('#1d1f22'), 2.2 + i * 0.85 + 0.25, 2.0, -4.75, G, 0, 0, 0.6 + i * 0.2); }
  // desk: mug with steam, paper stack, pencil cup, phone
  mug(G, 1.4, 0.79, -1.7, '#2f5d7a'); steam(G, G, 1.4, 0.9, -1.7);
  for (let i = 0; i < 6; i++) { const p = add(box(0.3, 0.008, 0.21), col(i % 2 ? '#f7f3e6' : '#efe9d8'), 0.35, 0.795 + i * 0.008, -1.72, G, false); p.rotation.y = (rnd() - 0.5) * 0.3; }
  const pc = add(cyl(0.04, 0.04, 0.11, 12), col('#3d6b4a'), 0.95, 0.85, -1.75, G); for (let i = 0; i < 3; i++) R(cyl(0.006, 0.006, 0.17, 6), col(['#e0b02a', '#c42b22', '#2b2f33'][i]), 0.95 + (i - 1) * 0.012, 0.95, -1.75, G, 0, 0, (i - 1) * 0.15);
  // ceiling lamps, wall clock, calendar, poster
  pendant(G, G, -1.2, 3.6, -3.5, 0.9); pendant(G, G, 2.8, 3.6, -3.0, 0.9);
  const ck = wallClock(G, 0.6, 2.75, -4.96, 0); anim(G, (f) => ck.tick(f));
  poster(G, 4.47, 2.0, -2.2, 0.7, 0.95, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#c42b22'; c.fillRect(0, 0, w, 60); c.fillStyle = '#fff'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('2010', w / 2, 44); c.strokeStyle = '#8a8f96'; c.lineWidth = 2; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) c.strokeRect(14 + i * 33, 80 + j * 50, 33, 50); c.strokeStyle = '#c42b22'; c.lineWidth = 6; c.beginPath(); c.arc(14 + 4.5 * 33, 80 + 2.5 * 50, 20, 0, Math.PI * 2); c.stroke(); });
  poster(G, 4.47, 2.1, -0.6, 0.8, 0.6, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#1f3d7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(w / 2, h * 0.42, 50, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('GLÜHBIRNE 100 W', w / 2, h - 24); });
  // a door on the right wall
  add(rbox(1.0, 2.15, 0.06, 0.02), col('#7a5434'), 4.46, 1.07, 0.9, G).rotation.y = Math.PI / 2; add(new THREE.SphereGeometry(0.04, 10, 8), col('#d4a23a'), 4.4, 1.0, 0.5, G);
}
const bulbsIn = (P, x, y, z) => { const b = add(new THREE.SphereGeometry(0.045, 12, 10), M.bulbOff, x, y + 0.06, z, P, false); b.scale.y = 1.25; add(cyl(0.02, 0.02, 0.04, 10), M.socket, x, y + 0.015, z, P, false); };

function dressGeneva(G) {
  // carpet, drapes, sconces, paintings, bookcases, globe, palms, table props, cigar smoke
  const rug = R(new THREE.PlaneGeometry(7.4, 2.8), toon({ map: ctex(512, 200, (c, w, h) => { c.fillStyle = '#7a1e2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d4a23a'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 4; c.strokeRect(30, 30, w - 60, h - 60); c.fillStyle = 'rgba(212,162,58,.35)'; for (let x = 60; x < w - 40; x += 60) { c.beginPath(); c.arc(x, h / 2, 14, 0, Math.PI * 2); c.fill(); } }) }), 0, 0.01, -1.5, G, -Math.PI / 2); rug.castShadow = false;
  for (let i = 0; i < 3; i++) { const x = -2.5 + i * 2.5; for (const s of [-1, 1]) { const d = add(rbox(0.38, 2.9, 0.12, 0.05, 2), col('#6e1a20'), x + s * 1.0, 2.0, -5.85, G); } add(rbox(2.6, 0.14, 0.18, 0.05), M.gold, x, 3.5, -5.85, G); }
  for (const x of [-3.9, 3.9]) { const sc = grp(G, x, 2.4, -5.92); add(rbox(0.12, 0.25, 0.06, 0.02), M.gold, 0, 0, 0.02, sc); bulbInGlow(sc, 0, 0.18, 0.08); }
  const frame = (x, y, z, w, h, ry, draw) => { const g = grp(G, x, y, z, ry); add(rbox(w + 0.16, h + 0.16, 0.06, 0.02), M.gold, 0, 0, 0, g); R(new THREE.PlaneGeometry(w, h), toon({ map: ctex(256, Math.round(256 * h / w), draw) }), 0, 0, 0.035, g); };
  frame(-4.93, 2.3, -1.0, 1.2, 0.9, Math.PI / 2, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fb2cc'); gr.addColorStop(1, '#e8dcc0'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#5a6a5a'; c.beginPath(); c.moveTo(0, h * 0.7); c.lineTo(w * 0.3, h * 0.35); c.lineTo(w * 0.55, h * 0.6); c.lineTo(w * 0.8, h * 0.3); c.lineTo(w, h * 0.7); c.fill(); c.fillStyle = '#3a5a78'; c.fillRect(0, h * 0.7, w, h * 0.3); });
  frame(4.93, 2.3, -1.6, 0.9, 1.15, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#3a2e24'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b996'; c.beginPath(); c.ellipse(w / 2, h * 0.38, 42, 52, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1d1c22'; c.beginPath(); c.moveTo(w * 0.15, h); c.quadraticCurveTo(w / 2, h * 0.5, w * 0.85, h); c.fill(); c.fillStyle = '#d8d4cc'; c.fillRect(w / 2 - 30, h * 0.45, 60, 10); });
  bookcase(G, -4.7, -4.3, Math.PI / 2, 1.8, 2.6); bookcase(G, 4.7, -4.0, -Math.PI / 2, 1.6, 2.6);
  const gb = grp(G, -3.9, 0, -2.2); add(cyl(0.03, 0.12, 0.9, 10), M.woodDark, 0, 0.45, 0, gb); const globe = add(new THREE.SphereGeometry(0.3, 24, 16), toon({ map: ctex(256, 128, (c, w, h) => { c.fillStyle = '#c9b98a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a8a5a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(rnd() * w, 20 + rnd() * (h - 40), 14 + rnd() * 26, 10 + rnd() * 18, rnd(), 0, Math.PI * 2); c.fill(); } }) }), 0, 1.22, 0, gb); add(new THREE.TorusGeometry(0.34, 0.012, 6, 32), M.gold, 0, 1.22, 0, gb); anim(G, (f) => { globe.rotation.y = f * 0.004; });
  plant(G, 4.3, 1.6, 1.4); plant(G, -4.3, 1.6, 1.4);
  for (let i = 0; i < 5; i++) { const x = -2.4 + i * 1.2; for (const zz of [-0.95, -2.05]) { const p = add(box(0.3, 0.006, 0.22), col('#f4efe0'), x + 0.25, 0.815, zz + (zz > -1.5 ? -0.12 : 0.12), G, false); p.rotation.y = (rnd() - 0.5) * 0.4; } }
  for (const x of [-1.8, 1.8]) { const cf = grp(G, x, 0.81, -1.5); add(new THREE.SphereGeometry(0.08, 14, 10), M.glass, 0, 0.08, 0, cf); add(cyl(0.025, 0.035, 0.12, 10), M.glass, 0, 0.2, 0, cf); for (let k = 0; k < 2; k++) add(cyl(0.03, 0.025, 0.09, 12), M.glass, 0.18, 0.045, -0.12 + k * 0.24, cf); }
  for (const x of [-0.6, 2.4]) { const tray = grp(G, x, 0.81, -1.5); add(cyl(0.08, 0.07, 0.025, 16), col('#8a8f96'), 0, 0.012, 0, tray); R(cyl(0.012, 0.012, 0.14, 8), col('#6b3f22'), 0.03, 0.035, 0, tray, 0, 0, Math.PI / 2 - 0.1); }
  const st = grp(G, -4.2, 0, -3.2); add(cyl(0.025, 0.025, 0.75, 10), M.gold, 0, 0.38, 0, st); add(cyl(0.16, 0.18, 0.03, 18), M.gold, 0, 0.02, 0, st); add(cyl(0.13, 0.09, 0.06, 18), col('#8a8f96'), 0, 0.77, 0, st); R(cyl(0.014, 0.014, 0.16, 8), col('#6b3f22'), 0.05, 0.81, 0, st, 0, 0, Math.PI / 2 - 0.15); noInk(add(new THREE.SphereGeometry(0.015, 8, 6), gl('#ff8a3a'), 0.13, 0.82, 0, st, false)); smoke(G, st, 0.13, 0.84, 0);
}
const bulbInGlow = (P, x, y, z) => { noInk(add(new THREE.SphereGeometry(0.06, 12, 10), gl('#fff1c8'), x, y, z, P, false)); const L = new THREE.PointLight('#ffd89a', 1.2, 3, 1.8); L.position.set(x, y, z + 0.15); P.add(L); };
const smoke = (G, P, x, y, z) => { const mat = new THREE.MeshBasicMaterial({ color: '#e9e4da', transparent: true, opacity: 0.3, depthWrite: false }); const ps = []; for (let i = 0; i < 8; i++) { const m = add(new THREE.SphereGeometry(0.02, 8, 6), mat.clone(), x, y, z, P, false); m.userData.ndSkip = true; ps.push(m); }
  anim(G, (f) => ps.forEach((m, i) => { const k = (f * 0.006 + i / 8) % 1; m.position.set(x + Math.sin(k * 9 + i) * 0.05 * k, y + k * 0.7, z + Math.cos(k * 7) * 0.03 * k); m.scale.setScalar(1 + k * 4); m.material.opacity = 0.28 * (1 - k); })); };

function dressKitchen(G) {
  // fridge, stove + kettle steam, hanging utensils, curtains, wall clock, pendant, floor boxes, hens
  const fr = grp(G, -3.55, 0, -1.6, Math.PI / 2); add(rbox(0.75, 1.85, 0.7, 0.08), col('#eef1f2'), 0, 0.93, 0, fr); add(box(0.74, 0.015, 0.02), col('#b9c1c6'), 0, 1.25, 0.36, fr); for (const yy of [1.55, 0.9]) add(rbox(0.04, 0.3, 0.05, 0.02), col('#9aa0a6'), 0.28, yy, 0.38, fr);
  for (let i = 0; i < 5; i++) add(rbox(0.07, 0.07, 0.02, 0.02), col(['#c42b22', '#e0b02a', '#2f5d7a', '#3d6b4a', '#e8641f'][i]), -0.2 + (i % 3) * 0.12, 1.45 + Math.floor(i / 3) * 0.14, 0.36, fr);
  poster(fr, -0.08, 1.05, 0.37, 0.18, 0.24, 0, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5d7a'; c.font = 'bold 40px Arial'; c.fillText('Rudi', 20, 70); c.fillStyle = '#c42b22'; c.beginPath(); c.arc(w / 2, h * 0.65, 40, 0, Math.PI * 2); c.fill(); });
  const hob = grp(G, -2.6, 0.9, -3.6); for (let i = 0; i < 4; i++) add(cyl(0.09, 0.09, 0.01, 16), col('#1d1f22'), -0.15 + (i % 2) * 0.3, 0.005, -0.12 + Math.floor(i / 2) * 0.24, hob, false);
  const ket = grp(G, -2.75, 0.9, -3.48); add(new THREE.SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), col('#c42b22'), 0, 0.06, 0, ket); add(cyl(0.12, 0.12, 0.06, 16), col('#c42b22'), 0, 0.03, 0, ket); R(cyl(0.015, 0.025, 0.14, 8), col('#c42b22'), 0.13, 0.1, 0, ket, 0, 0, -0.9); R(new THREE.TorusGeometry(0.07, 0.012, 6, 14, Math.PI), col('#1d1f22'), 0, 0.17, 0, ket);
  steam(G, G, -2.6, 1.08, -3.48, 1.4);
  const pot = grp(G, -2.3, 0.9, -3.72); add(cyl(0.1, 0.1, 0.12, 16), col('#9aa0a6'), 0, 0.06, 0, pot);
  for (let i = 0; i < 5; i++) { const u = grp(G, -2.9 + i * 0.22, 1.62, -3.92); add(cyl(0.006, 0.006, 0.2, 6), col('#5a6066'), 0, -0.1, 0, u, false); add(box(0.05, 0.08, 0.01), col(i % 2 ? '#5a6066' : '#7a5434'), 0, -0.24, 0, u, false); }
  add(cyl(0.01, 0.01, 1.3, 6), col('#5a6066'), -2.45, 1.63, -3.92, G).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add(rbox(0.28, 1.35, 0.06, 0.03, 2), col('#d9e8c8'), 0.8 + s * 0.95, 1.75, -3.92, G);
  add(cyl(0.02, 0.02, 2.6, 8), M.woodDark, 0.8, 2.45, -3.9, G).rotation.z = Math.PI / 2;
  plant(G, 1.35, -3.85, 0.45, 1.1);
  const ck = wallClock(G, 2.6, 2.3, -3.95, 0, '#c42b22'); anim(G, (f) => ck.tick(f));
  pendant(G, G, 0, 3.0, -1.2, 0.5, '#d4a43a');
  // packed orders on the floor
  for (let i = 0; i < 7; i++) { const b = add(rbox(0.4, 0.28, 0.3, 0.015), M.box, -2.4 + (i % 3) * 0.42, 0.14 + Math.floor(i / 3) * 0.29, -2.4, G); b.rotation.y = (rnd() - 0.5) * 0.15; }
  // hens in the coop, pecking
  const hens = [extra(G, { happy: true, look: 0.4 }, 2.1, -2.9, 0.32, { kind: 'hen', ry: 0.2 }), extra(G, { happy: true, look: -0.4 }, 3.1, -2.85, 0.3, { kind: 'hen', ry: -0.3 })];
  anim(G, (f) => hens.forEach((h, i) => { const p = ((f + i * 40) % 90) < 10; h.rotation.x = p ? 0.25 : 0; h.position.y = Math.abs(Math.sin(f * 0.04 + i)) * 0.015; }));
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.03, 8, 6), col('#f4ead2'), 2.2 + rnd() * 0.8, 0.16, -2.9 + rnd() * 0.5, G, false).scale.y = 1.3;
}

function dressCourt(G) {
  // eagle crest, flag, bookshelves of law, ceiling globes, files, water, mics, gallery extras, clock, radiators
  const crest = grp(G, 0, 3.15, -6.93); add(rbox(0.9, 1.0, 0.06, 0.04), col('#e9c44a'), 0, 0, 0, crest);
  poster(crest, 0, 0, 0.04, 0.76, 0.86, 0, (c, w, h) => { c.fillStyle = '#e9c44a'; c.fillRect(0, 0, w, h); const cx = w / 2, B = '#1c120e', Rd = '#c42b22';
    c.fillStyle = B; for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) { c.save(); c.translate(cx + s * 26, h * 0.36); c.rotate(s * (0.35 + k * 0.28)); c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.lineTo(6, 92 - k * 6); c.lineTo(0, 100 - k * 6); c.lineTo(-6, 92 - k * 6); c.closePath(); c.fill(); c.restore(); } }
    c.beginPath(); c.ellipse(cx, h * 0.5, 30, 52, 0, 0, Math.PI * 2); c.fill();
    for (let k = -2; k <= 2; k++) { c.save(); c.translate(cx, h * 0.68); c.rotate(k * 0.22); c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(4, 62); c.lineTo(-4, 62); c.closePath(); c.fill(); c.restore(); }
    c.beginPath(); c.arc(cx - 6, h * 0.27, 20, 0, Math.PI * 2); c.fill();
    c.fillStyle = Rd; c.beginPath(); c.moveTo(cx - 22, h * 0.25); c.lineTo(cx - 44, h * 0.27); c.lineTo(cx - 24, h * 0.31); c.closePath(); c.fill();
    c.fillStyle = '#e9c44a'; c.beginPath(); c.arc(cx - 12, h * 0.25, 3.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = Rd; c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 14, h * 0.62); c.lineTo(cx + s * 30, h * 0.74); c.stroke(); for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(cx + s * 30, h * 0.74); c.lineTo(cx + s * 30 + k * 10, h * 0.79); c.stroke(); } } });
  const flag = grp(G, -3.0, 0, -6.4); add(cyl(0.025, 0.025, 2.6, 10), M.gold, 0, 1.3, 0, flag); add(cyl(0.22, 0.25, 0.06, 16), M.woodDark, 0, 0.03, 0, flag); add(new THREE.SphereGeometry(0.05, 10, 8), M.gold, 0, 2.62, 0, flag);
  const cloth = new THREE.PlaneGeometry(0.9, 0.55, 12, 4); const fm = add(cloth, toon({ map: stripeTex('#1c1c1c', '#c42b22', 3), side: THREE.DoubleSide }), 0.47, 2.25, 0, flag, false); fm.material.map = ctex(64, 96, (c, w, h) => { c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#c42b22'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#e9c44a'; c.fillRect(0, 2 * h / 3, w, h / 3); });
  // the same room plays a U.S. federal court in the Pepsi video: a round seal (scales of justice) and the U.S. flag
  const deTex = fm.material.map, usTex = ctex(380, 200, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f4f1e8' : '#b8282b'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#1f3570'; c.fillRect(0, 0, w * 0.42, h * 7 / 13); c.fillStyle = '#f4f1e8'; for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(14 + k * 25 + (r % 2) * 6, 12 + r * 20, 4, 0, 7); c.fill(); } });
  const seal = ctex(512, 512, (c, w, h) => { const cx = w / 2, cy = h / 2; c.fillStyle = '#5a3a24'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a85a'; c.beginPath(); c.arc(cx, cy, 250, 0, 7); c.fill(); c.fillStyle = '#1f3570'; c.beginPath(); c.arc(cx, cy, 232, 0, 7); c.fill();
    c.strokeStyle = '#c9a85a'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 160, 0, 7); c.stroke(); c.fillStyle = '#f4ecd0';
    for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i - 6) * 0.42, x = cx + Math.cos(a) * 196, y = cy + Math.sin(a) * 196; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, b = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } c.fill(); }
    c.strokeStyle = '#c9a85a'; c.fillStyle = '#c9a85a'; c.lineWidth = 10; c.beginPath(); c.moveTo(cx, cy - 100); c.lineTo(cx, cy + 90); c.moveTo(cx - 110, cy - 70); c.lineTo(cx + 110, cy - 70); c.stroke(); c.fillRect(cx - 60, cy + 84, 120, 16);
    c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 110, cy - 70); c.lineTo(cx + s * 140, cy + 10); c.moveTo(cx + s * 110, cy - 70); c.lineTo(cx + s * 80, cy + 10); c.stroke(); c.beginPath(); c.ellipse(cx + s * 110, cy + 12, 40, 12, 0, 0, Math.PI); c.fill(); } c.beginPath(); c.arc(cx, cy - 108, 12, 0, 7); c.fill(); });
  const crestUS = grp(G, 0, 3.2, -6.95); R(cyl(0.52, 0.52, 0.06, 40), [col('#c9a85a'), toon({ map: seal }), col('#c9a85a')], 0, 0, 0.03, crestUS, Math.PI / 2, 0, 0);
  const usWall = grp(G, 0, 0, 3); usWall.visible = false; R(new THREE.PlaneGeometry(12, 5), M.panel, 0, 2.5, 0, usWall, 0, Math.PI, 0); for (const s of [-1, 1]) add(rbox(1.1, 2.6, 0.08, 0.02), col('#4a2e1a'), s * 0.57, 1.3, -0.05, usWall); add(box(2.5, 0.14, 0.12), col('#3a2414'), 0, 2.68, -0.05, usWall); for (const s of [-1, 1]) add(cyl(0.03, 0.03, 0.3, 8), col('#c9a85a'), s * 0.12, 1.25, -0.11, usWall);
  crestUS.visible = false; G.userData.usSwap = (us) => { crest.visible = !us; crestUS.visible = us; usWall.visible = us; for (const m of G.userData.usHide || []) m.visible = !us; const m = us ? usTex : deTex; if (fm.material.map !== m) { fm.material.map = m; fm.material.needsUpdate = true; } };
  const p0 = cloth.attributes.position.array.slice(); anim(G, (f) => { const p = cloth.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const u = (p0[i] + 0.45) / 0.9; p[i + 2] = Math.sin(u * 5 - f * 0.08) * 0.05 * u; p[i + 1] = p0[i + 1] - u * u * 0.08; } cloth.attributes.position.needsUpdate = true; });
  bookcase(G, -5.7, -5.0, Math.PI / 2, 2.4, 2.6); bookcase(G, 5.7, -5.0, -Math.PI / 2, 2.4, 2.6);
  for (const [x, z, l] of [[-3, -2, 1.0], [3, -2, 1.0], [-3.5, -5, 0.35], [3.5, -5, 0.35]]) { const g = grp(G, x, 5, z); add(cyl(0.006, 0.006, l, 4), col('#2b2f33'), 0, -l / 2, 0, g, false); noInk(add(new THREE.SphereGeometry(0.22, 18, 12), gl('#fff4dc'), 0, -l - 0.15, 0, g, false)); }
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const p = add(rbox(0.32, 0.05 + rnd() * 0.04, 0.24, 0.01), col(i % 2 ? '#e9dfc4' : '#c9b98a'), s * 2.6 + (rnd() - 0.5) * 0.1 - s * 0.55, 0.81 + i * 0.06, -2.65, G, false); p.rotation.y = (rnd() - 0.5) * 0.3; } }
  for (const x of [-1.2, 1.2]) { const mic = grp(G, x, 1.37, -5.25); add(cyl(0.05, 0.06, 0.03, 12), col('#2b2f33'), 0, 0, 0, mic); R(cyl(0.008, 0.008, 0.3, 6), col('#2b2f33'), 0, 0.15, 0.04, mic, 0.4); add(new THREE.SphereGeometry(0.025, 8, 6), col('#2b2f33'), 0, 0.29, 0.1, mic); }
  const wj = grp(G, 1.7, 1.37, -5.35); add(cyl(0.06, 0.05, 0.22, 14), M.glass, 0, 0.11, 0, wj); add(cyl(0.035, 0.03, 0.1, 12), M.glass, 0.13, 0.05, 0.05, wj);
  const ck = wallClock(G, -5.0, 3.6, -6.93, 0, '#4a2e1a'); anim(G, (f) => ck.tick(f));
  radiator(G, -3.5, 0.2, -6.9, 0, 12); radiator(G, 3.5, 0.2, -6.9, 0, 12);
  plant(G, 5.5, 1.7, 1.2); plant(G, -5.5, 1.7, 1.2);
  // spectators along the side walls
  const sp = [{ skin: '#efc6a2', top: '#5a6a78', hair: C.hairShort('#6a5a4a') }, { skin: '#c48a64', top: '#7a1e2a', hair: C.hairBun('#2a1b14') }, { skin: '#e2a982', top: '#3d6b4a', hat: C.hatBowler('#3a2a20') }, { skin: '#d9a17b', top: '#2c3446', hair: C.hairCurly('#5a3420'), glasses: true }];
  sp.forEach((o, i) => { const m = extra(G, { pants: '#2c3440', ...o, look: (i < 2 ? 0.6 : -0.6) }, (i < 2 ? -5.2 : 5.2), -1.6 - (i % 2) * 1.1, 0.98); (G.userData.usHide || (G.userData.usHide = [])).push(m); if (m.userData.blob) G.userData.usHide.push(m.userData.blob); });
}

function dressStore(G) {
  // wall shelving with paint cans + toolboxes, hanging aisle signs, price strips, cart, promo bin, checkout, shoppers, a flickering tube
  for (const sx of [-5.6, 5.6]) for (let l = 0; l < 4; l++) {
    add(box(0.7, 0.04, 9), M.metal, sx, 0.25 + l * 0.6, -4.5, G); add(box(0.02, 0.05, 9), col('#e0571f'), sx - Math.sign(sx) * 0.36, 0.25 + l * 0.6, -4.5, G);
    for (let i = 0; i < 16; i++) { const z = -8.6 + i * 0.55, k = (i + l) % 4; if (k === 0 || k === 1) add(cyl(0.11, 0.11, 0.24, 16), col(['#c42b22', '#2f5d7a', '#e0b02a', '#3d6b4a', '#f2f2ea'][(i * 3 + l) % 5]), sx, 0.39 + l * 0.6, z, G); else if (k === 2) add(rbox(0.4, 0.2, 0.3, 0.04), col(['#c42b22', '#e6b21e', '#2f5d7a'][(i + l) % 3]), sx, 0.37 + l * 0.6, z, G); else add(rbox(0.3, 0.42, 0.3, 0.01), M.box, sx, 0.48 + l * 0.6, z, G); }
  }
  for (const sx of [-3, 3]) for (let lvl = 0; lvl < 4; lvl++) add(box(0.02, 0.05, 6), col('#e0571f'), sx + (sx > 0 ? -0.32 : 0.32), 0.25 + lvl * 0.6, -4, G);
  const hs = (x, z, t, c) => { const g = grp(G, x, 3.5, z); for (const s of [-1, 1]) add(cyl(0.005, 0.005, 0.5, 4), col('#2b2f33'), s * 0.6, 0.25, 0, g, false); add(rbox(1.4, 0.4, 0.04, 0.02), toon({ map: sign(7, 2, c, '#ffffff', [{ t, size: 110 }], false) }), 0, -0.05, 0, g); anim(G, (f) => { g.rotation.y = Math.sin(f * 0.01 + x) * 0.05; }); };
  hs(-3, -5.5, 'LAMPEN', '#e0571f'); hs(3, -5.5, 'WERKZEUG', '#2f5d7a'); hs(0, -7.6, 'AKTION %', '#c42b22');
  const cart = grp(G, -1.6, 0, -3.4, 0.5); const wire = col('#b9c1c6');
  for (const [w, h, d, x, y, z] of [[0.55, 0.02, 0.85, 0, 0.45, 0], [0.55, 0.4, 0.02, 0, 0.65, 0.42], [0.55, 0.45, 0.02, 0, 0.67, -0.42], [0.02, 0.4, 0.85, 0.27, 0.65, 0], [0.02, 0.4, 0.85, -0.27, 0.65, 0]]) add(box(w, h, d), wire, x, y, z, cart);
  for (let i = 0; i < 5; i++) add(box(0.55, 0.01, 0.01), wire, 0, 0.5 + i * 0.08, 0.43, cart); R(cyl(0.015, 0.015, 0.6, 8), col('#c42b22'), 0, 1.0, -0.5, cart, 0, 0, Math.PI / 2);
  for (const [sx, sz] of [[-0.22, 0.35], [0.22, 0.35], [-0.22, -0.35], [0.22, -0.35]]) { add(box(0.02, 0.4, 0.02), wire, sx, 0.25, sz, cart); wheel(cart, sx, 0.05, sz, 0.05, 0.03); }
  add(rbox(0.3, 0.38, 0.3, 0.01), M.box, 0, 0.66, 0.1, cart);
  const bin2 = grp(G, 1.8, 0, -3.6); add(rbox(1.0, 0.6, 1.0, 0.04), col('#c42b22'), 0, 0.3, 0, bin2); poster(bin2, 0, 0.35, 0.51, 0.8, 0.3, 0, (c, w, h) => { c.fillStyle = '#ffde6a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c42b22'; c.font = 'bold 60px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('-30%', w / 2, h / 2 + 22); });
  for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.07, 10, 8), M.bulbOff, 1.6 + (i % 3) * 0.2, 0.64, -3.8 + Math.floor(i / 3) * 0.2, G, false).scale.y = 1.25;
  const co = grp(G, 0, 0, -8.3); add(rbox(2.4, 1.0, 0.8, 0.05), col('#2f5d7a'), 0, 0.5, 0, co); add(rbox(0.5, 0.3, 0.4, 0.04), col('#2b2f33'), -0.6, 1.15, 0, co); noInk(add(box(0.3, 0.16, 0.02), gl('#9fe3b8'), -0.6, 1.25, 0.21, co, false));
  extra(G, { skin: '#e2a982', top: '#e0571f', pants: '#2c3440', hair: C.hairBun('#5a3420') }, 0.4, -8.9, 1);
  extra(G, { skin: '#c48a64', top: '#4a6fa5', pants: '#33363f', hair: C.hairShort('#1a120e'), look: -0.7 }, -4.4, -6.2, 1);
  extra(G, { skin: '#efc6a2', top: '#7d8a5a', pants: '#3a3f4a', hat: C.hatBowler('#4a3a2c'), look: 0.6, arms: { L: [8, 6], R: [70, 50] } }, 4.4, -7.4, 1);
  const tubes = []; G.traverse((o) => { if (o.isMesh && o.material?.isMeshBasicMaterial && o.position.y > 3.9) tubes.push(o); }); const ft = tubes[tubes.length - 1];
  if (ft) { const on = ft.material, off = col('#9aa3a8'); anim(G, (f) => { const k = f % 140; ft.material = (k < 4 || (k > 9 && k < 12)) ? off : on; }); }
  for (let i = 0; i < 4; i++) add(rbox(0.45, 0.02, 0.45, 0.01), col('#e9eef0'), (i % 2 ? 2 : -2), 3.98, -2 - i * 2, G, false);
}

function dressFirestation(G) {
  if (G.userData.oldEngine) G.userData.oldEngine.visible = false;
  fireEngine(G, G, -1.6, -4.5, 0);
  // turnout gear rack on the right wall: jackets + helmets + boots
  for (let i = 0; i < 4; i++) { const z = -2 - i * 1.0, g = grp(G, 5.75, 0, z, -Math.PI / 2); add(rbox(0.55, 0.75, 0.2, 0.08), col('#c9a64a'), 0, 1.55, 0, g); for (const y of [1.3, 1.6]) add(box(0.56, 0.05, 0.21), col('#e9ecc8'), 0, y, 0, g); for (const s of [-1, 1]) add(rbox(0.16, 0.32, 0.22, 0.06), col('#1d1f22'), s * 0.1, 0.16, 0.15, g); }
  add(box(0.08, 0.08, 4.6), M.woodDark, 5.9, 2.0, -3.5, G);
  // lockers on left wall
  for (let i = 0; i < 5; i++) { const g = grp(G, -5.75, 0, -1.0 - i * 0.62, Math.PI / 2); add(rbox(0.6, 1.9, 0.5, 0.02), col('#5a6a78'), 0, 0.95, 0, g); for (let k = 0; k < 4; k++) add(box(0.3, 0.02, 0.01), col('#3c4148'), 0, 1.5 + k * 0.05, 0.255, g); add(box(0.03, 0.12, 0.03), col('#c9cfd4'), 0.2, 1.0, 0.26, g); }
  // fire pole through the ceiling
  add(cyl(0.05, 0.05, 5, 14), col('#d9dee2'), 3.6, 2.5, -6.8, G); add(cyl(0.6, 0.6, 0.05, 24), col('#1d1f22'), 3.6, 4.98, -6.8, G); add(cyl(0.5, 0.5, 0.1, 24), col('#2b2f33'), 3.6, 0.05, -6.8, G);
  // bulletin board + clock + banner
  poster(G, -5.93, 1.8, -5.2, 1.4, 0.9, Math.PI / 2, (c, w, h) => { c.fillStyle = '#a8742c'; c.fillRect(0, 0, w, h); const cs = ['#f7f3e6', '#ffde6a', '#cfe6ff', '#f7f3e6']; for (let i = 0; i < 6; i++) { c.save(); c.translate(30 + (i % 3) * 75, 30 + Math.floor(i / 3) * 75); c.rotate((rnd() - 0.5) * 0.2); c.fillStyle = cs[i % 4]; c.fillRect(0, 0, 62, 62); c.fillStyle = '#8a8f96'; for (let k = 0; k < 4; k++) c.fillRect(8, 12 + k * 11, 46 - (k % 2) * 14, 4); c.fillStyle = '#c42b22'; c.beginPath(); c.arc(31, 4, 4, 0, Math.PI * 2); c.fill(); c.restore(); } });
  const ck = wallClock(G, 0, 3.4, -8.93, 0, '#7a1d18'); anim(G, (f) => ck.tick(f));
  // hose racks, toolbox, bench, extinguishers
  for (let i = 0; i < 3; i++) extinguisher(G, -5.8, 0.6, -4.2 - i * 1.3, Math.PI / 2);
  const tbx = grp(G, 4.6, 0, -6.2); add(rbox(0.8, 0.9, 0.5, 0.03), col('#c3231c'), 0, 0.45, 0, tbx); for (let k = 0; k < 4; k++) add(box(0.7, 0.02, 0.01), col('#7a1a14'), 0, 0.2 + k * 0.2, 0.26, tbx);
  const bench = grp(G, 1.2, 0, 1.0, 0); add(rbox(1.8, 0.06, 0.4, 0.02), M.woodMid, 0, 0.45, 0, bench); for (const s of [-1, 1]) add(box(0.05, 0.45, 0.35), col('#2b2f33'), s * 0.8, 0.22, 0, bench);
  add(rbox(0.3, 0.2, 0.25, 0.08), col('#c8261f'), 0.6, 0.58, 0, bench);
  // moths around the centennial bulb
  const moths = []; for (let i = 0; i < 4; i++) moths.push(noInk(add(new THREE.SphereGeometry(0.006, 6, 4), gl('#6a6152'), 0, 0, 0, G, false)));
  anim(G, (f) => moths.forEach((m, i) => { const a = f * (0.08 + i * 0.02) + i * 1.6; m.position.set(1.4 + Math.cos(a) * (0.18 + i * 0.03), 3.78 + Math.sin(a * 1.7) * 0.08, -2.6 + Math.sin(a) * (0.18 + i * 0.02)); }));
}


// ---------- workshop: real 3D tools on the pegboard, detailed test rigs ----------
function workshopTools(G) {
  const pb = grp(G, -1.2, 2.1, -4.94); const steel = col('#a9b0b6'), dark = col('#2b2f33');
  const hook = (x, y) => { R(cyl(0.006, 0.006, 0.06, 6), steel, x, y, 0.03, pb, Math.PI / 2); };
  // hammer
  { const t = grp(pb, -1.2, 0.05, 0.05); add(rbox(0.04, 0.34, 0.03, 0.012), col('#b0743c'), 0, -0.1, 0, t); add(rbox(0.16, 0.05, 0.05, 0.012), dark, 0, 0.08, 0, t); hook(-1.2, 0.17); }
  // wrenches (three sizes)
  for (let i = 0; i < 3; i++) { const t = grp(pb, -0.85 + i * 0.12, 0.0, 0.04, 0); const L = 0.26 + i * 0.06; add(rbox(0.025, L, 0.01, 0.006), steel, 0, -L / 2 + 0.1, 0, t); R(new THREE.TorusGeometry(0.022 + i * 0.004, 0.008, 6, 14, Math.PI * 1.5), steel, 0, 0.12, 0, t, 0, 0, Math.PI * 0.75); R(new THREE.TorusGeometry(0.018 + i * 0.003, 0.007, 6, 14), steel, 0, -L + 0.08, 0, t); hook(-0.85 + i * 0.12, 0.17); }
  // screwdrivers
  for (let i = 0; i < 4; i++) { const t = grp(pb, -0.35 + i * 0.08, 0.1, 0.04); add(rbox(0.03, 0.1, 0.03, 0.012), col(['#c42b22', '#e0b02a', '#2f5d7a', '#3d6b4a'][i]), 0, 0, 0, t); add(cyl(0.004, 0.004, 0.14, 6), steel, 0, -0.12, 0, t); }
  add(rbox(0.36, 0.03, 0.06, 0.01), dark, -0.23, 0.17, 0.03, pb);
  // saw
  { const t = grp(pb, 0.3, 0.0, 0.03); add(rbox(0.5, 0.14, 0.006, 0.004), steel, 0.1, 0, 0, t); add(rbox(0.13, 0.12, 0.03, 0.03), col('#7a1e2a'), -0.2, 0.02, 0, t); hook(0.12, 0.1); }
  // pliers + tape measure + coil of wire
  { const t = grp(pb, 0.75, 0.0, 0.04); for (const s of [-1, 1]) { const a = add(rbox(0.02, 0.22, 0.015, 0.008), col('#c42b22'), s * 0.02, -0.08, 0, t); a.rotation.z = s * 0.12; } add(rbox(0.05, 0.08, 0.02, 0.01), steel, 0, 0.06, 0, t); hook(0.75, 0.14); }
  { const t = grp(pb, 1.05, 0.05, 0.05); add(cyl(0.05, 0.05, 0.035, 20), col('#e0b02a'), 0, 0, 0, t).rotation.x = Math.PI / 2; hook(1.05, 0.13); }
  { const t = grp(pb, 1.3, -0.05, 0.05); R(new THREE.TorusGeometry(0.08, 0.012, 6, 24), col('#c4672a'), 0, 0, 0, t); R(new THREE.TorusGeometry(0.07, 0.012, 6, 24), col('#c4672a'), 0.005, -0.005, 0.01, t); hook(1.3, 0.06); }
}
function workshopRigs(G) {
  const steel = col('#a9b0b6'), dark = col('#22262a');
  for (let i = 0; i < 3; i++) {
    const rig = grp(G, 2.2 + i * 0.85, 0, -4.4), fz = 0.355;
    poster(rig, 0, 1.56, fz + 0.002, 0.5, 0.1, 0, (c, w, h) => { c.fillStyle = '#e9e5da'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c120e'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText(`PRÜFSTAND ${i + 1}`, w / 2, h / 2 + 12); });
    for (let k = 0; k < 4; k++) { add(rbox(0.035, 0.07, 0.03, 0.01), dark, -0.24 + k * 0.08, 1.02, fz + 0.01, rig); add(rbox(0.012, 0.045, 0.04, 0.005), steel, -0.24 + k * 0.08, 1.05, fz + 0.03, rig).rotation.x = (k + i) % 2 ? 0.4 : -0.4; }
    const kn = add(cyl(0.035, 0.035, 0.03, 16), dark, 0.25, 1.05, fz + 0.015, rig); kn.rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) add(box(0.4, 0.012, 0.01), dark, 0, 0.25 + k * 0.035, fz + 0.002, rig, false);
    const scr = poster(rig, -0.08, 0.68, fz + 0.003, 0.36, 0.18, 0, (c, w, h) => { c.fillStyle = '#0f2a1c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,255,150,.25)'; c.lineWidth = 1; for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
    scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map }); scr.userData.noInk = true;
    // live trace on the scope
    const pts = []; for (let n = 0; n < 40; n++) pts.push(new THREE.Vector3(-0.17 + n * 0.34 / 39, 0, 0)); const tg = new THREE.BufferGeometry().setFromPoints(pts);
    const trace = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#5aff96' })); trace.position.set(-0.08, 0.68, fz + 0.006); trace.userData.ndSkip = true; rig.add(trace);
    anim(G, (f) => { const p = tg.attributes.position.array; for (let n = 0; n < 40; n++) p[n * 3 + 1] = Math.sin(n * 0.5 + f * 0.15 + i) * 0.05 * (0.6 + 0.4 * Math.sin(f * 0.03 + i)); tg.attributes.position.needsUpdate = true; });
    for (const s of [-1, 1]) add(rbox(0.05, 0.05, 0.05, 0.01), dark, s * 0.3, 0.03, 0.3, rig);
    add(rbox(0.77, 0.04, 0.72, 0.015), steel, 0, 1.71, 0, rig);
  }
}


// ---------- firestation night pass ----------
function fireNight(G) {
  // ceiling beams + caged work lamps (one on, dim)
  for (let z = 1; z > -9; z -= 2.5) add(box(12, 0.25, 0.2), col('#3a3430'), 0, 4.85, z, G);
  for (const [x, z, on] of [[-3.5, -1.5, false], [3.5, -1.5, true], [-3.5, -6.5, false], [3.5, -6.5, false]]) { const g = grp(G, x, 4.85, z); add(cyl(0.006, 0.006, 0.6, 4), col('#1d1f22'), 0, -0.3, 0, g, false); add(new THREE.ConeGeometry(0.25, 0.18, 16, 1, true), col('#2f4a3a'), 0, -0.65, 0, g, false); if (on) { noInk(add(new THREE.SphereGeometry(0.06, 10, 8), gl('#ffd28a'), 0, -0.72, 0, g, false)); const L = new THREE.PointLight('#ffc27a', 3, 7, 1.6); L.position.set(0, -0.85, 0); g.add(L); } }
  // wet floor: puddles that pick up the beacon + bulb light
  for (const [x, z, w] of [[0.8, -1.4, 1.4], [-3.6, 0.4, 1.0], [1.9, -5.8, 1.2]]) decal(G, x, z, w, w * 0.6, rnd(), (c, W, H) => { const r = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2); r.addColorStop(0, 'rgba(90,110,150,.55)'); r.addColorStop(0.7, 'rgba(60,80,120,.35)'); r.addColorStop(1, 'rgba(60,80,120,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,210,150,.35)'; c.fillRect(W * 0.3, H * 0.45, W * 0.4, 3); });
  // the webcam that watches the bulb 24/7 + a small plaque
  const cam = grp(G, 3.2, 3.6, -2.6, -Math.PI / 2); add(rbox(0.06, 0.06, 0.12, 0.015), col('#2b2f33'), 0, 0, 0, cam); noInk(add(cyl(0.022, 0.022, 0.01, 12), gl('#3a6aff'), 0, 0, 0.065, cam, false)).rotation.x = Math.PI / 2; add(box(0.02, 0.15, 0.02), col('#2b2f33'), 0, 0.08, -0.04, cam);
  const rec = noInk(add(new THREE.SphereGeometry(0.008, 6, 4), gl('#ff2a1a'), 0.02, 0.025, 0.06, cam, false)); anim(G, (f) => { rec.visible = (f % 50) < 25; });
  poster(G, 5.97, 2.6, -2.6, 0.5, 0.32, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#7a5434'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d4a23a'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#f2d35a'; c.font = 'bold 30px Georgia'; c.textAlign = 'center'; c.fillText('CENTENNIAL', w / 2, h * 0.42); c.fillText('LIGHT · 1901', w / 2, h * 0.72); });
  // off-duty firefighter by the lockers
  extra(G, { skin: '#e2a982', top: '#2f3a4f', pants: '#2c3440', hair: C.hairShort('#6a4a2a'), arms: { L: [8, 6], R: [60, 70] }, look: 0.5 }, -4.6, -3.2, 1);
}


// ---------- polish round A: kitchen counter life ----------
function kitchenCounter(G) {
  const ts = grp(G, -1.6, 0.9, -3.6); add(rbox(0.3, 0.2, 0.18, 0.05), col('#c9cfd4'), 0, 0.1, 0, ts); for (const s of [-1, 1]) add(box(0.1, 0.01, 0.12), col('#1d1f22'), s * 0.06, 0.205, 0, ts, false); add(rbox(0.03, 0.06, 0.02, 0.008), col('#1d1f22'), 0.16, 0.12, 0, ts);
  const cb = grp(G, -1.05, 0.9, -3.55, 0.2); add(rbox(0.4, 0.025, 0.26, 0.01), M.woodLight, 0, 0.012, 0, cb); const br = add(new THREE.SphereGeometry(0.08, 14, 10), col('#c8873e'), -0.05, 0.06, 0, cb); br.scale.set(1.6, 0.7, 0.9); for (let i = 0; i < 3; i++) add(cyl(0.05, 0.05, 0.012, 14), col('#f0d9a8'), 0.1 + i * 0.022, 0.04, 0.04, cb).rotation.z = Math.PI / 2;
  const fb = grp(G, -0.55, 0.9, -3.62); add(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col('#2f5d7a'), 0, 0.12, 0, fb).material.side = THREE.DoubleSide; for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.045, 10, 8), col(['#c42b22', '#e0b02a', '#7ab648', '#e8641f', '#c42b22'][i]), Math.cos(i * 1.3) * 0.06, 0.1 + (i % 2) * 0.03, Math.sin(i * 1.3) * 0.06, fb);
  const rd = grp(G, -3.55, 1.86, -1.6, Math.PI / 2); add(rbox(0.36, 0.2, 0.14, 0.04), col('#7a5434'), 0, 0.1, 0, rd); add(rbox(0.18, 0.12, 0.01, 0.02), col('#d9c8a0'), -0.06, 0.1, 0.07, rd); add(cyl(0.022, 0.022, 0.02, 12), col('#2b2f33'), 0.11, 0.1, 0.075, rd).rotation.x = Math.PI / 2; R(cyl(0.004, 0.004, 0.4, 4), col('#9aa0a6'), 0.12, 0.35, 0, rd, 0, 0, -0.4);
  const notes = []; for (let i = 0; i < 3; i++) { const n = noInk(add(new THREE.PlaneGeometry(0.06, 0.08), new THREE.MeshBasicMaterial({ map: ctex(32, 48, (c, w, h) => { c.fillStyle = '#2b2f33'; c.beginPath(); c.ellipse(10, 38, 8, 6, -0.4, 0, Math.PI * 2); c.fill(); c.fillRect(16, 6, 3, 32); c.fillRect(16, 6, 12, 4); }), transparent: true, depthWrite: false }), -3.55, 2.1, -1.6, G, false)); n.userData.ndSkip = true; notes.push(n); }
  anim(G, (f) => notes.forEach((n, i) => { const k = ((f * 0.008) + i / 3) % 1; n.position.set(-3.45 + k * 0.4, 2.1 + k * 0.5 + Math.sin(f * 0.1 + i) * 0.03, -1.6 + Math.sin(k * 6) * 0.08); n.material.opacity = 1 - k; n.material.transparent = true; }));
}
// ---------- polish round B: store floor life ----------
function storeLife(G) {
  const ws = grp(G, -1.6, 0, -5.8, 0.6); for (const s of [-1, 1]) R(rbox(0.32, 0.62, 0.02, 0.01), col('#f2c21b'), 0, 0.3, s * 0.1, ws, s * 0.33);
  poster(ws, 0, 0.36, 0.12, 0.26, 0.3, 0, (c, w, h) => { c.fillStyle = '#f2c21b'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c120e'; c.font = 'bold 34px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('VORSICHT', w / 2, 50); c.font = 'bold 26px Arial'; c.fillText('RUTSCHGEFAHR', w / 2, 86); c.beginPath(); c.arc(w / 2 - 10, 140, 12, 0, Math.PI * 2); c.fill(); c.lineWidth = 9; c.strokeStyle = '#1c120e'; c.beginPath(); c.moveTo(w / 2 - 14, 154); c.lineTo(w / 2 + 6, 200); c.lineTo(w / 2 - 30, 240); c.moveTo(w / 2 + 6, 200); c.lineTo(w / 2 + 40, 225); c.stroke(); });
  const mb = grp(G, -1.0, 0, -6.1); add(cyl(0.2, 0.17, 0.32, 18), col('#f2c21b'), 0, 0.2, 0, mb); for (const [sx, sz] of [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]]) wheel(mb, sx, 0.03, sz, 0.03, 0.02); R(cyl(0.012, 0.012, 1.3, 8), col('#9aa0a6'), 0.05, 0.85, 0, mb, 0, 0, 0.15); add(new THREE.SphereGeometry(0.1, 10, 8), col('#e9e2cc'), 0, 0.3, 0, mb).scale.y = 0.5;
  decal(G, -1.3, -5.7, 1.2, 0.8, 0, (c, w, h) => { const r = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(160,190,220,.45)'); r.addColorStop(1, 'rgba(160,190,220,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); });
  const bk = grp(G, 1.75, 0, -8.15); for (let i = 0; i < 5; i++) { const b = add(rbox(0.42, 0.18, 0.3, 0.02), col('#c42b22'), 0, 0.09 + i * 0.06, 0, bk); b.rotation.y = (rnd() - 0.5) * 0.1; } for (const s of [-1, 1]) add(box(0.02, 0.06, 0.2), col('#1d1f22'), s * 0.12, 0.43, 0, bk);
  for (let i = 0; i < 6; i++) decal(G, 0.4, -2.4 - i * 0.9, 0.35, 0.35, 0, (c, w, h) => { c.fillStyle = 'rgba(224,87,31,.55)'; c.beginPath(); c.ellipse(w * 0.4, h * 0.55, w * 0.18, h * 0.32, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(w * 0.62, h * 0.22, w * 0.1, 0, Math.PI * 2); c.fill(); });
}
// ---------- polish round C: customs props + Geneva 1925 desk props ----------
function customsProps(G) {
  const xr = grp(G, -3.0, 0, -9.0); add(rbox(1.3, 1.6, 2.2, 0.12), col('#d9dde0'), 0, 0.8, 0, xr); add(box(0.8, 0.7, 2.3), col('#22262a'), 0, 0.55, 0, xr);
  for (const s of [-1, 1]) { add(box(0.7, 0.08, 1.4), col('#2b2f33'), 0, 0.5, s * 1.85, xr); for (let k = 0; k < 6; k++) R(cyl(0.025, 0.025, 0.68, 10), col('#9aa0a6'), 0, 0.55, s * (1.25 + k * 0.22), xr, 0, 0, Math.PI / 2); for (const sz of [1.2, 2.5]) for (const sx of [-0.3, 0.3]) add(box(0.05, 0.5, 0.05), col('#2b2f33'), sx, 0.25, s * sz, xr); }
  const scr = poster(xr, 0.66, 1.25, 0.6, 0.5, 0.35, Math.PI / 2, (c, w, h) => { c.fillStyle = '#0c1a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb24a'; c.fillRect(30, 30, w - 60, h - 60); c.fillStyle = '#3aa0ff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(60 + (i % 3) * 70, 70 + Math.floor(i / 3) * 60, 18, 0, Math.PI * 2); c.fill(); } }); scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map }); scr.userData.noInk = true;
  poster(xr, 0.66, 1.4, -0.4, 0.7, 0.25, Math.PI / 2, (c, w, h) => { c.fillStyle = '#1f5a3f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 44px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('RÖNTGEN', w / 2, h / 2 + 16); });
  const lamp = noInk(add(new THREE.SphereGeometry(0.05, 10, 8), gl('#ffae2a'), 0, 1.65, 0.9, xr, false)); anim(G, (f) => { lamp.visible = (f % 40) < 20; });
  const pj = grp(G, -3.5, 0, 4.0, 0.7); add(rbox(0.55, 0.08, 1.15, 0.02), col('#c3231c'), 0, 0.08, 0.2, pj); add(rbox(0.3, 0.3, 0.2, 0.05), col('#c3231c'), 0, 0.22, -0.45, pj); R(cyl(0.02, 0.02, 1.1, 8), col('#2b2f33'), 0, 0.75, -0.62, pj, -0.3); R(new THREE.TorusGeometry(0.1, 0.02, 6, 14), col('#2b2f33'), 0, 1.27, -0.79, pj); wheel(pj, 0, 0.07, -0.45, 0.07, 0.08);
}
function genevaDesk(G) {
  const t = grp(G, -4.0, 0, 0.5); add(rbox(0.8, 0.05, 0.55, 0.02), M.woodDark, 0, 0.74, 0, t); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.04, 0.72, 0.04), M.woodDark, sx * 0.34, 0.36, sz * 0.22, t);
  const tw = grp(t, 0, 0.77, 0); add(rbox(0.38, 0.1, 0.3, 0.04), col('#1d1f22'), 0, 0.05, 0, tw); add(cyl(0.025, 0.025, 0.44, 12), col('#1d1f22'), 0, 0.16, -0.08, tw).rotation.z = Math.PI / 2; for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) add(cyl(0.012, 0.012, 0.01, 8), col('#e9e2cc'), -0.14 + k * 0.04, 0.11 + r * 0.015, 0.1 - r * 0.04, tw, false);
  add(box(0.2, 0.004, 0.26), col('#f7f3e6'), 0, 0.27, -0.12, tw, false).rotation.x = -1.2;
  const ph = grp(G, 2.75, 0.81, -1.15); add(cyl(0.05, 0.06, 0.02, 14), col('#1d1f22'), 0, 0.01, 0, ph); add(cyl(0.012, 0.014, 0.28, 10), col('#1d1f22'), 0, 0.15, 0, ph); add(cyl(0.03, 0.02, 0.05, 12), col('#1d1f22'), 0, 0.31, 0, ph); R(cyl(0.012, 0.012, 0.12, 8), col('#1d1f22'), 0.06, 0.18, 0, ph, 0, 0, 0.3); add(cyl(0.022, 0.016, 0.06, 10), col('#1d1f22'), 0.09, 0.24, 0, ph);
}

export function dressAll(SETS) {
  kitchenCounter(SETS.kitchen); storeLife(SETS.store); customsProps(SETS.warehouse); genevaDesk(SETS.geneva);
  fireNight(SETS.firestation);
  workshopTools(SETS.workshop); workshopRigs(SETS.workshop);
  finishAll(SETS); sunShafts(SETS);
  dressWarehouse(SETS.warehouse); dressWorkshop(SETS.workshop); dressGeneva(SETS.geneva); dressKitchen(SETS.kitchen); dressCourt(SETS.court); dressStore(SETS.store); dressFirestation(SETS.firestation);
  for (const k in SETS) for (let pass = 0; pass < 6 && deFight(SETS[k]); pass++);
  for (const k in SETS) { const G = SETS[k], u0 = G.update, an = G.userData.anims || []; G.update = (st, f) => { if (u0) u0(st, f); for (const a of an) a(f || 0); }; }
}
// call each frame after the camera is placed: turn extras to face it
export function faceCamera(G, cam) { for (const m of G.userData.bill || []) { if (!m.userData.bill) continue; const p = new THREE.Vector3(); m.getWorldPosition(p); const ry = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); m.rotation.y = m.userData.local ? ry - (m.parent.rotation.y || 0) : ry; } }

// ---------- decals + finishing pass ----------
const decal = (G, x, z, w, d, ry, draw, y = 0.006) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: ctex(256, Math.max(8, Math.round(256 * d / w)), draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); m.userData.ndSkip = true; m.renderOrder = 1; G.add(m); return m; };
const stain = (c, w, h, rgb = '20,16,12', a = 0.35) => { for (let i = 0; i < 7; i++) { const r = c.createRadialGradient(w / 2 + (rnd() - 0.5) * w * 0.4, h / 2 + (rnd() - 0.5) * h * 0.4, 2, w / 2, h / 2, w * (0.2 + rnd() * 0.25)); r.addColorStop(0, `rgba(${rgb},${a})`); r.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = r; c.fillRect(0, 0, w, h); } };
const tireMarks = (c, w, h) => { c.strokeStyle = 'rgba(25,22,20,.22)'; c.lineWidth = 10; for (const o of [-30, 30]) { c.beginPath(); c.moveTo(0, h / 2 + o); c.bezierCurveTo(w * 0.3, h / 2 + o - 40, w * 0.6, h / 2 + o + 40, w, h / 2 + o); c.stroke(); } };
const paintTxt = (txt, col = 'rgba(232,194,28,.85)', size = 150) => (c, w, h) => { c.fillStyle = col; c.font = `bold ${size}px Arial Black, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2); };
const clouds = (G) => { const t = ctex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(40 + i * 22, 80 - Math.sin(i / 8 * Math.PI) * 30, 26 + rnd() * 16, 0, Math.PI * 2); c.fill(); } c.fillStyle = 'rgba(200,190,210,.6)'; c.fillRect(20, 92, 216, 20); });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60 + rnd() * 40, 25), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, fog: false, depthWrite: false })); m.position.set(120 + i * 30, 50 + rnd() * 40, -160 + i * 25 - rnd() * 40); m.rotation.y = -Math.PI / 2 + 0.4; m.userData.ndSkip = true; G.add(m); anim(G, (f) => { m.position.z += 0; m.position.x = 120 + i * 30 + Math.sin(f * 0.0005 + i) * 8; }); } };
function retex(G, matchColor, mat) { G.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.material?.color && o.material.color.getHexString() === matchColor && !o.material.map) o.material = mat; }); }

function finishWarehouse(G) {
  for (let row = 0; row < 7; row++) { for (const side of [-1, 1]) decal(G, side * 4.7, -1 - row * 5.4, 1.0, 0.6, side > 0 ? Math.PI / 2 : -Math.PI / 2, paintTxt(`${side > 0 ? 'B' : 'A'}${row + 1}`, 'rgba(232,194,28,.8)', 120)); }
  for (let i = 0; i < 5; i++) decal(G, 0, -6 - i * 7, 1.2, 1.6, 0, (c, w, h) => { c.fillStyle = 'rgba(240,240,232,.7)'; c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w - 30, h * 0.45); c.lineTo(w * 0.62, h * 0.45); c.lineTo(w * 0.62, h - 10); c.lineTo(w * 0.38, h - 10); c.lineTo(w * 0.38, h * 0.45); c.lineTo(30, h * 0.45); c.closePath(); c.fill(); });
  for (let i = 0; i < 14; i++) decal(G, (rnd() - 0.5) * 22, 4 - rnd() * 40, 1.2 + rnd() * 1.6, 1.2 + rnd() * 1.6, rnd() * 3, (c, w, h) => stain(c, w, h));
  for (let i = 0; i < 6; i++) decal(G, (rnd() - 0.5) * 6, -4 - i * 6, 2.5, 6, (rnd() - 0.5) * 0.4, tireMarks);
  decal(G, 11.5, -18, 4, 11, 0, (c, w, h) => { c.fillStyle = 'rgba(242,194,27,.85)'; for (let y = 0; y < h; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(18, y); c.lineTo(w, y + 140); c.lineTo(w, y + 158); c.closePath(); c.fill(); } c.clearRect(18, 18, w - 36, h - 36); });
  decal(G, 2.8, -1.4, 3.2, 0.25, -0.4, (c, w, h) => { c.fillStyle = 'rgba(242,194,27,.9)'; c.fillRect(0, 0, w, h); });
  // banner from the trusses + a leaning pallet stack + stretch-wrap roll + tape on a crate
  const ban = poster(G, 0, 7.4, -16, 6, 1.1, 0, (c, w, h) => { c.fillStyle = '#1f5a3f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f2ea'; c.font = 'bold 30px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('ZOLLAMT FLUGHAFEN KÖLN/BONN', w / 2, h / 2 + 10); }); ban.material.side = THREE.DoubleSide;
  for (const s of [-1, 1]) add(cyl(0.008, 0.008, 2.0, 4), col('#2b2f33'), s * 2.9, 9.0, -16, G, false);
  for (let i = 0; i < 6; i++) add(box(1.2, 0.14, 0.8), M.pallet, -13.3, 0.07 + i * 0.15, 0.6, G);
  for (let i = 0; i < 4; i++) { const p = add(box(1.2, 0.14, 0.8), M.pallet, -13.4, 0.6, -0.6 - i * 0.18, G); p.rotation.x = -1.2; }
  const roll = R(cyl(0.12, 0.12, 0.5, 18), M.wrap, -12.6, 0.12, 1.4, G, 0, 0, Math.PI / 2); roll.material = col('#dfe9f0');
  clouds(G);
  // a parked baggage cart near the hangar door outside, apron edge lights
  for (let z = 4; z > -44; z -= 4) noInk(add(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 8), gl('#3a6aff'), 16.5, 0.12, z, G, false));
}
function finishWorkshop(G) {
  decal(G, -1.2, -3.4, 2.4, 1.2, 0, (c, w, h) => { stain(c, w, h, '60,40,20', 0.25); c.fillStyle = 'rgba(210,170,110,.5)'; for (let i = 0; i < 300; i++) c.fillRect(rnd() * w, rnd() * h, 3, 2); });
  decal(G, 0.6, -1.3, 2.6, 1.8, 0, (c, w, h) => { c.fillStyle = '#7a1e2a'; c.fillRect(8, 8, w - 16, h - 16); c.strokeStyle = '#d4a23a'; c.lineWidth = 6; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = 'rgba(212,162,58,.4)'; for (let x = 40; x < w - 30; x += 30) for (let y = 40; y < h - 30; y += 30) c.fillRect(x, y, 6, 6); });
  // extension cord snaking across the floor from the rigs
  const curve = new THREE.CatmullRomCurve3([[3.0, 0.02, -4.0], [2.4, 0.02, -3.2], [1.6, 0.02, -2.9], [1.2, 0.02, -2.2], [1.25, 0.78, -1.85]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve, 40, 0.012, 6), col('#e8641f'), 0, 0, 0, G, false);
}
function finishKitchen(G) {
  // coop: plank walls inside, nest box with straw + eggs, feeder, waterer, little sign
  const coop = grp(G, 2.7, 0, -2.6); const pl = toon({ map: ctex(256, 256, (c, w, h) => { for (let y = 0; y < h; y += 32) { c.fillStyle = (y / 32) % 2 ? '#a57a4c' : '#b48a58'; c.fillRect(0, y, w, 30); c.fillStyle = 'rgba(60,40,20,.5)'; c.fillRect(0, y + 30, w, 2); c.fillStyle = 'rgba(60,40,20,.25)'; for (let i = 0; i < 6; i++) c.fillRect(rnd() * w, y + 6 + rnd() * 18, 30 + rnd() * 50, 2); } }) });
  R(new THREE.PlaneGeometry(1.4, 1.2), pl, 0, 0.6, -0.565, coop); R(new THREE.PlaneGeometry(1.2, 1.2), pl, 0.665, 0.6, 0, coop, 0, -Math.PI / 2);
  const straw = toon({ map: ctex(256, 256, (c, w, h) => { c.fillStyle = '#d9b65a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.strokeStyle = ['#b8913a', '#ecd078', '#a37f2e'][i % 3]; c.lineWidth = 2; const x = rnd() * w, y = rnd() * h, a = rnd() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); c.stroke(); } }) });
  coop.traverse((o) => { if (o.isMesh && o.material === M.straw) o.material = straw; }); G.traverse((o) => { if (o.isMesh && o.material === M.straw) o.material = straw; });
  const nest = grp(coop, 0.35, 0.55, -0.4); add(rbox(0.5, 0.3, 0.35, 0.02), M.woodMid, 0, 0.15, 0, nest); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.04, 0.5, 0.04), M.woodDark, sx * 0.21, -0.25, sz * 0.13, nest); add(rbox(0.12, 0.04, 0.5, 0.01), M.woodMid, -0.3, -0.25, 0.1, nest).rotation.z = 0.7; add(box(0.46, 0.06, 0.31), straw, 0, 0.29, 0, nest); for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.035, 10, 8), col('#f4ead2'), -0.1 + i * 0.1, 0.33, 0.02, nest, false).scale.y = 1.3;
  const fd = grp(coop, -0.5, 0.15, 0.35); add(cyl(0.12, 0.14, 0.05, 18), col('#c42b22'), 0, 0.03, 0, fd); add(cyl(0.06, 0.06, 0.25, 14), col('#c42b22'), 0, 0.17, 0, fd); add(cyl(0.11, 0.11, 0.02, 18), col('#d9b65a'), 0, 0.06, 0, fd);
  const wt = grp(coop, 0.45, 0.15, 0.4); add(cyl(0.11, 0.11, 0.03, 18), col('#2f5d7a'), 0, 0.015, 0, wt); add(cyl(0.07, 0.08, 0.22, 14), M.glass, 0, 0.14, 0, wt); add(new THREE.SphereGeometry(0.07, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), col('#2f5d7a'), 0, 0.25, 0, wt);
  poster(coop, 0.68, 1.0, 0.3, 0.3, 0.16, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1e2a'; c.font = 'bold 70px Georgia'; c.textAlign = 'center'; c.fillText('HÜHNER', w / 2, h / 2 + 24); });
  for (let i = 0; i < 6; i++) { const f = add(box(0.04, 0.004, 0.01), col('#f4f0e2'), 2.2 + rnd() * 1.0, 0.16, -3.0 + rnd() * 0.9, G, false); f.rotation.y = rnd() * 3; }
  decal(G, 0, -1.2, 2.6, 1.8, 0, (c, w, h) => { c.fillStyle = '#3f6b8a'; c.fillRect(6, 6, w - 12, h - 12); c.fillStyle = '#e9e2cc'; for (let x = 20; x < w - 20; x += 24) c.fillRect(x, 14, 10, h - 28); c.strokeStyle = '#c42b22'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); });
  // tape gun, scissors, a stack of printed labels on the table
  const tg = grp(G, -0.3, 0.79, -0.95, 0.4); add(rbox(0.16, 0.12, 0.05, 0.02), col('#c42b22'), 0, 0.08, 0, tg); add(cyl(0.05, 0.05, 0.05, 16), col('#c99a5e'), 0.03, 0.1, 0, tg).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const lb = add(box(0.14, 0.004, 0.08), toon({ map: sign(1.4, 0.8, '#ffffff', '#c0281f', [{ t: 'HEATBALL', size: 110 }], false) }), 0.62, 0.795 + i * 0.004, -0.95, G, false); lb.rotation.y = (rnd() - 0.5) * 0.4; }
}
function finishCourt(G) {
  decal(G, 0, -1.5, 1.6, 7, 0, (c, w, h) => { c.fillStyle = '#6e1a20'; c.fillRect(0, 0, w, h); c.fillStyle = '#d4a23a'; c.fillRect(10, 0, 10, h); c.fillRect(w - 20, 0, 10, h); });
  for (const s of [-1, 1]) { const rail = grp(G, s * 4.0, 0, 0.6); add(rbox(2.6, 0.08, 0.1, 0.03), M.woodMid, 0, 0.9, 0, rail); for (let i = 0; i < 8; i++) add(cyl(0.03, 0.03, 0.85, 10), M.woodMid, -1.2 + i * 0.34, 0.45, 0, rail); }
  const pv = poster(G, -5.97, 2.4, -2.4, 0.9, 1.2, Math.PI / 2, (c, w, h) => { c.fillStyle = '#2a1c14'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2ead6'; c.font = 'bold 120px Georgia'; c.textAlign = 'center'; c.fillText('§', w / 2, h * 0.5); c.font = 'bold 22px Georgia'; c.fillText('IM NAMEN', w / 2, h * 0.75); c.fillText('DES VOLKES', w / 2, h * 0.85); });
  (G.userData.usHide || (G.userData.usHide = [])).push(pv); // German wording off in the U.S. court
}
function finishStore(G) {
  const tile = toon({ map: ctex(256, 256, (c, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.fillStyle = (x + y) / 64 % 2 ? '#d9dcd6' : '#e8eae4'; c.fillRect(x, y, 64, 64); c.strokeStyle = '#b9bcb6'; c.lineWidth = 2; c.strokeRect(x, y, 64, 64); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(90,90,80,.15)'; c.fillRect(rnd() * w, rnd() * h, 6, 2); } }, [6, 6]) });
  G.traverse((o) => { if (o.isMesh && o.material === M.floor) o.material = tile; });
  const grid = toon({ map: ctex(128, 128, (c, w, h) => { c.fillStyle = '#eef1f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4c9cc'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }, [12, 12]) });
  retex(G, 'e9eef0', grid);
  const wall = toon({ map: ctex(256, 256, (c, w, h) => { c.fillStyle = '#d9dde0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0571f'; c.fillRect(0, h * 0.78, w, h * 0.06); c.fillStyle = '#b9bec2'; c.fillRect(0, h * 0.96, w, h * 0.04); }, [4, 1]) });
  retex(G, 'd9dde0', wall);
  for (const [x, z, t, c2] of [[-5.97, -2.0, 'WINTER-AKTION', '#2f5d7a'], [5.97, -2.4, 'PROFI-QUALITÄT', '#e0571f']]) poster(G, x, 2.95, z, 1.6, 0.6, x < 0 ? Math.PI / 2 : -Math.PI / 2, (c, w, h) => { c.fillStyle = c2; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 34px Arial Black, Arial'; c.textAlign = 'center'; c.fillText(t, w / 2, h / 2 + 12); });
  decal(G, 0, -1.6, 1.8, 0.9, 0, paintTxt('KASSE →', 'rgba(224,87,31,.6)', 60));
}
function finishFire(G) {
  const wall = toon({ map: ctex(256, 256, (c, w, h) => { c.fillStyle = '#e6dcc6'; c.fillRect(0, 0, w, h); c.fillStyle = '#8c3a2c'; for (let y = h * 0.62; y < h; y += 14) for (let x = ((y / 14) % 2) * 16; x < w; x += 32) { c.fillRect(x + 1, y + 1, 30, 12); } c.fillStyle = '#b8231c'; c.fillRect(0, h * 0.58, w, h * 0.04); }, [3, 1]) });
  retex(G, 'c9b9a0', wall);
  decal(G, -1.6, -3.5, 3.4, 9, 0, (c, w, h) => { c.strokeStyle = 'rgba(242,194,27,.85)'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); });
  decal(G, -1.6, 1.6, 2.8, 0.9, 0, paintTxt('KEEP CLEAR', 'rgba(242,194,27,.85)', 52));
  decal(G, 1.6, -1.0, 1.6, 1.6, 0, (c, w, h) => stain(c, w, h, '10,10,10', 0.3));
  const coatHooks = grp(G, -1.6, 0, 1.9);
  for (let i = 0; i < 3; i++) { const b = grp(G, 2.8 + i * 0.35, 0, 0.4); for (const s of [-1, 1]) add(rbox(0.13, 0.32, 0.24, 0.06), col('#1d1f22'), s * 0.08, 0.16, 0, b); add(cyl(0.09, 0.08, 0.3, 14), col('#c9a64a'), 0, 0.33, 0, b); }
}

export function finishAll(SETS) { finishWarehouse(SETS.warehouse); finishWorkshop(SETS.workshop); finishKitchen(SETS.kitchen); finishCourt(SETS.court); finishStore(SETS.store); finishFire(SETS.firestation); }

// ---------- sun shafts through windows ----------
const shaftTex = ctex(16, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
function shaft(G, a, b, dir, op = 0.08, col = '#ffe2a8') {
  const V = (p) => new THREE.Vector3(...p), A = V(a), B = V(b), d = V(dir).normalize(), k = (p) => p.clone().addScaledVector(d, p.y / -d.y);
  const pos = [A, B, k(B), k(A)], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap((p) => p.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: shaftTex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.userData.ndSkip = true; m.renderOrder = 2; G.add(m);
  anim(G, (f) => { m.material.opacity = op * (0.85 + 0.15 * Math.sin(f * 0.02 + a[2])); }); return m;
}
export function sunShafts(SETS) {
  // workshop: window on the left wall (x -4.48, z -2.3..-0.1, y 1.2..2.6), sun from -x
  for (const y of [2.6, 1.9]) shaft(SETS.workshop, [-4.45, y, -2.2], [-4.45, y, -0.2], [1, -0.62, 0.2], 0.07);
  // geneva: three tall windows in the back wall, sun from behind
  for (let i = 0; i < 3; i++) { const x = -2.5 + i * 2.5; for (const y of [3.4, 2.4]) shaft(SETS.geneva, [x - 0.75, y, -5.9], [x + 0.75, y, -5.9], [0.15, -0.55, 1], 0.06, '#ffd9a0'); }
  // kitchen: window in the back wall
  for (const y of [2.3, 1.7]) shaft(SETS.kitchen, [-0.05, y, -3.9], [1.65, y, -3.9], [0.1, -0.6, 1], 0.06);
  // court: side light from the two windows
  for (let i = 0; i < 2; i++) { const x = -3.5 + i * 7; (SETS.court.userData.usHide || (SETS.court.userData.usHide = [])).push(shaft(SETS.court, [x - 0.65, 4.2, -6.9], [x + 0.65, 4.2, -6.9], [0.2, -0.7, 1], 0.05)); }
}

// z-fighting: two flat-topped pieces whose tops sit at the same height and overlap (e.g. the felt on the Geneva table)
// flicker between their colours frame to frame. Lift the later one a few millimetres.
function deFight(G) {
  G.updateMatrixWorld(true); const bs = [];
  G.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.parent?.userData?.dynamic) return; if (Math.abs(o.rotation.x) > 0.01 || Math.abs(o.rotation.z) > 0.01) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), sz = b.getSize(new THREE.Vector3()); if (sz.x * sz.z > 0.01 && b.max.y > 0.05) bs.push({ o, b }); });
  let n = 0;
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const A = bs[i].b, B = bs[j].b; if (Math.abs(A.max.y - B.max.y) > 0.0015) continue;
    const ox = Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x), oz = Math.min(A.max.z, B.max.z) - Math.max(A.min.z, B.min.z); if (ox < 0.02 || oz < 0.02) continue;
    const top = (A.max.x - A.min.x) * (A.max.z - A.min.z) < (B.max.x - B.min.x) * (B.max.z - B.min.z) ? bs[i] : bs[j]; // lift the smaller piece (the cloth / label / box on top)
    top.o.position.y += 0.004; top.o.updateMatrixWorld(true); top.b.translate(new THREE.Vector3(0, 0.004, 0)); n++;
  }
  return n;
}
