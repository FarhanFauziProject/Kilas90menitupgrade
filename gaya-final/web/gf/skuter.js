// A sporty maxi-scooter like the Aerox, built in code (no free ready-made model was available: the styloo pack now costs money).
// Painted blue-black, no brand marks. Metres; the bike faces +x, y up, z = its left side; origin on the ground between the wheels.
// skuter() -> a Group (one mesh per part, named wheels 'wF' / 'wR' that roll about z) for the hero bikes;
// skuterGeo() -> one merged geometry with vertex colours for the crowds (InstancedMesh, see crowd()).
import * as THREE from '../lib/three.module.js';

const WB = 1.35, RF = 0.268, RR = 0.278, XF = WB / 2, XR = -WB / 2;   // wheelbase, tyre radii, axle x
export const SK = { len: 1.98, wid: 0.7, wb: WB, rf: RF, rr: RR, xf: XF, xr: XR };
// overhaul: the body was flat near-black (#26272c, roughness .78) and swallowed every shape. Now: a deep blue-graphite painted
// body under clear coat (the sky and the rim light run along its curves), satin black trim plastic, matte textured plastic,
// grained seat, rubber, brushed alloy, chrome. Values stay dark enough to read as "black Aerox" but never clip to black.
const C = { blue: '#2463d8', blueD: '#183f95', black: '#30343c', matte: '#2d394f', grey: '#5d626b', alloy: '#a3aab3', chrome: '#d9dde3', rubber: '#1d1d20',
  seat: '#26252a', tyre: '#232326', trim: '#31343b', lens: '#cfe3ff', paint: '#ffffff', dark: '#1d2027', gold: '#c99a2e', red: '#d01f2b', amber: '#f1a531', lamp: '#fffaf0', smoke: '#38404a' };
const MATS = {};
function M(key) {
  if (MATS[key]) return MATS[key];
  const o = { blue: { rough: 0.38, metal: 0.2, cc: 0.65, ccr: 0.16 }, blueD: { rough: 0.4, metal: 0.2, cc: 0.6, ccr: 0.15 }, black: { rough: 0.5, metal: 0.05, cc: 0.35, ccr: 0.3 },
    matte: { rough: 0.44, metal: 0.15, cc: 0.6, ccr: 0.18 }, paint: { rough: 0.42, metal: 0.18, cc: 0.6, ccr: 0.16, vc: true }, dark: { rough: 0.55, metal: 0.05, cc: 0.4, ccr: 0.3 }, grey: { rough: 0.62, metal: 0.15 }, alloy: { rough: 0.32, metal: 0.85 }, chrome: { rough: 0.12, metal: 1 },
    rubber: { rough: 0.9, metal: 0 }, tyre: { rough: 0.82, metal: 0, tread: true }, trim: { rough: 0.5, metal: 0.08, cc: 0.25, ccr: 0.35 }, seat: { rough: 0.72, metal: 0, sheen: 0.5 }, gold: { rough: 0.3, metal: 0.85 },
    red: { rough: 0.25, metal: 0, em: 0.55, cc: 1 }, amber: { rough: 0.25, metal: 0, em: 0.35, cc: 1 }, lamp: { rough: 0.15, metal: 0, em: 1.1 }, lens: { rough: 0.05, metal: 0.1, em: 0.45, cc: 1, ccr: 0.02 }, smoke: { rough: 0.06, metal: 0.1, cc: 1, ccr: 0.03 } }[key];
  let bump = null; if (o.tread && typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 64); g.strokeStyle = '#000'; g.lineWidth = 5;
    for (let x = -32; x < 544; x += 16) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 10, 32); g.lineTo(x, 46); g.stroke(); } bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 1); }
  return (MATS[key] = new THREE.MeshPhysicalMaterial({ bumpMap: bump, bumpScale: bump ? 2.2 : 1, color: C[key], roughness: o.rough, metalness: o.metal, clearcoat: o.cc || 0, clearcoatRoughness: o.ccr ?? 0.1,
    sheen: o.sheen || 0, sheenRoughness: 0.6, sheenColor: '#7c7a84', emissive: o.em ? C[key] : '#000000', emissiveIntensity: o.em || 0, envMapIntensity: o.cc ? 1.15 : 1.3, vertexColors: !!o.vc }));
}

// an extruded side profile [[x, y]...] (x forward, y up), width w centred on z, bevelled; taper(x, y) scales z (narrower nose / tail)
function prof(pts, w, o = {}) {
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const b = o.bevel ?? 0.03, g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.002, w - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: o.seg ?? 3, curveSegments: 6 });
  g.translate(0, 0, -(w - 2 * b) / 2);
  if (o.taper || o.dz) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) * (o.taper ? o.taper(x, y) : 1) + (o.dz || 0)); } }
  g.computeVertexNormals(); return g;
}
// smooth an outline: Catmull-Rom through the control points (closed), n samples
function smoothPts(pts, n = 64) { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal'); return c.getPoints(n).slice(0, n).map((v) => [v.x, v.y]); }
const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cyl = (r0, r1, h, seg = 14) => new THREE.CylinderGeometry(r0, r1, h, seg);
// a cylinder from point a to point b
function rod(a, b, r, seg = 10, r1) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = cyl(r1 ?? r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate(...A.clone().add(B).multiplyScalar(0.5).toArray()); return g; }

// ---------- wheel: tyre (lathe of a rounded section), 5 split spokes in blue, hub, brake disc ----------
function wheel(R, w, front) {
  const parts = [];
  const NS = dk(16, 6), sec = []; for (let i = 0; i <= NS; i++) { const a = -Math.PI / 2 + Math.PI * i / NS; sec.push(new THREE.Vector2(R - w * 0.5 + w * 0.5 * Math.cos(a) * 0.9 + 0.0, w * 0.5 * Math.sin(a))); }
  const tyre = new THREE.LatheGeometry([new THREE.Vector2(R - w * 0.62, -w * 0.42), ...sec.map((v) => new THREE.Vector2(v.x + 0.0, v.y)), new THREE.Vector2(R - w * 0.62, w * 0.42)], dk(64, 16));
  tyre.rotateX(Math.PI / 2); parts.push([tyre, 'tyre']);   // R8: own material with a tread pattern
  const rimR = R - w * 0.62;   // rim lip + spokes as one extruded star
  const s = new THREE.Shape(); s.absarc(0, 0, rimR, 0, Math.PI * 2, false);
  const hole = (a0, a1, r0, r1) => { const h = new THREE.Path(); h.absarc(0, 0, r1, a0, a1, false); h.absarc(0, 0, r0, a1, a0, true); h.closePath(); return h; };
  const N = 5, sp = 0.16;   // five Y-spokes: openings between them
  for (let k = 0; k < N; k++) { const a = k * 2 * Math.PI / N; s.holes.push(hole(a + sp, a + 2 * Math.PI / N - sp, 0.075, rimR - 0.022)); }
  const rim = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: dk(3, 1), curveSegments: dk(32, 8) }); rim.translate(0, 0, -0.025);
  parts.push([rim, 'blue']);
  const hub = cyl(0.05, 0.05, w * 0.9, 24); hub.rotateX(Math.PI / 2); parts.push([hub, 'alloy']);
  if (front) {   // R8: a wave-cut disc on its carrier and a two-piston caliper hugging it
    const ds = new THREE.Shape(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, rr = 0.125 + 0.007 * Math.sin(a * 12); ds[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    const dh = new THREE.Path(); dh.absarc(0, 0, 0.085, 0, Math.PI * 2, true); ds.holes.push(dh); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * 0.106, Math.sin(a) * 0.106, 0.006, 0, Math.PI * 2, true); ds.holes.push(h); }
    const disc = new THREE.ExtrudeGeometry(ds, { depth: 0.005, bevelEnabled: false, curveSegments: 8 }); disc.translate(0, 0, -0.05); parts.push([disc, 'chrome']);
    const car = new THREE.TorusGeometry(0.07, 0.012, 8, 24); car.translate(0, 0, -0.047); parts.push([car, 'black']);
    const cal = new THREE.CapsuleGeometry(0.026, 0.06, 6, 12); cal.rotateZ(Math.PI / 2 - 0.9); cal.translate(-0.075, 0.085, -0.05); cal.scale(1, 1, 1.4); parts.push([cal, 'gold']); }
  return parts;
}

// ---------- body (R7 remodel) ----------
// Proportions from the Yamaha Aerox 155 spec sheet (length 1.98 m, width 0.70 m, height 1.15 m, seat 0.79 m, wheelbase 1.35 m,
// 14" wheels) and its side / front-three-quarter photos (shape reference only). The R6 body was extruded flat side profiles
// (86 % faceted triangles: the "Minecraft" look). Now every painted panel is a smooth loft (gf/loft.js): a pointed front
// fairing with the V of LED blades running up its top edges and twin projectors in the apron, a tall centre tunnel between
// flat footboards, a long rear body that sweeps up into a sharp tail, a stepped seat; the paint is two-tone (graphite body,
// blue flashes) as vertex colour under one clear coat. Mechanical parts (wheels, fork, shocks, CVT case, exhaust) stay
// separate meshes with their own materials.
import { loft, tube, DETAIL } from './loft.js';
const dk = (n, min) => Math.max(min, Math.round(n * DETAIL.k));   // R9 LOD
const PAINT = { base: '#2b3446', blue: '#1f5fe0', dark: '#1b1e25', grey: '#4b5059' };
const sm01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// R7b: paint colours as linear RGB and a soft mix, so a colour boundary is a clean anti-aliased edge on a dense mesh
// (r7's hard per-vertex switch on coarse rings gave stair-stepped flashes)
const LIN = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, new THREE.Color(v).toArray()]));
const cmix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const band = (v, lo, hi, e = 0.02) => sm01(lo - e, lo + e, v) * (1 - sm01(hi - e, hi + e, v));
function bodyParts() {
  const P = [];
  // front fairing: tall over the leg shield, a long tapering nose; a blue flash along its flank under the headlight line,
  // the lower apron dark
  const cowlCol = (x, y, z) => { const line = 0.69 + 0.28 * sm01(0.82, 0.25, x), az = Math.abs(z);
    let c = cmix(LIN.base, LIN.blue, band(y, line - 0.075, line - 0.005) * sm01(0.05, 0.09, az) * sm01(0.2, 0.26, x));
    return cmix(c, LIN.dark, 1 - sm01(0.49 + 0.12 * sm01(0.3, 0.75, x), 0.515 + 0.12 * sm01(0.3, 0.75, x), y)); };
  P.push([loft([
    { x: 0.10, yb: 0.36, yt: 0.96, w: 0.215, n: 4.2, top: 0.42 }, { x: 0.22, yb: 0.42, yt: 1.01, w: 0.24, n: 4.0, top: 0.45 },
    { x: 0.38, yb: 0.49, yt: 0.98, w: 0.232, n: 3.7, top: 0.5 }, { x: 0.53, yb: 0.55, yt: 0.915, w: 0.195, n: 3.3, top: 0.54 },
    { x: 0.66, yb: 0.6, yt: 0.85, w: 0.145, n: 2.6, top: 0.55 }, { x: 0.76, yb: 0.66, yt: 0.805, w: 0.085, n: 2.4, top: 0.5 },
    { x: 0.835, yb: 0.715, yt: 0.765, w: 0.028, n: 2.2, top: 0.3 }], { seg: 96, steps: 18, color: cowlCol, capBulge: 0.04 }), 'paint']);
  // the V: two LED blades from the nose tip up the fairing's top edges, a dark brow over each, twin projectors in the apron
  for (const zs of [-1, 1]) {
    P.push([tube([[0.815, 0.762, zs * 0.03], [0.74, 0.805, zs * 0.085], [0.64, 0.86, zs * 0.15], [0.56, 0.9, zs * 0.19]], 0.011, { seg: 24 }), 'lamp']);
    P.push([tube([[0.8, 0.779, zs * 0.03], [0.73, 0.823, zs * 0.088], [0.63, 0.878, zs * 0.153], [0.555, 0.915, zs * 0.19]], 0.008, { seg: 24 }), 'dark']);
    const rec = new THREE.SphereGeometry(0.05, 32, 16); rec.scale(0.45, 0.42, 1.05); rec.translate(0.715, 0.645, zs * 0.07); P.push([rec, 'dark']);
    const ring = new THREE.TorusGeometry(0.03, 0.006, 10, 32); ring.scale(1, 0.5, 1.35); ring.rotateY(Math.PI / 2); ring.translate(0.73, 0.648, zs * 0.07); P.push([ring, 'chrome']);
    const prj = new THREE.SphereGeometry(0.03, 32, 16); prj.scale(0.3, 0.42, 1.2); prj.translate(0.728, 0.648, zs * 0.07); P.push([prj, 'lens']);
    const ind = new THREE.SphereGeometry(0.022, 16, 12); ind.scale(1.6, 0.6, 0.8); ind.translate(0.6, 0.58, zs * 0.175); P.push([ind, 'amber']); }
  // R8: three ram-air vent slots on each flank of the fairing (dark satin), angled with the V
  for (const zs of [-1, 1]) for (let i = 0; i < 3; i++) { const v = new THREE.CapsuleGeometry(0.009, 0.1 - i * 0.02, 4, 8); v.rotateZ(Math.PI / 2 + 0.42); v.scale(1, 1, 0.6);
    v.translate(0.43 + i * 0.045, 0.64 + i * 0.02, zs * (0.218 - i * 0.012)); P.push([v, 'trim']); }
  // windscreen: a short smoked visor over the dash; handlebar cover with the dash in it
  P.push([loft([{ x: 0.33, yb: 1.0, yt: 1.03, w: 0.14, n: 4 }, { x: 0.4, yb: 1.02, yt: 1.13, w: 0.13, n: 4, top: 0.2 }, { x: 0.45, yb: 1.0, yt: 1.18, w: 0.1, n: 4, top: 0.3 }, { x: 0.48, yb: 1.0, yt: 1.02, w: 0.05, n: 4 }], { seg: 32, steps: 6 }), 'smoke']);
  P.push([loft([{ x: 0.17, yb: 0.97, yt: 1.03, w: 0.12, n: 3 }, { x: 0.26, yb: 0.97, yt: 1.09, w: 0.18, n: 3, top: 0.4 }, { x: 0.4, yb: 0.98, yt: 1.07, w: 0.17, n: 3, top: 0.4 }, { x: 0.46, yb: 0.98, yt: 1.0, w: 0.08, n: 3 }], { seg: 40, steps: 6, color: () => PAINT.dark }), 'paint']);
  // centre tunnel between the feet (blue strip on its crest), flat footboards each side, a grey skirt under them
  P.push([loft([{ x: -0.2, yb: 0.31, yt: 0.55, w: 0.1, n: 3 }, { x: -0.08, yb: 0.31, yt: 0.64, w: 0.125, n: 3, top: 0.35 }, { x: 0.08, yb: 0.31, yt: 0.66, w: 0.13, n: 3, top: 0.35 }, { x: 0.2, yb: 0.32, yt: 0.6, w: 0.13, n: 3 }],
    { seg: 40, steps: 8, color: (x, y, z) => (y > 0.6 && Math.abs(z) < 0.07 ? PAINT.blue : PAINT.base) }), 'paint']);
  P.push([loft([{ x: -0.34, yb: 0.3, yt: 0.35, w: 0.22, n: 8 }, { x: -0.25, yb: 0.3, yt: 0.355, w: 0.275, n: 8 }, { x: 0.24, yb: 0.31, yt: 0.36, w: 0.275, n: 8 }, { x: 0.32, yb: 0.32, yt: 0.37, w: 0.23, n: 8 }], { seg: 40, steps: 6 }), 'black']);
  P.push([loft([{ x: -0.36, yb: 0.2, yt: 0.31, w: 0.17, n: 4 }, { x: 0.0, yb: 0.19, yt: 0.31, w: 0.2, n: 4 }, { x: 0.34, yb: 0.24, yt: 0.33, w: 0.18, n: 4 }], { seg: 32, steps: 6 }), 'grey']);
  // rear body: rises from the tunnel into the sharp tail; a long blue flash sweeps up its side
  const rearCol = (x, y, z) => { const c0 = 0.58 + 0.42 * sm01(-0.05, -0.85, x);
    let c = cmix(LIN.base, LIN.blue, band(y, c0 - 0.035, c0 + 0.03) * sm01(0.06, 0.1, Math.abs(z)) * sm01(-0.06, -0.1, x) * sm01(-0.84, -0.78, x));
    const lo = 0.5 + 0.3 * sm01(-0.3, -0.9, x); return cmix(c, LIN.dark, 1 - sm01(lo - 0.012, lo + 0.012, y)); };
  P.push([loft([
    { x: 0.02, yb: 0.36, yt: 0.78, w: 0.17, n: 3, top: 0.3 }, { x: -0.2, yb: 0.4, yt: 0.8, w: 0.2, n: 3, top: 0.3 }, { x: -0.45, yb: 0.49, yt: 0.86, w: 0.176, n: 2.8, top: 0.35 },
    { x: -0.66, yb: 0.64, yt: 0.93, w: 0.13, n: 2.5, top: 0.42 }, { x: -0.83, yb: 0.79, yt: 0.965, w: 0.07, n: 2.2, top: 0.42 }, { x: -0.93, yb: 0.87, yt: 0.955, w: 0.026, n: 1.8, top: 0.3 },
    { x: -0.975, yb: 0.905, yt: 0.94, w: 0.008, n: 1.6, top: 0.2 }],
    { seg: 96, steps: 18, color: rearCol, capBulge: 0.03 }), 'paint']);
  // the seat: long, rider part low, the passenger part stepped up behind
  P.push([loft([{ x: 0.1, yb: 0.79, yt: 0.83, w: 0.11, n: 4, top: 0.4 }, { x: 0.02, yb: 0.785, yt: 0.87, w: 0.16, n: 4, top: 0.45 }, { x: -0.22, yb: 0.795, yt: 0.875, w: 0.17, n: 4.5, top: 0.45 },
    { x: -0.42, yb: 0.83, yt: 0.9, w: 0.16, n: 4.5, top: 0.45 }, { x: -0.5, yb: 0.86, yt: 0.955, w: 0.15, n: 4.5, top: 0.45 }, { x: -0.68, yb: 0.895, yt: 0.985, w: 0.115, n: 4, top: 0.45 },
    { x: -0.79, yb: 0.915, yt: 0.97, w: 0.06, n: 3, top: 0.3 }], { seg: 40, steps: 8 }), 'seat']);
  // tail light (split, red) and the grab rail
  for (const zs of [-1, 1]) { const t = new THREE.SphereGeometry(0.04, 20, 12); t.scale(1.1, 0.42, 0.9); t.translate(-0.905, 0.9, zs * 0.03); P.push([t, 'red']); }
  P.push([tube([[-0.5, 0.94, 0.15], [-0.7, 0.99, 0.13], [-0.8, 1.0, 0.0], [-0.7, 0.99, -0.13], [-0.5, 0.94, -0.15]], 0.014, { seg: 40 }), 'grey']);
  // rear hugger / plate holder sweeping down behind the wheel, and the blank plate
  P.push([loft([{ x: -0.78, yb: 0.76, yt: 0.82, w: 0.06, n: 3 }, { x: -0.88, yb: 0.62, yt: 0.72, w: 0.07, n: 3 }, { x: -0.93, yb: 0.52, yt: 0.6, w: 0.08, n: 3 }], { seg: 24, steps: 6 }), 'black']);
  { const pl = new THREE.BoxGeometry(0.01, 0.11, 0.2); pl.rotateZ(0.25); pl.translate(-0.94, 0.6, 0); P.push([pl, 'black']); }
  // engine + CVT case on the left (z+) with a silver cover; the exhaust on the right (z-): black canister, silver heat shield, chrome tip
  P.push([loft([{ x: -0.12, yb: 0.2, yt: 0.4, w: 0.05, n: 3, dz: 0.13 }, { x: -0.3, yb: 0.17, yt: 0.52, w: 0.07, n: 3, dz: 0.14 }, { x: -0.6, yb: 0.17, yt: 0.5, w: 0.07, n: 3, dz: 0.14 }, { x: -0.73, yb: 0.22, yt: 0.42, w: 0.05, n: 3, dz: 0.13 }], { seg: 36, steps: 6 }), 'black']);
  P.push([loft([{ x: -0.24, yb: 0.26, yt: 0.42, w: 0.012, n: 3, dz: 0.215 }, { x: -0.44, yb: 0.24, yt: 0.47, w: 0.016, n: 3, dz: 0.215 }, { x: -0.62, yb: 0.27, yt: 0.42, w: 0.012, n: 3, dz: 0.215 }], { seg: 28, steps: 6 }), 'alloy']);
  P.push([tube([[-0.1, 0.26, -0.06], [-0.22, 0.24, -0.15], [-0.34, 0.32, -0.2]], 0.026), 'black']);
  P.push([loft([{ x: -0.34, yb: 0.3, yt: 0.4, w: 0.055, n: 2.2, dz: -0.205 }, { x: -0.5, yb: 0.34, yt: 0.49, w: 0.072, n: 2.2, dz: -0.21 }, { x: -0.74, yb: 0.39, yt: 0.53, w: 0.07, n: 2.2, dz: -0.21 }, { x: -0.85, yb: 0.42, yt: 0.52, w: 0.05, n: 2.2, dz: -0.205 }], { seg: 32, steps: 8 }), 'black']);
  P.push([loft([{ x: -0.42, yb: 0.37, yt: 0.46, w: 0.012, n: 4, dz: -0.272 }, { x: -0.58, yb: 0.4, yt: 0.51, w: 0.014, n: 4, dz: -0.276 }, { x: -0.74, yb: 0.43, yt: 0.52, w: 0.012, n: 4, dz: -0.272 }], { seg: 24, steps: 6 }), 'alloy']);
  P.push([tube([[-0.84, 0.47, -0.205], [-0.9, 0.48, -0.205]], 0.04, { seg: 4, rad: 20 }), 'chrome']);
  // twin rear shocks (gold springs, black tops)
  for (const z of [0.16, -0.16]) { P.push([rod([XR + 0.05, RR + 0.04, z], [-0.58, 0.66, z], 0.024, 14), 'gold']); P.push([rod([-0.6, 0.6, z], [-0.57, 0.74, z], 0.03, 14), 'black']); }
  // front fork: two legs from the axle up into the fairing, silver sliders, black stanchions
  const top = [0.5, 0.86];
  for (const z of [0.075, -0.075]) { P.push([rod([XF, RF, z], [lerp(XF, top[0], 0.45), lerp(RF, top[1], 0.45), z], 0.026, 14), 'alloy']); P.push([rod([lerp(XF, top[0], 0.45), lerp(RF, top[1], 0.45), z], [top[0], top[1], z], 0.03, 14), 'black']); }
  // front fender hugging the tyre (a smooth arc of sections)
  { const S = []; for (let i = 0; i <= 8; i++) { const a = (0.2 + 0.68 * i / 8) * Math.PI, r = RF + 0.035; S.push({ x: XF + Math.cos(a) * r, yb: RF + Math.sin(a) * r - 0.012, yt: RF + Math.sin(a) * r + 0.012, w: 0.06, n: 4 }); }
    P.push([loft(S.sort((a, b) => a.x - b.x), { seg: 24, steps: 3, color: () => PAINT.base }), 'paint']); }
  // handlebar: bar, grips with bar ends; mirrors on stalks (rounded heads)
  const HB = [0.29, 1.08];
  P.push([rod([HB[0], HB[1], -0.3], [HB[0], HB[1], 0.3], 0.014, 12), 'grey']);
  for (const z of [-1, 1]) { P.push([rod([HB[0], HB[1], z * 0.2], [HB[0] - 0.01, HB[1] - 0.01, z * 0.33], 0.021, 16), 'rubber']); P.push([rod([HB[0] - 0.01, HB[1] - 0.01, z * 0.33], [HB[0] - 0.01, HB[1] - 0.01, z * 0.355], 0.025, 16), 'chrome']);
    P.push([tube([[HB[0] + 0.01, HB[1] + 0.01, z * 0.17], [HB[0] - 0.03, HB[1] + 0.12, z * 0.22], [HB[0] - 0.06, HB[1] + 0.19, z * 0.26]], 0.009, { seg: 12, rad: 8 }), 'black']);
    const mh = new THREE.SphereGeometry(0.06, 24, 16); mh.scale(1.25, 0.6, 0.35); mh.rotateY(z * 0.25); mh.translate(HB[0] - 0.07, HB[1] + 0.23, z * 0.29); P.push([mh, 'black']); }
  // centre stand + passenger footpegs
  P.push([rod([-0.16, 0.2, 0.12], [-0.2, 0.02, 0.15], 0.015, 10), 'black']); P.push([rod([-0.16, 0.2, -0.12], [-0.2, 0.02, -0.15], 0.015, 10), 'black']);
  for (const z of [-1, 1]) P.push([rod([-0.32, 0.34, z * 0.2], [-0.36, 0.34, z * 0.27], 0.015, 10), 'grey']);
  return P;
}

let PARTS = {};
function parts() {
  const key = DETAIL.k; if (PARTS[key]) return PARTS[key];
  const B = bodyParts(), W = [];
  for (const [g, m] of wheel(RF, 0.115, true)) { g.translate(XF, RF, 0); W.push([g, m, 'wF']); }
  for (const [g, m] of wheel(RR, 0.14, false)) { g.translate(XR, RR, 0); W.push([g, m, 'wR']); }
  PARTS[key] = { body: B, wheels: W }; return PARTS[key];
}

// the hero bike: o.roll (m rolled) turns the wheels; returns a Group with .userData.roll(m)
export function skuter(o = {}) {
  const G = new THREE.Group(), P = parts();
  for (const [g, m] of P.body) { const me = new THREE.Mesh(g, M(m)); me.castShadow = me.receiveShadow = true; G.add(me); }
  const wh = {};
  for (const [g, m, k] of P.wheels) {
    if (!wh[k]) { wh[k] = new THREE.Group(); wh[k].name = k; const ax = k === 'wF' ? [XF, RF] : [XR, RR]; wh[k].position.set(ax[0], ax[1], 0); wh[k].userData.r = k === 'wF' ? RF : RR; G.add(wh[k]); }
    const gg = g.clone(); const ax = k === 'wF' ? [XF, RF] : [XR, RR]; gg.translate(-ax[0], -ax[1], 0);
    const me = new THREE.Mesh(gg, M(m)); me.castShadow = me.receiveShadow = true; wh[k].add(me);
  }
  G.userData.roll = (d) => { for (const k in wh) wh[k].rotation.z = -d / wh[k].userData.r; };
  if (o.roll) G.userData.roll(o.roll);
  return G;
}

// all parts merged into one geometry with vertex colours (for InstancedMesh crowds); lod 1 drops the small bits
let MERGED = {};
export function skuterGeo(lod = 0) {
  if (MERGED[lod]) return MERGED[lod];
  const k0 = DETAIL.k; if (lod >= 2) DETAIL.k = 0.35; const P = parts(); DETAIL.k = k0;
  const _ = 0, pos = [], nor = [], col = [];
  // R7: keep the smooth normals the part already has (re-computing them after toNonIndexed() made every crowd bike faceted)
  const add = (g, m) => { if (!g.attributes.normal) g.computeVertexNormals(); const n = (g.index ? g.toNonIndexed() : g.clone()); const c = new THREE.Color(C[m]); if (m === 'lamp' || m === 'red' || m === 'amber') c.multiplyScalar(1.4);
    const p = n.attributes.position.array, q = n.attributes.normal.array, vc = n.attributes.color ? n.attributes.color.array : null; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); }
    for (let i = 0; i < p.length / 3; i++) { if (vc) col.push(vc[i * 3], vc[i * 3 + 1], vc[i * 3 + 2]); else col.push(c.r, c.g, c.b); } };
  for (const [g, m] of P.body) { const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position), s = box.getSize(new THREE.Vector3()); if (lod && Math.max(s.x, s.y, s.z) < 0.09) continue; add(g, m); }
  for (const [g, m] of P.wheels) add(g, m);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeBoundingSphere();
  return (MERGED[lod] = geo);
}
let CROWD_MAT = null;
// an InstancedMesh of parked bikes: list of [x, z, yaw (rad), y?] in the parent's space
export function crowd(list, o = {}) {
  CROWD_MAT ??= new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 1.1 });
  const im = new THREE.InstancedMesh(skuterGeo(o.lod ?? 1), CROWD_MAT, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, z, ry, y = 0, lean = 0], i) => { e.set(lean, ry, 0, 'YXZ'); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m);
    // overhaul: no two bikes quite alike: a slight per-bike tint / brightness (paint batches, dust, sun on a fresh polish)
    const h = Math.sin(i * 12.9898 + x * 78.233 + z * 3.7) * 43758.5453, r = h - Math.floor(h), r2 = (h * 7.13) % 1;
    im.setColorAt(i, new THREE.Color().setRGB(0.9 + 0.16 * r, 0.9 + 0.14 * r + 0.03 * r2, 0.92 + 0.12 * r + 0.06 * r2)); });
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = o.cast ?? true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  // R9 perf: per-bike LOD. The mesh keeps every matrix; each frame the bikes within `near` metres of the camera are packed
  // into this mesh (full detail, ~98k triangles) and the rest into a child mesh of the light bike (lod 2, ~20k).
  // `count` keeps its meaning for the set code (how many bays are filled); the split only lives during a render.
  if (o.far !== false && typeof window !== 'undefined' && !new URLSearchParams(location.search).has('nolod')) {
    const far = new THREE.InstancedMesh(skuterGeo(2), CROWD_MAT, list.length); far.castShadow = im.castShadow; far.receiveShadow = true; far.count = 0; far.name = (o.name || 'crowd') + '-far';
    far.instanceMatrix.copy(im.instanceMatrix); if (im.instanceColor) far.instanceColor = im.instanceColor.clone(); far.boundingSphere = im.boundingSphere.clone(); im.add(far);
    im.userData.M = im.instanceMatrix.array.slice(); im.userData.Cc = im.instanceColor ? im.instanceColor.array.slice() : null; im.userData.far = far;
    let want = im.count; Object.defineProperty(im, 'count', { configurable: true, get() { return this._draw ?? want; }, set(v) { want = v; } });
    CROWDS.push(im); }
  return im;
}
const CROWDS = [], _c = new THREE.Vector3(), _m = new THREE.Matrix4();
export function updateCrowds(cam, near = 10) {
  for (const im of CROWDS) { im._draw = undefined; const far = im.userData.far; if (!im.visible) { far.count = 0; continue; }
    im.updateMatrixWorld(); _c.copy(cam.position).applyMatrix4(_m.copy(im.matrixWorld).invert());
    const M = im.userData.M, Cc = im.userData.Cc, A = im.instanceMatrix.array, B = far.instanceMatrix.array, n = im.count, n2 = near * near;
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const o = i * 16, dx = M[o + 12] - _c.x, dy = M[o + 13] - _c.y, dz = M[o + 14] - _c.z, isNear = dx * dx + dy * dy + dz * dz < n2;
      const k = isNear ? a++ : b++, T = isNear ? A : B; for (let q = 0; q < 16; q++) T[k * 16 + q] = M[o + q];
      if (Cc) { const CT = isNear ? im.instanceColor.array : far.instanceColor.array; CT[k * 3] = Cc[i * 3]; CT[k * 3 + 1] = Cc[i * 3 + 1]; CT[k * 3 + 2] = Cc[i * 3 + 2]; } }
    im._draw = a; far.count = b; im.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true; if (Cc) im.instanceColor.needsUpdate = far.instanceColor.needsUpdate = true; }
}
export function endCrowds() { for (const im of CROWDS) im._draw = undefined; }
if (typeof window !== 'undefined') window.__crowdLodEnd = endCrowds;
if (typeof window !== 'undefined') window.__crowdLod = updateCrowds;
// a top view of the bike for the far carpets (canvas, px per metre): used as a repeating tile
export function drawTop(g, cx, cy, ppm, yaw = 0) {
  g.save(); g.translate(cx, cy); g.rotate(yaw); const s = ppm;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0.04 * s, 0.05 * s, 1.02 * s, 0.33 * s, 0, 0, 7); g.fill();
  g.fillStyle = C.rubber; g.fillRect(0.5 * s, -0.06 * s, 0.38 * s, 0.12 * s); g.fillRect(-0.95 * s, -0.075 * s, 0.42 * s, 0.15 * s);
  g.fillStyle = C.matte; g.beginPath(); g.moveTo(0.92 * s, 0); g.lineTo(0.5 * s, -0.27 * s); g.lineTo(-0.15 * s, -0.24 * s); g.lineTo(-0.95 * s, -0.16 * s); g.lineTo(-0.98 * s, 0.16 * s); g.lineTo(-0.15 * s, 0.24 * s); g.lineTo(0.5 * s, 0.27 * s); g.closePath(); g.fill();
  g.fillStyle = C.blue; g.beginPath(); g.moveTo(0.86 * s, 0); g.lineTo(0.5 * s, -0.24 * s); g.lineTo(0.42 * s, -0.16 * s); g.lineTo(0.7 * s, 0); g.lineTo(0.42 * s, 0.16 * s); g.lineTo(0.5 * s, 0.24 * s); g.closePath(); g.fill();
  g.fillStyle = C.seat; g.beginPath(); g.ellipse(-0.45 * s, 0, 0.44 * s, 0.15 * s, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-0.35 * s, -0.05 * s, 0.25 * s, 0.05 * s, 0, 0, 7); g.fill();
  g.strokeStyle = C.grey; g.lineWidth = 0.05 * s; g.beginPath(); g.moveTo(0.44 * s, -0.34 * s); g.lineTo(0.44 * s, 0.34 * s); g.stroke();
  g.fillStyle = C.lamp; g.fillRect(0.84 * s, -0.08 * s, 0.06 * s, 0.16 * s); g.fillStyle = C.red; g.fillRect(-1.0 * s, -0.08 * s, 0.04 * s, 0.16 * s);
  g.restore();
}
