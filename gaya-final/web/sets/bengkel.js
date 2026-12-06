// "Bengkel Ujang" — the world of the Ujang version of "Gaji Ronaldo = berapa Aerox?" (Kilas90Menit). Afternoon in a small
// Indonesian town: Ujang's roadside workshop + scooter dealer (open front, chalkboard stand, tool wall, shelves, tyres), the paved
// yard beside it that fills up with bikes, a two-lane street with shop-houses (ruko) across it, concrete poles and cables;
// far away a grid of 30 football pitches (the "28 lapangan" aerial) and a toll road with the queue of bikes (Tol Cipali).
// Poly Haven CC0 models and textures; the bikes (gf/skuter.js), the truck, buildings and boards are built here.
// Zones: K workshop (0,0,0): street along x at z 6..13, workshop x -5..5 z -8..0, yard x 6..32 z -22..4 · G pitch grid (2000,0,-2000) · R toll road z = 3000
import { stylTex, STYL_ROUGH } from '../gf/stylize.js';
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, rng, sun, Merger } from './util.js';
import { place, size } from './models.js';
import { skuter, crowd, drawTop, SK } from '../gf/skuter.js';

const R = rng(2027), rr = (a, b) => a + (b - a) * R();
const TEX = {};
const PBR = ['concrete', 'rectangular_paving', 'hexagonal_concrete_paving', 'white_stucco', 'grey_roof_01', 'painted_plaster_wall', 'corrugated_iron_02',
  'red_brick', 'painted_worn_brick', 'white_plaster_02', 'rusty_painted_metal', 'clay_roof_tiles', 'brown_planks_05', 'blue_painted_planks'];
export async function preloadTex() {
  const L = new THREE.TextureLoader(), jobs = [];
  const set = (k, t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; TEX[k] = t; };
  for (const id of PBR) for (const k of ['diff', 'nor', 'rough']) jobs.push(L.loadAsync(`tex/${id}_${k}.jpg`).then((t) => set(id + ':' + k, t, k === 'diff')));
  for (const id of ['asphalt', 'grass', 'grass2']) jobs.push(L.loadAsync(`tex/${id}_diff.jpg`).then((t) => set(id + ':diff', t, true)));
  await Promise.all(jobs);
}
// R8: surfaces use the stylized painted textures (gf/stylize.js) instead of the photo scans; the scan's normal map stays
// at a fraction of its strength for a little relief, its roughness map is dropped (even, art-directed sheen). The old
// colour tints were made for the scans: with the stylized maps the palette lives in stylize.js, so tints are ignored.
const STYLIZE = !new URLSearchParams(location.search).has('nostyle');   // &nostyle=1: the old scans (for A/B environment comparison)
function pbr(id, rep = [1, 1], o = {}) {
  const c = (k) => { const t = TEX[id + ':' + k]; if (!t) return null; const n = t.clone(); n.needsUpdate = true; n.repeat.set(...rep); if (o.rot) { n.center.set(0.5, 0.5); n.rotation = o.rot; } return n; };
  const st = STYLIZE && stylTex(id);
  if (st) { const k = st.userData.k || 1, cl = (t) => { const m = t.clone(); m.needsUpdate = true; m.repeat.set(rep[0] * k, rep[1] * k); if (o.rot) { m.center.set(0.5, 0.5); m.rotation = o.rot; } return m; };
    const m = cl(st), rm = st.userData.rough ? cl(st.userData.rough) : null;   // R9: a painted roughness map (oil stains are smoother)
    return new THREE.MeshStandardMaterial({ map: m, roughnessMap: rm, normalMap: c('nor'), color: o.styColor || '#ffffff', roughness: rm ? 1 : STYL_ROUGH[id] ?? 0.9, metalness: o.metal ?? 0,
      normalScale: new THREE.Vector2(0.22 * (o.ns ?? 1), 0.22 * (o.ns ?? 1)), side: o.side || THREE.FrontSide }); }
  return new THREE.MeshStandardMaterial({ map: c('diff'), normalMap: c('nor'), roughnessMap: c('rough'), color: o.color || '#ffffff', roughness: o.rough ?? 0.95, metalness: o.metal ?? 0,
    normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), side: o.side || THREE.FrontSide });
}
// R11 perf: static props built into a temp group are merged into one mesh per material (the kampung went from ~330 draw
// calls to a handful); shadows and materials stay exactly as built
function mergeStatic(G, par) { G.updateMatrixWorld(true); const by = new Map();
  G.traverse((o) => { if (!o.isMesh) return; if (!by.has(o.material)) by.set(o.material, { M: new Merger(), cast: false }); const e = by.get(o.material); e.M.add(o.geometry, o.matrixWorld); e.cast ||= o.castShadow; });
  for (const [m, e] of by) { const me = new THREE.Mesh(e.M.build(), m); me.castShadow = e.cast; me.receiveShadow = true; par.add(me); } }
const box = (par, w, h, d, m, x, y, z, ry = 0) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); b.rotation.y = ry; par.add(b); return b; };
const cyl = (par, r0, r1, h, m, x, y, z, seg = 12) => { const c = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z); par.add(c); return c; };
function flat(par, w, d, m, x, z, y = 0, ry = 0) { const p = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, { cast: false }); p.rotation.set(-Math.PI / 2, 0, ry); par.add(p); return p; }
// a flat printed / painted panel (signs, posters, murals): facing +z before ry
function panel(par, w, h, tex, x, y, z, ry = 0, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.8, transparent: !!o.alpha, alphaTest: o.alpha ? 0.4 : 0, emissive: o.em ? '#ffffff' : '#000000', emissiveMap: o.em ? tex : null, emissiveIntensity: o.em || 0, polygonOffset: !!o.decal, polygonOffsetFactor: o.decal ? -2 : 0 });
  const p = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, { cast: !!o.cast }); p.rotation.y = ry; par.add(p); if (o.alpha) p.userData.ndSkip = !!o.ndSkip; return p;
}

// ---------------- painted textures ----------------
const SIGN_FONT = (px, w = 900) => `${w} ${px}px Montserrat`;
function signTex() {   // the workshop's painted name board
  return canvasTex(2048, 360, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1f4fb4'); gr.addColorStop(1, '#173c8c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd84a'; g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, w, 14);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = SIGN_FONT(150); g.fillText('BENGKEL UJANG', w / 2, 140);
    g.fillStyle = '#ffd84a'; g.font = SIGN_FONT(64, 800); g.fillText('SERVIS  •  SPAREPART  •  DEALER SKUTER', w / 2, 275);
    const r = rng(11); g.globalAlpha = 0.18; for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 2, 2); } g.globalAlpha = 1;
  });
}
// Ronaldo appears only as a shirt: the back of a yellow-and-blue jersey, number 7, the name; no face, no club badge
export function drawJersey(g, w, h, o = {}) {
  const cx = w / 2, top = h * 0.08, sh = w * 0.42;
  g.save(); g.fillStyle = o.bg || 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
  const body = () => { g.beginPath(); g.moveTo(cx - sh * 0.62, top + h * 0.02); g.lineTo(cx - sh * 1.18, top + h * 0.2); g.lineTo(cx - sh * 1.0, top + h * 0.37); g.lineTo(cx - sh * 0.78, top + h * 0.31);
    g.lineTo(cx - sh * 0.76, h * 0.95); g.lineTo(cx + sh * 0.76, h * 0.95); g.lineTo(cx + sh * 0.78, top + h * 0.31); g.lineTo(cx + sh * 1.0, top + h * 0.37); g.lineTo(cx + sh * 1.18, top + h * 0.2);
    g.lineTo(cx + sh * 0.62, top + h * 0.02); g.quadraticCurveTo(cx, top + h * 0.07, cx - sh * 0.62, top + h * 0.02); g.closePath(); };
  g.fillStyle = '#f6cf1f'; body(); g.fill();
  g.save(); body(); g.clip(); g.fillStyle = '#1d47b0'; g.fillRect(cx - sh * 1.3, top + h * 0.17, sh * 0.6, h * 0.25); g.fillRect(cx + sh * 0.7, top + h * 0.17, sh * 0.6, h * 0.25);
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 9; i++) g.fillRect(cx - sh + i * sh * 0.25, top, sh * 0.06, h); g.restore();
  g.lineWidth = w * 0.012; g.strokeStyle = o.ink || '#1c1517'; g.lineJoin = 'round'; body(); g.stroke();
  g.fillStyle = '#1d47b0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${h * 0.11}px Anton`; g.fillText('RONALDO', cx, top + h * 0.27);
  g.font = `400 ${h * 0.42}px Anton`; g.fillText('7', cx, top + h * 0.6);
  g.restore();
}
function muralTex() { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, w, h); drawJersey(g, w, h * 0.92);
  g.fillStyle = '#c0392b'; g.font = '400 64px Anton'; g.textAlign = 'center'; g.fillText('SIUUU!', w / 2, h * 0.96);
  const r = rng(3); g.globalAlpha = 0.16; for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? '#5a4a3a' : '#fff'; g.fillRect(r() * w, r() * h, 3, 3); } g.globalAlpha = 1; }); }
function posterTex() { return canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#16223f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd84a'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18);
  drawJersey(g, w, h * 0.86); g.fillStyle = '#ffffff'; g.font = '400 58px Anton'; g.textAlign = 'center'; g.fillText('CR7 FANS BENGKEL', w / 2, h - 50); }); }
function oilStain() { return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 14; i++) { const x = w / 2 + (r() - 0.5) * w * 0.5, y = h / 2 + (r() - 0.5) * h * 0.4, rad = w * (0.08 + r() * 0.16);
  const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(20,18,16,.55)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } }); }
function streetTex() {   // two-lane town street: worn asphalt, dashed centre line, faded edge lines; u along the street
  return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5b5b5d'; g.fillRect(0, 0, w, h); const r = rng(17);
    for (let i = 0; i < 9000; i++) { const v = 40 + r() * 90; g.fillStyle = `rgba(${v},${v},${v + 4},.22)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(25,25,28,.16)'; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 50, 6 + r() * 16, r() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(238,236,228,.88)'; for (let x = 0; x < w; x += 128) g.fillRect(x, h / 2 - 5, 64, 10);
    g.fillStyle = 'rgba(238,236,228,.6)'; g.fillRect(0, 12, w, 6); g.fillRect(0, h - 18, w, 6);
  }, { repeat: [18, 1] });
}
function rukoSign(txt, bg, fg) { return canvasTex(1024, 200, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.font = SIGN_FONT(96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); }); }
function grassStripes() {
  return canvasTex(1024, 1024, (g, W, H) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#4f8a35' : '#5b9a3c'; g.fillRect(0, i * H / 16, W, H / 16 + 1); }
    const r = rng(5); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${30 + r() * 40},${70 + r() * 60},${20 + r() * 30},.35)`; g.fillRect(r() * W, r() * H, 2, 3); } });
}
function pitchLines(L = 105, Wd = 68, mg = 6, num = null) {   // white markings of a 105 x 68 pitch (+ margin), optional big painted number
  const pw = 2048, ph = Math.round(pw * (L + 2 * mg) / (Wd + 2 * mg)), ppm = pw / (Wd + 2 * mg);
  return canvasTex(pw, ph, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(250,250,245,.95)'; g.lineWidth = 0.12 * ppm; const X = (x) => (x + Wd / 2 + mg) * ppm, Y = (y) => (y + L / 2 + mg) * ppm;
    g.strokeRect(X(-Wd / 2), Y(-L / 2), Wd * ppm, L * ppm); g.beginPath(); g.moveTo(X(-Wd / 2), Y(0)); g.lineTo(X(Wd / 2), Y(0)); g.stroke();
    g.beginPath(); g.arc(X(0), Y(0), 9.15 * ppm, 0, 7); g.stroke();
    for (const s of [-1, 1]) { const gl = s * L / 2; g.strokeRect(X(-20.16), Math.min(Y(gl), Y(gl - s * 16.5)), 40.32 * ppm, 16.5 * ppm); g.strokeRect(X(-9.16), Math.min(Y(gl), Y(gl - s * 5.5)), 18.32 * ppm, 5.5 * ppm); }
    // R11: the rest of a real pitch: centre spot, penalty spots, the D arcs, corner arcs
    g.fillStyle = 'rgba(250,250,245,.95)'; for (const y of [0, -L / 2 + 11, L / 2 - 11]) { g.beginPath(); g.arc(X(0), Y(y), 0.3 * ppm, 0, 7); g.fill(); }
    for (const s of [-1, 1]) { const py = Y(s * (L / 2 - 11)), a0 = Math.acos(5.5 / 9.15); g.beginPath(); if (s < 0) g.arc(X(0), py, 9.15 * ppm, a0, Math.PI - a0); else g.arc(X(0), py, 9.15 * ppm, Math.PI + a0, 2 * Math.PI - a0); g.stroke(); }
    for (const [cx, cy, a] of [[-1, -1, 0], [1, -1, Math.PI / 2], [1, 1, Math.PI], [-1, 1, -Math.PI / 2]]) { g.beginPath(); g.arc(X(cx * Wd / 2), Y(cy * L / 2), 1 * ppm, a, a + Math.PI / 2); g.stroke(); }
    if (num !== null) { const nx = X(-Wd / 2) + 1.2 * ppm, ny = Y(-L / 2) - 1.2 * ppm; g.font = `400 ${7 * ppm}px Anton`; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.lineWidth = 0.6 * ppm; g.strokeStyle = 'rgba(20,20,20,.55)'; g.strokeText(String(num), nx, ny);
      g.fillStyle = 'rgba(255,232,120,.98)'; g.fillText(String(num), nx, ny); }
  });
}
// tiny bikes seen from above, packed in 0.75 x 2.0 m bays: the carpet for pitches seen from the sky (tile = 15 m x 16 m)
function carpetTex() {
  return canvasTex(1024, 1092, (g, w, h) => { const cols = 20, rows = 8, cw = w / cols, ch = h / rows, r = rng(3), ppm = h / 16;
    g.fillStyle = '#5a5751'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) drawTop(g, i * cw + cw / 2 + (r() - 0.5) * 2, j * ch + ch / 2 + (r() - 0.5) * 4, ppm * 0.92, Math.PI / 2 + (r() - 0.5) * 0.12);
  });
}
function tollTex() {   // six-lane toll road (z across): lanes, dashed lines, edge lines; u along the road
  return canvasTex(512, 1024, (g, w, h) => { const ppm = h / 32;
    g.fillStyle = '#4c4d51'; g.fillRect(0, 0, w, h); const r = rng(7); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 20 : 120},${r() < 0.5 ? 20 : 120},${r() < 0.5 ? 25 : 125},.18)`; g.fillRect(r() * w, r() * h, 2, 2); }
    const Y = (z) => (z + 16) * ppm;
    g.fillStyle = '#f2f0ea'; for (const z of [-12.2, -1.4, 1.4, 12.2]) g.fillRect(0, Y(z) - 4, w, 8);
    for (const z of [-8.6, -5.0, 5.0, 8.6]) for (let x = 0; x < w; x += 128) g.fillRect(x, Y(z) - 3, 64, 6);
    g.fillStyle = '#efe7d2'; g.fillRect(0, Y(-0.9), w, 0.4 * ppm); g.fillRect(0, Y(0.5), w, 0.4 * ppm);
  }, { repeat: [1, 1] });
}

// ---------------- the chalkboard stand (in-world text: hook, sums, poll) ----------------
export const BW = 1240, BH = 1570;
const CHALK = '#f4f1e6', CHALKY = '#ffd84a';
function chalkLine(g, txt, x, y, px, col = CHALK, k = 1, align = 'left', font = 'Permanent Marker') {   // k = how much of the line is written
  if (k <= 0) return; g.save(); g.font = `400 ${px}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; const full = g.measureText(txt).width, x0 = align === 'center' ? x - full / 2 : x;
  g.beginPath(); g.rect(x0 - 20, y - px, (full + 40) * Math.min(1, k), px * 2); g.clip(); g.fillStyle = col; g.globalAlpha = 0.93; g.fillText(txt, x, y);
  g.globalAlpha = 0.25; g.fillText(txt, x + 2, y + 2); g.restore(); }
// page: 'hook' | 'calc' | 'poll'; k = writing progress 0..1 across the page; hi = poll option lit (0 A, 1 B, 2 C)
export function drawBoard(g, w, h, P = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#24392f'); gr.addColorStop(1, '#1b2c24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(21); g.globalAlpha = 0.07; for (let i = 0; i < 60; i++) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(r() * w, r() * h, 90 + r() * 220, 18 + r() * 50, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  const k = P.k ?? 1, seg = (i, n) => Math.max(0, Math.min(1, k * n - i)), X = 90;
  if (P.page === 'calc') {
    chalkLine(g, 'GAJI POKOK (DILAPORKAN)', X, 120, 62, '#c9d6cf', seg(0, 7));
    chalkLine(g, '€208 JUTA', X, 260, 150, CHALK, seg(1, 7));
    chalkLine(g, '× Rp 20.037', X, 430, 130, CHALK, seg(2, 7));
    chalkLine(g, '= Rp 4,17 T', X, 610, 150, CHALKY, seg(3, 7));
    chalkLine(g, '÷ Rp 30,7 JT', X, 800, 130, CHALK, seg(4, 7));
    chalkLine(g, '1 AEROX TIAP', w / 2, 1020, 120, CHALK, seg(5, 7), 'center');
    chalkLine(g, '3 MNT 52 DTK!', w / 2, 1210, 150, CHALKY, seg(6, 7), 'center');
    if (k > 0.97) { g.save(); g.strokeStyle = CHALKY; g.lineWidth = 11; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(w / 2, 1120, w * 0.46, 210, -0.03, 0, 7); g.stroke(); g.restore(); }
  } else if (P.page === 'poll') {
    chalkLine(g, 'GAJI SEHARI', w / 2, 130, 120, CHALK, 1, 'center');
    chalkLine(g, '= 372 AEROX', w / 2, 290, 140, CHALKY, 1, 'center');
    chalkLine(g, 'BUAT APA?', w / 2, 460, 130, CHALK, 1, 'center');
    const opts = [['A. BAGI', 'KE OJOL'], ['B. BUKA', 'DEALER'], ['C. GANTI MOTOR', 'TIAP HARI']];
    opts.forEach(([a, b], i) => { const y = 680 + i * 290, on = P.hi === i;
      if (on) { g.save(); g.fillStyle = 'rgba(255,216,74,.2)'; g.beginPath(); g.roundRect(60, y - 90, w - 120, 250, 30); g.fill(); g.restore(); }
      chalkLine(g, a, X, y, 115, on ? CHALKY : CHALK, 1); chalkLine(g, b, X + 70, y + 110, 100, on ? CHALKY : CHALK, 1); });
  } else {
    chalkLine(g, 'GAJI RONALDO', w / 2, 200, 130, CHALK, 1, 'center'); chalkLine(g, '= 1 AEROX', w / 2, 450, 160, CHALKY, 1, 'center'); chalkLine(g, 'TIAP ±4 MENIT?', w / 2, 690, 120, CHALK, 1, 'center');
  }
  g.strokeStyle = '#8a5a34'; g.lineWidth = 40; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80);
}
function boardStand(par, x, z, ry) {   // a tall chalkboard on two wooden legs with a chalk tray (portrait, fits a 9:16 frame)
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G);
  const wood = pbr('brown_planks_05', [0.4, 2], { color: '#c98d5a' }), Wb = 1.5, Hb = Wb * BH / BW, Yc = 0.62 + Hb / 2;
  for (const s of [-1, 1]) { box(G, 0.08, Yc + Hb / 2 + 0.12, 0.08, wood, s * (Wb / 2 + 0.05), (Yc + Hb / 2 + 0.12) / 2, -0.05); box(G, 0.08, 0.08, 0.7, wood, s * (Wb / 2 + 0.05), 0.04, -0.05); }
  const tex = canvasTex(BW, BH, (g, w, h) => drawBoard(g, w, h, { page: 'hook', k: 1 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(Wb, Hb), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.16 }));
  face.position.set(0, Yc, 0); face.castShadow = true; face.receiveShadow = true; G.add(face); face.userData.text = true;
  box(G, Wb + 0.06, Hb + 0.06, 0.05, wood, 0, Yc, -0.045);
  box(G, Wb - 0.1, 0.035, 0.11, wood, 0, Yc - Hb / 2 - 0.02, 0.05);
  for (let i = 0; i < 4; i++) box(G, 0.07, 0.016, 0.016, mat(['#ffffff', '#ffe58a', '#ffffff', '#f6c1c1'][i]), -0.4 + i * 0.13, Yc - Hb / 2 + 0.01, 0.06, 0.2 * i);
  G.userData.face = face; G.userData.tex = tex; G.userData.c = [Wb, Hb, Yc]; return G;
}
function aframe(par, x, z, ry) {   // small sandwich board on the pavement (the hook, for the cover)
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G);
  const wood = pbr('brown_planks_05', [0.3, 1], { color: '#b97c4c' });
  const tex = canvasTex(1024, 1380, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#26392f'); gr.addColorStop(1, '#1b2b23'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    chalkLine(g, 'GAJI', w / 2, 170, 150, CHALK, 1, 'center'); chalkLine(g, 'RONALDO', w / 2, 340, 150, CHALK, 1, 'center');
    chalkLine(g, '= 1 AEROX', w / 2, 600, 150, CHALKY, 1, 'center'); chalkLine(g, 'TIAP', w / 2, 830, 125, CHALK, 1, 'center'); chalkLine(g, '±4 MENIT', w / 2, 1010, 150, CHALKY, 1, 'center');
    chalkLine(g, 'BENGKEL UJANG', w / 2, 1240, 70, '#c9d6cf', 1, 'center');
    g.strokeStyle = '#8a5a34'; g.lineWidth = 40; g.strokeRect(20, 20, w - 40, h - 40); });
  const H = 0.86, Wd = H * 1024 / 1380, tilt = 0.16;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(Wd, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.14 }));
  front.position.set(0, H / 2 * Math.cos(tilt) + 0.02, 0.09); front.rotation.x = -tilt; front.castShadow = true; G.add(front); front.userData.text = true;
  const back = box(G, Wd + 0.06, H + 0.06, 0.03, wood, 0, H / 2 * Math.cos(tilt) + 0.02, -0.11); back.rotation.x = tilt;
  const fr = box(G, Wd + 0.06, H + 0.06, 0.025, wood, 0, H / 2 * Math.cos(tilt) + 0.02, 0.075); fr.rotation.x = -tilt; fr.position.z = 0.07;
  front.position.z = 0.088; return G;
}

// ---------------- the delivery truck (code-built: yellow cab, open wooden bed, ramp) ----------------
function truck() {
  const G = new THREE.Group(); G.name = 'truck';
  const yellow = new THREE.MeshStandardMaterial({ color: '#f2c12e', roughness: 0.45, metalness: 0.2 }), dark = mat('#26282c', { roughness: 0.7 }), glass = new THREE.MeshStandardMaterial({ color: '#2b3a48', roughness: 0.08, metalness: 0.5 });
  const wood = pbr('brown_planks_05', [1.5, 0.5], { color: '#d29a62' }), chrome = new THREE.MeshStandardMaterial({ color: '#d0d4d9', roughness: 0.25, metalness: 0.85 });
  // the truck faces -x (drives toward -x); cab at the front (x -2.6 .. -1.0), bed x -0.9 .. 3.2; bed floor at y 1.15
  const cab = box(G, 1.6, 1.5, 2.0, yellow, -1.8, 1.55, 0); box(G, 1.1, 0.75, 1.96, yellow, -2.25, 2.55, 0);
  const ws = box(G, 0.05, 0.62, 1.8, glass, -2.82, 2.5, 0); ws.rotation.z = -0.12;
  for (const s of [-1, 1]) { box(G, 0.7, 0.55, 0.03, glass, -2.1, 2.52, s * 0.995); box(G, 0.06, 0.32, 0.18, dark, -2.75, 2.1, s * 1.08); }
  box(G, 0.12, 0.45, 1.9, dark, -2.62, 0.95, 0);   // bumper / grille
  for (const s of [-1, 1]) { const l = box(G, 0.05, 0.18, 0.3, new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#fff2cc', emissiveIntensity: 0.6 }), -2.66, 1.15, s * 0.72); }
  box(G, 0.14, 0.22, 2.04, chrome, -2.7, 0.7, 0);
  box(G, 6.3, 0.25, 0.9, dark, 0.4, 0.62, 0);   // chassis
  box(G, 4.2, 0.14, 2.1, wood, 1.15, 1.12, 0);  // bed floor
  for (const s of [-1, 1]) box(G, 4.2, 0.55, 0.06, wood, 1.15, 1.47, s * 1.02);
  box(G, 0.06, 0.9, 2.1, wood, -0.92, 1.62, 0);
  const tail = box(G, 0.06, 0.55, 2.1, wood, 3.22, 1.47, 0); tail.name = 'tailgate';
  for (const [x, s] of [[-1.9, 1], [-1.9, -1], [1.9, 1], [1.9, -1], [2.85, 1], [2.85, -1]]) {
    const w = new THREE.Group(); w.position.set(x, 0.47, s * 0.86); G.add(w);
    const t = mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.3, 24), mat('#18181a', { roughness: 0.9 }), 0, 0, 0); t.rotation.x = Math.PI / 2; w.add(t);
    const h = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 16), chrome, 0, 0, 0); h.rotation.x = Math.PI / 2; w.add(h); }
  for (const s of [-1, 1]) { const m = box(G, 1.4, 0.06, 0.5, dark, -1.8, 0.95, s * 1.05); }
  // ramp: a plank from the tail down to the road (folds up when driving: G.userData.ramp(k))
  const ramp = new THREE.Group(); ramp.position.set(3.25, 1.15, 0); G.add(ramp);
  const pl = box(ramp, 2.7, 0.06, 0.62, wood, 1.35, 0, 0); pl.castShadow = true;
  G.userData.ramp = (k) => { ramp.rotation.z = lerpA(Math.PI / 2 - 0.02, -Math.asin(1.12 / 2.7), k); ramp.visible = k > 0.001; tail.visible = k < 0.001; };
  G.userData.ramp(0);
  // bikes standing on the bed (two rows of three, lengthwise)
  const slots = []; for (const z of [-0.5, 0.5]) for (const x of [-0.2, 1.25, 2.6]) slots.push([x, 1.19, z]);
  const load = crowd(slots.map(([x, y, z]) => [x, z, 0, y]), { lod: 1 }); load.name = 'load'; G.add(load);
  G.userData.load = (n) => { load.count = Math.max(0, Math.min(slots.length, n)); };
  return G;
}
const lerpA = (a, b, t) => a + (b - a) * t;

// ---------------- town pieces ----------------
// a two-storey shop-house facing +z (before ry): ground-floor rolling shutters, a sign, balcony with railing, clay or flat roof
function ruko(par, x, z, w, ry, o = {}) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const h = o.h ?? 7.2, d = 9;
  const wall = pbr(o.wall || 'white_plaster_02', [w / 3, h / 3], { color: o.col || '#f1e8d6' });
  box(G, w, h, d, wall, 0, h / 2, -d / 2);
  const bays = Math.max(1, Math.round(w / 3.4)), bw = w / bays;
  for (let i = 0; i < bays; i++) { const bx = -w / 2 + bw * (i + 0.5);
    if (o.open === i) { box(G, bw - 0.4, 3.0, 0.2, mat('#2a2622', { roughness: 0.9 }), bx, 1.5, 0.02); }
    else { const sh = place(G, 'rollershutter_door', bx - 1.0 * (bw - 0.4) / 3.08 + 0.0, 0, 0.03, 0, { s: (bw - 0.4) / 3.08, sy: 1.25, hide: ['rollershutter_door_graffiti'], tint: o.shut || '#c9ccd1' }); sh.position.x = bx - (bw - 0.4) / 2 + 0.54 * (bw - 0.4) / 3.08; }
    box(G, 0.22, 3.2, 0.3, wall, -w / 2 + bw * i + 0.11, 1.6, 0.1); }
  box(G, w, 0.22, 1.5, mat('#d9d2c4'), 0, 3.25, 0.75);   // canopy slab
  if (o.sign) panel(G, Math.min(w - 0.6, 6), 1.0, rukoSign(o.sign, o.signBg || '#c0392b', o.signFg || '#ffffff'), 0, 3.85, 0.04);
  for (let i = 0; i < bays; i++) { const bx = -w / 2 + bw * (i + 0.5); box(G, bw * 0.55, 1.3, 0.08, new THREE.MeshStandardMaterial({ color: '#2c3a46', roughness: 0.15, metalness: 0.4 }), bx, 5.2, 0.02); box(G, bw * 0.6, 0.1, 0.2, wall, bx, 4.5, 0.1); }
  if (o.roof === 'clay') { const rf = box(G, w + 0.8, 0.25, d + 1.2, pbr('clay_roof_tiles', [w / 2, 3], { color: '#d98a5a' }), 0, h + 0.4, -d / 2); rf.rotation.x = 0.12; }
  else box(G, w + 0.3, 0.5, 0.4, wall, 0, h + 0.25, 0.1);
  return G;
}
// a concrete power pole with a crossarm and insulators; cables are strung between poles by cables()
function pole(par, x, z, h = 9) { const m = pbr('concrete', [0.3, 3], { color: '#cfcac0' }); cyl(par, 0.11, 0.17, h, m, x, h / 2, z, 10);
  box(par, 0.1, 0.1, 1.6, mat('#5a5f66', { metalness: 0.4, roughness: 0.5 }), x, h - 0.5, z); for (const s of [-0.7, 0, 0.7]) cyl(par, 0.04, 0.05, 0.14, mat('#e8e2d6'), x, h - 0.36, z + s, 8);
  return [x, h - 0.32, z]; }
function cables(par, tops, sag = 0.5) {
  const m = new THREE.LineBasicMaterial({ color: '#1d1d1f' });
  for (const dz of [-0.7, 0, 0.7]) for (let i = 0; i < tops.length - 1; i++) { const a = tops[i], b = tops[i + 1], pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(V(lerpA(a[0], b[0], t), lerpA(a[1], b[1], t) - sag * 4 * t * (1 - t), lerpA(a[2], b[2], t) + dz)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m); par.add(l); }
}
// a leafy tree from alpha-tested leaf cards around a trunk (cheap, reads well with the ink pass)
function leafTex(pal) { return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(pal.length * 7 + 3);
  for (let i = 0; i < 46; i++) { const x = w * (0.1 + r() * 0.8), y = h * (0.1 + r() * 0.8), a = r() * 6.28, s = 16 + r() * 22; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = pal[Math.floor(r() * pal.length)];
    g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, 7); g.fill(); g.restore(); } }); }
const LEAF = {};
// R8: a stylized tree: a slightly bent trunk and a canopy of clumped, softly lumpy blobs with a painted gradient
// (dark and cool underneath, warm light green on the crown) instead of photo leaf cards; reads clean at any distance
const CANOPY = {};
// R10: trees with structure instead of balloons. Three local species, picked by seed:
//   ketapang (Terminalia): a straight trunk with horizontal TIERS of branches, flat foliage pads per tier (the classic
//   street / yard tree in Indonesia); mangga (mango): a short trunk forking into 3-4 curved limbs, dense clumps at the limb
//   ends with gaps between them; kelapa (coconut palm): a leaning curved trunk, a crown of drooping fronds.
// Foliage = many small clumps (not 6 big spheres): the silhouette is broken, sky shows through, the inside is darker
// (vertex AO by distance from the crown centre), the top catches light. All merged per tree (one draw call + trunk).
const BARK = {}, FOL = {};
function trunkTube(M, pts, r0, r1, col) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg = 10, g = new THREE.TubeGeometry(c, seg, 1, 7, false), P = g.attributes.position, tn = [];
  for (let k = 0; k <= seg; k++) { const u = k / seg, p = c.getPointAt(u); for (let q = 0; q <= 7; q++) tn.push(p); }
  for (let v = 0; v < P.count; v++) { const u = Math.floor(v / 8) / seg, cc = tn[v], rr0 = r0 + (r1 - r0) * u; P.setXYZ(v, cc.x + (P.getX(v) - cc.x) * rr0, cc.y + (P.getY(v) - cc.y) * rr0, cc.z + (P.getZ(v) - cc.z) * rr0); }
  g.computeVertexNormals(); M.add(g, new THREE.Matrix4(), col); }
function clump(M, x, y, z, R, cen, rad, pal, r, flat = 1) {
  const g = new THREE.SphereGeometry(1, 9, 6), P = g.attributes.position, col = [], C0 = new THREE.Color(pal[0]), C1 = new THREE.Color(pal[1]), C2 = new THREE.Color(pal[2]);
  for (let k = 0; k < P.count; k++) { const vx = P.getX(k), vy = P.getY(k), vz = P.getZ(k), b = 1 + 0.18 * Math.sin(vx * 4.1 + r * 9) * Math.sin(vz * 3.7 + vy * 2);
    P.setXYZ(k, vx * b, vy * b * flat, vz * b);
    const wx = x + vx * R, wy = y + vy * R * flat, wz = z + vz * R, d = Math.hypot(wx - cen[0], (wy - cen[1]) * 1.3, wz - cen[2]) / rad;   // 0 centre .. 1 rim
    const lit = Math.max(0, vy) * 0.6 + Math.min(1, d) * 0.5, c = lit < 0.5 ? C0.clone().lerp(C1, lit * 2) : C1.clone().lerp(C2, (lit - 0.5) * 2);
    col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  M.add(g, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r * 6.28, 0)), V(R, R, R))); }
const NOTREES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('notrees');   // R11 perf probe
function tree(par, x, z, h = 7, s = 2.6, seed = 1) {
  const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); if (NOTREES) return G; const r = rng(seed), kind = ['ketapang', 'mangga', 'kelapa'][seed % 3];
  BARK.m ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }); FOL.m ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
  const B = new Merger(), L = new Merger(), bark = ['#5e4636', '#6b4f3a', '#7a6a58'][seed % 3];
  const pal = { ketapang: ['#24502c', '#3f7f3a', '#86b85a'], mangga: ['#1f4a2a', '#356f37', '#6fa34c'], kelapa: ['#3a5f2a', '#6c8f3a', '#b3c56a'] }[kind];
  if (kind === 'ketapang') {   // straight trunk, 3-4 tiers of radiating horizontal branches, flat pads
    const H = h * 0.95; trunkTube(B, [[0, 0, 0], [0.05, H * 0.5, 0.03], [0, H, 0]], 0.22, 0.07, bark);
    const tiers = 3 + Math.floor(r() * 2);
    for (let t = 0; t < tiers; t++) { const y = H * (0.42 + 0.55 * t / tiers), span = s * (1.15 - 0.55 * t / tiers), nb = 4 + Math.floor(r() * 2), a0 = r() * 6.28;
      for (let b = 0; b < nb; b++) { const a = a0 + b * 6.28 / nb + (r() - 0.5) * 0.5, L1 = span * (0.75 + r() * 0.35), ex = Math.cos(a) * L1, ez = Math.sin(a) * L1;
        trunkTube(B, [[0, y, 0], [ex * 0.5, y + 0.12, ez * 0.5], [ex, y + 0.28, ez]], 0.06, 0.02, bark);
        for (let q = 0; q < 3; q++) { const f = 0.55 + q * 0.22; clump(L, ex * f + (r() - 0.5) * 0.3, y + 0.35 + r() * 0.12, ez * f + (r() - 0.5) * 0.3, s * (0.22 + r() * 0.1), [0, y, 0], span, pal, r(), 0.45); } } }
  } else if (kind === 'mangga') {   // short trunk forking into curved limbs, dense rounded clumps at the ends, gaps between
    const H = h * 0.42; trunkTube(B, [[0, 0, 0], [0.08, H * 0.6, 0], [0.05, H, 0.04]], 0.26, 0.17, bark);
    const nl = 3 + Math.floor(r() * 2), cen = [0, H + s * 0.75, 0];
    for (let b = 0; b < nl; b++) { const a = b * 6.28 / nl + r() * 0.8, L1 = s * (0.7 + r() * 0.3), ex = Math.cos(a) * L1, ez = Math.sin(a) * L1, ey = H + s * (0.6 + r() * 0.5);
      trunkTube(B, [[0.05, H, 0.04], [ex * 0.35, H + (ey - H) * 0.6, ez * 0.35], [ex, ey, ez]], 0.13, 0.05, bark);
      const nc = 5 + Math.floor(r() * 3); for (let q = 0; q < nc; q++) { const u = r(), v = r() * 6.28, rr0 = s * 0.42 * Math.sqrt(u);
        clump(L, ex + Math.cos(v) * rr0, ey + (r() - 0.3) * s * 0.35, ez + Math.sin(v) * rr0, s * (0.24 + r() * 0.14), cen, s * 1.5, pal, r(), 0.8); } }
    for (let q = 0; q < 4; q++) { const v = r() * 6.28; clump(L, Math.cos(v) * s * 0.3, H + s * (1.1 + r() * 0.3), Math.sin(v) * s * 0.3, s * (0.28 + r() * 0.1), cen, s * 1.5, pal, r(), 0.85); }   // the crown top
  } else {   // kelapa: a leaning, curving trunk with ring marks, a crown of drooping fronds
    const H = h * 1.15, lean = (r() - 0.5) * 1.2, la = r() * 6.28, tx = Math.cos(la) * lean, tz = Math.sin(la) * lean, top = [tx, H, tz];
    trunkTube(B, [[0, 0, 0], [tx * 0.2, H * 0.4, tz * 0.2], [tx * 0.6, H * 0.8, tz * 0.6], top], 0.17, 0.11, '#8a7660');
    const nf = 11 + Math.floor(r() * 4);
    for (let f = 0; f < nf; f++) { const a = f * 6.28 / nf + r() * 0.3, Lf = s * (1.0 + r() * 0.35), up = 0.35 + r() * 0.4, seg = 7, pos = [], col = [], idx = [], c1 = new THREE.Color(pal[1]), c2 = new THREE.Color(pal[2]), c0 = new THREE.Color(pal[0]);
      for (let k = 0; k <= seg; k++) { const u = k / seg, dist = Lf * u, y = up * Lf * u - 1.15 * Lf * u * u, w = 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.3 * u);
        const cx = top[0] + Math.cos(a) * dist, cz = top[2] + Math.sin(a) * dist, nx = -Math.sin(a) * w, nz = Math.cos(a) * w;
        pos.push(cx - nx, top[1] + y - 0.05 * w, cz - nz, cx, top[1] + y + 0.04, cz, cx + nx, top[1] + y - 0.05 * w, cz + nz);
        const cc = c0.clone().lerp(u < 0.5 ? c1 : c2, Math.min(1, u * 1.4)); for (let q = 0; q < 3; q++) col.push(cc.r, cc.g, cc.b);
        if (k < seg) { const b0 = k * 3; idx.push(b0, b0 + 3, b0 + 1, b0 + 1, b0 + 3, b0 + 4, b0 + 1, b0 + 4, b0 + 2, b0 + 2, b0 + 4, b0 + 5); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      L.add(g, new THREE.Matrix4()); }
    for (let q = 0; q < 4; q++) clump(L, top[0] + (r() - 0.5) * 0.25, top[1] - 0.15, top[2] + (r() - 0.5) * 0.25, 0.14, top, 1, ['#4b3a1c', '#6a5428', '#8c7238'], r(), 1);   // coconuts
  }
  const tm = mesh(B.build(), BARK.m); tm.castShadow = true; G.add(tm);
  const lm = mesh(L.build(), FOL.m); lm.castShadow = true; G.add(lm); return G;
}
// overhaul: a dealer feather flag (umbul-umbul) on the kerb: a pole, a tall cloth curved in the wind, our own words only (no brand)
const FLAGTX = {};
function featherFlag(par, x, z, ry, i) {
  const words = ['DEALER UJANG', 'SERVIS KILAT', 'CICILAN RINGAN', 'BENGKEL UJANG'], cols = [['#1f4fd0', '#ffd23a'], ['#ffd23a', '#1f3fa8'], ['#1f4fd0', '#ffffff'], ['#d9342b', '#ffffff']];
  const k = i % 4; FLAGTX[k] ??= canvasTex(160, 640, (g, w, h) => { g.fillStyle = cols[k][0]; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 40); g.quadraticCurveTo(10, 0, w, 6); g.quadraticCurveTo(w - 6, h * 0.55, w * 0.62, h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, 18, h); g.save(); g.translate(w * 0.46, h * 0.52); g.rotate(-Math.PI / 2); g.fillStyle = cols[k][1]; g.font = '900 64px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(words[k], 0, 0, h * 0.86); g.restore(); });
  const G = new THREE.Group(); G.position.set(x, 0.12, z); G.rotation.y = ry; par.add(G);
  cyl(G, 0.022, 0.026, 3.3, mat('#c9ccd1', { metalness: 0.6, roughness: 0.35 }), 0, 1.65, 0, 8); box(G, 0.34, 0.06, 0.34, mat('#3a3d42'), 0, 0.03, 0);
  const geo = new THREE.PlaneGeometry(0.62, 2.55, 6, 14); const P = geo.attributes.position;
  for (let j = 0; j < P.count; j++) { const u = (P.getX(j) + 0.31) / 0.62, v = (P.getY(j) + 1.275) / 2.55; P.setZ(j, 0.09 * Math.sin(u * 2.6 + v * 1.3 + i) * u); }   // the cloth bellies in the wind
  geo.computeVertexNormals(); geo.translate(0.33, 1.95, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: FLAGTX[k], alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 })); cloth.castShadow = true; cloth.receiveShadow = true; G.add(cloth); return G;
}
function wallRun(par, x0, z0, x1, z1, h, m, t = 0.2) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); const b = box(par, L, h, t, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2); b.rotation.y = -a; return b; }

// ---------------- the world ----------------
export const K = { shop: { x0: -5, x1: 5, z0: -8, z1: 0 }, yard: { x0: 6, x1: 32, z0: -22, z1: 4 }, street: { z0: 6, z1: 13 }, G: [2000, 0, -2000], RD: [0, 0, 3000] };
// the yard's bays: rows along x (0.75 m apart), bikes nose to the street (+z), 2.0 m deep; front row first (the "15" row), then back to front
export function yardBays() {
  const out = [], Y = K.yard; let n = 0;
  for (let row = 0; row < 12; row++) { const z = Y.z1 - 1.6 - row * 2.05; for (let i = 0; i < 33 && n < 400; i++) { const x = Y.x0 + 0.9 + i * 0.75; out.push([x, z, -Math.PI / 2 + (R() - 0.5) * 0.08]); n++; } }
  return out;
}
export function bengkel() {
  const S = new THREE.Group(); S.name = 'bengkel'; S.userData.anchors = {};
  // ===== ground: street, pavements, forecourt, the yard, gardens =====
  flat(S, 900, 900, mat('#9a9a72', { roughness: 1 }), 20, -60, -0.03);
  flat(S, 220, 7, new THREE.MeshStandardMaterial({ map: streetTex(), roughness: 0.92 }), 20, 9.5, 0.0);
  for (const z of [5.9, 13.1]) box(S, 220, 0.16, 0.22, mat('#d8d4ca'), 20, 0.08, z);
  flat(S, 220, 1.9, pbr('concrete', [55, 0.5], { color: '#d6d4ce', ns: 0.35, rough: 0.9 }), 20, 4.95, 0.12);   // R7: quieter slab texture   // overhaul: grey concrete slabs (the red-brown pavers made every street shot brown)
  for (let i = 0, xs = [12.6, 15.2, 21.0, 25.5, 30.0]; i < xs.length; i++) featherFlag(S, xs[i], 5.72, Math.PI + 0.3 + 0.2 * Math.sin(i * 1.7), i);   // cloth trails up the street (away from the S15 lens)
  flat(S, 220, 2.2, pbr('rectangular_paving', [70, 0.8], { color: '#e3dccf' }), 20, 14.3, 0.12);
  { const g = new THREE.BoxGeometry(220, 0.112, 1.9); const b = mesh(g, mat('#bdb6a8'), 20, 0.056, 4.95, { cast: false }); S.add(b); const b2 = mesh(new THREE.BoxGeometry(220, 0.112, 2.2), mat('#bdb6a8'), 20, 0.056, 14.3, { cast: false }); S.add(b2); }
  flat(S, 10.2, 4.2, pbr('concrete', [3, 1.3], { color: '#d9d2c6' }), 0, 2.0, 0.125);   // forecourt
  { // a steel drain grate across the shop's entrance, where bikes roll in over the gutter (gives the cover's foreground some structure)
    const gt = canvasTex(2048, 128, (g, w, h) => { g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b8086'; for (let x = 0; x < w; x += 13) g.fillRect(x, 10, 8, h - 20);
      g.fillStyle = '#8d9298'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillStyle = 'rgba(90,60,30,.35)'; for (let i = 0; i < 40; i++) g.fillRect((i * 997) % w, 12, 30 + (i * 37) % 60, h - 24); });
    const gr = flat(S, 6.4, 0.42, new THREE.MeshStandardMaterial({ map: gt, metalness: 0.55, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 4.32, 0.124); gr.userData.ndSkip = true;
    box(S, 6.6, 0.03, 0.06, mat('#8b8f94', { metalness: 0.6, roughness: 0.4 }), 0, 0.125, 4.1); box(S, 6.6, 0.03, 0.06, mat('#8b8f94', { metalness: 0.6, roughness: 0.4 }), 0, 0.125, 4.54); }
  flat(S, 10, 8, pbr('concrete', [3, 2.5], { color: '#cfc7ba' }), 0, -4, 0.13);         // shop floor
  for (const [x, z, s] of [[-1.2, -3.0, 2.2], [1.8, -5.5, 1.6], [0.6, 1.2, 1.3], [-2.8, -6.2, 1.4], [3.0, -2.0, 1.2]]) { const st = flat(S, s, s, new THREE.MeshStandardMaterial({ map: oilStain(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), x, z, 0.135, R() * 3); st.userData.ndSkip = true; }
  const Y = K.yard; flat(S, Y.x1 - Y.x0, Y.z1 - Y.z0, pbr('hexagonal_concrete_paving', [9, 9], { color: '#dfd6c6' }), (Y.x0 + Y.x1) / 2, (Y.z0 + Y.z1) / 2, 0.11);
  { const g = mesh(new THREE.BoxGeometry(Y.x1 - Y.x0, 0.102, Y.z1 - Y.z0), mat('#b8b0a2'), (Y.x0 + Y.x1) / 2, 0.051, (Y.z0 + Y.z1) / 2, { cast: false }); S.add(g); }
  // ===== the workshop =====
  const wallM = pbr('painted_plaster_wall', [3, 1.5], { color: '#f3e3b8' }), wallIn = pbr('painted_plaster_wall', [3, 1.5], { color: '#e9e4d6' });
  box(S, 0.24, 4.4, 8.2, wallM, -5.0, 2.2, -4); box(S, 0.24, 4.4, 8.2, wallM, 5.0, 2.2, -4); box(S, 10.2, 4.4, 0.24, wallIn, 0, 2.2, -8.0);
  box(S, 10.4, 1.5, 0.3, wallM, 0, 4.55, 0.02);                              // parapet over the opening
  panel(S, 9.6, 1.69, signTex(), 0, 4.62, 0.2, 0, { cast: true });          // name board
  cyl(S, 0.24, 0.24, 9.0, mat('#9aa0a7', { metalness: 0.5, roughness: 0.4 }), 0, 3.62, -0.05).rotation.z = Math.PI / 2;   // rolled-up shutter
  for (const s of [-1, 1]) box(S, 0.5, 3.8, 0.5, wallM, s * 4.8, 1.9, 0.0);
  { const roof = box(S, 11, 0.12, 9.4, pbr('corrugated_iron_02', [4, 3], { color: '#c7ccd2' }), 0, 4.45, -3.9); roof.rotation.x = 0.06; }
  for (let i = 0; i < 4; i++) box(S, 10, 0.12, 0.12, mat('#6b5440'), 0, 4.1, -7 + i * 2.2);
  for (const [x, z] of [[-2.2, -2.5], [2.2, -2.5], [-2.2, -5.8], [2.2, -5.8]]) place(S, 'mounted_fluorescent_lights', x, 4.04, z, 0, { rx: Math.PI });
  for (const [x, y, z, i] of [[-2.4, 3.7, -2.6, 9], [2.4, 3.7, -2.6, 9], [0, 3.7, -6.2, 8], [-3.6, 2.6, 0.6, 3]]) { const L = new THREE.PointLight('#fff1dc', i, 11, 1.6); L.position.set(x, y, z); S.add(L); }
  // back wall: tool board, racks with oil tins, tyres, the clock, the Ronaldo poster, a calendar
  const peg = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#c9a477'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,40,20,.5)'; for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    const r = rng(4); g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = 60 + i * 58, L = 150 + r() * 160; g.strokeStyle = ['#6d7680', '#8b949e', '#4f565e', '#b5462f'][i % 4]; g.lineWidth = 16; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + (r() - 0.5) * 30, 60 + L); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, 60, 18, 0, 7); g.fill(); } });
  panel(S, 3.2, 1.6, peg, -2.2, 2.0, -7.86);
  place(S, 'worn_metal_rack', 3.7, 0.13, -7.5, 0); place(S, 'worn_metal_rack', 2.7, 0.13, -7.5, 0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) place(S, j === 1 ? 'small_oil_can_01' : 'oil_tin', 2.4 + i * 0.22 + (j === 2 ? 1.0 : 0), 0.13 + [0.42, 0.98, 1.52][j], -7.45, R());
  place(S, 'wall_clock', 0.6, 3.05, -7.86, 0, { name: 'clock', s: 1.5 });
  // R8 wall dressing: the shop's painted colour band (blue with a yellow pinstripe) right round the walls at 3 m, a hand-painted
  // service price board, a shelf of helmets on the left wall: the walls carry the shop's identity instead of bare plaster
  { const band = mat('#2f5fbf', { roughness: 0.7 }), pin = mat('#f2c230', { roughness: 0.6 });
    for (const [w, x, z, ry] of [[10, 0, -7.86, 0], [8, -4.86, -4, Math.PI / 2], [8, 4.86, -4, -Math.PI / 2]]) { const b = box(S, w, 0.34, 0.02, band, x, 3.42, z, ry); const p2 = box(S, w, 0.05, 0.022, pin, x, 3.2, z, ry); }
    panel(S, 1.5, 0.95, canvasTex(600, 380, (g, w, h) => { g.fillStyle = '#1f3a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c89b5a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#f5e7b8'; g.font = '800 40px Manrope'; g.textAlign = 'center'; g.fillText('HARGA SERVIS', w / 2, 62); g.font = '700 30px Manrope'; g.textAlign = 'left';
      [['Ganti oli', '45rb'], ['Servis CVT', '75rb'], ['Rem depan', '35rb'], ['Tune up', '90rb']].forEach(([a, b], i) => { g.fillText(a, 40, 120 + i * 62); g.textAlign = 'right'; g.fillText(b, w - 40, 120 + i * 62); g.textAlign = 'left'; }); }), 3.2, 2.45, -7.86, 0);
    box(S, 1.8, 0.05, 0.32, mat('#7a5a3c'), -4.7, 2.15, -2.6, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const hm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(['#d63a2e', '#2f5fbf', '#f2c230', '#2b2b2f'][i], { roughness: 0.3, metalness: 0.1 }));
      hm.position.set(-4.68, 2.2, -3.2 + i * 0.4); hm.rotation.z = 0.3; hm.castShadow = true; S.add(hm); } }
  panel(S, 0.8, 1.12, posterTex(), 1.45, 2.35, -7.86, 0);
  panel(S, 0.5, 0.7, canvasTex(256, 360, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = '800 40px Manrope'; g.textAlign = 'center'; g.fillText('DESEMBER', w / 2, 48);
    g.fillStyle = '#333'; g.font = '700 22px Manrope'; for (let i = 0; i < 31; i++) g.fillText(String(i + 1), 28 + (i % 7) * 33, 110 + Math.floor(i / 7) * 48); }), -4.0, 2.4, -7.86);
  for (const [x, z, n] of [[4.3, -6.3, 5], [3.6, -6.6, 4], [-4.4, -1.4, 3]]) for (let i = 0; i < n; i++) place(S, 'old_tyre', x + (R() - 0.5) * 0.05, 0.21 + i * 0.16, z, R() * 3, { rx: Math.PI / 2 });
  // left wall: workbench with vice and tools, tool chest, compressor; right: tool cart, a bike on the stand being put together
  place(S, 'WoodenTable_01', -4.3, 0.13, -4.6, Math.PI / 2, { sy: 1.6 }); place(S, 'bench_vice_01', -4.35, 0.13 + 0.88 + 0.09, -5.1, Math.PI / 2);
  place(S, 'metal_tool_chest', -4.35, 0.13 + 0.88, -3.9, Math.PI / 2); place(S, 'combination_wrench', -4.2, 1.03, -4.5, 0.7, { rz: Math.PI / 2 }); place(S, 'ratchet_wrench', -4.1, 1.03, -5.4, 0.2, { rz: Math.PI / 2 });
  place(S, 'old_military_compressor', -3.9, 0.13, -7.1, Math.PI / 2, { s: 0.85 }); place(S, 'tool_cart', 2.9, 0.13, -2.4, -0.4); place(S, 'tire_pump', -4.6, 0.13, -2.6, 0.5);
  place(S, 'metal_jerrycan', -4.5, 0.13, -6.9, 0.3); place(S, 'plastic_jerrycan', -4.5, 0.13, -1.0, 1.2);
  { const st = box(S, 2.2, 0.24, 0.8, mat('#3a3f46', { metalness: 0.4, roughness: 0.5 }), 1.2, 0.25, -4.6); const b = skuter(); b.position.set(1.2, 0.37, -4.6); b.rotation.y = 0.0; S.add(b); S.userData.anchors.stand = [1.2, 0.37, -4.6]; }
  // forecourt: the hero bike, the chalkboard stand, the sandwich board, chairs, plants, a drum
  const hero = skuter(); hero.name = 'hero'; S.add(hero); S.userData.hero = hero; hero.position.set(-0.35, 0.125, 2.5); hero.rotation.y = -2.04;
  const board = boardStand(S, -3.0, 1.2, 0.28); S.userData.board = board;
  const af = aframe(S, 0.78, 4.05, 0.05); af.scale.setScalar(1.1); S.userData.aframe = af;   // R7: the hook board bigger and nearer the cover lens (readable on a phone)
  { const fb = skuter(); fb.position.set(16.25, 0.12, 5.72); fb.rotation.y = Math.PI - 0.55; S.add(fb); S.userData.fgBike = fb;
    // R11: in GM B this bike is in shade and crushed to black: its own material copies with lifted darks and more sky reflection
    fb.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); const c = o.material.color, l = c.r + c.g + c.b; if (o.material.vertexColors) c.setScalar(1.45); else if (l < 0.25) c.lerp(new THREE.Color('#4a5466'), 0.45); o.material.envMapIntensity = (o.material.envMapIntensity ?? 1) * 1.6; }); }   // R7: a bike parked on the pavement (foreground depth for the yard shots)
  place(S, 'plastic_monobloc_chair_01', 3.4, 0.125, 1.0, -0.6); place(S, 'plastic_monobloc_chair_01', 2.7, 0.125, 0.6, 0.2, { tint: '#7fb1e8' });
  place(S, 'potted_plant_02', -4.6, 0.125, 3.5, 0.3); place(S, 'potted_plant_01', 4.6, 0.125, -0.6, 0); place(S, 'Barrel_01', 4.5, 0.125, 2.6, 0.4, { tint: '#2d62b6' });
  place(S, 'plastic_crate_02', -4.5, 0.125, 0.4, 0.2); place(S, 'cardboard_box_01', 4.4, 0.125, 1.6, 0.3);
  // mural of the jersey on the workshop's yard-side wall
  panel(S, 6.6, 3.8, muralTex(), 5.13, 2.05, -4.0, Math.PI / 2);
  // ===== the yard: low wall at the back and the far side, gate posts, a lamp; parked bikes are instanced (count set per shot) =====
  const brick = pbr('red_brick', [6, 0.6], { color: '#e8b49a' }), cap = mat('#d8d2c6');
  wallRun(S, Y.x0, Y.z0, Y.x1, Y.z0, 1.7, brick, 0.24); wallRun(S, Y.x1, Y.z0, Y.x1, Y.z1 - 0.3, 1.7, brick, 0.24); wallRun(S, 5.2, Y.z0, Y.x0, Y.z0, 1.7, brick, 0.24);
  for (const x of [Y.x0 + 0.3, Y.x1 - 0.3]) box(S, 0.5, 2.1, 0.5, cap, x, 1.05, Y.z1 - 0.2);
  place(S, 'street_lamp_01', Y.x1 - 1.0, 0.11, -10, -Math.PI / 2);
  const bays = yardBays(); S.userData.bays = bays;
  const yard = crowd(bays.map(([x, z, ry]) => [x, z, ry, 0.11]), { lod: 1 }); yard.name = 'yard'; yard.count = 0; S.add(yard); S.userData.yard = yard;
  // overflow along the pavement and the street once the yard is full (a day = 372, and more keep coming)
  const over = []; for (let i = 0; i < 70; i++) { const o = [-30 + i * 1.1 + (i > 26 ? 12 : 0), 4.95 + (R() - 0.5) * 0.15, -Math.PI / 2 + 0.15 + (R() - 0.5) * 0.2, 0.12]; if (i < 22 || i > 26) over.push(o); }   // the shop front stays clear
  for (let i = 0; i < 60; i++) { const o = [-20 + i * 1.15, 7.6 + (i % 2) * 1.2, (R() < 0.5 ? 0.25 : -0.25) + Math.PI * (i % 3 === 0 ? 1 : 0), 0.0]; if (i < 22 || i > 26) over.push(o); }   // a gap opposite the yard gate
  const ov = crowd(over.map(([x, z, ry, y]) => [x, z, ry, y]), { lod: 1 }); ov.name = 'overflow'; ov.count = 0; S.add(ov); S.userData.over = ov;
  // the 15-in-a-row (one hour) are the first 15 bays; hero bikes for the ramp roll-off
  const rollBike = skuter(); rollBike.name = 'rollBike'; rollBike.visible = false; S.add(rollBike); S.userData.rollBike = rollBike;
  const TR = truck(); TR.position.set(60, 0, 9.3); S.add(TR); S.userData.truck = TR;
  const TR2 = truck(); TR2.position.set(-40, 0, 9.3); TR2.visible = false; S.add(TR2); S.userData.truck2 = TR2;
  // ===== the town around it =====
  ruko(S, -12.5, -0.6, 13, 0, { sign: 'WARUNG NASI', signBg: '#1f7a46', open: 1, roof: 'clay' });
  ruko(S, -28, -0.6, 16, 0, { sign: 'TOKO BANGUNAN', signBg: '#c0392b', col: '#e6edf2' });
  ruko(S, 41, -0.6, 14, 0, { sign: 'CUCI MOTOR', signBg: '#2e86c1', col: '#f4e7d7', roof: 'clay' });
  ruko(S, 57, -0.6, 14, 0, { sign: 'FOTOKOPI', signBg: '#8e44ad' });
  const across = [[-26, 14, 'APOTEK', '#16a085'], [-10, 12, 'TOKO KELONTONG', '#d35400'], [5, 14, 'SALON', '#c2185b'], [21, 16, 'WARUNG KOPI', '#6d4c41'], [38, 14, 'ATK & PULSA', '#1565c0'], [54, 14, 'SEMBAKO', '#2e7d32']];
  for (const [x, w, s, bg] of across) ruko(S, x, 16.3, w, Math.PI, { sign: s, signBg: bg, roof: x % 2 ? 'clay' : undefined, col: ['#f1e8d6', '#e8efe9', '#f6e3cf'][Math.abs(x) % 3] });
  const tops = []; for (let x = -40; x <= 80; x += 24) tops.push(pole(S, x, 5.4)); cables(S, tops, 0.6);
  const tops2 = []; for (let x = -28; x <= 80; x += 24) tops2.push(pole(S, x, 13.9)); cables(S, tops2, 0.6);
  for (const [x, z, h, s] of [[-6.5, -14, 8, 3.2], [6, -26, 9, 3.6], [20, -28, 9.5, 3.8], [36, -24, 8, 3.2], [-18, -16, 9, 3.4], [-34, -12, 7.5, 3.0], [48, -14, 8.5, 3.4], [64, -10, 9, 3.6], [70, 30, 9, 3.6], [-45, 28, 9, 3.4], [12, 32, 8, 3.0]])
    tree(S, x, z, h, s, Math.abs(Math.round(x * 3 + z)));
  const roofM = pbr('clay_roof_tiles', [3, 2], { color: '#d48a5c' }), roofG = pbr('grey_roof_01', [3, 2], { color: '#b9bec4' });
  // R11 kampung behind the yard, laid out on purpose: rows of houses facing narrow lanes (gang) that run toward the mosque,
  // one- and two-storey, hip and gable roofs in terracotta / brown / grey zinc / a few blue-glazed, water tanks (toren) on
  // stands, low front walls, banana plants and papaya in the gaps; brighter walls near the yard, the dome is the focal point
  const roofCols = ['#c9714a', '#d48a5c', '#a85a3c', '#8a5a44', '#b9bec4', '#9aa3ab', '#4f7fa8'], kWallM = {}, roofMs = {};
  const RM = (c) => (roofMs[c] ??= pbr(c === '#b9bec4' || c === '#9aa3ab' ? 'grey_roof_01' : 'clay_roof_tiles', [3, 2], { color: c }));
  const WM = (c) => (kWallM[c] ??= pbr('white_plaster_02', [3, 2], { color: c }));
  const tankM = [mat('#f08a24', { roughness: 0.5 }), mat('#2f6fb3', { roughness: 0.5 }), mat('#e9e6df', { roughness: 0.5 })], legM = mat('#5d6268', { roughness: 0.7 });
  const doorM = mat('#6b4a32'), winM = mat('#2c3a46', { roughness: 0.2 }), trunkBM = mat('#8a9a52'), leafBM = mat('#5f9a3a', { roughness: 0.8, side: THREE.DoubleSide });
  const banana = (par, x, z, sc) => { const G = new THREE.Group(); G.position.set(x, 0, z); G.scale.setScalar(sc); par.add(G); cyl(G, 0.09, 0.13, 1.7, trunkBM, 0, 0.85, 0, 8);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(), lf = mesh(new THREE.PlaneGeometry(0.42, 1.5), leafBM, Math.cos(a) * 0.45, 1.85, Math.sin(a) * 0.45); lf.rotation.set(0.9, -a + Math.PI / 2, 0); G.add(lf); } };
  const S0 = S, KG = new THREE.Group(); { const S = KG;   // built into a temp group, merged below
  for (let row = 0; row < 6; row++) { const z0 = -38 - row * 11.5, face = row % 2 ? Math.PI : 0;   // pairs of rows face each other across a gang
    for (let x = -62; x < 84; ) { const w = rr(6, 9), d = rr(7, 9), two = R() < 0.22, h = two ? rr(5.8, 6.6) : rr(3.2, 4.0);
      if (R() < 0.12) { banana(S, x + w / 2, z0 + rr(-2, 2), rr(0.9, 1.3)); x += w * 0.6; continue; }   // a gap with plants
      const H = new THREE.Group(); H.position.set(x + w / 2, 0, z0); H.rotation.y = face + rr(-0.04, 0.04); S.add(H);
      const wc = ['#f3ead8', '#e4eef0', '#f6e2c8', '#eaf1e1', '#f2d9d2', '#f7efc4', '#dfeaf5'][Math.floor(R() * 7)];
      box(H, w, h, d, WM(wc), 0, h / 2, 0);
      const rc = roofCols[Math.floor(R() * (R() < 0.08 ? 7 : 6))], hip = R() < 0.6;
      if (hip) { const rf = mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.56, rr(1.6, 2.4), 4), RM(rc), 0, h + 0.95, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.42, 1, d / Math.hypot(w, d) * 1.42); H.add(rf); }
      else { const rh = rr(1.6, 2.2), sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.5, 0); sh.lineTo(0, rh); sh.lineTo(d / 2 + 0.5, 0); sh.lineTo(-d / 2 - 0.5, 0);   // a gable, ridge along x
        const gg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.6, bevelEnabled: false }); gg.translate(0, 0, -(w + 0.6) / 2); const rf = mesh(gg, RM(rc), 0, h, 0); rf.rotation.y = Math.PI / 2; H.add(rf); }
      box(H, 0.9, 2.0, 0.08, doorM, rr(-w / 4, w / 4), 1.0, d / 2 + 0.02); box(H, 1.1, 0.9, 0.08, winM, rr(-w / 3, w / 3), 2.0, d / 2 + 0.02);
      if (two) box(H, 1.1, 0.9, 0.08, winM, rr(-w / 3, w / 3), h - 1.4, d / 2 + 0.02);
      box(H, w, 0.9, 0.18, WM('#e7e1d4'), 0, 0.45, d / 2 + 1.6);   // low front wall
      if (R() < 0.38) { const tx = rr(-w / 3, w / 3), tz = rr(-d / 4, d / 4), ty = h + (hip ? 0.4 : 0.2);   // toren on a steel stand
        for (const [lx, lz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(H, 0.07, 1.2, 0.07, legM, tx + lx, ty + 0.6, tz + lz);
        cyl(H, 0.55, 0.55, 1.1, tankM[Math.floor(R() * 3)], tx, ty + 1.75, tz, 14); }
      x += w + rr(0.8, 2.2); } }
  for (let i = 0; i < 18; i++) banana(S, rr(-60, 80), -42 - Math.floor(rr(0, 6)) * 11.5 + 5.6, rr(0.9, 1.4));   // plants along the gangs
  } mergeStatic(KG, S0);
  { const MQ = new THREE.Group(); MQ.position.set(46, 0, -120); S.add(MQ); const wm = pbr('white_plaster_02', [4, 2], { color: '#f4f1e8' });
    box(MQ, 18, 7, 18, wm, 0, 3.5, 0); const dome = mesh(new THREE.SphereGeometry(6.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#3f8f6a', { roughness: 0.35, metalness: 0.3 }), 0, 7, 0); MQ.add(dome);
    cyl(MQ, 0.9, 1.1, 26, wm, 11, 13, 6, 16); cyl(MQ, 1.4, 1.4, 1.2, mat('#3f8f6a'), 11, 22, 6, 16); const tip = mesh(new THREE.ConeGeometry(1.2, 3.2, 16), mat('#3f8f6a', { metalness: 0.3, roughness: 0.4 }), 11, 27.6, 6); MQ.add(tip); }
  for (const [x, z, h, s] of [[-22, -38, 10, 4], [3, -40, 11, 4.4], [28, -44, 10, 4], [52, -38, 11, 4.2], [70, -48, 10, 4], [-40, -50, 12, 4.6], [14, -62, 11, 4.4], [40, -70, 12, 4.8], [-12, -72, 11, 4.2], [60, -86, 12, 4.6]])
    tree(S, x, z, h, s, Math.abs(Math.round(x * 5 + z)) + 900);
  for (let i = 0; i < 40; i++) { const a = rr(-1.2, 1.2) - Math.PI / 2, d = rr(180, 340), x = Math.cos(a) * d + 20, z = Math.sin(a) * d; tree(S, x, z, rr(9, 14), rr(4, 6), i + 50); }
  for (let i = 0; i < 9; i++) { const x = -260 + i * 70 + rr(-20, 20); box(S, rr(40, 90), rr(30, 70), 40, mat(['#8fa39a', '#9aae9f', '#86998f'][i % 3], { roughness: 1 }), x, 0, -420 - rr(0, 60)); }
  { const hill = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#7f9a86', { roughness: 1 }), 60, 0, -700, { cast: false }); hill.scale.set(520, 120, 160); S.add(hill);
    const h2 = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8ea596', { roughness: 1 }), -380, 0, -640, { cast: false }); h2.scale.set(420, 90, 140); S.add(h2); }

  // ===== G: the pitch grid, 5 across x 6 deep, numbered 1-29 in reading order (seen from the south); carpets fill in order =====
  const GR = new THREE.Group(); GR.position.set(...K.G); S.add(GR); GR.name = 'grid';
  flat(GR, 3400, 3400, mat('#a9a57a', { roughness: 1 }), 0, 0, -0.04);   // big enough that the high crane never sees its edge
  const carpet = new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 0.85 }); carpet.map.wrapS = carpet.map.wrapT = THREE.RepeatWrapping;
  const grass = new THREE.MeshStandardMaterial({ map: grassStripes(), roughness: 1 });
  S.userData.grid = []; const GG = new THREE.Group(), GOALM = { post: mat('#f6f6f2', { roughness: 0.5 }), net: new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 1, side: THREE.DoubleSide }) };
  for (let k = 0; k < 30; k++) { const i = k % 5, j = Math.floor(k / 5), x = -5 * 80 / 2 + 80 * (i + 0.5), z = -6 * 117 / 2 + 117 * (j + 0.5);
    { const gm = grass.clone(); gm.color = new THREE.Color().setHSL(0.27 + (rr(0, 1) - 0.5) * 0.025, 0.25 + rr(0, 0.12), 0.88 + rr(0, 0.12)); flat(GR, 68 + 8, 105 + 8, gm, x, z, 0.02); }
    for (const s2 of [-1, 1]) { const gz = z + s2 * 52.5, post = GOALM.post, net = GOALM.net;   // R11: goals
      for (const px of [-3.66, 3.66]) box(GG, 0.14, 2.44, 0.14, post, x + px, 1.22, gz); box(GG, 7.46, 0.14, 0.14, post, x, 2.44, gz);
      const nb = box(GG, 7.32, 2.3, 1.8, net, x, 1.15, gz + s2 * 0.95); nb.castShadow = false; }
    const cm = carpet.clone(); cm.map = carpet.map.clone(); cm.map.needsUpdate = true; cm.map.repeat.set(68 / 15, 105 / 16);
    const c = flat(GR, 68, 105, cm, x, z, 0.04); c.visible = false;
    const nl = flat(GR, 80, 117, new THREE.MeshStandardMaterial({ map: pitchLines(105, 68, 6, k < 29 ? k + 1 : null), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), x, z, 0.06); nl.userData.ndSkip = true;
    S.userData.grid.push({ carpet: c, x, z }); }
  mergeStatic(GG, GR);
  const paint = flat(GR, 470, 74, new THREE.MeshStandardMaterial({ map: canvasTex(2048, 314, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 200px Anton'; g.lineWidth = 16; g.strokeStyle = 'rgba(20,20,20,.6)'; g.strokeText('1 LAPANGAN = 4.760 MOTOR', w / 2, h / 2); g.fillStyle = 'rgba(255,216,74,.97)'; g.fillText('1 LAPANGAN = 4.760 MOTOR', w / 2, h / 2); }),
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -6 * 117 / 2 - 50, 0.07); paint.userData.ndSkip = true;
  for (let i = 0; i < 26; i++) tree(GR, rr(-430, 430), (i % 2 ? 1 : -1) * rr(560, 640), rr(10, 15), rr(5, 7), i + 200);
  for (let i = 0; i < 20; i++) tree(GR, (i % 2 ? 1 : -1) * rr(330, 420), rr(-560, 560), rr(10, 15), rr(5, 7), i + 300);

  // ===== R: the toll road (along x), the queue of bikes in the left lane, gantry over it =====
  const RD = new THREE.Group(); RD.position.set(...K.RD); S.add(RD); RD.name = 'toll';
  flat(RD, 9000, 3000, mat('#9fa073', { roughness: 1 }), 2000, 0, -0.05);
  const tt = tollTex(); tt.repeat.set(400, 1); flat(RD, 8000, 32, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.9 }), 2000, 0, 0.02);
  for (const z of [0, -16.4, 16.4]) box(RD, 8000, 0.85, 0.5, mat('#d8d4cc', { roughness: 0.8 }), 2000, 0.42, z);
  { const P = new Merger(), Rf = new Merger(), pg = new THREE.BoxGeometry(0.14, 1.0, 0.14), rg = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let x = -300; x <= 5200; x += 25) for (const z of [-15.6, 15.6]) { P.add(pg, new THREE.Matrix4().makeTranslation(x, 0.5, z)); Rf.add(rg, new THREE.Matrix4().makeTranslation(x, 0.86, z)); }
    RD.add(new THREE.Mesh(P.build(), mat('#f2efe8', { roughness: 0.6 }))); RD.add(new THREE.Mesh(Rf.build(), new THREE.MeshStandardMaterial({ color: '#ff9a2e', emissive: '#ff7a1a', emissiveIntensity: 1.2 }))); }
  for (let x = -200; x <= 5000; x += 40) { const L = new THREE.Group(); L.position.set(x, 0, 0); RD.add(L); const m = mat('#7b828c', { roughness: 0.5, metalness: 0.5 });
    cyl(L, 0.09, 0.14, 11, m, 0, 5.5, 0, 8); for (const s of [-1, 1]) { box(L, 0.1, 0.1, 1.8, m, 0, 10.8, s * 0.9); box(L, 0.32, 0.16, 0.7, mat('#2c3036'), 0, 10.7, s * 1.75); } }
  for (let i = 0; i < 60; i++) tree(RD, rr(-300, 5000), (i % 2 ? 1 : -1) * rr(30, 70), rr(8, 13), rr(4, 6), i + 400);
  { // gantry: two posts, a truss, the green sign facing the camera in the queue shots (seen from the east)
    const GT = new THREE.Group(); GT.position.set(-60, 0, 0); RD.add(GT); const steel = mat('#8c939c', { roughness: 0.4, metalness: 0.5 });
    for (const z of [-17, 17.5]) cyl(GT, 0.3, 0.3, 12.6, steel, 0, 6.3, z, 10);
    box(GT, 0.9, 1.0, 35, steel, 0, 12.3, 0.2);
    const sg = canvasTex(1400, 520, (g, w, h) => { g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.font = '800 64px Manrope'; g.textAlign = 'left'; g.fillText('TOL CIPALI', 60, 130); g.textAlign = 'right'; g.fillText('116,75 km', w - 60, 130);
      g.fillRect(60, 220, w - 120, 6); g.fillStyle = '#ffd84a'; g.textAlign = 'left'; g.font = '800 64px Manrope'; g.fillText('ANTREAN AEROX', 60, 320); g.textAlign = 'right'; g.font = '900 96px Anton'; g.fillText('269 km', w - 60, 322);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '800 46px Manrope'; g.fillText('LEBIH DARI 2 × PANJANG TOL CIPALI', w / 2, 440); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), new THREE.MeshStandardMaterial({ map: sg, emissive: '#ffffff', emissiveMap: sg, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide }));
    sign.position.set(0.5, 9.2, 8.6); sign.rotation.y = Math.PI / 2; GT.add(sign); box(GT, 0.2, 5.6, 14.4, mat('#2a2d33'), 0.35, 9.2, 8.6); }
  // the queue: bikes nose to tail in the left lane (1.98 m each), 3D near the start, headlight dots beyond
  const QZ = 6.8, qn = 520, ql = []; for (let i = 0; i < qn; i++) ql.push([-40 + i * 1.98, QZ, Math.PI, 0.02]);
  const Q3 = crowd(ql.map(([x, z, ry, y]) => [x, z, ry, y]), { lod: 1 }); Q3.name = 'queue'; RD.add(Q3); S.userData.queue = Q3;
  { const far = []; for (let i = qn; i < 2600; i++) far.push([-40 + i * 1.98, QZ]); const pos = new Float32Array(far.length * 3); far.forEach((p, i) => { pos[i * 3] = p[0] - 0.95; pos[i * 3 + 1] = 0.8; pos[i * 3 + 2] = p[1]; });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,236,200,.85)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: tex, color: '#fff1d6', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    pts.userData.ndSkip = true; pts.renderOrder = 3; RD.add(pts);
    const strip = flat(RD, 2600 * 1.98, 0.8, mat('#2a2b30', { roughness: 0.8 }), -40 + (qn + 1300) * 1.98, QZ, 0.03); strip.userData.ndSkip = true; }

  // sun: afternoon, from the south-west (lights the workshop front and the yard), warm
  sun(S, [-45, 55, 52], 40, { color: '#ffd9a8', i: 3.1, map: 4096 }); S.userData.sun.shadow.radius = 3.5; S.userData.sunCol0 = '#ffd9a8'; S.userData.sunI0 = 3.1;
  S.userData.look = { sky: true, skyCols: [[0.93, 0.89, 0.82], [0.34, 0.58, 0.91]],   // R8: a warm, painterly horizon into clean azure
     clouds: 0.6, env: true, hemi: ['#d6e4ff', '#b09478', 1.3], fog: ['#e9e4dc', 60, 520],
    sat: 1.0, expo: 1.1, bloom: 0.45, ink: 1.8, inkMix: 0.3, ao: 0.4, tone: 1, gain: '#fff4e8', inkFar: 90, curve: 0.06, glow: 0.1, lift: 0.045, liftCol: '#6a5a52' };
  // per-shot state: bikes in the yard / on the pavement, the truck, the board, the clock, the pitch carpets, the queue
  let boardKey = '';
  S.userData.update = (st) => {
    const yd = st.yard ?? 0; yard.count = Math.min(bays.length, Math.round(yd)); ov.count = Math.min(over.length, Math.round(st.over ?? 0));
    const T = st.truck || null; TR.visible = !!T; if (T) { TR.position.set(T.x, 0, T.z ?? 9.3); TR.rotation.y = T.ry ?? 0; TR.userData.ramp(T.ramp ?? 0); TR.userData.load(T.load ?? 6); }
    const T2 = st.truck2 || null; TR2.visible = !!T2; if (T2) { TR2.position.set(T2.x, 0, T2.z ?? 9.3); TR2.rotation.y = T2.ry ?? 0; TR2.userData.ramp(T2.ramp ?? 0); TR2.userData.load(T2.load ?? 6); }
    const RB = st.rollBike || null; rollBike.visible = !!RB; if (RB) { rollBike.position.set(RB.x, RB.y ?? 0, RB.z); rollBike.rotation.set(0, RB.ry ?? 0, RB.pitch ?? 0, 'YXZ'); rollBike.userData.roll(RB.roll || 0); }
    const H = st.hero || {}; hero.visible = H.hide !== true; if (H.x !== undefined) { hero.rotation.order = 'YXZ'; hero.position.set(H.x, 0.125 + (H.dy || 0), H.z); hero.rotation.y = H.ry ?? hero.rotation.y; hero.rotation.x = H.roll || 0; hero.rotation.z = H.pitch || 0; }   // R8: the bike can sink on its springs and rock (a person leaning on it)
    const B = st.board || { page: 'hook', k: 1 }, key = JSON.stringify(B); if (key !== boardKey) { boardKey = key; const t = board.userData.tex; drawBoard(t.userData.g, t.image.width, t.image.height, B); t.needsUpdate = true; }
    const clock = S.getObjectByName('clock'); if (clock) { const m = st.clock ?? 16 * 60 + 20; clock.traverse((c) => { if (c.name === 'wall_clock_minute_hand') c.rotation.z = -((m % 60) / 60) * Math.PI * 2; if (c.name === 'wall_clock_hours_hand') c.rotation.z = -((m / 60) % 12 / 12) * Math.PI * 2; }); }
    for (const [k, p] of S.userData.grid.entries()) { const f = Math.max(0, Math.min(1, (st.grid ?? 0) - k)); p.carpet.visible = f > 0.001;
      if (f > 0.001) { p.carpet.scale.y = f; p.carpet.position.z = p.z - 105 * (1 - f) / 2; p.carpet.material.map.repeat.set(68 / 15, 105 / 16 * f); } }
  };
  return S;
}
export { SK };
