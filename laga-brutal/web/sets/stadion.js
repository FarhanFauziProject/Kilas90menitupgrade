// Estadio Nacional, Santiago 1962 (and a Mexico 1970 variant): oval concrete bowl, two tiers, cinder track,
// floodlight towers, rusty manual scoreboard, Chilean flags, instanced bean crowd, Andes, city, entrance plaza.
// Pitch centre = origin, long axis along z (north = -z), east = +x (Andes side).
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, textPlane, redraw, Merger, BOX, beamMatrix, boxMatrix, rng, fbm, ridged, smooth, sun, flagTex, flagGeo } from './util.js';

export const ST = { Lh: 42.2 };
// stadium-shape curve: u in [0,4): 0..1 east straight (z +Lh -> -Lh), 1..2 north arc, 2..3 west straight, 3..4 south arc. n = outward normal.
export function ovalPt(R, u, Lh = ST.Lh) {
  u = ((u % 4) + 4) % 4;
  if (u < 1) return { x: R, z: Lh - 2 * Lh * u, nx: 1, nz: 0 };
  if (u < 2) { const th = (u - 1) * Math.PI; return { x: R * Math.cos(th), z: -Lh - R * Math.sin(th), nx: Math.cos(th), nz: -Math.sin(th) }; }
  if (u < 3) return { x: -R, z: -Lh + 2 * Lh * (u - 2), nx: -1, nz: 0 };
  const th = (u - 3) * Math.PI; return { x: -R * Math.cos(th), z: Lh + R * Math.sin(th), nx: -Math.cos(th), nz: Math.sin(th) };
}
const segLens = (R, Lh) => [2 * Lh, Math.PI * R, 2 * Lh, Math.PI * R];
export const ovalLen = (R, Lh = ST.Lh) => 4 * Lh + 2 * Math.PI * R;
export function sToU(R, s, Lh = ST.Lh) { const L = ovalLen(R, Lh); s = ((s % L) + L) % L; let u = 0; for (const sg of segLens(R, Lh)) { if (s < sg) return u + s / sg; s -= sg; u += 1; } return 0; }
export function uToS(R, u, Lh = ST.Lh) { u = ((u % 4) + 4) % 4; const sl = segLens(R, Lh), k = Math.floor(u); let s = 0; for (let i = 0; i < k; i++) s += sl[i]; return s + (u - k) * sl[k]; }

// cross-section of the stands, outward from the barrier wall: [dr, y, part of the segment to the next point]
function profile(o) {
  const P = [], rows = []; let dr = 0, y = 0;
  const pt = (part) => P.push([dr, y, part]);
  pt('wall'); y = o.wallH; pt('walltop'); dr += 0.45; pt('riserL');
  for (let i = 0; i < o.lowRows; i++) { y += o.lowRise; pt('treadL'); rows.push({ tier: 0, ri: i, dr: dr + o.tread * 0.5, y }); dr += o.tread; pt(i === o.lowRows - 1 ? 'conc' : 'riserL'); }
  dr += 2.6; pt('fascia'); y += o.fasciaH; pt('fasciatop'); dr += 0.45; pt('riserU');
  for (let i = 0; i < o.upRows; i++) { y += o.upRise; pt('treadU'); rows.push({ tier: 1, ri: i, dr: dr + o.tread * 0.5, y }); dr += o.tread; pt(i === o.upRows - 1 ? 'rim' : 'riserU'); }
  const rimY = y; dr += 2.2; pt('parapet'); y += 1.25; pt('paratop'); dr += 0.45; pt('outer'); y = 0; pt('end');
  return { P, rows, rimDr: dr - 0.45 - 1.1, rimY, outDr: dr, top: rimY + 1.25 };
}
const PART_COL = { wall: '#d6cebf', walltop: '#c9c1b2', riserL: '#cdc5b6', treadL: '#b4ab9c', conc: '#b9b1a3', fascia: '#e4ddcf', fasciatop: '#cfc7b8', riserU: '#cdc5b6', treadU: '#b4ab9c', rim: '#b9b1a3', parapet: '#dcd4c6', paratop: '#c8c0b1', outer: '#d1c8b9', end: '#d1c8b9' };

// sweep a flat profile around the oval (non-indexed, flat normals, vertex colours per segment)
function sweep(Rw, Lh, P, colOf, segN = [18, 72, 18, 72]) {
  const us = []; for (let q = 0; q < 4; q++) for (let i = 0; i < segN[q]; i++) us.push(q + i / segN[q]); us.push(4);
  const pos = [], col = [], c = new THREE.Color();
  const vt = (m, k) => { const p = ovalPt(Rw + P[k][0], us[m], Lh); return [p.x, P[k][1], p.z]; };
  for (let m = 0; m < us.length - 1; m++) for (let k = 0; k < P.length - 1; k++) {
    if (P[k][0] === P[k + 1][0] && P[k][1] === P[k + 1][1]) continue;
    const A = vt(m, k), B = vt(m + 1, k), C = vt(m, k + 1), D = vt(m + 1, k + 1); c.set(colOf(P[k][2], m, k));
    pos.push(...A, ...C, ...B, ...C, ...D, ...B); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// flat ring between two radii (track, apron)
function ringGeo(R0, R1, Lh, y = 0, segN = [12, 64, 12, 64]) { return sweep(R0, Lh, [[0, y, 'a'], [R1 - R0, y, 'a']], () => '#ffffff', segN); }
function ovalShape(R, Lh) { const s = new THREE.Shape(); s.moveTo(R, Lh); s.lineTo(R, -Lh); s.absarc(0, -Lh, R, 0, Math.PI, true); s.lineTo(-R, Lh); s.absarc(0, Lh, R, Math.PI, 0, true); return s; }

// ---------- crowd geometry (instanced) ----------
function fanBodyGeo() { const pts = [[0.0, 0.05], [0.15, 0.06], [0.17, 0.32], [0.22, 0.66], [0.235, 0.86], [0.21, 1.06], [0.14, 1.19], [0, 1.22]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 7); }
function fanHeadGeo() { const g = new THREE.IcosahedronGeometry(0.27, 1); g.translate(0, 1.46, 0); return g; }
function hatGeo(kind) { const m = new Merger();
  if (kind === 'fedora') { m.add(new THREE.CylinderGeometry(0.37, 0.37, 0.025, 12), boxMatrix(0, 1.64, 0, 1, 1, 1, 0, -0.08)); m.add(new THREE.CylinderGeometry(0.21, 0.25, 0.18, 10), boxMatrix(0, 1.73, -0.01, 1, 1, 1, 0, -0.08)); }
  if (kind === 'cap') { const s = new THREE.SphereGeometry(0.285, 10, 6, 0, Math.PI * 2, 0, 1.2); m.add(s, boxMatrix(0, 1.52, -0.02, 1, 0.72, 1.05, 0, -0.25)); m.add(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 8, 1, false, -Math.PI / 2 - 0.9, 1.8), boxMatrix(0, 1.6, 0.17, 1, 1, 1, 0, 0.25)); }
  if (kind === 'beret') { m.add(new THREE.SphereGeometry(0.29, 10, 5), boxMatrix(0.03, 1.67, -0.03, 1.05, 0.35, 1.05, 0, -0.2, 0.15)); }
  if (kind === 'sombrero') { m.add(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 16), boxMatrix(0, 1.68, 0, 1, 1, 1)); m.add(new THREE.ConeGeometry(0.22, 0.42, 10), boxMatrix(0, 1.9, 0, 1, 1, 1)); }
  return m.build(); }
function flagPoleGeo() { const m = new Merger(); m.add(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 5), boxMatrix(0.26, 1.85, 0.12, 1, 1, 1, 0, 0, -0.12)); return m.build(); }

// ---------- the Andes / far hills ----------
function terrain(X0, X1, Z0, Z1, nx, nz, H, colOf) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = X0 + (p.getX(i) + 0.5) * (X1 - X0), z = Z0 + (p.getZ(i) + 0.5) * (Z1 - Z0), h = H(x, z); p.setXYZ(i, x, h, z); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { c.set(colOf(p.getX(i), p.getY(i), p.getZ(i), n.getY(i))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
export function andesH(x, z) {
  // foothills from 6 km, the front range crest at ~9.5-11 km (peaks 3.5-4.6 km), a higher range behind, then down
  const X0 = 6000, t = (x - X0) / 14000;
  if (t <= 0) return 0;
  const foot = smooth(0, 0.12, t) * (300 + 280 * fbm(x / 1300, z / 1300, 3));
  const range = smooth(0.1, 0.3, t) * (1 - 0.55 * smooth(0.55, 1, t));
  const r1 = ridged(x / 2600 + 3.1, z / 2600, 5), r2 = ridged(x / 900 - 7.3, z / 900 + 1.7, 3);
  return foot + range * (1500 + 2900 * r1 + 520 * r2);
}
function andesCol(x, h, z, ny) {
  const snow = 2900 + 380 * fbm(x / 700, z / 700, 3);
  if (h > snow && ny > 0.35) return h > snow + 450 || ny > 0.6 ? '#f7f6f3' : '#e3e2ec';
  if (h > 2200) return ny > 0.72 ? '#7e7598' : '#6a6286';
  if (h > 900) return ny > 0.8 ? '#8f8296' : '#7d7088';
  return h > 450 ? '#7c8070' : '#7d8a62';
}

// ---------- floodlight tower ----------
function towerGeo(h) {
  const m = new Merger(), b0 = 3.2, b1 = 1.1, lv = 9, cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const P = (k, t) => { const w = b0 + (b1 - b0) * t; return V(cs[k][0] * w, h * t, cs[k][1] * w); };
  for (let k = 0; k < 4; k++) m.add(BOX, beamMatrix(P(k, 0), P(k, 1), 0.38));
  for (let i = 0; i < lv; i++) { const t0 = i / lv, t1 = (i + 1) / lv;
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; m.add(BOX, beamMatrix(P(k, t0), P(k2, t1), 0.16)); m.add(BOX, beamMatrix(P(k2, t0), P(k, t1), 0.16)); m.add(BOX, beamMatrix(P(k, t1), P(k2, t1), 0.2)); } }
  m.add(BOX, boxMatrix(0, h + 0.3, 0, 5.2, 0.4, 3.4));                    // platform
  m.add(BOX, beamMatrix(V(0, h, 0), V(0, h + 3.2, 0.6), 0.5));             // mast to the panel
  return m.build();
}
function lampPanel(set, x, z, h, yaw, lampMat) {
  const grp = new THREE.Group(); grp.position.set(x, h + 5.6, z); grp.rotation.set(0, yaw, 0); set.add(grp);
  const frame = mesh(new THREE.BoxGeometry(10.5, 7.6, 0.7), mat('#bdb7ab')); grp.add(frame); grp.rotation.x = 0; frame.rotation.x = -0.32;
  const lm = new Merger(); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) lm.add(new THREE.CylinderGeometry(0.78, 0.78, 0.3, 14), boxMatrix(-4 + i * 2, -2.85 + j * 1.9, 0.45, 1, 1, 1, 0, Math.PI / 2));
  const lamps = mesh(lm.build(), lampMat, 0, 0, 0, { cast: false }); lamps.rotation.x = -0.32; grp.add(lamps); return grp;
}

// ---------- scoreboard ----------
function boardDraw(score, rust = true) {
  return (g, w, h) => {
    g.fillStyle = '#2b2622'; g.fillRect(0, 0, w, h);
    if (rust) { const r = rng(7); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${150 + r() * 60},${70 + r() * 40},${30 + r() * 20},${0.05 + r() * 0.18})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 40, 4 + r() * 26, r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(160,80,30,${0.1 + r() * 0.25})`; const x = r() * w, y0 = r() * h; g.fillRect(x, y0, 2 + r() * 4, 20 + r() * 90); } }
    g.strokeStyle = '#7d7266'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.beginPath(); g.moveTo(14, h / 2); g.lineTo(w - 14, h / 2); g.lineWidth = 8; g.stroke();
    g.fillStyle = '#efe9dc'; g.font = '900 170px Anton'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('CHILE', 60, h * 0.27); g.fillText('ITALIA', 60, h * 0.75);
    for (const [k, v] of [[0, score[0]], [1, score[1]]]) { const x = w - 250, y = k ? h * 0.53 : h * 0.05, ph = h * 0.42; g.fillStyle = '#ece6d8'; g.fillRect(x, y, 190, ph); g.strokeStyle = '#3a332c'; g.lineWidth = 6; g.strokeRect(x, y, 190, ph);
      g.fillStyle = '#1d1a17'; g.font = '900 190px Anton'; g.textAlign = 'center'; g.fillText(String(v), x + 95, y + ph / 2 + 8); g.textAlign = 'left'; }
  };
}
function clockDraw(min) {
  return (g, w, h) => { g.clearRect(0, 0, w, h); const r = w / 2 - 8; g.fillStyle = '#efe8d8'; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.fill(); g.strokeStyle = '#3b342e'; g.lineWidth = 16; g.stroke();
    g.fillStyle = '#2a2420'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, rr = i % 5 ? r - 22 : r - 34; g.save(); g.translate(w / 2 + Math.sin(a) * rr, h / 2 - Math.cos(a) * rr); g.rotate(a); g.fillRect(-3, -(i % 5 ? 6 : 14), 6, i % 5 ? 12 : 28); g.restore(); }
    const a = (min % 60) / 60 * Math.PI * 2; g.strokeStyle = '#1d1a17'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.sin(a) * r * 0.78, h / 2 - Math.cos(a) * r * 0.78); g.stroke();
    g.fillStyle = '#1d1a17'; g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fill(); g.font = '900 96px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(min), w / 2, h * 0.7); };
}

// ---------- vehicles (1960s, generic) ----------
function busGeo() { const m = new Merger();
  m.add(BOX, boxMatrix(0, 1.55, 0, 2.5, 2.3, 10), '#c23a2c'); m.add(BOX, boxMatrix(0, 2.45, 0, 2.52, 0.75, 9.9), '#efe7d6'); m.add(BOX, boxMatrix(0, 2.92, 0, 2.4, 0.25, 9.7), '#c23a2c');
  m.add(BOX, boxMatrix(0, 2.35, 0, 2.56, 0.55, 8.6), '#2b3440'); m.add(BOX, boxMatrix(0, 2.25, 4.96, 2.2, 0.75, 0.1), '#2b3440');
  for (const [x, z] of [[1.05, 3.4], [-1.05, 3.4], [1.05, -3.3], [-1.05, -3.3]]) m.add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), boxMatrix(x, 0.5, z, 1, 1, 1, 0, 0, Math.PI / 2), '#1d1d1f');
  return m.build(); }
export function carGeo(body = '#5b84b1', roof = '#e9e4d8') { const m = new Merger();
  m.add(BOX, boxMatrix(0, 0.62, 0, 1.7, 0.62, 4.3), body); m.add(BOX, boxMatrix(0, 1.12, -0.2, 1.48, 0.5, 2.2), roof); m.add(BOX, boxMatrix(0, 1.12, -0.2, 1.5, 0.36, 2.05), '#2f3946');
  m.add(BOX, boxMatrix(0, 0.5, 2.18, 1.6, 0.22, 0.12), '#cfd2d4'); m.add(BOX, boxMatrix(0, 0.5, -2.18, 1.6, 0.22, 0.12), '#cfd2d4');
  for (const [x, z] of [[0.82, 1.35], [-0.82, 1.35], [0.82, -1.35], [-0.82, -1.35]]) m.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12), boxMatrix(x, 0.33, z, 1, 1, 1, 0, 0, Math.PI / 2), '#1d1d1f');
  return m.build(); }

// ================= the set =================
export function stadion(opt = {}) {
  const MEX = opt.variant === 'mex';
  const set = new THREE.Group(); set.name = MEX ? 'meksiko' : 'stadion';
  const Lh = ST.Lh, Rw = MEX ? 41 : 50;
  const o = MEX ? { wallH: 1.3, lowRise: 0.46, upRise: 0.56, tread: 0.8, lowRows: 16, upRows: 28, fasciaH: 2.8 } : { wallH: 1.6, lowRise: 0.42, upRise: 0.5, tread: 0.8, lowRows: 12, upRows: 22, fasciaH: 2.4 };
  const prof = profile(o); set.userData.prof = prof; set.userData.Rw = Rw;
  const R = rng(MEX ? 77 : 11);
  const VC = (c) => new THREE.MeshStandardMaterial({ color: c || '#ffffff', vertexColors: true, roughness: 0.9 });

  // ----- ground: pitch, infield, track, apron, big ground, far ground -----
  const pitchTex = canvasTex(512, 1024, (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#5f9a3c' : '#6ba744'; g.fillRect(0, i * h / 14, w, h / 14 + 1); }
    const r = rng(3); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,70,20' : '150,170,80'},${0.05 + r() * 0.07})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 5); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,120,70,${0.06 + r() * 0.12})`; g.beginPath(); g.ellipse(w * 0.5 + (r() - 0.5) * w * 0.7, h * (r() < 0.5 ? 0.08 : 0.92) + (r() - 0.5) * h * 0.1, 10 + r() * 30, 8 + r() * 20, r() * 3, 0, 7); g.fill(); } });
  const pitch = mesh(new THREE.PlaneGeometry(68, 105), mat('#ffffff', { map: pitchTex, roughness: 0.95 }), 0, 0.004, 0, { cast: false }); pitch.rotation.x = -Math.PI / 2; set.add(pitch);
  const infield = mesh(new THREE.ShapeGeometry(ovalShape(MEX ? Rw : 36.8, Lh), 48), mat('#5c9238', { roughness: 0.95 }), 0, 0, 0, { cast: false }); infield.rotation.x = -Math.PI / 2; set.add(infield);
  if (!MEX) {
    const track = mesh(ringGeo(36.8, 48.4, Lh, 0.002), mat('#b4553a', { roughness: 0.97 }), 0, 0, 0, { cast: false }); set.add(track);
    const lanes = new Merger(); for (let i = 0; i <= 8; i++) lanes.add(ringGeo(37.0 + i * 1.22 - 0.025, 37.0 + i * 1.22 + 0.025, Lh, 0.006, [8, 64, 8, 64]), new THREE.Matrix4());
    set.add(mesh(lanes.build(), mat('#efe9dc'), 0, 0, 0, { cast: false }));
    set.add(mesh(ringGeo(48.4, Rw, Lh, 0.003), mat('#bdb4a5'), 0, 0, 0, { cast: false }));
  }
  // pitch lines (white, slightly raised)
  { const m = new Merger(), lw = 0.12, Y = 0.012;
    const flat = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0); m.add(BOX, boxMatrix((x0 + x1) / 2, Y, (z0 + z1) / 2, lw, 0.006, L + lw, yaw)); };
    const arc = (cx, cz, r, a0, a1, n = 48) => { for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; flat(cx + Math.sin(t0) * r, cz + Math.cos(t0) * r, cx + Math.sin(t1) * r, cz + Math.cos(t1) * r); } };
    flat(-34, -52.5, -34, 52.5); flat(34, -52.5, 34, 52.5); flat(-34, -52.5, 34, -52.5); flat(-34, 52.5, 34, 52.5); flat(-34, 0, 34, 0); arc(0, 0, 9.15, 0, Math.PI * 2, 72);
    for (const s of [-1, 1]) { const zg = s * 52.5, zb = s * (52.5 - 16.5), za = s * (52.5 - 5.5);
      flat(-20.16, zg, -20.16, zb); flat(20.16, zg, 20.16, zb); flat(-20.16, zb, 20.16, zb); flat(-9.16, zg, -9.16, za); flat(9.16, zg, 9.16, za); flat(-9.16, za, 9.16, za);
      const ps = s * (52.5 - 11), ang = Math.acos(5.5 / 9.15); arc(0, ps, 9.15, s > 0 ? Math.PI + ang : -ang, s > 0 ? Math.PI - ang + 0 : ang, 20);
      m.add(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 12), boxMatrix(0, Y, ps, 1, 1, 1));
      for (const x of [-34, 34]) arc(x, zg, 1, x < 0 ? (s < 0 ? 0 : Math.PI / 2) : (s < 0 ? -Math.PI / 2 : Math.PI), x < 0 ? (s < 0 ? Math.PI / 2 : Math.PI) : (s < 0 ? 0 : Math.PI * 1.5), 8); }
    m.add(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 12), boxMatrix(0, Y, 0, 1, 1, 1));
    set.add(mesh(m.build(), mat('#f4f1ea', { roughness: 0.9 }), 0, 0, 0, { cast: false })); }
  // goals + nets
  { const m = new Merger(); for (const s of [-1, 1]) { const z = s * 52.5; for (const x of [-3.66, 3.66]) m.add(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10), boxMatrix(x, 1.22, z, 1, 1, 1));
      m.add(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 10), boxMatrix(0, 2.44, z, 1, 1, 1, 0, 0, Math.PI / 2));
      for (const x of [-3.66, 3.66]) { m.add(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), beamMatrix(V(x, 2.44, z), V(x, 0, z + s * 2.0), 0.05)); m.add(BOX, beamMatrix(V(x, 0.02, z), V(x, 0.02, z + s * 2.0), 0.05)); }
      m.add(BOX, beamMatrix(V(-3.66, 0.02, z + s * 2), V(3.66, 0.02, z + s * 2), 0.05)); }
    set.add(mesh(m.build(), mat('#f7f5f0', { roughness: 0.5 })));
    const netTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(245,245,240,.85)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * w / 16, 0); g.lineTo(i * w / 16, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 16); g.lineTo(w, i * h / 16); g.stroke(); } }, { repeat: [4, 2] });
    const netM = new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
    for (const s of [-1, 1]) { const z = s * 52.5; const back = mesh(new THREE.PlaneGeometry(7.32, 3.3), netM, 0, 1.22, z + s * 1.05, { cast: false }); back.rotation.x = s * 0.6; set.add(back);
      for (const x of [-3.66, 3.66]) { const sd = mesh(new THREE.PlaneGeometry(2.0, 2.44), netM, x, 1.0, z + s * 1.0, { cast: false }); sd.rotation.y = Math.PI / 2; set.add(sd); } } }

  // ----- stands -----
  const stand = mesh(sweep(Rw, Lh, prof.P, (part) => PART_COL[part] || '#cccccc'), VC(), 0, 0, 0); stand.name = 'stand'; set.add(stand);
  // railing on top of the barrier wall
  { const m = new Merger(), Rr = Rw + 0.2, L = ovalLen(Rr, Lh), n = Math.round(L / 1.6);
    for (let i = 0; i < n; i++) { const p = ovalPt(Rr, sToU(Rr, i * L / n, Lh), Lh); m.add(BOX, boxMatrix(p.x, o.wallH + 0.5, p.z, 0.06, 1.0, 0.06)); }
    for (const y of [o.wallH + 0.98, o.wallH + 0.55]) { const segs = 220; for (let i = 0; i < segs; i++) { const a = ovalPt(Rr, i / segs * 4, Lh), b = ovalPt(Rr, (i + 1) / segs * 4, Lh), L2 = Math.hypot(b.x - a.x, b.z - a.z); m.add(BOX, boxMatrix((a.x + b.x) / 2, y, (a.z + b.z) / 2, 0.06, 0.06, L2 + 0.05, Math.atan2(b.x - a.x, b.z - a.z))); } }
    set.add(mesh(m.build(), mat('#5d6a74', { roughness: 0.5, metalness: 0.3 }), 0, 0, 0, { cast: false })); }
  // outer wall ribs + band
  { const m = new Merger(), Ro = Rw + prof.outDr, Lo = ovalLen(Ro, Lh), n = Math.round(Lo / 9);
    for (let i = 0; i < n; i++) { const u = sToU(Ro, i * Lo / n, Lh), p = ovalPt(Ro + 0.45, u, Lh), yaw = Math.atan2(p.nx, p.nz); m.add(BOX, boxMatrix(p.x, prof.top / 2, p.z, 1.0, prof.top, 0.9, yaw)); }
    for (const [y, hh] of [[prof.top - 0.6, 1.2], [prof.top * 0.48, 0.8]]) { const segs = 160; for (let i = 0; i < segs; i++) { const a = ovalPt(Ro + 0.35, i / segs * 4, Lh), b = ovalPt(Ro + 0.35, (i + 1) / segs * 4, Lh), L = Math.hypot(b.x - a.x, b.z - a.z);
        m.add(BOX, boxMatrix((a.x + b.x) / 2, y, (a.z + b.z) / 2, 0.7, hh, L + 0.3, Math.atan2(b.x - a.x, b.z - a.z))); } }
    set.add(mesh(m.build(), mat('#d9d0c1'))); }
  // aisles (radial stairs) drawn as lighter strips on the treads (paint), positions shared with the crowd gaps
  const AISLE = 26, AW = 1.3;
  { const m = new Merger(); for (const tier of [0, 1]) { const rows = prof.rows.filter((r) => r.tier === tier), r0 = rows[0], r1 = rows[rows.length - 1], Rm = Rw + (r0.dr + r1.dr) / 2, L = ovalLen(Rm, Lh), n = Math.round(L / AISLE);
      for (let i = 0; i < n; i++) { const u = sToU(Rm, i * L / n + AW / 2, Lh); for (const r of rows) { const p = ovalPt(Rw + r.dr, u, Lh), yaw = Math.atan2(p.nx, p.nz); m.add(BOX, boxMatrix(p.x, r.y + 0.01, p.z, AW, 0.02, 0.8, yaw)); } } }
    set.add(mesh(m.build(), mat('#cfc8bb'), 0, 0, 0, { cast: false })); }

  // ----- crowd (instanced) -----
  const HOLES = MEX ? [] : [{ tier: 0, r0: 0, r1: 6, u0: 0.452, u1: 0.548 }, { tier: 0, r0: 0, r1: 5, u0: 1.205, u1: 1.295 }];
  set.userData.HOLES = HOLES;
  const fans = []; const spacing = 0.64;
  for (const row of prof.rows) { const Rr = Rw + row.dr, L = ovalLen(Rr, Lh), n = Math.floor(L / spacing);
    for (let i = 0; i < n; i++) { const s = (i + 0.5 + (R() - 0.5) * 0.25) * L / n, Rm = Rw + (row.tier ? 25 : 6), sm = s * ovalLen(Rm, Lh) / L;
      if (((sm % AISLE) + AISLE) % AISLE < AW + 0.35) continue; const u = sToU(Rr, s, Lh);
      if (HOLES.some((h) => h.tier === row.tier && row.ri >= h.r0 && row.ri <= h.r1 && u >= h.u0 && u <= h.u1)) continue;
      if (R() < 0.035) continue;                                              // a few empty seats
      const p = ovalPt(Rr, u, Lh); fans.push({ x: p.x + (R() - 0.5) * 0.08, y: row.y, z: p.z + (R() - 0.5) * 0.08, yaw: Math.atan2(-p.nx, -p.nz) + (R() - 0.5) * 0.5, s: 0.9 + R() * 0.14, r: R(), r2: R(), tier: row.tier }); } }
  set.userData.fanCount = fans.length;
  const COATS = MEX ? ['#e8e2d4', '#d94a3a', '#2f7a4a', '#f0c23a', '#3a6fb0', '#ffffff', '#b8543a', '#6d4a8a'] : ['#3a3f4a', '#5a4634', '#7a5a3c', '#2f3c5e', '#c8372d', '#a32b25', '#6b6b70', '#b89c74', '#e8e2d6', '#2a4f9a', '#4a5a3a', '#8a3b2e'];
  const HATC = ['#5a4636', '#3b3530', '#6f665c', '#2a2826', '#7a5a3a', '#4d5260'];
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), cc = new THREE.Color();
  const bodyM = new THREE.InstancedMesh(fanBodyGeo(), mat('#ffffff', { roughness: 0.92 }), fans.length), headM = new THREE.InstancedMesh(fanHeadGeo(), mat('#f1e4d2', { roughness: 0.7 }), fans.length);
  const hatKinds = MEX ? ['sombrero', 'fedora', 'cap'] : ['fedora', 'cap', 'beret'], hatLists = hatKinds.map(() => []), flagList = [];
  fans.forEach((f, i) => { e.set(0, f.yaw, 0); q.setFromEuler(e); sc.setScalar(f.s); pv.set(f.x, f.y, f.z); mtx.compose(pv, q, sc); bodyM.setMatrixAt(i, mtx); headM.setMatrixAt(i, mtx);
    bodyM.setColorAt(i, cc.set(COATS[Math.floor(f.r * COATS.length)])); headM.setColorAt(i, cc.set('#ffffff').multiplyScalar(0.95 + 0.05 * f.r2));
    if (f.r2 < (MEX ? 0.42 : 0.36)) hatLists[Math.floor(f.r2 * 1000) % hatKinds.length].push(mtx.clone()); else if (f.r2 > 0.955) flagList.push(mtx.clone()); });
  for (const im of [bodyM, headM]) { im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.userData.crowd = true; set.add(im); }
  hatKinds.forEach((k, j) => { const L = hatLists[j]; if (!L.length) return; const hm = new THREE.InstancedMesh(hatGeo(k), mat('#ffffff', { roughness: 0.9 }), L.length); L.forEach((m4, i) => { hm.setMatrixAt(i, m4); hm.setColorAt(i, cc.set(HATC[i % HATC.length])); }); hm.castShadow = false; hm.receiveShadow = true; hm.userData.crowd = true; set.add(hm); });
  if (flagList.length) { const ft = flagTex(MEX ? 'mexico' : 'chile'); const fg = flagGeo(0.62, 0.42, 0.06, 6); fg.translate(0.3, 2.35, 0.2);
    const fm = new THREE.InstancedMesh(fg, mat('#ffffff', { map: ft, side: THREE.DoubleSide }), flagList.length), pm = new THREE.InstancedMesh(flagPoleGeo(), mat('#d9d0bf'), flagList.length);
    flagList.forEach((m4, i) => { fm.setMatrixAt(i, m4); pm.setMatrixAt(i, m4); }); for (const im of [fm, pm]) { im.castShadow = false; im.receiveShadow = true; im.userData.crowd = true; set.add(im); } }

  // ----- rim flags -----
  { const Rf = Rw + prof.rimDr + 0.9, L = ovalLen(Rf, Lh), n = Math.round(L / 16), pm = new Merger(), fm = new Merger(), fg = flagGeo(4.2, 2.8, 0.4, 12);
    for (let i = 0; i < n; i++) { const u = sToU(Rf, (i + 0.5) * L / n, Lh), p = ovalPt(Rf, u, Lh); pm.add(new THREE.CylinderGeometry(0.08, 0.1, 9, 6), boxMatrix(p.x, prof.rimY + 4.5, p.z));
      const yaw = Math.atan2(p.nz, -p.nx) + 0.35 * Math.sin(i * 1.7); fm.add(fg, boxMatrix(p.x, prof.rimY + 7.5, p.z, 1, 1, 1, yaw)); }
    set.add(mesh(pm.build(), mat('#d8d2c6'))); const fl = mesh(fm.build(), mat('#ffffff', { map: flagTex(MEX ? 'mexico' : 'chile'), side: THREE.DoubleSide })); set.add(fl); set.userData.rimFlags = fl; }

  // ----- floodlight towers -----
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fbf6e6', emissive: '#fff3d0', emissiveIntensity: 0.0, roughness: 0.3 }); set.userData.lampMat = lampMat;
  { const H = MEX ? 50 : 60, tg = towerGeo(H), Rt = Rw + prof.outDr + 6;
    for (const u of [0.07, 0.93, 2.07, 2.93]) { const p = ovalPt(Rt, u, Lh); set.add(mesh(tg, mat('#c4bdb1', { roughness: 0.7 }), p.x, 0, p.z)); const yaw = Math.atan2(-p.x, -p.z); lampPanel(set, p.x, p.z, H, yaw, lampMat); } }

  // ----- scoreboard (NE, on the rim) -----
  if (!MEX) {
    const u = 1.25, Rs = Rw + prof.rimDr + 0.6, p = ovalPt(Rs, u, Lh), yaw = Math.atan2(-p.nx, -p.nz), grp = new THREE.Group(); grp.position.set(p.x, prof.rimY, p.z); grp.rotation.y = yaw; set.add(grp);
    const fm = new Merger(); for (const x of [-7.5, -2.5, 2.5, 7.5]) { fm.add(BOX, boxMatrix(x, 3.5, 0, 0.45, 7, 0.45)); fm.add(BOX, beamMatrix(V(x, 0, -2.2), V(x, 7, 0), 0.3)); }
    fm.add(BOX, beamMatrix(V(-7.5, 1.5, -0.1), V(7.5, 5.5, -0.1), 0.22)); fm.add(BOX, beamMatrix(V(7.5, 1.5, -0.1), V(-7.5, 5.5, -0.1), 0.22));
    grp.add(mesh(fm.build(), mat('#6e5a4a', { roughness: 0.8 })));
    grp.add(mesh(new THREE.BoxGeometry(19.4, 9.6, 0.8), mat('#3b302a'), 0, 11.8, 0.2));
    const face = textPlane(18.8, 9.0, boardDraw([0, 0]), { pw: 1600, ph: 766 }); face.position.set(0, 11.8, 0.61); grp.add(face); set.userData.board = face;
    grp.add(mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.6, 32), mat('#4a3e34'), 0, 18.6, 0.2).rotateX(Math.PI / 2));
    const clock = textPlane(3.6, 3.6, clockDraw(0), { pw: 512, ph: 512 }); clock.position.set(0, 18.6, 0.51); grp.add(clock); set.userData.clock = clock;
    grp.add(mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), mat('#4a3e34'), 0, 16.6, 0.2));
    set.userData.boardPos = grp.localToWorld(V(0, 11.8, 0));
  }

  // ----- outside: ground, plaza, entrance, city, trees, terrain -----
  const outR = Rw + prof.outDr;
  { const gt = canvasTex(2048, 2048, (g, w, h) => { g.fillStyle = MEX ? '#a59a74' : '#8f8f5c'; g.fillRect(0, 0, w, h); const r = rng(5), S = w / 9000;
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,130,70' : '150,135,95'},${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 30, 6 + r() * 30, 0, 0, 7); g.fill(); }
      g.strokeStyle = '#8a857a'; g.lineWidth = 12 * S * 1.2; for (let k = -40; k <= 40; k++) { const x = w / 2 + k * 110 * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
      g.fillStyle = MEX ? '#9a9070' : '#7f8a55'; g.fillRect(w / 2 - 430 * S, h / 2 - 520 * S, 860 * S, 1040 * S); });
    const ground = mesh(new THREE.PlaneGeometry(9000, 9000), mat('#ffffff', { map: gt, roughness: 1 }), 0, -0.03, 0, { cast: false }); ground.rotation.x = -Math.PI / 2; set.add(ground);
    const far = mesh(new THREE.PlaneGeometry(80000, 80000), mat(MEX ? '#a39a7c' : '#8b9070', { roughness: 1 }), 0, -0.6, 0, { cast: false }); far.rotation.x = -Math.PI / 2; set.add(far); }
  if (!MEX) {
    // entrance block on the west side + sign + banner
    const ex = -(outR + 4.5);
    set.add(mesh(new THREE.BoxGeometry(9, 12, 22), mat('#d7cebf'), ex, 6, 0));
    set.add(mesh(new THREE.BoxGeometry(12, 0.8, 25), mat('#cbc2b3'), ex - 1.5, 12.2, 0));
    const sign = textPlane(19, 3.3, (g, w, h) => { g.fillStyle = '#3c3a38'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bfb6a6'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#efe8da'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 150px Big Shoulders'; g.fillText('ESTADIO NACIONAL', w / 2, h * 0.42); g.font = '800 64px Manrope'; g.fillText('SANTIAGO DE CHILE', w / 2, h * 0.8); }, { pw: 1600, ph: 277 });
    sign.position.set(ex - 4.56, 9.2, 0); sign.rotation.y = -Math.PI / 2; set.add(sign);
    const banner = textPlane(11, 4.55, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f3f9a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#1f3f9a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 120px Big Shoulders'; g.fillText('COPA DEL MUNDO', w / 2, h * 0.34); g.fillStyle = '#c8302c'; g.font = '900 150px Big Shoulders'; g.fillText('CHILE 1962', w / 2, h * 0.72); }, { pw: 1024, ph: 423, double: true });
    banner.position.set(ex - 4.6, 4.2, 0); banner.rotation.y = -Math.PI / 2; set.add(banner); set.userData.banner = banner;
    // gates / fence
    { const m = new Merger(); for (const s of [-1, 1]) for (let zz = 11.5; zz < 90; zz += 2.5) { m.add(BOX, boxMatrix(ex - 2, 1.4, s * zz, 0.12, 2.8, 0.12)); }
      for (const s of [-1, 1]) for (const y of [0.4, 2.6]) m.add(BOX, boxMatrix(ex - 2, y, s * 50.75, 0.1, 0.1, 78.5)); set.add(mesh(m.build(), mat('#2e2a28', { roughness: 0.5 }))); }
    // plaza paving + flag poles
    const plaza = mesh(new THREE.PlaneGeometry(130, 230), mat('#c9c0ae', { roughness: 0.95 }), ex - 70, 0.005, 0, { cast: false }); plaza.rotation.x = -Math.PI / 2; set.add(plaza);
    { const pm = new Merger(), fm = new Merger(), fg = flagGeo(3.0, 2.0, 0.3, 10); for (let k = -3; k <= 3; k++) { const z = k * 11; pm.add(new THREE.CylinderGeometry(0.08, 0.1, 13, 8), boxMatrix(ex - 16, 6.5, z)); fm.add(fg, boxMatrix(ex - 16, 11.6, z, 1, 1, 1, -Math.PI / 2 + 0.3)); }
      set.add(mesh(pm.build(), mat('#d8d2c6'))); set.add(mesh(fm.build(), mat('#ffffff', { map: flagTex('chile'), side: THREE.DoubleSide }))); }
    // bus + cars
    set.add(mesh(busGeo(), VC(), ex - 62, 0, 22).rotateY(0.1));
    const carCols = [['#5b84b1', '#e9e4d8'], ['#c9b48a', '#c9b48a'], ['#7a2e2a', '#e9e4d8'], ['#2f4f3f', '#2f4f3f'], ['#d8d2c4', '#d8d2c4'], ['#3a4f7a', '#e9e4d8']];
    for (let i = 0; i < 16; i++) { const c = carCols[i % carCols.length]; set.add(mesh(carGeo(c[0], c[1]), VC(), ex - 118 + (i % 2) * 6, 0, -70 + i * 9.5).rotateY(Math.PI / 2)); }
    // people walking in the plaza (instanced, same bodies as the crowd)
    { const n = 420, bm = new THREE.InstancedMesh(fanBodyGeo(), mat('#ffffff'), n), hm = new THREE.InstancedMesh(fanHeadGeo(), mat('#f1e4d2'), n);
      for (let i = 0; i < n; i++) { let x, z; do { x = ex - 8 - R() * 120; z = (R() - 0.5) * 210; } while (Math.abs(z) < 6 && x > ex - 70); pv.set(x, 0, z); q.setFromEuler(e.set(0, Math.atan2(ex - x, -z * 0.3) + (R() - 0.5), 0)); sc.setScalar(0.95 + R() * 0.1); mtx.compose(pv, q, sc);
        bm.setMatrixAt(i, mtx); hm.setMatrixAt(i, mtx); bm.setColorAt(i, cc.set(COATS[Math.floor(R() * COATS.length)])); }
      for (const im of [bm, hm]) { im.castShadow = true; im.receiveShadow = true; set.add(im); } }
  }
  // city blocks
  { const list = [], rad = MEX ? 2600 : 5900;
    for (let gx = -54; gx <= 54; gx++) for (let gz = -54; gz <= 54; gz++) { const cx = gx * 110, cz = gz * 110, d = Math.hypot(cx, cz); if (d > rad) continue; if (Math.abs(cx) < 470 && Math.abs(cz) < 560) continue; if (!MEX && cx > 5600) continue;
      const tall = !MEX && Math.hypot(cx + 3300, cz + 2900) < 700;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { if (R() < 0.12) continue; const w = 30 + R() * 14, dd = 22 + R() * 8, h = tall ? 25 + R() * 60 : (R() < 0.06 ? 14 + R() * 14 : 4 + R() * 9);
        list.push([cx - 25 + a * 50 + (R() - 0.5) * 4, cz - 33 + b * 33 + (R() - 0.5) * 3, w * 0.9, dd, h, R() < 0.3 ? 0.04 : 0]); } }
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const im = new THREE.InstancedMesh(g, mat('#ffffff', { roughness: 0.92 }), list.length);
    const BC = MEX ? ['#e6d6b8', '#d9b48c', '#c98a6a', '#efe7d6', '#cbbfa4', '#b9a58a'] : ['#e4d8c3', '#d8c4a4', '#c49a7a', '#ede6d8', '#cdbfa6', '#b8aa94', '#d7b9a4', '#c8c2b6'];
    list.forEach(([x, z, w, d, h, r], i) => { mtx.compose(pv.set(x, 0, z), q.setFromEuler(e.set(0, r, 0)), sc.set(w, h, d)); im.setMatrixAt(i, mtx); im.setColorAt(i, cc.set(BC[i % BC.length])); });
    im.castShadow = true; im.receiveShadow = true; set.add(im); set.userData.city = im; }
  // trees: park around the stadium + city streets
  { const list = [];
    for (let i = 0; i < 2600; i++) { const x = (R() - 0.5) * 920, z = (R() - 0.5) * 1100, p = Math.hypot(Math.max(0, Math.abs(z) - Lh), x); if (p < outR + 14) continue; if (!MEX && x < -outR - 5 && x > -outR - 135 && Math.abs(z) < 118 && !(Math.abs(Math.abs(z) - 105) < 12 || Math.abs(x + outR + 72) < 3)) continue; list.push([x, z, 0.8 + R() * 0.6]); }
    for (let gx = -52; gx <= 52; gx++) for (let gz = -52; gz <= 52; gz++) { const x = gx * 110 + 55, z = gz * 110 + 55; if (Math.hypot(x, z) > (MEX ? 2400 : 5600) || (Math.abs(x) < 470 && Math.abs(z) < 560) || (!MEX && x > 5600)) continue; if (R() < 0.55) list.push([x + (R() - 0.5) * 8, z + (R() - 0.5) * 8, 0.8 + R() * 0.5]); }
    const can = new THREE.IcosahedronGeometry(3.4, 1); can.translate(0, 6.2, 0); can.scale(1, 0.92, 1); const tr = new THREE.CylinderGeometry(0.28, 0.4, 4.2, 6); tr.translate(0, 2.1, 0);
    const cm = new THREE.InstancedMesh(can, mat('#ffffff', { roughness: 0.95 }), list.length), tm = new THREE.InstancedMesh(tr, mat('#6b5440'), list.length);
    const TC = MEX ? ['#6f8f45', '#7a9a50', '#5f7f3d'] : ['#5f8a3a', '#6e9442', '#557d35', '#7c9a46', '#4f7232'];
    list.forEach(([x, z, s], i) => { mtx.compose(pv.set(x, 0, z), q.setFromEuler(e.set(0, i, 0)), sc.set(s, s * (0.9 + 0.2 * ((i * 7) % 5) / 5), s)); cm.setMatrixAt(i, mtx); tm.setMatrixAt(i, mtx); cm.setColorAt(i, cc.set(TC[i % TC.length])); });
    for (const im of [cm, tm]) { im.castShadow = true; im.receiveShadow = true; set.add(im); } }
  // mountains
  if (!MEX) {
    const and = mesh(terrain(6000, 21000, -40000, 40000, 190, 760, andesH, andesCol), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), 0, 0, 0, { cast: false }); and.name = 'andes'; set.add(and);
    const westH = (x, z) => { const t = (-x - 8000) / 9000; return t <= 0 ? 0 : smooth(0, 0.4, t) * (380 + 520 * Math.max(0, fbm(x / 3000, z / 3000, 4) + 0.3)); };
    set.add(mesh(terrain(-26000, -8000, -34000, 34000, 90, 140, westH, (x, h) => (h > 500 ? '#8a7f86' : '#8f8a66')), VC(), 0, 0, 0, { cast: false }));
  } else {
    const volc = (x, z) => { const d = Math.hypot(x - 16000, z + 9000); return Math.max(0, 5200 - d * 0.62) + 220 * fbm(x / 2000, z / 2000, 3) * smooth(0, 3000, 9000 - d); };
    set.add(mesh(terrain(4000, 30000, -30000, 14000, 140, 160, volc, (x, h, z, ny) => (h > 3900 && ny > 0.4 ? '#f2f2f4' : h > 1500 ? '#7d7590' : '#a39a7c')), VC(), 0, 0, 0, { cast: false }));
  }
  // Mexico: cantilever roof over the long sides + banner on the fascia
  if (MEX) { const m = new Merger(); for (const side of [0, 2]) { for (let i = 0; i <= 12; i++) { const u = side + 0.04 + i * 0.92 / 12, a = ovalPt(Rw + prof.outDr, u, Lh), b = ovalPt(Rw + prof.rimDr - 18, u, Lh); m.add(BOX, beamMatrix(V(a.x, 0, a.z), V(a.x, prof.top + 9, a.z), 0.9)); m.add(BOX, beamMatrix(V(a.x, prof.top + 9, a.z), V(b.x, prof.top + 6.5, b.z), 0.6)); } }
      for (const side of [0, 2]) { const a = ovalPt(Rw + prof.outDr + 1, side + 0.04, Lh), b = ovalPt(Rw + prof.outDr + 1, side + 0.96, Lh), c2 = ovalPt(Rw + prof.rimDr - 19, side + 0.5, Lh); const cx = (a.x + b.x) / 2, len = Math.abs(a.z - b.z), w = Math.abs(cx - c2.x);
        m.add(BOX, boxMatrix((cx + c2.x) / 2, prof.top + 8.2, 0, w, 0.5, len, 0, 0, Math.sign(cx) * 0.05)); }
      set.add(mesh(m.build(), mat('#d8d4cc')));
      const fy = prof.rows.find((r) => r.tier === 1).y - 1.5, ban = textPlane(36, 2.6, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#006847'; g.fillRect(0, 0, w, 10); g.fillStyle = '#ce1126'; g.fillRect(0, h - 10, w, 10); g.fillStyle = '#1d1d1f'; g.font = '900 150px Big Shoulders'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MÉXICO 70', w / 2, h / 2 + 6); }, { pw: 2048, ph: 148 });
      const pp = ovalPt(Rw + prof.rows.find((r) => r.tier === 1).dr - 0.9, 2.5, Lh); ban.position.set(pp.x + 0.5, fy, pp.z); ban.rotation.y = Math.PI / 2; set.add(ban); }

  // ----- sun + looks -----
  const s = sun(set, MEX ? [-180, 520, -140] : [-420, 330, -520], 160, { i: 2.7, far: 2400 });
  set.userData.look = MEX ? { sky: true, skyCols: [[0.93, 0.9, 0.82], [0.42, 0.62, 0.9]], clouds: 0.7, fog: ['#d9d3c2', 1200, 22000], hemi: ['#dbe8ff', '#9a8e72', 0.7], sat: 1.12, gain: '#ffffff', bloom: 0.22, expo: 1.05, ink: 2.4, inkFar: 300, ao: 0.4 }
    : { sky: true, skyCols: [[0.98, 0.84, 0.66], [0.36, 0.56, 0.9]], clouds: 0.62, fog: ['#cfd5dc', 2200, 34000], hemi: ['#d5e2ff', '#8d7a5c', 0.62], sat: 1.12, gain: '#fff8ee', bloom: 0.25, expo: 1.0, ink: 2.4, inkFar: 300, ao: 0.42 };
  set.userData.looks = { day: set.userData.look,
    dusk: { ...set.userData.look, skyCols: [[0.98, 0.52, 0.32], [0.18, 0.2, 0.42]], clouds: 0.75, fog: ['#6d5466', 800, 16000], hemi: ['#aaa5cf', '#4a3a36', 0.72], gain: '#ffe9d8', bloom: 0.55, expo: 1.08, sun: { pos: [-500, 60, -300], color: '#ffb27c', i: 1.5 }, lamps: 2.6 } };
  void s;
  set.update = (st) => {
    if (set.userData.board) { const key = (st.score || [0, 0]).join('-'); if (key !== set.userData.boardKey) { set.userData.boardKey = key; redraw(set.userData.board, boardDraw(st.score || [0, 0])); } }
    if (set.userData.clock) { const mn = st.clock ?? 0; if (mn !== set.userData.clockKey) { set.userData.clockKey = mn; redraw(set.userData.clock, clockDraw(mn)); } }
    lampMat.emissiveIntensity = st.lamps ?? 0;
  };
  return set;
}

// a seat in the stands (for close-up fans): tier 0 lower / 1 upper, row index, u along the oval
export function seat(set, tier, ri, u) { const r = set.userData.prof.rows.find((x) => x.tier === tier && x.ri === ri), p = ovalPt(set.userData.Rw + r.dr, u); return { x: p.x, y: r.y, z: p.z, yaw: Math.atan2(-p.nx, -p.nz) * 180 / Math.PI, nx: p.nx, nz: p.nz }; }
