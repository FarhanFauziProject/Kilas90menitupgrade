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
const C = { blue: '#2463d8', blueD: '#183f95', black: '#2b2e35', matte: '#2a303b', grey: '#5d626b', alloy: '#a3aab3', chrome: '#d9dde3', rubber: '#1d1d20',
  seat: '#26252a', gold: '#c99a2e', red: '#d01f2b', amber: '#f1a531', lamp: '#fffaf0', smoke: '#38404a' };
const MATS = {};
function M(key) {
  if (MATS[key]) return MATS[key];
  const o = { blue: { rough: 0.3, metal: 0.25, cc: 1, ccr: 0.08 }, blueD: { rough: 0.4, metal: 0.2, cc: 0.6, ccr: 0.15 }, black: { rough: 0.5, metal: 0.05, cc: 0.35, ccr: 0.3 },
    matte: { rough: 0.38, metal: 0.18, cc: 1, ccr: 0.1 }, grey: { rough: 0.62, metal: 0.15 }, alloy: { rough: 0.32, metal: 0.85 }, chrome: { rough: 0.12, metal: 1 },
    rubber: { rough: 0.9, metal: 0 }, seat: { rough: 0.72, metal: 0, sheen: 0.5 }, gold: { rough: 0.3, metal: 0.85 },
    red: { rough: 0.25, metal: 0, em: 0.55, cc: 1 }, amber: { rough: 0.25, metal: 0, em: 0.35, cc: 1 }, lamp: { rough: 0.15, metal: 0, em: 1.1 }, smoke: { rough: 0.06, metal: 0.1, cc: 1, ccr: 0.03 } }[key];
  return (MATS[key] = new THREE.MeshPhysicalMaterial({ color: C[key], roughness: o.rough, metalness: o.metal, clearcoat: o.cc || 0, clearcoatRoughness: o.ccr ?? 0.1,
    sheen: o.sheen || 0, sheenRoughness: 0.6, sheenColor: '#7c7a84', emissive: o.em ? C[key] : '#000000', emissiveIntensity: o.em || 0, envMapIntensity: 1.15 }));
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
  const sec = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; sec.push(new THREE.Vector2(R - w * 0.5 + w * 0.5 * Math.cos(a) * 0.9 + 0.0, w * 0.5 * Math.sin(a))); }
  const tyre = new THREE.LatheGeometry([new THREE.Vector2(R - w * 0.62, -w * 0.42), ...sec.map((v) => new THREE.Vector2(v.x + 0.0, v.y)), new THREE.Vector2(R - w * 0.62, w * 0.42)], 40);
  tyre.rotateX(Math.PI / 2); parts.push([tyre, 'rubber']);
  const rimR = R - w * 0.62;   // rim lip + spokes as one extruded star
  const s = new THREE.Shape(); s.absarc(0, 0, rimR, 0, Math.PI * 2, false);
  const hole = (a0, a1, r0, r1) => { const h = new THREE.Path(); h.absarc(0, 0, r1, a0, a1, false); h.absarc(0, 0, r0, a1, a0, true); h.closePath(); return h; };
  const N = 5, sp = 0.16;   // five Y-spokes: openings between them
  for (let k = 0; k < N; k++) { const a = k * 2 * Math.PI / N; s.holes.push(hole(a + sp, a + 2 * Math.PI / N - sp, 0.075, rimR - 0.022)); }
  const rim = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 24 }); rim.translate(0, 0, -0.025);
  parts.push([rim, 'blue']);
  const hub = cyl(0.05, 0.05, w * 0.9, 16); hub.rotateX(Math.PI / 2); parts.push([hub, 'alloy']);
  if (front) { const disc = cyl(0.12, 0.12, 0.006, 28); disc.rotateX(Math.PI / 2); disc.translate(0, 0, -0.045); parts.push([disc, 'chrome']);
    const cal = new THREE.BoxGeometry(0.07, 0.05, 0.03); cal.translate(-0.1, 0.06, -0.06); parts.push([cal, 'gold']); }
  return parts;
}

// ---------- body (proportions measured from a side photo of the Aerox, metres; x forward, y up) ----------
function bodyParts() {
  const P = [];
  const nose = (x) => lerp(1, 0.4, sstep(0.3, 0.8, x));              // the front cowl narrows to a pointed nose
  const tail = (x) => lerp(1, 0.5, sstep(-0.45, -0.86, x));          // the tail narrows
  // front cowl: the nose with the headlights, up over the dash, down the inner leg shield to the tunnel, and back along the lower edge
  const cowl = smoothPts([[0.8, 0.75], [0.72, 0.84], [0.58, 0.94], [0.44, 1.01], [0.32, 1.0], [0.25, 0.92], [0.17, 0.77], [0.11, 0.62], [0.13, 0.52], [0.38, 0.5], [0.55, 0.57], [0.68, 0.65]], 80);
  P.push([prof(cowl, 0.48, { bevel: 0.05, taper: (x, y) => nose(x) * lerp(0.66, 1, sstep(0.5, 0.78, y)) }), 'matte']);
  // blue flash on the cowl flank + a grey vent under it
  P.push([prof([[0.62, 0.74], [0.5, 0.71], [0.34, 0.69], [0.27, 0.64], [0.4, 0.62], [0.56, 0.66]], 0.5, { bevel: 0.01, taper: (x, y) => nose(x) * lerp(0.66, 1, sstep(0.5, 0.78, y)) * 1.01 }), 'blue']);
  P.push([prof([[0.6, 0.66], [0.46, 0.6], [0.36, 0.57], [0.5, 0.56], [0.62, 0.62]], 0.5, { bevel: 0.008, taper: (x, y) => nose(x) * lerp(0.66, 1, sstep(0.5, 0.78, y)) * 1.01 }), 'grey']);
  // headlights: a V of two LED blades on the face of the nose (shapes drawn as seen from the front, laid on the nose's slope),
  // a dark brow over each, amber indicators low on the cowl
  const face = (pts, depth, col, x, y, tilt) => { const sh = new THREE.Shape(); pts.forEach(([z, yy], i) => (i ? sh.lineTo(z, yy) : sh.moveTo(z, yy))); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 }); g.rotateY(Math.PI / 2); g.rotateZ(tilt); g.translate(x, y, 0); P.push([g, col]); };
  for (const z of [-1, 1]) {
    face([[z * 0.018, 0.0], [z * 0.115, 0.05], [z * 0.125, 0.026], [z * 0.035, -0.024]], 0.035, 'lamp', 0.775, 0.772, 0.75);
    face([[z * 0.01, 0.035], [z * 0.12, 0.085], [z * 0.122, 0.066], [z * 0.02, 0.02]], 0.03, 'black', 0.765, 0.79, 0.75);
    const a = new THREE.BoxGeometry(0.04, 0.03, 0.05); a.translate(0.56, 0.6, z * 0.15); P.push([a, 'amber']); }
  // windscreen: a short smoked visor over the dash
  P.push([prof([[0.45, 1.0], [0.4, 1.12], [0.34, 1.19], [0.36, 1.06]], 0.26, { bevel: 0.01 }), 'smoke']);
  // centre tunnel (the tall spine between the feet), footboards each side with a grey skirt under them
  P.push([prof(smoothPts([[0.16, 0.62], [0.02, 0.64], [-0.1, 0.66], [-0.16, 0.5], [-0.14, 0.32], [0.2, 0.32], [0.2, 0.5]], 40), 0.24, { bevel: 0.035 }), 'matte']);
  P.push([prof([[0.3, 0.3], [0.27, 0.34], [-0.2, 0.34], [-0.24, 0.3]], 0.52, { bevel: 0.015 }), 'black']);
  P.push([prof([[0.34, 0.27], [0.3, 0.31], [-0.26, 0.31], [-0.3, 0.2], [0.2, 0.2]], 0.42, { bevel: 0.02 }), 'grey']);
  // rear body: from behind the tunnel up to the high tail; the seat sits on top of it
  const rear = smoothPts([[-0.1, 0.46], [-0.04, 0.68], [-0.3, 0.75], [-0.56, 0.84], [-0.76, 0.95], [-0.86, 0.95], [-0.84, 0.86], [-0.66, 0.72], [-0.44, 0.6], [-0.22, 0.5]], 72);
  P.push([prof(rear, 0.38, { bevel: 0.045, taper: (x) => tail(x) }), 'matte']);
  // two blue flashes along the rear side panel
  P.push([prof([[-0.12, 0.66], [-0.34, 0.75], [-0.56, 0.86], [-0.68, 0.92], [-0.52, 0.8], [-0.3, 0.7]], 0.4, { bevel: 0.01, taper: (x) => tail(x) }), 'blue']);
  P.push([prof([[-0.06, 0.58], [-0.24, 0.62], [-0.42, 0.68], [-0.3, 0.62], [-0.12, 0.55]], 0.4, { bevel: 0.008, taper: (x) => tail(x) }), 'blue']);
  // seat: long, stepped up for the passenger
  const seat = smoothPts([[0.09, 0.74], [0.04, 0.83], [-0.2, 0.85], [-0.42, 0.87], [-0.5, 0.92], [-0.7, 0.98], [-0.76, 0.95], [-0.68, 0.88], [-0.3, 0.78], [0.0, 0.73]], 64);
  P.push([prof(seat, 0.33, { bevel: 0.045, taper: (x) => lerp(1, 0.72, sstep(-0.45, -0.78, x)) }), 'seat']);
  // tail light + grab rail
  P.push([prof([[-0.82, 0.9], [-0.86, 0.93], [-0.84, 0.96], [-0.74, 0.95]], 0.2, { bevel: 0.01 }), 'red']);
  for (const z of [-1, 1]) P.push([rod([-0.5, 0.95, z * 0.15], [-0.74, 1.0, z * 0.11], 0.013), 'grey']);
  // rear hugger / plate holder sweeping down behind the wheel, and the blank plate
  P.push([prof([[-0.8, 0.82], [-0.88, 0.72], [-0.92, 0.56], [-0.88, 0.54], [-0.84, 0.68], [-0.76, 0.78]], 0.16, { bevel: 0.01 }), 'black']);
  { const pl = new THREE.BoxGeometry(0.01, 0.11, 0.2); pl.rotateZ(0.25); pl.translate(-0.93, 0.6, 0); P.push([pl, 'black']); }
  // engine + CVT case on the left (z+), a silver cover on it; muffler with a heat shield on the right (z-)
  P.push([prof(smoothPts([[-0.1, 0.36], [-0.18, 0.5], [-0.4, 0.54], [-0.6, 0.52], [-0.72, 0.42], [-0.72, 0.24], [-0.62, 0.17], [-0.3, 0.18], [-0.12, 0.24]], 56), 0.15, { bevel: 0.03, dz: 0.11 }), 'black']);
  P.push([prof(smoothPts([[-0.22, 0.42], [-0.44, 0.46], [-0.6, 0.42], [-0.64, 0.3], [-0.5, 0.24], [-0.28, 0.26]], 40), 0.03, { bevel: 0.01, dz: 0.2 }), 'grey']);
  P.push([prof([[-0.06, 0.24], [-0.1, 0.4], [-0.22, 0.46], [-0.28, 0.3], [-0.2, 0.2]], 0.28, { bevel: 0.02 }), 'black']);
  { const m = rod([-0.34, 0.32, -0.2], [-0.84, 0.46, -0.2], 0.07, 16); P.push([m, 'black']); const sh = rod([-0.42, 0.39, -0.265], [-0.76, 0.49, -0.265], 0.03, 10); P.push([sh, 'alloy']);
    const tip = rod([-0.84, 0.46, -0.2], [-0.89, 0.47, -0.2], 0.055, 14); P.push([tip, 'chrome']); }
  // twin rear shocks (gold springs, black tops)
  for (const z of [0.16, -0.16]) { P.push([rod([XR + 0.05, RR + 0.04, z], [-0.58, 0.66, z], 0.024, 10), 'gold']); P.push([rod([-0.6, 0.6, z], [-0.57, 0.74, z], 0.03, 10), 'black']); }
  // front fork: two legs from the axle up into the cowl, silver sliders, black stanchions
  const top = [0.5, 0.86];
  for (const z of [0.075, -0.075]) { P.push([rod([XF, RF, z], [lerp(XF, top[0], 0.45), lerp(RF, top[1], 0.45), z], 0.026, 10), 'alloy']); P.push([rod([lerp(XF, top[0], 0.45), lerp(RF, top[1], 0.45), z], [top[0], top[1], z], 0.03, 10), 'black']); }
  // front fender hugging the tyre
  { const s = new THREE.Shape(); s.absarc(0, 0, RF + 0.045, 0.22 * Math.PI, 0.86 * Math.PI, false); s.absarc(0, 0, RF + 0.012, 0.86 * Math.PI, 0.22 * Math.PI, true); s.closePath();
    const f = new THREE.ExtrudeGeometry(s, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 }); f.translate(XF, RF, -0.055); P.push([f, 'black']); }
  // handlebar: exposed bar with risers, grips and bar ends; a cover with the dash; mirrors on short stalks
  const HB = [0.29, 1.08];
  P.push([rod([HB[0], HB[1], -0.3], [HB[0], HB[1], 0.3], 0.014, 10), 'grey']);
  for (const z of [-1, 1]) { P.push([rod([HB[0], HB[1], z * 0.2], [HB[0] - 0.01, HB[1] - 0.01, z * 0.33], 0.021, 12), 'rubber']); P.push([rod([HB[0] - 0.01, HB[1] - 0.01, z * 0.33], [HB[0] - 0.01, HB[1] - 0.01, z * 0.355], 0.025, 12), 'chrome']);
    P.push([rod([HB[0] + 0.03, HB[1] - 0.06, z * 0.06], [HB[0], HB[1], z * 0.09], 0.02, 8), 'black']);
    P.push([rod([HB[0] + 0.01, HB[1] + 0.01, z * 0.17], [HB[0] - 0.06, HB[1] + 0.19, z * 0.25], 0.009, 8), 'black']);
    const ms = new THREE.Shape(); ms.moveTo(-0.07, -0.02); ms.quadraticCurveTo(-0.08, 0.035, -0.04, 0.04); ms.lineTo(0.06, 0.03); ms.quadraticCurveTo(0.085, 0.0, 0.06, -0.035); ms.closePath();
    const mir = new THREE.ExtrudeGeometry(ms, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }); mir.rotateY(Math.PI / 2 + z * 0.25); if (z < 0) mir.scale(1, 1, -1); mir.translate(HB[0] - 0.07, HB[1] + 0.23, z * 0.29); P.push([mir, 'black']); }
  P.push([prof([[0.42, 0.99], [0.4, 1.06], [0.26, 1.08], [0.22, 1.0]], 0.24, { bevel: 0.03 }), 'matte']);
  { const d = new THREE.BoxGeometry(0.1, 0.012, 0.13); d.rotateZ(-0.55); d.translate(0.33, 1.08, 0); P.push([d, 'smoke']); }
  // centre stand + passenger footpegs
  P.push([rod([-0.16, 0.2, 0.12], [-0.2, 0.02, 0.15], 0.015, 8), 'black']); P.push([rod([-0.16, 0.2, -0.12], [-0.2, 0.02, -0.15], 0.015, 8), 'black']);
  for (const z of [-1, 1]) P.push([rod([-0.32, 0.34, z * 0.2], [-0.36, 0.34, z * 0.27], 0.015, 8), 'grey']);
  return P;
}

let PARTS = null;
function parts() {
  if (PARTS) return PARTS;
  const B = bodyParts(), W = [];
  for (const [g, m] of wheel(RF, 0.115, true)) { g.translate(XF, RF, 0); W.push([g, m, 'wF']); }
  for (const [g, m] of wheel(RR, 0.14, false)) { g.translate(XR, RR, 0); W.push([g, m, 'wR']); }
  PARTS = { body: B, wheels: W }; return PARTS;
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
  const P = parts(), pos = [], nor = [], col = [];
  const add = (g, m) => { const n = (g.index ? g.toNonIndexed() : g.clone()); n.computeVertexNormals(); const c = new THREE.Color(C[m]); if (MATS[m] && MATS[m].emissiveIntensity > 0.5) c.multiplyScalar(1.4);
    const p = n.attributes.position.array, q = n.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); } for (let i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b); };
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
  im.castShadow = o.cast ?? true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); return im;
}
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
