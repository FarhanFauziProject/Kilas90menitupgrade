// Asset quality validation (R7 production standard): node tools/asset_check.mjs <module.js> [exportName]
// For a code-built asset: triangles, parts, and the share of the surface's edge length that is a visible hard crease
// (an edge between two faces bent > 20 deg whose normals are split, so the shading breaks there). A low-poly / extruded-slab
// look shows up as a high crease share; smooth lofted panels have almost none. Reports per material too.
import * as THREE from '../web/lib/three.module.js';
const mod = await import(new URL(process.argv[2], 'file://' + process.cwd() + '/').href), make = mod[process.argv[3] || 'skuter'];
const G = make(); G.updateMatrixWorld(true);
const res = {}; let total = { tris: 0, crease: 0, len: 0 }, parts = 0;
G.traverse((o) => { if (!o.isMesh) return; parts++; const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, idx = g.index, T = idx ? idx.count / 3 : p.count / 3;
  const key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, E = new Map();
  const v = (i) => new THREE.Vector3().fromBufferAttribute(p, i), nn = (i) => new THREE.Vector3().fromBufferAttribute(n, i);
  for (let t = 0; t < T; t++) { const I = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k)); const a = v(I[0]), b = v(I[1]), c = v(I[2]);
    const f = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)); if (f.lengthSq() < 1e-16) continue; f.normalize();
    for (let e = 0; e < 3; e++) { const i0 = I[e], i1 = I[(e + 1) % 3], k0 = key(i0), k1 = key(i1), ek = k0 < k1 ? k0 + '|' + k1 : k1 + '|' + k0;
      if (!E.has(ek)) E.set(ek, []); E.get(ek).push({ f, i0, i1, k0, len: v(i0).distanceTo(v(i1)) }); } }
  const m = o.material.vertexColors ? 'paint(vc)' : '#' + o.material.color.getHexString(); res[m] ??= { tris: 0, crease: 0, len: 0 };
  let cr = 0, L = 0; for (const fs of E.values()) { L += fs[0].len; if (fs.length < 2) continue; const A = fs[0], B = fs[1];
    if (A.f.dot(B.f) > Math.cos(20 * Math.PI / 180)) continue;
    const nA = A.k0 === B.k0 ? [nn(A.i0), nn(B.i0)] : [nn(A.i0), nn(B.i1)]; if (nA[0].dot(nA[1]) < 0.999) cr += A.len; }
  res[m].tris += T; res[m].crease += cr; res[m].len += L; total.tris += T; total.crease += cr; total.len += L; });
const out = { parts, tris: total.tris, creaseShare: +(total.crease / total.len).toFixed(3), byMaterial: Object.fromEntries(Object.entries(res).map(([k, r]) => [k, { tris: r.tris, creaseShare: +(r.crease / r.len).toFixed(3) }])) };
console.log(JSON.stringify(out, null, 1));
