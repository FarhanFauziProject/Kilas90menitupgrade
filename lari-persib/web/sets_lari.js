// Sets for "1 Laga Persib = Lari Sampai Mana?" — our own simple designs in the Fortune Folly toon style.
// gbla: Stadion Gelora Bandung Lautan Api (red track, blue bowl with yellow/orange blocks, dark wavy roof, scoreboard),
//       its outside (grey roof ring, ribbed facade, parking, rice fields, mountains) and the glowing line that leaves it.
// peta: Indonesia as a table-top relief map at 1 unit = 1 km (Natural Earth land + provinces), pins, the two lines.
// ganti: Persib locker room with lockers, benches and a whiteboard calendar of 34 matches.
import * as THREE from './lib/three.module.js';
import { add, box, toon, glow, ctex, rnd, liveTex } from './sets.js';
import { rbox } from './dress.js';

const cyl = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
const grp = (P, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; P.add(g); return g; };
const tmc = {}; const col = (c) => tmc[c] || (tmc[c] = toon({ color: c }));
const noInk = (m) => { m.userData.noInk = true; return m; };
const R = (geo, mat, x, y, z, P, rx = 0, ry = 0, rz = 0, cast = true) => { const m = add(geo, mat, x, y, z, P, cast); m.rotation.set(rx, ry, rz); return m; };
const finish = (G, u0) => { G.update = (st, f) => { if (u0) u0(st || {}, f || 0); }; return G; };
const sun = (G, pos, k = 1.8, ext = 30, far = 400, ms = 2048) => { const s = new THREE.DirectionalLight('#ffe8c6', k); s.position.set(...pos); s.castShadow = true; s.shadow.mapSize.set(ms, ms); Object.assign(s.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.08; G.add(s); G.add(s.target); return s; };
export const INK = '#1c120e';

// ---------- labels: screen-size pills that always face the camera (hidden in the ink pass) ----------
export function label(P, text, o = {}) {
  const fs = o.size || 64, pad = 26, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `900 ${fs}px Anton, Arial Black`; const tw = g.measureText(text).width + pad * 2 + (o.icon ? fs : 0);
  c.width = Math.ceil(tw + 16); c.height = Math.ceil(fs * 1.5 + 16);
  g.font = `900 ${fs}px Anton, Arial Black`; g.fillStyle = o.bg || '#ffd23a'; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, 18); g.fill(); g.stroke();
  g.fillStyle = o.fg || INK; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, 8 + pad + (o.icon ? fs : 0), c.height / 2 + 3);
  if (o.icon) { g.font = `900 ${fs * 0.8}px Anton, Arial Black`; g.fillText(o.icon, 8 + pad * 0.6, c.height / 2 + 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: o.depth ?? false, transparent: true, sizeAttenuation: false, fog: false }));
  const h = o.h || 0.05; s.scale.set(h * c.width / c.height, h, 1); s.userData.asp = c.width / c.height; s.center.set(0.5, o.below ? 1.2 : -0.25); s.renderOrder = 20; s.userData.ndSkip = true; s.userData.h0 = h; P.add(s); return s;
}

// =====================================================================================
// SET gbla
// =====================================================================================
const L2 = 84.39 / 2, RT1 = 36.5, RT2 = 36.5 + 8 * 1.22 + 2;     // track: straights and bend radii (inner/outer edge)
// a point on the stadium outline (straights + semicircles) at parameter u in 0..1, offset d outward from the inner track line
export function oval(u, d) {
  const per = 4 * L2 + 2 * Math.PI * (RT1 + d); let s = ((u % 1) + 1) % 1 * per;
  const r = RT1 + d;
  if (s < 2 * L2) return [-L2 + s, r];                                      // south straight (z = +r), west -> east
  s -= 2 * L2; if (s < Math.PI * r) { const a = Math.PI / 2 - s / r; return [L2 + Math.cos(a) * r, Math.sin(a) * r]; }
  s -= Math.PI * r; if (s < 2 * L2) return [L2 - s, -r];
  s -= 2 * L2; const a = -Math.PI / 2 - s / r; return [-L2 + Math.cos(a) * r, Math.sin(a) * r];
}
function ringGeo(N, rows, fn) { // rows: list of {d, y}; builds a band around the oval through those rows
  const pos = [], uv = [], idx = [];
  rows.forEach((r, j) => { for (let i = 0; i <= N; i++) { const u = i / N, [x, z] = oval(u, r.d); pos.push(x, (fn ? fn(u, r) : 0) + r.y, z); uv.push(u, j / (rows.length - 1)); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const blades = (g, W, H, n, sc = 1) => { for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H, l = (3 + rnd() * 6) * sc; g.strokeStyle = rnd() < 0.5 ? `rgba(28,72,22,${0.22 * rnd()})` : `rgba(170,215,120,${0.2 * rnd()})`; g.lineWidth = 1.2 * sc; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 2 * sc, y - l); g.stroke(); } };
const blotch = (g, W, H, n, r0, cols) => { for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H, r = r0 * (0.5 + rnd()); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cols[i % cols.length]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } } };
const pitchTex = () => { const t = ctex(4096, 2652, (g, W, H) => {
  g.fillStyle = '#4f9d3d'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,230,.075)' : 'rgba(10,40,10,.07)'; g.fillRect(i * W / 18, 0, W / 18 + 1, H); }
  for (let j = 0; j < 12; j++) { g.fillStyle = j % 2 ? 'rgba(255,255,230,.035)' : 'rgba(10,40,10,.035)'; g.fillRect(0, j * H / 12, W, H / 12 + 1); }
  blotch(g, W, H, 140, 160, ['rgba(120,170,60,.10)', 'rgba(20,60,20,.10)', 'rgba(150,160,80,.07)']);
  blades(g, W, H, 90000, 1.6);
  const k = W / 105, L = (x, y) => [x * k, y * k];
  for (const s of [0, 1]) { const gx = s ? 99 : 6; const gr = g.createRadialGradient(...L(gx, 34), 0, ...L(gx, 34), 7 * k); gr.addColorStop(0, 'rgba(150,130,80,.35)'); gr.addColorStop(1, 'rgba(150,130,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.strokeStyle = 'rgba(248,250,242,.95)'; g.lineWidth = 0.13 * k; g.lineJoin = 'round';
  g.strokeRect(...L(0.5, 0.5), 104 * k, 67 * k); g.beginPath(); g.moveTo(...L(52.5, 0.5)); g.lineTo(...L(52.5, 67.5)); g.stroke();
  g.beginPath(); g.arc(...L(52.5, 34), 9.15 * k, 0, 7); g.stroke(); g.fillStyle = '#f8faf2'; g.beginPath(); g.arc(...L(52.5, 34), 0.25 * k, 0, 7); g.fill();
  for (const s of [0, 1]) { const x0 = s ? 104.5 - 16.5 : 0.5; g.strokeRect(...L(x0, 34 - 20.16), 16.5 * k, 40.32 * k); const x1 = s ? 104.5 - 5.5 : 0.5; g.strokeRect(...L(x1, 34 - 9.16), 5.5 * k, 18.32 * k);
    g.beginPath(); g.arc(...L(s ? 104.5 - 11 : 11.5, 34), 9.15 * k, s ? Math.PI * 0.705 : -Math.PI * 0.295, s ? Math.PI * 1.295 : Math.PI * 0.295); g.stroke(); g.beginPath(); g.arc(...L(s ? 93.5 : 11.5, 34), 0.22 * k, 0, 7); g.fill(); }
}); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const grassFine = (rep, base = '#5aa846') => ctex(1024, 1024, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); blotch(g, W, H, 60, 120, ['rgba(120,170,60,.12)', 'rgba(20,60,20,.12)']); blades(g, W, H, 26000, 1.3); }, rep);
const seatTex = (crowd) => ctex(4096, 256, (g, W, H) => {
  // sections like the photos: mostly blue, a few yellow / orange blocks low on the sides
  const N = 64; for (let i = 0; i < N; i++) { const x = i * W / N; const blk = [6, 13, 27, 38, 45, 58].includes(i) ? (i % 2 ? '#f2b928' : '#e8902a') : '#2d5fb5'; g.fillStyle = blk; g.fillRect(x, 0, W / N, H); g.fillStyle = 'rgba(20,30,60,.35)'; g.fillRect(x, 0, 3, H); }
  for (let y = 0; y < H; y += 8) { g.fillStyle = 'rgba(10,20,40,.28)'; g.fillRect(0, y, W, 2); }
  { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(8,12,30,.30)'); gr.addColorStop(0.6, 'rgba(8,12,30,.06)'); gr.addColorStop(1, 'rgba(255,255,255,.05)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  if (crowd) for (let i = 0; i < 30000; i++) { const x = rnd() * W, y = rnd() * H; g.fillStyle = rnd() < 0.86 ? ['#1f4fa8', '#2a63c4', '#173a80'][i % 3] : ['#f4f1e8', '#e8c39a', '#3a2a20'][i % 3]; g.fillRect(x, y, 4, 5); g.fillStyle = ['#e2a982', '#c98d6b', '#8d5a3c'][i % 3]; g.fillRect(x + 0.5, y - 2.5, 3, 3); }
}, [1, 1]);
const facadeTex = () => ctex(2048, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a3a52'); gr.addColorStop(1, '#4b6280'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(200,210,220,.5)'; g.fillRect(x, 0, 3, H); } for (let y = 0; y < H; y += 64) { g.fillStyle = 'rgba(200,210,220,.35)'; g.fillRect(0, y, W, 2); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(rnd() * W, 0, 30 + rnd() * 60, H); } }, [10, 1]);
const roofTex = () => ctex(2048, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c9d0d6'); gr.addColorStop(1, '#aeb6be'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(80,90,104,.35)'; g.fillRect(x, 0, 4, H); } for (let y = 0; y < H; y += 64) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, W, 3); } }, [10, 1]);
const grassT = () => grassFine([60, 60], '#79a650');
const sawahT = () => ctex(2048, 2048, (g, W, H) => {
  const N = 14, cs = W / N, J = [];
  const hsh = (i, j, k) => { const x = Math.sin((i % N) * 127.1 + (j % N) * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };
  const P = (i, j) => [i * cs + (hsh(i, j, 1) - 0.5) * cs * 0.55, j * cs + (hsh(i, j, 2) - 0.5) * cs * 0.55];
  const pal = ['#7fae48', '#8fbb52', '#9cc35a', '#6d9c3e', '#a9c463', '#b8c46a', '#c9c27a', '#86ad4e', '#94b9a6', '#7c9e8c'];
  g.fillStyle = '#86ad4e'; g.fillRect(0, 0, W, H);
  const poly = (pts, fill, stroke) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); } } };
  const villages = new Set(['3,4', '9,2', '6,10', '12,8', '1,12']);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a0 = P(i, j), a1 = P(i + 1, j), a2 = P(i + 1, j + 1), a3 = P(i, j + 1);
    if (villages.has(i + ',' + j)) {
      poly([a0, a1, a2, a3], '#5f7f3e');
      const cx = (a0[0] + a2[0]) / 2, cy = (a0[1] + a2[1]) / 2;
      for (let k = 0; k < 70; k++) { const x = cx + (rnd() - 0.5) * cs * 0.8, y = cy + (rnd() - 0.5) * cs * 0.8; g.fillStyle = ['#3f6a34', '#4c7a3a', '#365c2e'][k % 3]; g.beginPath(); g.arc(x, y, 6 + rnd() * 9, 0, 7); g.fill(); }
      for (let k = 0; k < 46; k++) { const x = cx + (rnd() - 0.5) * cs * 0.7, y = cy + (rnd() - 0.5) * cs * 0.7, w = 7 + rnd() * 9, h = 6 + rnd() * 7; g.fillStyle = ['#c0603a', '#b5522f', '#d2774a', '#9b9a96', '#d9d2c4'][k % 5]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + h - 2, w, 2); }
      continue;
    }
    // split the plot into 1-3 strips along its longer side
    const n = 1 + Math.floor(hsh(i, j, 3) * 3), split = hsh(i, j, 4) < 0.5;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const pts = split ? [L(a0, a1, t0), L(a0, a1, t1), L(a3, a2, t1), L(a3, a2, t0)] : [L(a0, a3, t0), L(a1, a2, t0), L(a1, a2, t1), L(a0, a3, t1)];
      const c = pal[Math.floor(hsh(i * 3 + k, j, 5) * pal.length)];
      poly(pts, c);
      // crop rows inside the plot
      g.save(); g.beginPath(); pts.forEach(([x, y], q) => (q ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
      const ang = hsh(i, j + k, 6) * Math.PI, cx = (pts[0][0] + pts[2][0]) / 2, cy = (pts[0][1] + pts[2][1]) / 2;
      g.strokeStyle = 'rgba(40,70,25,.16)'; g.lineWidth = 1.5; for (let r = -cs; r < cs; r += 6) { g.beginPath(); g.moveTo(cx + Math.cos(ang) * -cs - Math.sin(ang) * r, cy + Math.sin(ang) * -cs + Math.cos(ang) * r); g.lineTo(cx + Math.cos(ang) * cs - Math.sin(ang) * r, cy + Math.sin(ang) * cs + Math.cos(ang) * r); g.stroke(); }
      g.restore();
      poly(pts, null, 'rgba(214,200,150,.55)');
    }
  }
  // irrigation channels and a small river
  for (let k = 0; k < 5; k++) { g.strokeStyle = k ? 'rgba(80,120,120,.55)' : 'rgba(70,110,125,.8)'; g.lineWidth = k ? 4 : 9; let x = rnd() * W, y = 0; g.beginPath(); g.moveTo(x, y); while (y < H) { y += 40; x += Math.sin(y * 0.01 + k) * 18; g.lineTo(x, y); } g.stroke(); }
  blotch(g, W, H, 90, 260, ['rgba(60,100,40,.16)', 'rgba(230,225,160,.12)', 'rgba(30,70,40,.14)']);
  for (let i = 0; i < 50000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(30,70,25,.12)' : 'rgba(230,240,170,.09)'; g.fillRect(rnd() * W, rnd() * H, 2, 3); }
}, [5, 5]);
// big soft light/dark patches over the whole countryside (breaks the repeat of the field texture)
const macroT = () => ctex(1024, 1024, (g, W, H) => { g.clearRect(0, 0, W, H); blotch(g, W, H, 70, 180, ['rgba(20,50,20,.32)', 'rgba(255,250,200,.20)', 'rgba(40,70,30,.25)', 'rgba(200,190,120,.18)']); }, [1, 1]);

export function gbla() {
  const G = new THREE.Group(); G.name = 'gbla';
  // land around: rice fields far, grass + parking near
  R(new THREE.PlaneGeometry(9000, 9000), toon({ map: sawahT() }), 0, -0.05, 0, G, -Math.PI / 2, 0, 0, false);
  { const m = R(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ map: macroT(), transparent: true, depthWrite: false }), 0, -0.02, 0, G, -Math.PI / 2, 0, 0, false); m.userData.ndSkip = true; m.renderOrder = 1; }
  R(new THREE.CircleGeometry(330, 64), toon({ map: grassT() }), 0, 0.0, 0, G, -Math.PI / 2, 0, 0, false).scale.set(1.25, 1, 1);
  for (const [x, z, w, d] of [[-210, 40, 90, 150], [205, -30, 80, 170], [0, 215, 230, 60]]) { add(box(w, 0.06, d), col('#5d6166'), x, 0.03, z, G, false); for (let i = -w / 2 + 4; i < w / 2; i += 5) add(box(0.25, 0.07, d - 8), col('#e6e2d6'), x + i, 0.04, z, G, false); }
  add(box(2400, 0.08, 22), col('#4d5156'), 0, 0.04, -330, G, false); add(box(22, 0.08, 2400), col('#4d5156'), 380, 0.04, 0, G, false);
  for (let i = 0; i < 160; i++) { const a = rnd() * Math.PI * 2, r = 250 + rnd() * 160, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r; if (Math.abs(z + 330) < 20 || Math.abs(x - 380) < 20) continue; const t = grp(G, x, 0, z); add(cyl(0.5, 0.7, 4, 6), col('#5a3d26'), 0, 2, 0, t); add(new THREE.IcosahedronGeometry(3.2 + rnd() * 2, 0), col(rnd() < 0.5 ? '#3f7a3c' : '#4f8f46'), 0, 6.5, 0, t); }
  // mountains to the north-east (Manglayang, Palasari) and south
  // mountains (photo: Manglayang + Palasari to the north-east, hazy blue ridges): low cones in a few ranges
  { const mt = toon({ map: ctex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fb6c2'); gr.addColorStop(0.45, '#7f9d8e'); gr.addColorStop(1, '#5f8660'); g.fillStyle = gr; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, 60, ['rgba(40,80,50,.25)', 'rgba(200,220,230,.15)']); }), fog: true });
    for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + rnd() * 0.12, d = 3800 + rnd() * 2200, r = 600 + rnd() * 800, h = 160 + rnd() * 460 * (Math.abs(Math.sin(a - 0.6)) + 0.35);
      const geo = new THREE.ConeGeometry(1, 1, 28, 6); const pa = geo.attributes.position; for (let j = 0; j < pa.count; j++) { const y = pa.getY(j) + 0.5, f = 1 + (rnd() - 0.5) * 0.12 * (1 - y); pa.setX(j, pa.getX(j) * f * (1 - 0.25 * y * y)); pa.setZ(j, pa.getZ(j) * f * (1 - 0.25 * y * y)); pa.setY(j, pa.getY(j) - 0.12 * y * y); } geo.computeVertexNormals();
      const m = add(geo, mt, Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d, G, false); m.scale.set(r, h, r * (0.6 + rnd() * 0.5)); m.rotation.y = rnd() * 3; noInk(m); } }
  // pitch, run-off, track
  R(new THREE.PlaneGeometry(105, 68), toon({ map: pitchTex() }), 0, 0.06, 0, G, -Math.PI / 2, 0, 0, false);
  const inner = new THREE.Shape(); { const N = 160; for (let i = 0; i <= N; i++) { const [x, z] = oval(i / N, 0); i ? inner.lineTo(x, z) : inner.moveTo(x, z); } }
  { const gi = new THREE.ShapeGeometry(inner, 4); const uv = gi.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12); R(gi, toon({ map: grassFine([1, 1]), side: THREE.DoubleSide }), 0, 0.04, 0, G, Math.PI / 2, 0, 0, false); }
  { const tt = ctex(2048, 64, (g, W, H) => { g.fillStyle = '#c24a38'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,20,15,.18)' : 'rgba(240,150,120,.14)'; g.fillRect(rnd() * W, rnd() * H, 2, 2); } }, [24, 1]); add(ringGeo(220, [{ d: 0, y: 0.05 }, { d: RT2 - RT1, y: 0.05 }]), toon({ map: tt, side: THREE.DoubleSide }), 0, 0, 0, G, false); }
  for (let l = 0; l <= 8; l++) add(ringGeo(220, [{ d: l * 1.22 - 0.03, y: 0.07 }, { d: l * 1.22 + 0.03, y: 0.07 }]), glow('#f2efe6'), 0, 0, 0, G, false).userData.ndSkip = true;
  add(ringGeo(220, [{ d: RT2 - RT1, y: 0.05 }, { d: RT2 - RT1 + 5, y: 0.05 }]), toon({ map: grassFine([40, 1]), side: THREE.DoubleSide }), 0, 0, 0, G, false);
  // goals
  for (const s of [-1, 1]) { const gg = grp(G, s * 52.5, 0, 0, s > 0 ? Math.PI : 0); for (const z of [-3.66, 3.66]) add(cyl(0.07, 0.07, 2.44, 8), col('#f4f6ee'), 0, 1.22, z, gg); R(cyl(0.07, 0.07, 7.32, 8), col('#f4f6ee'), 0, 2.44, 0, gg, Math.PI / 2);
    const net = R(new THREE.PlaneGeometry(7.32, 2.44), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, side: THREE.DoubleSide }), -1.6, 1.22, 0, gg, 0, Math.PI / 2, 0, false); net.userData.ndSkip = true; }
  // the bowl: low wall, lower tier, concourse, upper tier, roof
  const RW = RT2 - RT1 + 6;
  add(ringGeo(240, [{ d: RW, y: 0 }, { d: RW, y: 2.2 }]), col('#e9e5da'), 0, 0, 0, G);
  const lower = []; for (let j = 0; j <= 14; j++) lower.push({ d: RW + 1 + j * 2.1, y: 2.4 + j * 0.95 });
  const seatsL = seatTex(false), crowdL = seatTex(true);
  const lowM = add(ringGeo(240, lower), toon({ map: seatsL, side: THREE.DoubleSide }), 0, 0, 0, G);
  const upper = []; for (let j = 0; j <= 16; j++) upper.push({ d: RW + 33 + j * 2.0, y: 17.5 + j * 1.05 });
  add(ringGeo(240, [{ d: RW + 30.6, y: 15.7 }, { d: RW + 33, y: 15.7 }, { d: RW + 33, y: 17.5 }]), col('#d9d4c6'), 0, 0, 0, G);
  const upM = add(ringGeo(240, upper), toon({ map: seatsL, side: THREE.DoubleSide }), 0, 0, 0, G);
  add(ringGeo(240, [{ d: RW + 65, y: 34.6 }, { d: RW + 66, y: 38 }]), col('#cfd4d8'), 0, 0, 0, G);
  // roof (photos: one silver-grey shell over the whole bowl, dark underside with silver ribs, wavy inner edge,
  // outer eave that curves down low over a recessed dark-glass facade)
  const wave = (u) => 1.6 * Math.sin(u * Math.PI * 2 * 2) + 0.8 * Math.sin(u * Math.PI * 2 * 6 + 0.7);
  const roofRows = [{ d: RW + 26, y: 38.5 }, { d: RW + 34, y: 42.5 }, { d: RW + 46, y: 45 }, { d: RW + 58, y: 44 }, { d: RW + 70, y: 39 }, { d: RW + 80, y: 30 }, { d: RW + 84, y: 22 }];
  const wk = (r) => (r.d <= RW + 26 ? 1 : r.d <= RW + 34 ? 0.4 : 0);
  add(ringGeo(240, roofRows, (u, r) => wave(u) * wk(r)), toon({ color: '#3a3f47', side: THREE.BackSide }), 0, 0, 0, G);
  add(ringGeo(240, roofRows.map((r) => ({ ...r, y: r.y + 0.7 })), (u, r) => wave(u) * wk(r)), toon({ map: roofTex(), side: THREE.FrontSide }), 0, 0, 0, G);
  // inner edge band (light truss line seen from the pitch)
  add(ringGeo(240, [{ d: RW + 26, y: 37.6 }, { d: RW + 26, y: 39.3 }], (u) => wave(u)), col('#e6e9ec'), 0, 0, 0, G);
  // silver ribs under the roof
  for (let i = 0; i < 64; i++) { const u = i / 64, [x0, z0] = oval(u, RW + 26), [x1, z1] = oval(u, RW + 66); const p = new THREE.Vector3(x0, 38.1 + wave(u), z0), q = new THREE.Vector3(x1, 40.3, z1); const m = add(cyl(0.22, 0.22, p.distanceTo(q), 5), col('#9aa3ab'), (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, G, false); m.lookAt(q); m.rotateX(Math.PI / 2); }
  // facade: dark blue-grey glass under the eave, slim steel posts
  add(ringGeo(240, [{ d: RW + 74, y: 0 }, { d: RW + 74, y: 4 }]), col('#d8dbd6'), 0, 0, 0, G);
  add(ringGeo(240, [{ d: RW + 74, y: 4 }, { d: RW + 71, y: 36 }]), toon({ map: facadeTex(), side: THREE.DoubleSide }), 0, 0, 0, G);
  for (let i = 0; i < 40; i++) { const u = i / 40, [x0, z0] = oval(u, RW + 74.4), [x1, z1] = oval(u, RW + 80.5); const p = new THREE.Vector3(x0, 0, z0), q = new THREE.Vector3(x1, 29.5, z1), m = add(cyl(0.45, 0.6, p.distanceTo(q), 8), col('#c9cdd1'), (x0 + x1) / 2, 14.75, (z0 + z1) / 2, G); m.lookAt(q); m.rotateX(Math.PI / 2); }
  // entrance stairs / podium ring
  add(ringGeo(240, [{ d: RW + 74, y: 4 }, { d: RW + 86, y: 4 }, { d: RW + 96, y: 0.05 }]), col('#cfcabd'), 0, 0, 0, G);
  // scoreboard behind the west goal, on top of the lower tier
  const sb = grp(G, -L2 - RT1 - RW - 12, 22, 0, Math.PI / 2);
  add(box(24, 13, 1.2), col('#2b2f35'), 0, 0, -0.7, sb); for (const s of [-1, 1]) add(box(1, 22, 1), col('#2b2f35'), s * 8, -11, -1, sb);
  const board = liveTex(1024, 560, (g, w, h, s) => {
    g.fillStyle = '#0c1424'; g.fillRect(0, 0, w, h); g.fillStyle = '#16233d'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (s.logo) { g.fillStyle = '#ffd23a'; g.font = '900 64px Anton, Arial Black'; g.fillText('PERSIB', w / 2, 70); }
    g.fillStyle = s.col || '#ffd23a'; g.font = `900 ${s.size || 220}px Anton, Arial Black`; g.fillText(s.big || '', w / 2, h * (s.sub ? 0.5 : 0.55));
    if (s.sub) { g.fillStyle = '#e9eef6'; g.font = '700 58px Anton, Arial Black'; g.fillText(s.sub, w / 2, h * 0.86); }
  });
  noInk(R(new THREE.PlaneGeometry(22.4, 12.2), new THREE.MeshBasicMaterial({ map: board, toneMapped: false }), 0, 0, 0.0, sb, 0, 0, 0, false));
  // the glowing line that leaves the stadium (heads north-west, towards Jakarta)
  const lineCurve = new THREE.CatmullRomCurve3([[0, 0.3, 0], [-30, 6, -10], [-70, 38, -30], [-150, 70, -90], [-600, 110, -450], [-2400, 160, -1900]].map((p) => new THREE.Vector3(...p)));
  const lineGeo = new THREE.TubeGeometry(lineCurve, 400, 1.6, 10); const lineM = add(lineGeo, glow('#ffd23a'), 0, 0, 0, G, false); noInk(lineM);
  const lineHead = add(new THREE.SphereGeometry(3.2, 18, 12), glow('#fff4b0'), 0, 0, 0, G, false); noInk(lineHead);
  // the ten players' paths on the pitch (top view) that knot into one line
  const paths = []; for (let k = 0; k < 10; k++) { const pts = []; let x = -40 + k * 8.5, z = -25 + (k % 5) * 12; for (let i = 0; i < 26; i++) { pts.push(new THREE.Vector3(x, 0.25, z)); x = THREE.MathUtils.clamp(x + (rnd() - 0.5) * 30, -50, 50); z = THREE.MathUtils.clamp(z + (rnd() - 0.5) * 26, -32, 32); }
    const c = new THREE.CatmullRomCurve3(pts); const m = noInk(add(new THREE.TubeGeometry(c, 300, 0.35, 6), glow(['#ffd23a', '#7fd0ff', '#ffffff', '#ffb02e', '#9fe07a'][k % 5]), 0, 0, 0, G, false)); paths.push(m); }
  const ballT = ctex(256, 128, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1c'; for (const [x, y] of [[40, 40], [128, 70], [210, 36], [90, 110], [170, 112], [0, 100], [256, 100]]) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); } g.fill(); } });
  const ball = add(new THREE.SphereGeometry(0.11, 20, 14), toon({ map: ballT }), 0, 0.11, 0, G);
  sun(G, [-130, 150, 190], 3.3, 260, 900, 4096);
  const sunL = G.children.find((c) => c.isDirectionalLight);
  G.userData.groundY = 0.07; Object.assign(G.userData, { look: { hemi: ['#dfe8f4', '#55603f', 0.62], fog: ['#cfdeea', 600, 6000], inkFar: 4000, sky: true, skyCols: [[0.84, 0.91, 0.97], [0.24, 0.50, 0.88]], clouds: 0.55, noDust: true, sat: 1.12, gain: '#ffffff' } });
  return finish(G, (st) => {
    board.set(JSON.stringify(st.board || {}), st.board || { big: '0-0', logo: true });
    lowM.material.map = upM.material.map = st.crowd === false ? seatsL : crowdL;
    const lp = st.line ?? 0; lineM.visible = lineHead.visible = lp > 0; lineGeo.setDrawRange(0, Math.floor(lineGeo.index.count * Math.min(1, lp) / 60) * 60);
    if (lp > 0) lineHead.position.copy(lineCurve.getPointAt(Math.min(1, lp)));
    const pp = st.paths ?? 0; paths.forEach((m, i) => { m.visible = pp > 0; m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * Math.min(1, pp) / 36) * 36); });
    ball.visible = !!st.ball; if (st.ball) { ball.position.set(...st.ball); ball.rotation.set(st.ball[0] * 3, 0, -st.ball[2] * 3); }
    if (sunL && st.shadowAt) { sunL.target.position.set(...st.shadowAt); sunL.position.set(st.shadowAt[0] - 130, 150, st.shadowAt[2] + 190); }
  });
}

// =====================================================================================
// SET peta: table-top relief map of Indonesia, 1 unit = 1 km
// =====================================================================================
export const LON0 = 118, LAT0 = -3;
export const proj = (lon, lat) => [(lon - LON0) * 110.9, -(lat - LAT0) * 110.6];
export const PLACES = {
  gbla: [107.712161, -6.956655], purwakarta: [107.4433, -6.5569], bekasi: [106.9896, -6.2349], monas: [106.8272, -6.1754], stop1: [107.0355, -6.3593],
  surabaya: [112.7508, -7.2492], makassar: [119.4327, -5.1477], ambon: [128.1814, -3.6954], jayapura: [140.7167, -2.5333], stop2: [138.1452, -2.9306],
  bandung: [107.6191, -6.9175], cirebon: [108.5523, -6.7063],
};
function growRing(ring, km) { let cx = 0, cy = 0; ring.forEach(([a, b]) => { cx += a; cy += b; }); cx /= ring.length; cy /= ring.length; let r = 0; ring.forEach(([a, b]) => { r = Math.max(r, Math.hypot((a - cx) * 110.9, (b - cy) * 110.6)); }); const k = 1 + km / Math.max(r, 4); return ring.map(([a, b]) => [cx + (a - cx) * k, cy + (b - cy) * k]); }
function shapeOf(ring) { const s = new THREE.Shape(); ring.forEach(([lon, lat], i) => { const [x, z] = proj(lon, lat); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); return s; }
function extrudeAll(rings, h, mats, P, pick, grow = 0) {
  const by = {}; rings.forEach((r, i) => { const k = pick ? pick(r, i) : 0; (by[k] || (by[k] = [])).push(shapeOf(grow ? growRing(r, grow) : r)); });
  for (const k in by) { const geo = new THREE.ExtrudeGeometry(by[k], { depth: h, bevelEnabled: false, curveSegments: 1 }); geo.rotateX(-Math.PI / 2); const m = add(geo, mats[k], 0, 0, 0, P, false); m.receiveShadow = true; }
}
function miniMonas(P, s) { const g = grp(P); g.scale.setScalar(s); add(box(1.6, 0.35, 1.6), col('#efeae0'), 0, 0.17, 0, g); add(new THREE.CylinderGeometry(0.3, 0.45, 3.2, 4, 1).rotateY(Math.PI / 4), col('#f4f1ea'), 0, 1.95, 0, g); add(box(0.55, 0.12, 0.55), col('#efeae0'), 0, 3.6, 0, g); add(new THREE.ConeGeometry(0.2, 0.55, 10), col('#f0bd45'), 0, 3.93, 0, g); return g; }
let PITCH_T = null; const pitchOnce = () => PITCH_T || (PITCH_T = pitchTex());
function miniGbla(P, s) { // GBLA in miniature: silver shell roof (radial seams) over an oval bowl, dark glass band, blue seats, red track, striped pitch
  const g = grp(P); g.scale.setScalar(s);
  const roofT = ctex(1024, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e4e8ec'); gr.addColorStop(1, '#b9c1c9'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(90,100,112,.35)'; c.fillRect(x, 0, 2, h); } }, [1, 1]);
  const seatT = ctex(1024, 64, (c, w, h) => { const N = 48; for (let i = 0; i < N; i++) { c.fillStyle = [5, 17, 29, 41].includes(i) ? '#f2b928' : [6, 30].includes(i) ? '#e8902a' : '#2d5fb5'; c.fillRect(i * w / N, 0, w / N + 1, h); } for (let y = 0; y < h; y += 6) { c.fillStyle = 'rgba(10,20,50,.3)'; c.fillRect(0, y, w, 2); } }, [1, 1]);
  const ring = (rIn, rOut, yIn, yOut, mat, mid = 0.06) => { const geo = new THREE.LatheGeometry([new THREE.Vector2(rIn, yIn), new THREE.Vector2((rIn + rOut) / 2, Math.max(yIn, yOut) + mid), new THREE.Vector2(rOut, yOut)], 64); const m = add(geo, mat, 0, 0, 0, g); m.scale.set(1.25, 1, 1); return m; };
  const glassT = ctex(512, 32, (c, w, h) => { c.fillStyle = '#34465e'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { c.fillStyle = 'rgba(200,210,220,.45)'; c.fillRect(x, 0, 2, h); } }, [1, 1]);
  add(new THREE.CylinderGeometry(1.32, 1.36, 0.42, 64, 1, true), toon({ map: glassT }), 0, 0.21, 0, g).scale.set(1.25, 1, 1);
  ring(0.62, 1.42, 0.12, 0.42, toon({ map: seatT, side: THREE.DoubleSide }), 0.02);
  ring(0.9, 1.5, 0.58, 0.34, toon({ map: roofT, side: THREE.DoubleSide }), 0.07);
  add(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 48), col('#c24a38'), 0, 0.1, 0, g).scale.set(1.25, 1, 1);
  R(new THREE.PlaneGeometry(1.0, 0.65), toon({ map: pitchOnce() }), 0, 0.125, 0, g, -Math.PI / 2, 0, 0, false);
  return g; }
function pin(P, c = '#e2342b') { const g = grp(P); add(new THREE.ConeGeometry(0.28, 1.1, 14), col(c), 0, 0.55, 0, g).rotation.x = Math.PI; add(new THREE.SphereGeometry(0.42, 16, 12), col(c), 0, 1.35, 0, g); add(new THREE.SphereGeometry(0.15, 10, 8), col('#f4f1e8'), 0.12, 1.48, 0.3, g); return g; }
const seaT = () => ctex(1024, 1024, (g, w, h) => { g.fillStyle = '#4f9fcc'; g.fillRect(0, 0, w, h); blotch(g, w, h, 80, 160, ['rgba(30,90,150,.18)', 'rgba(120,200,230,.14)']); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(235,250,255,${0.22 * rnd()})`; g.lineWidth = 2; const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 6; g.beginPath(); g.arc(x, y, r, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); } }, [60, 60]);
const landT = (base) => ctex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); blotch(g, w, h, 160, 90, ['rgba(40,90,30,.22)', 'rgba(200,210,120,.16)', 'rgba(70,120,50,.18)', 'rgba(150,120,70,.10)']); for (let i = 0; i < 20000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(30,70,25,.16)' : 'rgba(210,230,150,.12)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [1 / 160, 1 / 160]);

export function peta(DATA) {
  const G = new THREE.Group(); G.name = 'peta';
  R(new THREE.PlaneGeometry(30000, 30000), toon({ map: seaT() }), 0, -0.3, 0, G, -Math.PI / 2, 0, 0, false);
  extrudeAll(DATA.land, 0.05, { 0: noInk(toon({ color: '#8fd0e4' })) }, G, null, 9); G.children[G.children.length - 1].position.y = -0.22;
  extrudeAll(DATA.indo, 0.05, { 0: noInk(toon({ color: '#8fd0e4' })) }, G, null, 9); G.children[G.children.length - 1].position.y = -0.2;
  extrudeAll(DATA.land, 0.6, { 0: toon({ map: landT('#cdbf8e') }) }, G);
  const greens = ['#8cc06a', '#7fb35e', '#98c873', '#86b864', '#a3cf7a'];
  const gm = [toon({ map: landT('#8cbd68') })]; extrudeAll(DATA.indo, 1.6, gm, G, () => 0);
  const volGeo = (() => { const pts = []; for (let i = 0; i <= 24; i++) { const r = 1 - i / 24 * 0.93, y = Math.pow(1 - r, 1.7) * 1.0 / Math.pow(0.93, 1.7); pts.push(new THREE.Vector2(Math.max(0.07, r), y)); } pts.push(new THREE.Vector2(0.03, 0.9)); const g = new THREE.LatheGeometry(pts, 48);
    const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11 + 1); pa.setX(i, x * k); pa.setZ(i, z * k); uv.setXY(i, 0.5, Math.min(1, pa.getY(i))); } g.computeVertexNormals(); return g; })();
  const volM = toon({ map: ctex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#6f9a52'); gr.addColorStop(0.55, '#7d9a58'); gr.addColorStop(0.8, '#9a8f6a'); gr.addColorStop(1, '#8a7c66'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) });
  // a few volcano cones on Java and mountains on Papua for relief
  for (const [lon, lat, s] of [[107.61, -6.76, 18], [106.98, -6.72, 20], [108.4, -7.15, 16], [110.44, -7.54, 22], [112.95, -7.94, 24], [107.73, -7.2, 15], [137.2, -4.0, 40], [139.0, -4.1, 44], [140.3, -4.4, 34], [120.2, -2.6, 30], [121.4, -1.6, 26]]) {
    const [x, z] = proj(lon, lat); const m = add(volGeo, volM, x, 1.55, z, G, false); m.scale.set(s, s * 0.34, s * (0.8 + rnd() * 0.3)); m.rotation.y = rnd() * 6; }
  // landmarks, pins, labels (scaled per shot through st.pinS)
  const marks = {}, labels = {};
  const put = (k, o) => { const [x, z] = proj(...PLACES[k]); o.position.set(x, 1.6, z); marks[k] = o; };
  put('gbla', miniGbla(G, 1)); put('monas', miniMonas(G, 1));
  for (const k of ['purwakarta', 'bekasi', 'surabaya', 'makassar', 'ambon', 'jayapura', 'stop1', 'stop2', 'bandung']) put(k, pin(G, k.startsWith('stop') ? '#ffd23a' : k === 'jayapura' ? '#1f4fa8' : '#e2342b'));
  const LBL = { gbla: 'GBLA', monas: 'MONAS', purwakarta: 'PURWAKARTA', bekasi: 'BEKASI', surabaya: 'SURABAYA', makassar: 'MAKASSAR', ambon: 'AMBON', jayapura: 'JAYAPURA', stop1: '100 KM', stop2: '3.400 KM', bandung: 'BANDUNG' };
  for (const k in LBL) labels[k] = label(marks[k], LBL[k], { bg: k.startsWith('stop') ? '#ffd23a' : '#ffffff', h: 0.045 });
  for (const k in labels) labels[k].position.y = k === 'gbla' ? 0.75 : k === 'monas' ? 4.3 : 1.85;
  // lines: one match (GBLA -> 100 km point) and one season (GBLA -> 3,400 km point)
  const sst = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const mkLine = (a, b, r, lift, hop) => { const [x0, z0] = proj(...PLACES[a]), [x1, z1] = proj(...PLACES[b]); const len = Math.hypot(x1 - x0, z1 - z0), N = hop ? 600 : 120, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, dk = t * len, hy = hop ? hop[0] * sst(hop[1], hop[2], dk) * (1 - sst(hop[3], hop[4], dk)) : 0; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, 2.2 + Math.max(Math.sin(Math.PI * t) * lift, hy), z0 + (z1 - z0) * t)); }
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 600, r, 10), m = add(g, glow('#ffd23a'), 0, 0, 0, G, false); noInk(m); const head = noInk(add(new THREE.SphereGeometry(r * (r < 1 ? 1.3 : 2.2), 16, 12), glow('#fff4b0'), 0, 0, 0, G, false)); return { c, g, m, head }; };
  const L1 = mkLine('gbla', 'stop1', 0.45, 1.5, [3.4, 0.4, 4.0, 9.5, 18]), L2 = mkLine('gbla', 'stop2', 7, 30);
  // dashed gap to the goal that was not reached (stop1 -> Monas, stop2 -> Jayapura)
  const mkGap = (a, b, r) => { const [x0, z0] = proj(...PLACES[a]), [x1, z1] = proj(...PLACES[b]); const g = grp(G); const n = 14; for (let i = 0; i < n; i += 1) { if (i % 2) continue; const t0 = i / n, t1 = (i + 1) / n, p = new THREE.Vector3(x0 + (x1 - x0) * t0, 2.3, z0 + (z1 - z0) * t0), q = new THREE.Vector3(x0 + (x1 - x0) * t1, 2.3, z0 + (z1 - z0) * t1); const m = noInk(add(cyl(r, r, p.distanceTo(q), 8), glow('#ffffff'), (p.x + q.x) / 2, 2.3, (p.z + q.z) / 2, g, false)); m.lookAt(q); m.rotateX(Math.PI / 2); } return g; };
  const gap1 = mkGap('stop1', 'monas', 0.3), gap2 = mkGap('stop2', 'jayapura', 4);
  const gapL1 = label(gap1, '±31 KM LAGI', { bg: '#ffffff', h: 0.055 }), gapL2 = label(gap2, '±290 KM LAGI', { bg: '#ffffff', h: 0.055 });
  { const [x0, z0] = proj(...PLACES.stop1), [x1, z1] = proj(...PLACES.monas); gapL1.position.set((x0 + x1) / 2, 3, (z0 + z1) / 2); }
  { const [x0, z0] = proj(...PLACES.stop2), [x1, z1] = proj(...PLACES.jayapura); gapL2.position.set((x0 + x1) / 2, 6, (z0 + z1) / 2); }
  const sn = sun(G, [proj(...PLACES.gbla)[0] - 300, 500, proj(...PLACES.gbla)[1] + 300], 2.1, 400, 3000, 4096);
  Object.assign(G.userData, { look: { hemi: ['#f4f2ea', '#6f8070', 0.92], fog: ['#d6e8f0', 3000, 26000], inkFar: 9000, sky: true, skyCols: [[0.86, 0.92, 0.97], [0.30, 0.56, 0.90]], clouds: 0.58, noDust: true, sat: 1.1, gain: '#ffffff' } });
  return finish(G, (st) => {
    const ps = st.pinS || 1; for (const k in marks) { const pk = st.pinK && st.pinK[k] !== undefined ? st.pinK[k] : 1, bo = pk <= 0 ? 0 : pk < 0.6 ? 1.25 * Math.sin((pk / 0.6) * Math.PI / 2) : 1.25 - 0.25 * Math.min(1, (pk - 0.6) / 0.4); const vis = (!st.marks || st.marks.includes(k)) && bo > 0.01; marks[k].visible = vis; marks[k].scale.setScalar(Math.max(0.001, bo) * (k === 'gbla' && st.gblaS ? st.gblaS : ps * (k === 'monas' ? 1.6 : k === 'gbla' ? 2.2 : 1))); marks[k].position.y = 1.6 + (1 - Math.min(1, pk / 0.6)) * ps * 1.2; labels[k].visible = vis && (!st.labels || st.labels.includes(k)); const ws = marks[k].scale.x, lh = (st.lblH || 0.034) / ws; labels[k].scale.set(lh * labels[k].userData.asp, lh, 1); }
    for (const [L, p] of [[L1, st.l1 ?? 0], [L2, st.l2 ?? 0]]) { L.m.visible = p > 0; L.head.visible = p > 0 && p < 0.995; L.g.setDrawRange(0, Math.floor(L.g.index.count * Math.min(1, p) / 60) * 60); if (p > 0) L.head.position.copy(L.c.getPointAt(Math.min(1, p))); }
    gap1.visible = !!st.gap1; gap2.visible = !!st.gap2; gapL1.visible = gapL2.visible = !!st.gapLbl;
    if (st.sunAt) { sn.target.position.set(st.sunAt[0], 0, st.sunAt[1]); sn.position.set(st.sunAt[0] - (st.sunExt || 300), (st.sunExt || 300) * 1.6, st.sunAt[1] + (st.sunExt || 300)); Object.assign(sn.shadow.camera, { left: -(st.sunExt || 300), right: st.sunExt || 300, top: st.sunExt || 300, bottom: -(st.sunExt || 300), far: (st.sunExt || 300) * 8 }); sn.shadow.camera.updateProjectionMatrix(); }
  });
}
export const lineAt = (G, which, p) => null;

// =====================================================================================
// SET ganti: Persib locker room
// =====================================================================================
export function ganti() {
  const G = new THREE.Group(); G.name = 'ganti';
  const tiles = ctex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = (x + y) / 32 % 2 ? '#d9dee4' : '#e6eaee'; g.fillRect(x + 1, y + 1, 30, 30); } }, [10, 6]);
  R(new THREE.PlaneGeometry(14, 10), toon({ map: tiles }), 0, 0, -3, G, -Math.PI / 2, 0, 0, false);
  const wallM = toon({ color: '#1f4fa8' });
  R(new THREE.PlaneGeometry(14, 4), wallM, 0, 2, -8, G); R(new THREE.PlaneGeometry(10, 4), wallM, -7, 2, -3, G, 0, Math.PI / 2); R(new THREE.PlaneGeometry(10, 4), wallM, 7, 2, -3, G, 0, -Math.PI / 2);
  R(new THREE.PlaneGeometry(14, 10), col('#e9eef3'), 0, 4, -3, G, Math.PI / 2, 0, 0, false);
  add(box(14, 0.5, 0.05), col('#ffd23a'), 0, 3.3, -7.97, G, false);
  // lockers with hanging blue shirts and numbers
  const nums = [1, 2, 3, 5, 7, 8, 9, 10, 11, 14, 17, 23, 41, 99];
  for (let i = 0; i < 7; i++) { const x = -6 + i * 0.9 + 3.5; if (x > 4) break; }
  for (let i = 0; i < 11; i++) { const x = -5.5 + i * 1.1; const lk = grp(G, x, 0, -7.6); add(box(1.0, 2.4, 0.6), col('#163a7e'), 0, 1.2, 0, lk); add(box(0.9, 0.06, 0.55), col('#0f2a5c'), 0, 1.55, 0.03, lk);
    const shirt = ctex(128, 128, (g, w, h) => { g.fillStyle = '#1f4fa8'; g.beginPath(); g.moveTo(30, 10); g.lineTo(98, 10); g.lineTo(124, 36); g.lineTo(104, 54); g.lineTo(98, 46); g.lineTo(98, 124); g.lineTo(30, 124); g.lineTo(30, 46); g.lineTo(24, 54); g.lineTo(4, 36); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.font = '900 52px Anton, Arial Black'; g.textAlign = 'center'; g.fillText(String(nums[i]), 64, 96); });
    const sm = R(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshToonMaterial({ map: shirt, transparent: true, alphaTest: 0.5 }), 0, 1.0, 0.32, lk, 0, 0, 0, false); sm.userData.noInk = false;
    add(box(0.9, 0.3, 0.05), col('#f4f1e8'), 0, 2.15, 0.31, lk); }
  for (const z of [3.5]) { add(box(10, 0.08, 0.5), col('#b08458'), 0, 0.48, z, G); for (const x of [-4.5, 0, 4.5]) add(box(0.08, 0.46, 0.4), col('#4a2e1a'), x, 0.23, z, G); }
  // whiteboard: 34 match tiles, ticked off (st.ticks), with a big caption (st.wb)
  const wbT = liveTex(1600, 900, (g, w, h, s) => {
    g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa3ab'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#1f4fa8'; g.font = '900 86px Anton, Arial Black'; g.textAlign = 'center'; g.fillText(s.title || 'SUPER LEAGUE · 34 LAGA', w / 2, 120);
    const n = s.ticks || 0; for (let i = 0; i < 34; i++) { const c = i % 9, r = Math.floor(i / 9), x = 130 + c * 150, y = 200 + r * 160; g.strokeStyle = '#1c120e'; g.lineWidth = 6; g.strokeRect(x, y, 120, 120);
      g.fillStyle = '#1c120e'; g.font = '700 40px Anton, Arial Black'; g.fillText(String(i + 1), x + 60, y + 74);
      if (i < n) { g.strokeStyle = '#e2342b'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 18, y + 64); g.lineTo(x + 50, y + 100); g.lineTo(x + 106, y + 20); g.stroke(); } }
    if (s.big) { g.save(); g.translate(w / 2, h * 0.36); g.rotate(-0.06); g.fillStyle = '#ffd23a'; g.strokeStyle = '#1c120e'; g.lineWidth = 12; g.font = '900 200px Anton, Arial Black'; const tw = g.measureText(s.big).width; g.beginPath(); g.roundRect(-tw / 2 - 40, -150, tw + 80, 230, 30); g.fill(); g.stroke(); g.fillStyle = '#1c120e'; g.fillText(s.big, 0, 50); g.restore(); }
  });
  const wb = grp(G, 0, 1.95, -7.0); add(box(4.6, 2.7, 0.08), col('#9aa3ab'), 0, 0, -0.05, wb); noInk(R(new THREE.PlaneGeometry(4.4, 2.5), toon({ map: wbT }), 0, 0, 0.0, wb, 0, 0, 0, false)); add(box(4.6, 0.08, 0.2), col('#9aa3ab'), 0, -1.38, 0.08, wb);
  wb.position.set(0, 2.2, -6.2);
  const lamp = new THREE.PointLight('#fff4e0', 7, 16, 1.4); lamp.position.set(0, 2.9, -3.2); G.add(lamp);
  // ceiling light panels (the room light has a visible source)
  for (const [x, z] of [[-3.5, -4.5], [0, -4.5], [3.5, -4.5], [-3.5, -1], [0, -1], [3.5, -1]]) { add(box(1.6, 0.06, 0.45), col('#c9ced4'), x, 3.95, z, G, false); noInk(add(box(1.45, 0.02, 0.32), glow('#fffaf0'), x, 3.91, z, G, false)); }
  sun(G, [3, 9, 6], 0.9, 10, 40);
  Object.assign(G.userData, { look: { hemi: ['#f4f0e8', '#3a4a6a', 1.05], fog: ['#1a2a4a', 20, 60], sky: false, noDust: false, sat: 1.12, gain: '#ffffff' } });
  return finish(G, (st) => { wbT.set(JSON.stringify(st.wb || {}), st.wb || {}); });
}
