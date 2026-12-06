// Smooth lofted body panels (R7, reusable material/asset library): a panel is a list of cross-sections along x, each a
// superellipse (rounded box) with its own bottom, top, half-width and roundness. Sections are interpolated with Catmull-Rom
// so the surface flows; the mesh is indexed, so normals are smooth (no faceted low-poly look). Ends close with a soft cap.
//   loft(sections, { seg: 40 ring points, steps: samples between sections, color: (x, y, z) => '#hex' | null, capBulge })
//   section: { x, yb, yt, w (half width), n (2 = ellipse, 4+ = boxier), top (0..1 how much the top narrows), dz (z offset) }
import * as THREE from '../lib/three.module.js';

const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
const KEYS = ['x', 'yb', 'yt', 'w', 'n', 'top', 'dz'];
function sample(S, steps) {
  const full = S.map((s) => ({ n: 2.6, top: 0.25, dz: 0, ...s })), out = [];
  for (let i = 0; i < full.length - 1; i++) {
    const p0 = full[Math.max(0, i - 1)], p1 = full[i], p2 = full[i + 1], p3 = full[Math.min(full.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) { const t = k / steps, o = {}; for (const key of KEYS) o[key] = cr(p0[key], p1[key], p2[key], p3[key], t); o.w = Math.max(o.w, 0.002); out.push(o); }
  }
  out.push({ ...full[full.length - 1] }); return out;
}
// R9 perf: a global detail scale for far LODs (crowds of hundreds of bikes): fewer ring segments and rows, same shape
export const DETAIL = { k: 1 };
const dk = (n, min) => Math.max(min, Math.round(n * DETAIL.k));
export function loft(S, o = {}) {
  const seg = dk(o.seg ?? 40, 10), rows = sample(S, dk(o.steps ?? 8, 2)), pos = [], col = [], idx = [];
  const C = new THREE.Color();
  const ring = (r) => { const pts = [], h = (r.yt - r.yb) / 2, yc = (r.yb + r.yt) / 2;
    for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / r.n;
      const sy = Math.sign(s) * Math.pow(Math.abs(s), e), sz = Math.sign(c) * Math.pow(Math.abs(c), e);
      const narrow = sy > 0 ? 1 - r.top * sy * sy : 1;   // the top of the section is narrower than the waist (a cowl, a seat)
      pts.push([r.x, yc + h * sy, r.dz + r.w * sz * narrow]); } return pts; };
  const push = (p) => { pos.push(...p); if (o.color) { const v = o.color(...p) || '#ffffff'; if (Array.isArray(v)) C.setRGB(v[0], v[1], v[2]); else C.set(v); col.push(C.r, C.g, C.b); } return pos.length / 3 - 1; };
  const R = rows.map((r) => ring(r).map(push));
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = R[i][j], b = R[i][(j + 1) % seg], c = R[i + 1][j], d = R[i + 1][(j + 1) % seg]; idx.push(a, c, b, b, c, d); }
  // caps: a centre point pushed out a little along x so the ends are domed, not flat
  for (const [r, ring0, sgn] of [[rows[0], R[0], -1], [rows[rows.length - 1], R[R.length - 1], 1]]) {
    const cx = r.x + sgn * (o.capBulge ?? 0.012) * Math.min(1, (r.yt - r.yb) * 4), cc = push([cx, (r.yb + r.yt) / 2, r.dz]);
    for (let j = 0; j < seg; j++) { const a = ring0[j], b = ring0[(j + 1) % seg]; if (sgn > 0) idx.push(a, cc, b); else idx.push(a, b, cc); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (o.color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a smooth tube through points (headlight blades, grab rail, exhaust pipe): radius r, optional flat ends
export function tube(pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return new THREE.TubeGeometry(c, dk(o.seg ?? 32, 4), r, dk(o.rad ?? 12, 4), false); }
