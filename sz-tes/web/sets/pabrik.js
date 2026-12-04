// "pabrik" — an old-factory world of our own, the same kind of world as the reference reel: a cobbled courtyard by a white
// building, a red-brick factory with gables, arched windows and a chimney, a muddy tank yard, a wheat field with a dirt road,
// and a frosty field at dusk with a row of tanks. Buildings, ground, trees and grass are built here (Poly Haven CC0 textures);
// the tanks and small props are ready-made models (models.js). No markings, logos or characters of the reference.
// Zones: A courtyard (0,0,0) · B factory yard (80,0,0) · C frost field (-80,0,0) · D wheat field (170,0,0)
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, rng, sun, Merger } from './util.js';
import { pbr, box, cyl, blob, cable } from './gang.js';
import { stopwatch } from './props.js';
import { place, size } from './models.js';

const R = rng(77), rr = (a, b) => a + (b - a) * R();
const OLIVE = '#7a8650', OLIVE2 = '#6c7a46', GREYW = '#eceee8', WINTER = '#f0f2ee', SAND = '#c9a96a';

// ---------------- trees: a few dark inner blobs + many alpha-tested leaf cards (reads as real foliage in Cycles) ----------------
const ICO = new THREE.IcosahedronGeometry(1, 2);
const LEAFTEX = {};
function leafTex(pal) {
  const k = pal.join(); if (LEAFTEX[k]) return LEAFTEX[k];
  const t = canvasTex(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); const r = rng(pal.length * 7 + pal[0].length);
    for (let i = 0; i < 70; i++) { const x = W * (0.1 + 0.8 * r()), y = H * (0.1 + 0.8 * r()), d = Math.hypot(x - W / 2, y - H / 2); if (d > W * 0.46) continue;
      g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2); g.fillStyle = pal[i % pal.length]; g.beginPath(); g.ellipse(0, 0, 7 + r() * 6, 15 + r() * 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 12); g.stroke(); g.restore(); } });
  return (LEAFTEX[k] = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
}
const Q1 = new THREE.PlaneGeometry(1, 1);
function canopy(G, cx, cy, cz, rx, ry, n, size, pal, seed) {
  const M = new Merger(), r = rng(seed);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, u = 2 * r() - 1, rad = Math.cbrt(0.35 + 0.65 * r()), q = Math.sqrt(1 - u * u);
    const p = V(cx + Math.cos(a) * q * rx * rad, cy + u * ry * rad, cz + Math.sin(a) * q * rx * rad), k = size * (0.75 + 0.5 * r());
    M.add(Q1, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)), V(k, k, 1))); }
  const me = new THREE.Mesh(M.build(), leafTex(pal)); me.castShadow = true; me.receiveShadow = true; G.add(me); return me;
}
function leafy(par, x, z, h = 7, s = 2.4, pal = ['#4f8f3a', '#3f7d33', '#68a447', '#2f5f28', '#7fb24f'], trunk = '#5f4630') {
  const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const r = rng(Math.round(x * 13 + z * 7) & 0xffff), k = s / 2.4;
  cyl(G, 0.1 * k, 0.22 * k, h * 0.66, mat(trunk), 0, h * 0.33, 0, 8);
  for (let i = 0; i < 4; i++) { const b = blob(G, s * 0.5, s * 0.42, s * 0.5, mat('#2c4a22', { roughness: 0.95 }), (r() - 0.5) * s * 0.6, h * 0.62 + s * (0.2 + 0.5 * r()), (r() - 0.5) * s * 0.6, 10); b.geometry = ICO; }
  for (let i = 0; i < 4; i++) canopy(G, (r() - 0.5) * s * 0.8, h * 0.62 + s * (0.25 + 0.55 * r()), (r() - 0.5) * s * 0.8, s * 0.62, s * 0.5, 34, 0.95 * k, pal, (x * 31 + z * 7 + i * 101) | 0);
  return G;
}
function birch(par, x, z, h = 9, s = 1.8, leaf = ['#7fae4c', '#5f9a3e', '#9cc25c', '#4c7f33']) {
  const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const r = rng(Math.round(x * 31 - z * 17) & 0xffff);
  cyl(G, 0.08, 0.13, h * 0.8, mat('#ece8de', { roughness: 0.7 }), 0, h * 0.4, 0, 8);
  for (let i = 0; i < 4; i++) box(G, 0.17, 0.04 + r() * 0.05, 0.17, mat('#2e2b28'), 0, 1 + r() * h * 0.6, 0);
  if (leaf) { const b = blob(G, s * 0.45, s * 0.7, s * 0.45, mat('#3c6a2c', { roughness: 0.95 }), 0, h * 0.72, 0, 10); b.geometry = ICO;
    canopy(G, 0, h * 0.72, 0, s * 0.55, s * 0.85, 46, 0.75, leaf, (x * 17 + z * 3) | 0); }
  else for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, y0 = h * (0.45 + 0.4 * r()), L = h * (0.2 + 0.2 * r()); const br = cyl(G, 0.025, 0.045, L, mat('#f3f1ec', { roughness: 0.6 }), Math.cos(a) * L * 0.4, y0 + L * 0.35, Math.sin(a) * L * 0.4, 6); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); }
  return G;
}

// ---------------- buildings ----------------
const GLASS = () => mat('#1f2a33', { roughness: 0.12, metalness: 0.35 });
function windowTall(par, x, y, z, ry, w = 1.1, h = 2.2, o = {}) {   // dark glass, frame + glazing bars, sill; faces +z before ry
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; par.add(G); const fr = mat(o.frame || '#f4f2ec', { roughness: 0.6 });
  box(G, w, h, 0.06, GLASS(), 0, 0, 0);
  for (const [a, b, c, d] of [[0, h / 2, w + 0.12, 0.1], [0, -h / 2, w + 0.12, 0.1], [-w / 2, 0, 0.09, h], [w / 2, 0, 0.09, h]]) box(G, c, d, 0.1, fr, a, b, 0.04);
  const nx = o.nx ?? 2, ny = o.ny ?? 3; for (let i = 1; i < nx; i++) box(G, 0.04, h, 0.06, fr, -w / 2 + (w * i) / nx, 0, 0.05); for (let j = 1; j < ny; j++) box(G, w, 0.04, 0.06, fr, 0, -h / 2 + (h * j) / ny, 0.05);
  box(G, w + 0.3, 0.08, 0.24, mat(o.sill || '#e9e4da'), 0, -h / 2 - 0.08, 0.1);
  if (o.arch) { G.add(mesh(new THREE.CircleGeometry(w / 2, 24, 0, Math.PI), GLASS(), 0, h / 2, 0.032));
    for (let i = 1; i < nx; i++) { const sp = box(G, 0.04, w / 2, 0.06, fr, -w / 2 + (w * i) / nx, h / 2 + w / 4, 0.05); sp.rotation.z = (i - nx / 2) * -0.5; }
    G.add(mesh(new THREE.TorusGeometry(w / 2 + 0.02, 0.06, 6, 24, Math.PI), fr, 0, h / 2, 0.06));
    if (o.brickArch) G.add(mesh(new THREE.TorusGeometry(w / 2 + 0.2, 0.15, 4, 24, Math.PI), mat(o.brickArch, { roughness: 0.8 }), 0, h / 2, 0.02)); }
  return G;
}
// white plastered building with tall windows, slate roof, downpipe; facade toward +x
function whiteHouse(par, x0, x1, z0, z1, h) {
  const G = new THREE.Group(); par.add(G); const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  G.add(mesh(new THREE.BoxGeometry(w, h, d), pbr('white_plaster_02', [d / 2.5, h / 2.5], { color: '#f4f1ea', ns: 0.7, flat: true }), cx, h / 2, cz));
  box(G, w + 0.1, 0.55, d + 0.1, pbr('concrete', [d / 2, 0.3], { color: '#c8c4bc' }), cx, 0.27, cz);
  box(G, w + 0.12, 0.16, d + 0.12, mat('#e9e6df'), cx, h - 0.08, cz);
  const roofM = pbr('grey_roof_01', [d / 2, 2], { color: '#9aa0a8', side: THREE.DoubleSide }); const rh = 2.4, run = w / 2 + 0.4;
  for (const s of [-1, 1]) { const L = Math.hypot(run, rh); const geo = new THREE.PlaneGeometry(L, d + 0.8); geo.rotateX(-Math.PI / 2);
    const pl = mesh(geo, roofM, cx + s * run / 2, h + rh / 2 - rh * 0.4 / run, cz); pl.rotation.z = -s * Math.atan2(rh, run); G.add(pl); }
  for (const zz of [z0, z1]) { const gab = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh * (w / 2) / run)]); G.add(mesh(new THREE.ShapeGeometry(gab), pbr('white_plaster_02', [w / 2.5, 1], { side: THREE.DoubleSide, color: '#f4f1ea', flat: true }), cx, h, zz)); }
  for (let i = 0; i < Math.floor(d / 2.8); i++) { const z = z1 - 1.6 - i * 2.8; windowTall(G, x1 + 0.03, h * 0.36, z, Math.PI / 2, 1.05, 2.3, { arch: i % 2 === 0, ny: 4 }); windowTall(G, x1 + 0.03, h * 0.8, z, Math.PI / 2, 1.0, 1.5); }
  cyl(G, 0.06, 0.06, h, mat('#3c4a58', { roughness: 0.4, metalness: 0.4 }), x1 + 0.12, h / 2, z1 - 0.5, 10);
  return G;
}
// long red-brick hall: a row of gables toward +z, each bay with a tall arched window (or an arched gate), white coping
function brickFactory(par, x0, x1, z, d, h, bays, o = {}) {
  const G = new THREE.Group(); par.add(G); const w = x1 - x0, gw = w / bays, cx0 = (x0 + x1) / 2;
  const brick = pbr('red_brick', [w / 2.2, h / 2.2], { color: o.tint || '#ffcfb0', ns: 0.9 }), white = mat('#efe9df', { roughness: 0.7 }), roofM = mat('#5e5a5c', { roughness: 0.8 });
  G.add(mesh(new THREE.BoxGeometry(w, h, d), brick, cx0, h / 2, z - d / 2));
  box(G, w + 0.2, 0.22, 0.3, white, cx0, h - 0.2, z + 0.05); box(G, w + 0.2, 0.5, 0.25, pbr('concrete', [w / 2, 0.3], { color: '#b9b0a4' }), cx0, 0.25, z + 0.05);
  const gh = gw * 0.48;
  for (let i = 0; i < bays; i++) { const cx = x0 + gw * (i + 0.5);
    const sh = new THREE.Shape([new THREE.Vector2(-gw / 2, 0), new THREE.Vector2(gw / 2, 0), new THREE.Vector2(0, gh)]);
    G.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), pbr('red_brick', [gw / 2.2, 1.6], { color: o.tint || '#ffe2d0' }), cx, h, z - d));
    const L = Math.hypot(gw / 2, gh), ang = Math.atan2(gh, gw / 2);
    for (const s of [-1, 1]) { const pl = box(G, L + 0.25, 0.1, d + 0.3, roofM, cx + s * gw / 4, h + gh / 2 + 0.06, z - d / 2); pl.rotation.z = -s * ang;
      const cp = box(G, L + 0.1, 0.2, 0.34, white, cx + s * gw / 4, h + gh / 2 + 0.12, z + 0.06); cp.rotation.z = -s * ang; }
    box(G, 0.36, 0.5, 0.34, white, cx, h + gh + 0.08, z + 0.06);
    if (o.gate === i) { // big arched gate: dark opening, white arch, wooden doors half open
      const gwid = gw * 0.62, ghei = h * 0.62; box(G, gwid, ghei, 0.1, mat('#1a1716'), cx, ghei / 2, z + 0.02); G.add(mesh(new THREE.CircleGeometry(gwid / 2, 24, 0, Math.PI), mat('#1a1716'), cx, ghei, z + 0.03));
      G.add(mesh(new THREE.TorusGeometry(gwid / 2 + 0.22, 0.2, 4, 28, Math.PI), white, cx, ghei, z + 0.05));
      for (const s of [-1, 1]) { const dr = box(G, gwid / 2, ghei * 0.95, 0.08, pbr('brown_planks_05', [0.6, 1.6], { color: '#8d6a48' }), cx + s * (gwid / 2 + 0.05), ghei * 0.475, z + gwid * 0.18); dr.rotation.y = s * 1.15; }
    } else windowTall(G, cx, h * 0.42, z + 0.03, 0, gw * 0.42, h * 0.52, { arch: true, frame: '#e9e2d4', nx: 3, ny: 4, brickArch: '#efe9df' });
    windowTall(G, cx, h + gh * 0.34, z + 0.03, 0, gw * 0.12, gw * 0.12, { arch: true, frame: '#e9e2d4', nx: 1, ny: 1 });
  }
  return G;
}
function chimney(par, x, z, h, r0 = 1.4, r1 = 0.9) { const c = cyl(par, r1, r0, h, pbr('red_brick', [4, h / 2.2], { color: '#ffa880' }), x, h / 2, z, 28);
  cyl(par, r1 + 0.18, r1 + 0.18, 0.7, mat('#efe9df'), x, h - 1.4, z, 28); cyl(par, r1 + 0.12, r1 + 0.12, 0.5, mat('#3a2f2a'), x, h - 0.25, z, 28); return c; }
function steps(par, x, z, ry, n = 4, w = 1.8) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const m = pbr('concrete', [1, 0.3], { color: '#f2efe8' });
  for (let i = 0; i < n; i++) box(G, w, 0.17 * (n - i), 0.34, m, 0, 0.085 * (n - i), i * 0.34); return G; }
function fence(par, x, z0, z1, h = 1.6) { const m = pbr('brown_planks_05', [0.3, 1], { color: '#c98d5a' }); for (let z = z0; z > z1; z -= 0.17) box(par, 0.05, h + rr(-0.06, 0.06), 0.14, m, x, h / 2, z);
  for (const y of [0.35, h - 0.3]) box(par, 0.06, 0.09, z0 - z1, mat('#8a5a34'), x - 0.05, y, (z0 + z1) / 2); }
function poleWood(par, x, z, h = 9) { cyl(par, 0.12, 0.17, h, pbr('brown_planks_05', [0.3, 3], { color: '#8a6a4a' }), x, h / 2, z, 10); box(par, 1.9, 0.12, 0.12, mat('#5a4636'), x, h - 0.6, z);
  for (const s of [-0.75, -0.25, 0.25, 0.75]) cyl(par, 0.04, 0.05, 0.14, mat('#e8e2d6', { roughness: 0.3 }), x + s, h - 0.47, z, 8); return V(x, h - 0.42, z); }
function aFrame(par, x, z, h = 6.2) {   // wooden lifting tripod with a chain and hook
  const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const wood = mat('#9a7a52', { roughness: 0.85 }), top = V(0, h, 0);
  for (const a of [0, 2.1, 4.2]) { const foot = V(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2), dir = top.clone().sub(foot), L = dir.length();
    const lg = mesh(new THREE.CylinderGeometry(0.09, 0.12, L, 8), wood); lg.position.copy(foot.clone().add(top).multiplyScalar(0.5)); lg.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize()); G.add(lg); }
  const ch = mat('#3a3836', { metalness: 0.6, roughness: 0.4 }); for (let i = 0; i < 18; i++) { const l = mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 10), ch, 0, h - 0.15 - i * 0.12, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; G.add(l); }
  G.add(mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI * 1.4), ch, 0, h - 2.4, 0)); return G;
}

// ---------------- ground cover ----------------
// tufts of blades (canvas texture, alpha-tested) merged into one mesh. o: cols, h [min,max], aspect, blades, lean, lw, ear, keep(x,z), y
function tufts(par, cx, cz, w, d, n, seed, o = {}) {
  const cols = o.cols || ['#d8cfb8', '#c9bea2', '#e6dfcc', '#b9ad90'];
  const tex = canvasTex(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); const r = rng(seed); for (let i = 0; i < (o.blades || 34); i++) { const x = W * (0.12 + 0.76 * r()), lean = (r() - 0.5) * (o.lean || 70), hh = H * (0.4 + 0.58 * r());
    g.strokeStyle = cols[i % cols.length]; g.lineWidth = o.lw || 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + lean * 0.3, H - hh * 0.6, x + lean, H - hh); g.stroke();
    if (o.ear) { g.fillStyle = cols[(i + 1) % cols.length]; g.beginPath(); g.ellipse(x + lean, H - hh + 10, 4, 13, lean / 120, 0, Math.PI * 2); g.fill(); } } });
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: o.tint || '#ffffff' }), M = new Merger(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); const r = rng(seed + 1);
  const [h0, h1] = o.h || [0.25, 0.55];
  for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * w, z = cz + (r() - 0.5) * d, s = h0 + r() * (h1 - h0), a0 = r(); if (o.keep && !o.keep(x, z)) continue;
    for (const a of [0, Math.PI / 2]) M.add(q, new THREE.Matrix4().compose(V(x, (o.y || 0) - 0.03, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a + a0 * 3, 0)), V(s * (o.aspect || 1.3), s, s))); }
  const me = new THREE.Mesh(M.build(), m); me.castShadow = !!o.cast; me.receiveShadow = true; par.add(me); return me;
}
function ground(par, tex, w, d, x, z, rep, col, o = {}) { const g = mesh(new THREE.PlaneGeometry(w, d), tex === 'flat' ? mat(col, { roughness: 1 }) : pbr(tex, rep, { color: col, ns: o.ns ?? 1.1, rough: o.rough ?? 1 }), x, o.y || 0, z); g.rotation.x = -Math.PI / 2; g.castShadow = false; par.add(g); return g; }
function puddle(par, x, z, sx, sz, ry = 0) { const p = mesh(new THREE.CircleGeometry(1, 28), mat('#3a3b3e', { roughness: 0.05, metalness: 0.1 }), x, 0.012, z); p.rotation.set(-Math.PI / 2, 0, ry); p.scale.set(sx, sz, 1); p.castShadow = false; par.add(p); return p; }
function tyreFlat(par, x, y, z, s = 1, ry = 0) { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; G.scale.setScalar(s); par.add(G); const [w, h, d] = size('tyre'); place(G, 'tyre', 0, d / 2, -h / 2, 0, { rx: Math.PI / 2 }); return G; }
const tyreStack = (par, x, z, n, ry = 0) => { for (let i = 0; i < n; i++) tyreFlat(par, x + rr(-0.05, 0.05), i * size('tyre')[2] * 0.97, z + rr(-0.05, 0.05), 1, ry + rr(0, 3)); };

// ---------------- the world ----------------
export function pabrik() {
  const S = new THREE.Group(); S.name = 'pabrik';
  // base planes far out (no edge of the world ever shows): green/brown east of x=-25, snow west of it
  ground(S, 'flat', 2000, 4000, 975, 0, null, '#7f8a52', { y: -0.03 }); ground(S, 'flat', 2000, 4000, -1025, 0, null, '#dfe2ec', { y: -0.03 });

  // ===== A — courtyard: cobbles, white building on the left, grey tank by it with the gun over the yard, desk, spare wheels, fence, trees
  const A = new THREE.Group(); S.add(A);
  ground(A, 'cobblestone_01', 44, 44, 0, -6, [20, 20], '#e8e4de', { ns: 1.3 });
  { const H = new THREE.Group(); H.rotation.y = -Math.PI / 2; A.add(H); whiteHouse(H, -15, -7.5, 2.4, 15, 7.6); }        // facade toward +z at z = -7.5, x -15..-2.4
  cyl(A, 0.07, 0.07, 7.6, mat('#3c4a58', { roughness: 0.4, metalness: 0.4 }), -2.75, 3.8, -7.35, 10);
  box(A, 10.0, 0.68, 8.3, pbr('concrete', [4, 2], { color: '#ece8e0' }), -7.0, 0.34, -3.35);                                  // loading dock along the building
  steps(A, -3.6, 0.97, 0, 4, 2.2);
  place(A, 'tiger', -4.6, 0.68, -1.85, 0.35);                                                                 // gun out over the yard
  place(A, 'table', -1.25, 0, -1.55, 0.0, { s: 1.0, sy: 1.45, bright: 1.35, warm: 1.32 });
  { const th = size('table')[1] * 1.45; tyreFlat(A, -1.6, th, -1.62, 0.55); place(A, 'jerry', -0.55, th, -1.45, -0.6, { s: 0.55 }); }
  for (let i = 0; i < 6; i++) place(A, 'tyre', -2.0 + i * 0.52, 0, -6.6 - (i % 2) * 0.1, 0.05 * i, { rx: -0.1 });
  place(A, 'crateMil', 1.4, 0, -6.2, 0.2); place(A, 'barrel', 1.9, 0, -4.9, 0); place(A, 'ladder', -2.3, 0, -6.9, 0.3, { s: 1.4 });
  fence(A, 2.6, 4.5, -10.5); tufts(A, 1.9, -3, 1.2, 14, 320, 3, { cols: ['#5f8f3a', '#4f7f32', '#7aa44a'], h: [0.18, 0.4] });
  for (const [x, z, h, s] of [[4.6, -4, 7, 2.6], [6.8, -9.5, 8.5, 3.1], [4.0, -13, 7.5, 2.8], [5.4, 0, 6.5, 2.4], [8.6, -2.5, 8, 3], [-3, -19, 9, 3.4], [2.5, -18, 8, 3]]) leafy(A, x, z, h, s);
  brickFactory(A, 4, 22, -22, 10, 7, 3, { tint: '#ffb08a' });

  // ===== B — factory yard (x+80): dark mud with puddles, long brick hall with gables + gate, chimney, five olive tanks, tripod, tyres, crates, trees
  const B = new THREE.Group(); B.position.set(80, 0, 0); S.add(B);
  ground(B, 'brown_mud_dry', 70, 70, 0, -8, [22, 22], '#e3d2bd', { ns: 1.5, rough: 0.8 });
  for (const [x, z, sx, sz, r] of [[-3, -6, 1.6, 0.8, 0.3], [2.5, -12, 2.2, 1.0, -0.4], [-8, -13, 1.2, 0.6, 0.1], [6, -3, 1.0, 0.5, 0.8], [0.5, 1.5, 1.4, 0.7, 0.2], [-6, -2, 0.9, 0.5, 0.5]]) puddle(B, x, z, sx, sz, r);
  tufts(B, 0, -6, 34, 26, 900, 21, { cols: ['#c9a65a', '#b08d4a', '#d8bf7a'], h: [0.08, 0.2], lw: 3, blades: 18 });   // straw bits in the mud
  brickFactory(B, -27, 27, -19, 16, 7.6, 6, { gate: 3, tint: '#ffb08a' }); chimney(B, 7, -30, 30);
  place(B, 't34', -4.5, 0, -9.5, 0.55, { name: 'mover_tankB1' }); place(B, 't34', 4.4, 0, -12.4, -1.35); place(B, 'tiger', 9.5, 0, -13, 0.15);
  place(B, 't34', -10.5, 0, -4.5, 0.9);
  place(B, 't34r', 1.5, 0, 3.0, 0.0, { name: 'mover_hero' }); place(B, 'crate', 1.5 - 2.7, 1.42, 3.0, 0.02, { s: 1.5, name: 'mover_crate' });   // the action scene: hero tank + crate on its back
  aFrame(B, 4.6, -13.0, 6.6);
  tyreStack(B, 6.2, -1.5, 5); tyreStack(B, 7.0, -2.3, 4); tyreStack(B, 5.6, -2.6, 3);
  place(B, 'crateMil', -7.2, 0, 0.6, 0.3); place(B, 'crateMil', -7.0, size('crateMil')[1], 0.7, 0.1); place(B, 'crateMil', -6.1, 0, 0.9, -0.2);
  place(B, 'barrel', 8.6, 0, -5.2, 0); place(B, 'barrel', 9.2, 0, -5.8, 0.6); place(B, 'jerry', -2.4, 0, 1.2, 0.8); place(B, 'jerry', -2.0, 0, 1.5, 1.9);
  place(B, 'ladder', -14, 0, -18.3, 0, { rx: -0.2 });
  for (const [x, z, h, s] of [[-31, -14, 9, 3.4], [-34, -6, 8, 3], [31, -12, 8.5, 3.2], [34, -4, 9, 3.4], [-20, -34, 10, 4], [-6, -36, 9, 3.6], [18, -35, 10, 4], [30, -28, 9, 3.6], [-30, -26, 9, 3.4], [-14, 8, 8, 3], [16, 9, 8.5, 3.2]]) leafy(B, x, z, h, s);

  // ===== C — frost field at dusk (x-80): frosted grass, a dark road with a row of winter tanks, one green tank with a crate, poles + wires, birches
  const C = new THREE.Group(); C.position.set(-80, 0, 0); S.add(C);
  ground(C, 'snow_02', 110, 150, 0, -40, [36, 48], '#f4f5fc', { ns: 0.7, rough: 0.9 });
  ground(C, 'brown_mud_dry', 7, 150, -6, -40, [3, 60], '#5a5048', { y: 0.006, ns: 0.8 });
  const frost = { cols: ['#ffffff', '#eef1fc', '#e1e6f7', '#ffffff'], h: [0.22, 0.48], lw: 4, blades: 30, keep: (x) => Math.abs(x + 6) > 3.8 };
  tufts(C, 4, -6, 22, 22, 4200, 5, frost); tufts(C, 0, -40, 60, 50, 6000, 9, frost); tufts(C, -6, -2, 60, 14, 2600, 13, frost);
  for (let i = 0; i < 10; i++) place(C, 'tank', -6 + (i % 2 ? 0.35 : -0.35), 0, -10 - i * 8.2, Math.PI / 2 + rr(-0.05, 0.05), { paint: i === 3 ? OLIVE2 : WINTER });
  { const t = place(C, 't34', 3.6, 0, -3.2, 0.0, { name: 'mover_tankC1' }); place(t, 'crate', -1.75, 1.42, 0, 0.03, { s: 1.9 }); }
  place(C, 'crate', -10.2, 0, -6, 0.4, { s: 0.9 });
  { const tops = []; for (let i = 0; i < 6; i++) tops.push(poleWood(C, 6.5, -6 - i * 22, 9)); const cm = mat('#2a2826', { roughness: 0.6 }); for (let i = 0; i < tops.length - 1; i++) for (const k of [-0.75, -0.25, 0.25, 0.75]) cable(C, tops[i].clone().add(V(k, 0, 0)), tops[i + 1].clone().add(V(k, 0, 0)), 0.9, cm); }
  for (let i = 0; i < 34; i++) { const x = rr(4, 30) * (R() < 0.75 ? 1 : -1) - (R() < 0.5 ? 0 : 10), z = rr(-90, -12); if (Math.abs(x + 6) < 6) continue; birch(C, x, z, rr(7, 11), rr(1.4, 2.2), null); }
  for (let i = 0; i < 26; i++) birch(C, rr(-50, 40), rr(-118, -100), rr(8, 12), rr(1.6, 2.4), ['#f2f4fb', '#dfe5f3', '#ffffff']);

  // ===== D — wheat field (x+170): gold wheat left of a dirt road, green verge, poles + wires along the road, birch tree lines, one sand tank
  const D = new THREE.Group(); D.position.set(170, 0, 0); S.add(D);
  const wheatTex = canvasTex(512, 512, (g, W, H) => { const r = rng(4); g.fillStyle = '#d6a43a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#e8bd52', '#c38d2a', '#f2d06a', '#b07a22'][i % 4]; g.fillRect(r() * W, r() * H, 2, 6 + r() * 10); } }, { repeat: [30, 50] });
  const wg = mesh(new THREE.PlaneGeometry(60, 160), new THREE.MeshStandardMaterial({ map: wheatTex, roughness: 1 }), -32, 0.004, -50); wg.rotation.x = -Math.PI / 2; wg.castShadow = false; D.add(wg);
  ground(D, 'flat', 60, 160, 33, -50, null, '#6f9a3e', { y: 0.002 });
  ground(D, 'concrete', 5, 160, 0, -50, [2, 60], '#e9d3a6', { y: 0.008, ns: 0.6 });
  ground(D, 'flat', 2.2, 160, -3.6, -50, null, '#5f9a38', { y: 0.006 });
  tufts(D, -3.6, -30, 2.2, 90, 2600, 31, { cols: ['#5f9a38', '#78b048', '#4c8430'], h: [0.15, 0.35] });
  const wheat = { cols: ['#f0c75a', '#d9a63c', '#e9b94a', '#c99430'], h: [0.8, 1.15], aspect: 0.9, blades: 40, lw: 4, lean: 30, ear: true };
  tufts(D, -18, -14, 28, 30, 9000, 41, wheat); tufts(D, -24, -60, 40, 60, 9000, 43, wheat);
  tufts(D, 18, -30, 30, 90, 2600, 47, { cols: ['#6f9a3e', '#5f8a36', '#86ad4c'], h: [0.15, 0.4] });
  { const tops = []; for (let i = 0; i < 7; i++) tops.push(poleWood(D, 4.2, 6 - i * 26, 9.5)); const cm = mat('#2a2826', { roughness: 0.6 }); for (let i = 0; i < tops.length - 1; i++) for (const k of [-0.75, -0.25, 0.25, 0.75]) cable(D, tops[i].clone().add(V(k, 0, 0)), tops[i + 1].clone().add(V(k, 0, 0)), 1.1, cm); }
  for (let i = 0; i < 40; i++) birch(D, rr(-60, 50), rr(-132, -112), rr(8, 12), rr(1.8, 2.6));
  for (let i = 0; i < 14; i++) birch(D, rr(-46, -38), rr(-100, -10), rr(8, 11), rr(1.8, 2.4));
  for (let i = 0; i < 10; i++) birch(D, rr(10, 22), rr(-70, -20), rr(8, 11), rr(1.8, 2.4));
  place(D, 'tank', 0.3, 0, -4.5, Math.PI / 2 + 0.06, { paint: SAND, name: 'mover_tankD5' });

  const watch = stopwatch(); S.add(watch); S.userData.props = { watch };
  // things that move in a shot (tanks): home pose kept, shots give offsets in the zone's own axes
  S.userData.movers = {}; S.traverse((o) => { if (o.name && o.name.startsWith('mover_')) { o.userData.home = { p: o.position.clone(), ry: o.rotation.y }; S.userData.movers[o.name] = o; } });
  sun(S, [38, 62, 30], 30, { color: '#ffd9a8', i: 3.1, map: 4096 }); S.userData.sun.shadow.radius = 3.5; S.userData.sunCol0 = '#ffd9a8'; S.userData.sunI0 = 3.1;
  S.userData.look = { sky: true, skyCols: [[0.72, 0.84, 0.97], [0.33, 0.57, 0.92]], clouds: 0.6, env: true, hemi: ['#d6e4ff', '#b09478', 1.3], fog: ['#e9e4dc', 40, 260],
    sat: 1.0, expo: 1.1, bloom: 0.45, ink: 1.8, inkMix: 0.3, ao: 0.4, tone: 1, gain: '#fff4e8', inkFar: 90, curve: 0.06, glow: 0.22, lift: 0.045, liftCol: '#6a5a52' };
  return S;
}
// per-zone looks for the shots (three.js preview); Blender takes the matching HDRI from the shot's bl.env
export const ZONE_LOOK = {
  noon: {},
  dusk: { skyCols: [[0.98, 0.78, 0.74], [0.6, 0.62, 0.86]], clouds: 0.75, hemi: ['#e8d8ff', '#b8b0c8', 1.25], fog: ['#e9d6dc', 25, 170], gain: '#ffe9ea', sat: 0.92, glow: 0.3 },
};
