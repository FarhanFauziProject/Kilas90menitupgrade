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
  const h = o.h || 0.05; s.scale.set(h * c.width / c.height, h, 1); s.userData.asp = c.width / c.height; s.center.set(0.5, o.below ? 1.2 : -0.25); s.renderOrder = 20; s.userData.ndSkip = true; s.userData.h0 = h; s.layers.set(1); P.add(s); return s;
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


// ---------- crowd of bean fans (instanced cards in the stands) ----------
const fanAtlas = () => ctex(1024, 768, (g, W, H) => {
  g.clearRect(0, 0, W, H); const cw = W / 8, chh = H / 4;
  const tops = ['#1f4fa8', '#1f4fa8', '#2a63c4', '#1f4fa8', '#f4f4f0', '#1f4fa8', '#173f94', '#3a75d8'];
  for (let i = 0; i < 32; i++) { const cx = (i % 8) * cw + cw / 2, cy = Math.floor(i / 8) * chh, top = tops[i % 8], up = i % 3 === 0, wave = i % 5 === 1;
    g.save(); g.translate(cx, cy); g.lineCap = 'round'; g.strokeStyle = '#1c120e';
    // arms
    g.lineWidth = 6; const ay = chh * 0.55;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * cw * 0.2, ay); if (up || (wave && sd > 0)) { g.lineTo(sd * cw * 0.34, chh * 0.32); g.lineTo(sd * cw * 0.3, chh * 0.14); } else { g.lineTo(sd * cw * 0.32, chh * 0.75); } g.stroke();
      g.fillStyle = '#1c120e'; g.beginPath(); g.arc(up || (wave && sd > 0) ? sd * cw * 0.3 : sd * cw * 0.32, up || (wave && sd > 0) ? chh * 0.14 : chh * 0.75, 5, 0, 7); g.fill(); }
    // bean body
    g.fillStyle = top; g.lineWidth = 6; g.beginPath(); g.ellipse(0, chh * 0.7, cw * 0.24, chh * 0.27, 0, 0, 7); g.fill(); g.stroke();
    if (i % 4 === 2) { g.fillStyle = '#f4f4f0'; g.fillRect(-cw * 0.2, chh * 0.5, cw * 0.4, 8); }
    // head + hair + face
    const hy = chh * 0.36, r = cw * 0.2; g.fillStyle = '#f8f6f1'; g.beginPath(); g.arc(0, hy, r, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(0, hy, r, 0, 7); g.clip(); g.fillStyle = ['#1d1410', '#2a1b14', '#3a2a20', '#1d1410'][i % 4]; if (i % 6 !== 5) g.fillRect(-r, hy - r, r * 2, r * 0.55); else { g.fillStyle = '#1f4fa8'; g.fillRect(-r, hy - r, r * 2, r * 0.7); } g.restore();
    g.lineWidth = 6; g.beginPath(); g.arc(0, hy, r, 0, 7); g.stroke();
    g.fillStyle = '#1c120e'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * r * 0.32, hy + 2, 3.2, 0, 7); g.fill(); }
    g.lineWidth = 4; g.beginPath(); if (up || wave) { g.arc(0, hy + r * 0.28, r * 0.3, 0.1 * Math.PI, 0.9 * Math.PI); } else { g.moveTo(-r * 0.2, hy + r * 0.45); g.lineTo(r * 0.2, hy + r * 0.45); } g.stroke();
    g.restore(); }
}, [1, 1]);
function crowd(G, rows, gapK = 0.15) {
  const quads = []; for (const r of rows) { const per = 4 * L2 + 2 * Math.PI * (RT1 + r.d), n = Math.floor(per / 0.72); for (let i = 0; i < n; i++) { if (rnd() < gapK) continue; quads.push([i / n + (rnd() - 0.5) * 0.3 / n, r]); } }
  const geo = new THREE.PlaneGeometry(0.62, 0.7); geo.translate(0, 0.35, 0);
  const v = new Float32Array(quads.length); quads.forEach((_, i) => { v[i] = Math.floor(rnd() * 32); });
  geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(v, 1));
  const mat = new THREE.MeshStandardMaterial({ map: fanAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aVar;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vMapUv * vec2(.125, .25) + vec2(mod(aVar, 8.) * .125, (3. - floor(aVar / 8.)) * .25);'); };
  mat.customProgramCacheKey = () => 'fanAtlas';
  const im = new THREE.InstancedMesh(geo, mat, quads.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  quads.forEach(([u, r], i) => { const [x, z] = oval(u, r.d + 0.4), cx = Math.max(-L2, Math.min(L2, x)); e.set(0, Math.atan2(cx - x, -z), 0); q.setFromEuler(e); const k = 0.9 + rnd() * 0.25; sc.set(k, k, k);
    M4.compose(new THREE.Vector3(x, r.y + 0.18, z), q, sc); im.setMatrixAt(i, M4); });
  im.castShadow = false; im.receiveShadow = true; G.add(im); return im;
}
// ---------- short 3D grass blades on the pitch around the action ----------
function grass(G, x0, x1, z0, z1, n) {
  const geo = new THREE.BufferGeometry(); const P = [-0.0065, 0, 0, 0.0065, 0, 0, 0.0, 1, 0.003];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.3, 1, 0, 0.3, 1, 0, 0.5, 1], 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute([0.18, 0.36, 0.12, 0.18, 0.36, 0.12, 0.62, 0.86, 0.42], 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, mat, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), h = 0.035 + rnd() * 0.045; e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
    M4.compose(new THREE.Vector3(x, 0.065, z), q, new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, M4); const stripe = Math.floor((x + 52.5) / 7.5) % 2; c.setRGB(0.85 + rnd() * 0.3 + stripe * 0.1, 0.9 + rnd() * 0.25 + stripe * 0.08, 0.8 + rnd() * 0.3); im.setColorAt(i, c); }
  im.castShadow = false; im.receiveShadow = true; im.userData.ndSkip = true; G.add(im); return im;
}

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
  const fans = crowd(G, [...lower.slice(0, 14), ...upper.slice(0, 16)], 0.12);
  grass(G, -50, 6, -17, 13, 420000);
  // LED boards round the pitch (glowing, slightly bloomed) and corner flags
  const ledT = ctex(2048, 128, (g, w, h) => { const P = [['#1f4fa8', '#ffffff', 'PERSIB'], ['#0b1530', '#ffd23a', 'BANDUNG'], ['#f4f6fb', '#1f4fa8', 'KILAS90MENIT'], ['#0b1530', '#7fd0ff', 'PERSIB']];
    P.forEach(([bg, fg, tx], i) => { const x0 = i * w / 4; g.fillStyle = bg; g.fillRect(x0, 0, w / 4, h); g.fillStyle = fg; g.font = '900 86px Anton, Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tx, x0 + w / 8, h / 2 + 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 4) g.fillRect(x0, y, w / 4, 1); }); }, [1, 1]);
  const led = (len, x, z, ry) => { const t = ledT.clone(); t.needsUpdate = true; t.repeat.set(len / 22, 1); const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.08, 1.08, 1.08) });
    const b = grp(G, x, 0, z, ry); add(box(len, 0.95, 0.18), col('#15171d'), 0, 0.5, -0.1, b); noInk(R(new THREE.PlaneGeometry(len, 0.82), m, 0, 0.52, 0.0, b, 0, 0, 0, false)).userData.ndSkip = false; };
  led(92, 0, -35.6, 0); led(92, 0, 35.6, Math.PI); led(40, -57, 0, Math.PI / 2); led(40, 57, 0, -Math.PI / 2);
  for (const [x, z] of [[-52.5, -34], [-52.5, 34], [52.5, -34], [52.5, 34]]) { add(cyl(0.025, 0.025, 1.5, 8), col('#f2f2ee'), x, 0.75, z, G); const fl = noInk(R(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ color: '#ffd23a', side: THREE.DoubleSide, roughness: 0.8 }), x + 0.21, 1.33, z, G, 0, 0.4, 0, false)); fl.userData.ndSkip = true; }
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
  G.userData.sun = sun(G, [-130, 150, 190], 3.3, 260, 900, 4096); G.userData.sunHome = { pos: [-130, 150, 190], ext: 260, far: 900 };
  const sunL = G.children.find((c) => c.isDirectionalLight);
  G.userData.groundY = 0.07; Object.assign(G.userData, { look: { hemi: ['#dfe8f4', '#55603f', 0.25], fog: ['#cfdeea', 600, 6000], inkFar: 4000, ink: 0, sky: true, skyCols: [[0.84, 0.91, 0.97], [0.24, 0.50, 0.88]], clouds: 0.55, noDust: true, sat: 1.18, gain: '#ffffff', bloom: 0.35, expo: 1.05, charTint: [1.04, 1.01, 0.96] } });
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

// relief terrain (tools/terrain.py): heights in km, shown with vertical exaggeration VEX
export const VEX = 3.0; let TERR = null;
function sampleGrid(T, lon, lat) { const m = T.meta, [b0, b1, b2, b3] = m.bbox, fx = (lon - b0) / (b2 - b0) * (m.nx - 1), fy = (b3 - lat) / (b3 - b1) * (m.ny - 1);
  if (!(fx >= 0 && fy >= 0 && fx <= m.nx - 1 && fy <= m.ny - 1)) return null; const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, m.nx - 1), y1 = Math.min(y0 + 1, m.ny - 1), tx = fx - x0, ty = fy - y0, h = T.h, n = m.nx;
  return (h[y0 * n + x0] * (1 - tx) + h[y0 * n + x1] * tx) * (1 - ty) + (h[y1 * n + x0] * (1 - tx) + h[y1 * n + x1] * tx) * ty; }
export function hLL(lon, lat) { if (!TERR) return 1.6; const a = sampleGrid(TERR.java, lon, lat), b = sampleGrid(TERR.indo, lon, lat); return Math.max(0, Math.max(a ?? -9, b ?? -9)) * VEX; }
export const hXZ = (x, z) => hLL(x / 110.9 + LON0, -z / 110.6 + LAT0);
function terrainMesh(G, T) {
  const m = T.meta, [b0, b1, b2, b3] = m.bbox, w = (b2 - b0) * 110.9, d = (b3 - b1) * 110.6;
  const geo = new THREE.PlaneGeometry(w, d, m.nx - 1, m.ny - 1); geo.rotateX(-Math.PI / 2);
  const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, T.h[i] * VEX); geo.computeVertexNormals();
  const tex = new THREE.Texture(T.col); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  DETAIL = DETAIL || detailT(); const rep = [w / 3.5, d / 3.5];
  mat.onBeforeCompile = (sh) => { sh.uniforms.detailMap = { value: DETAIL }; sh.uniforms.detailRep = { value: new THREE.Vector2(...rep) };
    sh.fragmentShader = 'uniform sampler2D detailMap; uniform vec2 detailRep;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(vec3(1.), texture2D(detailMap, vMapUv * detailRep).rgb * 1.25, .55);'); };
  mat.customProgramCacheKey = () => 'terrainDetail';
  const [cx, cz] = proj((b0 + b2) / 2, (b1 + b3) / 2); const mesh = add(geo, mat, cx, 0, cz, G, true); mesh.receiveShadow = true; return mesh;
}
const tileNoise = (N, cells, seed) => { // periodic value noise (tileable), returns Float32Array N*N in 0..1
  const R = (i, j) => { const x = Math.sin(((i % cells + cells) % cells) * 127.1 + ((j % cells + cells) % cells) * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x); };
  const out = new Float32Array(N * N), cs = N / cells;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / cs, fy = y / cs, i = Math.floor(fx), j = Math.floor(fy); let tx = fx - i, ty = fy - j; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    out[y * N + x] = (R(i, j) * (1 - tx) + R(i + 1, j) * tx) * (1 - ty) + (R(i, j + 1) * (1 - tx) + R(i + 1, j + 1) * tx) * ty; }
  return out; };
const fbmTile = (N, base, oct, seed) => { const H = new Float32Array(N * N); let a = 0.5, t = 0; for (let o = 0; o < oct; o++) { const n = tileNoise(N, base << o, seed + o); for (let i = 0; i < H.length; i++) H[i] += n[i] * a; t += a; a *= 0.5; } for (let i = 0; i < H.length; i++) H[i] /= t; return H; };
const rippleN = () => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  const H = fbmTile(N, 6, 5, 3), K = 10;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x], l = Math.hypot(dx * K, dy * K, 1), i = (y * N + x) * 4;
    im.data[i] = (-dx * K / l * .5 + .5) * 255; im.data[i + 1] = (-dy * K / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// fine land detail (grass/fields/forest speckle), multiplied over the terrain colour at close range
const detailT = () => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  const A = fbmTile(N, 8, 5, 9), B = fbmTile(N, 32, 3, 17);
  for (let i = 0; i < N * N; i++) { const v = 0.78 + 0.32 * A[i] + 0.22 * (B[i] - 0.5); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.max(0, Math.min(255, v * 200)); im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let DETAIL = null;
export function peta(DATA, TER) {
  const G = new THREE.Group(); G.name = 'peta';
  TERR = TER; terrainMesh(G, TER.java); terrainMesh(G, TER.indo);
  { const m = TER.indo.meta, [b0, b1, b2, b3] = m.bbox, S = 30000, x0 = (b0 - LON0) * 110.9, x1 = (b2 - LON0) * 110.9;
    const seaTex = new THREE.Texture(TER.indo.sea); seaTex.colorSpace = THREE.SRGBColorSpace; seaTex.wrapS = seaTex.wrapT = THREE.ClampToEdgeWrapping; seaTex.anisotropy = 8; seaTex.needsUpdate = true;
    seaTex.repeat.set(S / (x1 - x0), S / ((b3 - b1) * 110.6)); seaTex.offset.set((-S / 2 - x0) / (x1 - x0), ((-S / 2) / 110.6 + LAT0 - b1) / (b3 - b1));
    const rn = rippleN(); rn.repeat.set(S / 26, S / 26);
    const sea = R(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: seaTex, normalMap: rn, normalScale: new THREE.Vector2(0.32, 0.32), roughness: 0.2, metalness: 0, envMapIntensity: 1.1 }), 0, 0, 0, G, -Math.PI / 2, 0, 0, false); sea.receiveShadow = true; }
  // landmarks, pins, labels (scaled per shot through st.pinS)
  const marks = {}, labels = {};
  const put = (k, o) => { const [x, z] = proj(...PLACES[k]); const y = hLL(...PLACES[k]) + 0.05; o.position.set(x, y, z); o.userData.y0 = y; marks[k] = o; };
  put('gbla', miniGbla(G, 1)); put('monas', miniMonas(G, 1));
  for (const k of ['purwakarta', 'bekasi', 'surabaya', 'makassar', 'ambon', 'jayapura', 'stop1', 'stop2', 'bandung']) put(k, pin(G, k.startsWith('stop') ? '#ffd23a' : k === 'jayapura' ? '#1f4fa8' : '#e2342b'));
  const LBL = { gbla: 'GBLA', monas: 'MONAS', purwakarta: 'PURWAKARTA', bekasi: 'BEKASI', surabaya: 'SURABAYA', makassar: 'MAKASSAR', ambon: 'AMBON', jayapura: 'JAYAPURA', stop1: '100 KM', stop2: '3.400 KM', bandung: 'BANDUNG' };
  for (const k in LBL) labels[k] = label(marks[k], LBL[k], { bg: k.startsWith('stop') ? '#ffd23a' : '#ffffff', h: 0.045 });
  for (const k in labels) labels[k].position.y = k === 'gbla' ? 0.75 : k === 'monas' ? 4.3 : 1.85;
  // lines: one match (GBLA -> 100 km point) and one season (GBLA -> 3,400 km point)
  const sst = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const mkLine = (a, b, r, lift, hop) => { const [x0, z0] = proj(...PLACES[a]), [x1, z1] = proj(...PLACES[b]); const len = Math.hypot(x1 - x0, z1 - z0), N = hop ? 600 : 120, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, dk = t * len, hy = hop ? hop[0] * sst(hop[1], hop[2], dk) * (1 - sst(hop[3], hop[4], dk)) : 0; const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t, gy = hXZ(px, pz), g0 = hLL(...PLACES[a]); pts.push(new THREE.Vector3(px, Math.max(gy + 0.55, g0 + 0.55 + hy * 1.25) + Math.sin(Math.PI * t) * lift, pz)); }
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 600, r, 10), m = add(g, glow('#ffd23a'), 0, 0, 0, G, false); noInk(m); const head = noInk(add(new THREE.SphereGeometry(r * (r < 1 ? 1.3 : 2.2), 16, 12), glow('#fff4b0'), 0, 0, 0, G, false)); return { c, g, m, head }; };
  const L1 = mkLine('gbla', 'stop1', 0.45, 1.5, [3.4, 0.4, 4.0, 9.5, 18]), L2 = mkLine('gbla', 'stop2', 7, 30);
  // dashed gap to the goal that was not reached (stop1 -> Monas, stop2 -> Jayapura)
  const mkGap = (a, b, r) => { const [x0, z0] = proj(...PLACES[a]), [x1, z1] = proj(...PLACES[b]); const g = grp(G); const n = 14; for (let i = 0; i < n; i += 1) { if (i % 2) continue; const t0 = i / n, t1 = (i + 1) / n, p = new THREE.Vector3(x0 + (x1 - x0) * t0, 0, z0 + (z1 - z0) * t0), q = new THREE.Vector3(x0 + (x1 - x0) * t1, 0, z0 + (z1 - z0) * t1); p.y = hXZ(p.x, p.z) + r * 2 + 0.3; q.y = hXZ(q.x, q.z) + r * 2 + 0.3; const m = noInk(add(cyl(r, r, p.distanceTo(q), 8), glow('#ffffff'), (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, g, false)); m.lookAt(q); m.rotateX(Math.PI / 2); } return g; };
  const gap1 = mkGap('stop1', 'monas', 0.3), gap2 = mkGap('stop2', 'jayapura', 4);
  const gapL1 = label(gap1, '±31 KM LAGI', { bg: '#ffffff', h: 0.055 }), gapL2 = label(gap2, '±290 KM LAGI', { bg: '#ffffff', h: 0.055 });
  { const [x0, z0] = proj(...PLACES.stop1), [x1, z1] = proj(...PLACES.monas); gapL1.position.set((x0 + x1) / 2, hXZ((x0 + x1) / 2, (z0 + z1) / 2) + 2.5, (z0 + z1) / 2); }
  { const [x0, z0] = proj(...PLACES.stop2), [x1, z1] = proj(...PLACES.jayapura); gapL2.position.set((x0 + x1) / 2, hXZ((x0 + x1) / 2, (z0 + z1) / 2) + 6, (z0 + z1) / 2); }
  const sn = sun(G, [proj(...PLACES.gbla)[0] - 300, 500, proj(...PLACES.gbla)[1] + 300], 2.1, 400, 3000, 4096);
  Object.assign(G.userData, { look: { hemi: ['#f4f2ea', '#6f8070', 0.3], fog: ['#d6e8f0', 3000, 26000], inkFar: 9000, ink: 0, sky: true, skyCols: [[0.86, 0.92, 0.97], [0.30, 0.56, 0.90]], clouds: 0.58, noDust: true, sat: 1.15, gain: '#ffffff', bloom: 0.3, expo: 1.05, charTint: [1.05, 1.02, 0.96] } });
  return finish(G, (st) => {
    const ps = st.pinS || 1; for (const k in marks) { const pk = st.pinK && st.pinK[k] !== undefined ? st.pinK[k] : 1, bo = pk <= 0 ? 0 : pk < 0.6 ? 1.25 * Math.sin((pk / 0.6) * Math.PI / 2) : 1.25 - 0.25 * Math.min(1, (pk - 0.6) / 0.4); const vis = (!st.marks || st.marks.includes(k)) && bo > 0.01; marks[k].visible = vis; marks[k].scale.setScalar(Math.max(0.001, bo) * (k === 'gbla' && st.gblaS ? st.gblaS : ps * (k === 'monas' ? 1.6 : k === 'gbla' ? 2.2 : 1))); marks[k].position.y = marks[k].userData.y0 + (1 - Math.min(1, pk / 0.6)) * ps * 1.2; labels[k].visible = vis && (!st.labels || st.labels.includes(k)); const ws = marks[k].scale.x, lh = (st.lblH || 0.034) / ws; labels[k].scale.set(lh * labels[k].userData.asp, lh, 1); }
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
  // ---- materials (Ricks-style interior: warm wood, painted blue block walls, pools of warm light) ----
  const wood = ctex(1024, 1024, (g, w, h) => { const ph = 64; for (let y = 0; y < h; y += ph) { let x = -((y / ph) * 337 % 400);
      while (x < w) { const L = 300 + rnd() * 380, c = ['#9c6337', '#a96d3c', '#8f5a31', '#b07746', '#98602f'][Math.floor(rnd() * 5)]; g.fillStyle = c; g.fillRect(x, y, L, ph);
        g.strokeStyle = 'rgba(60,30,10,.22)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { const yy = y + 8 + rnd() * (ph - 16); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + L * 0.3, yy + (rnd() - 0.5) * 10, x + L * 0.7, yy + (rnd() - 0.5) * 10, x + L, yy + (rnd() - 0.5) * 6); g.stroke(); }
        g.fillStyle = 'rgba(40,20,8,.55)'; g.fillRect(x, y, 3, ph); x += L; }
      g.fillStyle = 'rgba(30,15,5,.6)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,230,190,.10)'; g.fillRect(0, y + 3, w, 3); } }, [4, 3]);
  const floorM = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.42, metalness: 0 });
  R(new THREE.PlaneGeometry(14, 10), floorM, 0, 0, -3, G, -Math.PI / 2, 0, 0, false);
  const blocks = ctex(1024, 1024, (g, w, h) => { g.fillStyle = '#2b5cb8'; g.fillRect(0, 0, w, h); const bw = 256, bh = 128;
    for (let y = 0; y < h; y += bh) for (let x = -(y / bh % 2) * bw / 2; x < w; x += bw) { const v = (rnd() - 0.5) * 18; g.fillStyle = `rgb(${38 + v},${86 + v},${178 + v})`; g.fillRect(x + 6, y + 6, bw - 12, bh - 12);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 6, y + 6, bw - 12, 10); g.fillStyle = 'rgba(0,0,40,.12)'; g.fillRect(x + 6, y + bh - 16, bw - 12, 10); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,40'},${0.05 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 9, 3 + rnd() * 9); } }, [3.5, 1]);
  const panel = ctex(512, 256, (g, w, h) => { for (let x = 0; x < w; x += 64) { const v = (rnd() - 0.5) * 16; g.fillStyle = `rgb(${92 + v},${56 + v * 0.6},${30 + v * 0.4})`; g.fillRect(x, 0, 64, h); g.fillStyle = 'rgba(30,14,4,.55)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,220,170,.08)'; g.fillRect(x + 4, 0, 4, h); } }, [7, 1]);
  const wallBlue = new THREE.MeshStandardMaterial({ map: blocks, roughness: 0.9 }), wallLow = new THREE.MeshStandardMaterial({ map: panel, roughness: 0.6 });
  const wall = (w, x, z, ry) => { const g = grp(G, x, 0, z, ry); R(new THREE.PlaneGeometry(w, 2.9), wallBlue, 0, 2.55, 0, g, 0, 0, 0, false); R(new THREE.PlaneGeometry(w, 1.1), wallLow, 0, 0.55, 0.01, g, 0, 0, 0, false);
    add(box(w, 0.08, 0.1), col('#3b2414'), 0, 1.12, 0.05, g, false); add(box(w, 0.16, 0.06), col('#ffd23a'), 0, 2.75, 0.03, g, false); return g; };
  wall(14, 0, -8, 0); wall(10, -7, -3, Math.PI / 2); wall(10, 7, -3, -Math.PI / 2);
  R(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: wood, color: '#8a7a70', roughness: 0.7 }), 0, 4, -3, G, Math.PI / 2, 0, 0, false);
  for (let i = 0; i < 7; i++) add(box(0.16, 0.18, 10), col('#5a3820'), -6 + i * 2, 3.91, -3, G, false);
  // ---- wooden lockers with hanging shirts, name plates, towels and boots ----
  const nums = [1, 2, 3, 5, 7, 8, 9, 10, 11, 14, 17, 23, 41, 99];
  const shirtTex = (n) => ctex(128, 128, (g, w, h) => { g.fillStyle = '#1f4fa8'; g.beginPath(); g.moveTo(30, 10); g.lineTo(98, 10); g.lineTo(124, 36); g.lineTo(104, 54); g.lineTo(98, 46); g.lineTo(98, 124); g.lineTo(30, 124); g.lineTo(30, 46); g.lineTo(24, 54); g.lineTo(4, 36); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.font = '900 52px Anton, Arial Black'; g.textAlign = 'center'; g.fillText(String(n), 64, 96); });
  const lockerRow = (n, x0, z, ry, step) => { for (let i = 0; i < n; i++) { const lk = grp(G, 0, 0, 0, ry); const lx = x0 + i * step; lk.position.set(ry ? (ry > 0 ? -6.62 : 6.62) : lx, 0, ry ? lx : z);
    add(box(1.0, 2.5, 0.62), col('#7a4a26'), 0, 1.25, 0, lk); add(box(0.84, 1.95, 0.05), col('#2a170c'), 0, 1.2, 0.26, lk);
    add(box(0.86, 0.05, 0.5), col('#8f5a31'), 0, 1.95, 0.05, lk); add(box(0.86, 0.05, 0.5), col('#8f5a31'), 0, 0.3, 0.05, lk);
    const sm = R(new THREE.PlaneGeometry(0.74, 0.74), new THREE.MeshStandardMaterial({ map: shirtTex(nums[(i + (ry ? 5 : 0)) % nums.length]), transparent: true, alphaTest: 0.5, roughness: 0.9 }), 0, 1.3, 0.3, lk, 0, 0, (rnd() - 0.5) * 0.06, false);
    add(box(0.5, 0.13, 0.03), col('#efe6cf'), 0, 2.32, 0.32, lk, false);
    if (i % 3 === 1) add(box(0.16, 0.7, 0.05), col('#f2f2ee'), 0.36, 1.0, 0.33, lk, false);
    for (const bx of [-0.14, 0.14]) add(box(0.12, 0.08, 0.26), col('#22222b'), bx, 0.37, 0.12, lk, false); } };
  lockerRow(11, -5.5, -7.6, 0, 1.1); lockerRow(6, -6.2, 0, Math.PI / 2, 1.1); lockerRow(6, -6.2, 0, -Math.PI / 2, 1.1);
  // benches in front of the lockers
  for (const [x, z, w, ry] of [[0, -6.85, 11.5, 0], [-6.0, -3.3, 6.2, Math.PI / 2], [6.0, -3.3, 6.2, Math.PI / 2], [0, 3.5, 10, 0]]) { const b = grp(G, x, 0, z, ry); add(box(w, 0.07, 0.42), col('#b07a46'), 0, 0.46, 0, b); for (const lx of [-w / 2 + 0.4, 0, w / 2 - 0.4]) add(box(0.08, 0.44, 0.34), col('#3b2414'), lx, 0.22, 0, b); }
  // props: water bottles, a ball net, cones, a wall clock
  for (let i = 0; i < 6; i++) { const bt = add(cyl(0.04, 0.045, 0.24, 12), col(i % 2 ? '#2b7bd6' : '#f2f2ee'), -4 + i * 1.6 + rnd() * 0.3, 0.62, -6.8 + (rnd() - 0.5) * 0.15, G); add(cyl(0.025, 0.025, 0.05, 10), col('#1c1c1c'), bt.position.x, 0.765, bt.position.z, G, false); }
  const ballT = ctex(512, 256, (g, w, h) => { g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    g.fillStyle = '#1c1c22'; for (const [x, y, z] of V) { const l = Math.hypot(x, y, z), lat = Math.asin(y / l), lon = Math.atan2(z, x); for (const off of [-w, 0, w]) { const cx = (lon / (2 * Math.PI) + 0.5) * w + off, cy = (0.5 - lat / Math.PI) * h, sx = 30 / Math.max(0.35, Math.cos(lat)); g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 2 * Math.PI / 5 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * sx, cy + Math.sin(a) * 30); } g.closePath(); g.fill(); } } });
  const ballM = new THREE.MeshStandardMaterial({ map: ballT, roughness: 0.45 });
  for (const [x, y, z] of [[-5.9, 0.11, -6.2], [-5.65, 0.11, -6.05], [-5.8, 0.11, -5.8], [-5.75, 0.31, -6.0], [-5.5, 0.11, -6.35]]) R(new THREE.SphereGeometry(0.11, 24, 16), ballM, x, y, z, G, rnd() * 3, rnd() * 3, 0);
  for (let i = 0; i < 4; i++) add(cyl(0.02, 0.13, 0.26, 16), col('#ff7a1a'), 5.6, 0.13 + i * 0.07, -5.9, G);
  const clockT = ctex(256, 256, (g, w, h) => { g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#1c120e'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); g.stroke(); }
    g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 - 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 10, 128 - 85); g.stroke(); });
  noInk(R(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ map: clockT, roughness: 0.5 }), 6.97, 3.25, -5.0, G, 0, -Math.PI / 2, 0, false));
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
  // whiteboard on a mobile stand
  for (const x of [-2.15, 2.15]) { add(box(0.07, 2.2, 0.07), col('#8d969e'), x, 1.1, -6.2, G); add(box(0.07, 0.07, 0.9), col('#8d969e'), x, 0.06, -6.2, G); for (const z of [-6.6, -5.8]) add(cyl(0.05, 0.05, 0.05, 12), col('#1c1c22'), x, 0.04, z, G, false); }
  // warm pendant lamps (visible sources) and their light
  for (const [x, z] of [[-1.15, -4.6], [1.15, -4.6], [0, -1.6]]) { add(cyl(0.012, 0.012, 0.42, 6), col('#1c1c22'), x, 3.79, z, G, false); add(new THREE.CylinderGeometry(0.12, 0.42, 0.3, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#1e5a46', roughness: 0.45, metalness: 0.3, side: THREE.FrontSide }), x, 3.45, z, G, false);
    noInk(add(new THREE.CylinderGeometry(0.115, 0.41, 0.29, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe2a8', side: THREE.BackSide }), x, 3.45, z, G, false));
    noInk(add(new THREE.SphereGeometry(0.09, 16, 12), glow('#fff6dc'), x, 3.33, z, G, false)); const pl = new THREE.PointLight('#ffcf8a', 7, 9, 1.5); pl.position.set(x, 3.2, z); G.add(pl); }
  // a high window on the left wall: cool daylight beam, a bright patch on the floor
  const win = grp(G, -6.98, 3.05, -3.4, Math.PI / 2); noInk(R(new THREE.PlaneGeometry(1.6, 0.8), glow('#eaf6ff'), 0, 0, 0, win, 0, 0, 0, false)); for (const x of [-0.8, -0.27, 0.27, 0.8]) add(box(0.05, 0.84, 0.06), col('#2a170c'), x, 0, 0.02, win, false); add(box(1.66, 0.06, 0.06), col('#2a170c'), 0, 0.42, 0.02, win, false); add(box(1.66, 0.06, 0.06), col('#2a170c'), 0, -0.42, 0.02, win, false);
  const beamT = ctex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const beamM = new THREE.MeshBasicMaterial({ map: beamT, color: '#cfe6ff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = noInk(R(new THREE.CylinderGeometry(0.55, 0.95, 4.6, 32, 1, true), beamM, -5.4, 1.7, -3.4, G, 0, 0, 0.62, false)); beam.userData.ndSkip = true;
  const patchT = ctex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.6, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (const x of [85, 171]) { g.clearRect(x - 5, 0, 10, h); } });
  const patch = noInk(R(new THREE.PlaneGeometry(2.4, 1.3), new THREE.MeshBasicMaterial({ map: patchT, color: '#dcecff', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), -3.9, 0.012, -3.4, G, -Math.PI / 2, 0, 0, false)); patch.userData.ndSkip = true;
  sun(G, [-9, 7, -1], 1.1, 10, 40);
  Object.assign(G.userData, { look: { hemi: ['#ffe6c4', '#26304c', 0.2], fog: ['#1a2440', 20, 60], ink: 0, sky: false, envCols: [[0.95, 0.82, 0.62], [0.22, 0.28, 0.45]], noDust: false, sat: 1.2, gain: '#ffffff', bloom: 0.5, expo: 1.05, charTint: [1.03, 0.96, 0.88] } });
  return finish(G, (st) => { wbT.set(JSON.stringify(st.wb || {}), st.wb || {}); });
}
