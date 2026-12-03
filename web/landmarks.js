// Scale references modelled in three.js. Real photos (Wikimedia Commons, see CREDITS) are only the reference for shape and colour.
// Monas (Jakarta), 132 m: low square "cawan" terrace 45 m wide at 17 m (walls lean outward like a cup), slender square obelisk,
//   flared viewing deck at ~115 m, bronze pedestal and a 14 m gold flame.
// Burj Khalifa (Dubai), 828 m: Y plan (three rounded wings around a hexagonal core), wings step back in a spiral,
//   blue-grey glass with dense silver vertical fins and lighter mechanical-floor bands, long tapering pinnacle and spire.
import * as THREE from 'three';

export const MONAS = { x: 70, z: -30, h: 132 };
export const BURJ = { x: -120, z: -60, h: 828 };

function marble(rep, tint, rough) {
  const L = new THREE.TextureLoader();
  const ld = (n, srgb) => { const t = L.load('assets/env/marble_' + n + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: ld('diffuse', true), normalMap: ld('nor_gl'), color: tint || '#ffffff', roughness: rough ?? 0.5, normalScale: new THREE.Vector2(0.35, 0.35) });
}
const sq = (wB, wT, h) => new THREE.CylinderGeometry(wT / Math.SQRT2, wB / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);

function buildMonas() {
  const g = new THREE.Group(); g.position.set(MONAS.x, 0, MONAS.z);
  const add = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const white = marble([3, 3], '#f4f1ea'), shaft = marble([2, 14], '#f6f3ec');
  add(sq(100, 100, 0.4), marble([20, 20], '#bdb8ae', 0.8), 0.2);                // plaza
  add(sq(40, 40, 1.2), marble([6, 1], '#d8d3c8'), 0.6);                         // stepped plinth
  add(sq(33, 33, 5.0), marble([5, 1], '#9a958c'), 1.2 + 2.5);                   // entrance level, darker
  add(sq(33, 45, 9.0), white, 6.2 + 4.5);                                       // cup walls leaning outward
  add(sq(46, 46, 1.6), white, 15.2 + 0.8);                                      // rim
  for (const s of [-1, 1]) for (const ax of [0, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(ax ? 0.6 : 46, 1.1, ax ? 46 : 0.6), white); w.position.set(ax ? s * 22.7 : 0, 17.5, ax ? 0 : s * 22.7); w.castShadow = true; g.add(w); }
  add(sq(16, 16, 0.6), white, 16.3);                                            // obelisk footing on the cup floor
  add(sq(11.2, 7.6, 97.4), shaft, 16.6 + 48.7);                                 // obelisk
  add(sq(7.6, 11.2, 3.0), white, 114.0 + 1.5);                                  // flared viewing deck
  add(sq(11.4, 11.4, 1.0), white, 117.5);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.2, 0.2), white); const a = i * Math.PI / 2; r.position.set(Math.sin(a) * 5.6, 118.6, Math.cos(a) * 5.6); r.rotation.y = a; g.add(r); }
  const bronze = new THREE.MeshStandardMaterial({ color: '#5b4a33', roughness: 0.45, metalness: 0.8 });
  add(new THREE.CylinderGeometry(1.9, 2.6, 1.6, 24), bronze, 118.8);
  const gold = new THREE.MeshStandardMaterial({ color: '#f0bd45', roughness: 0.25, metalness: 1.0, emissive: '#3a2200', emissiveIntensity: 0.5 });
  // flame: bulb at the bottom, narrowing into several licking tongues that lean and twist (silhouette traced from photos)
  const fp = [[0, 0], [1.6, 0], [2.9, 1.2], [3.2, 2.8], [2.9, 4.6], [2.4, 6.4], [2.0, 8.2], [1.4, 10.0], [0.8, 11.8], [0.3, 13.2], [0, 13.8]].map(([r, y]) => new THREE.Vector2(r, y));
  const flame = new THREE.LatheGeometry(fp, 96);
  { const p = flame.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x) + y * 0.12; const t = Math.min(1, y / 4);
      const k = 1 + t * (0.42 * Math.max(0, Math.sin(a * 6)) ** 2 - 0.12); p.setXYZ(i, x * k + Math.sin(y * 0.5) * 0.15 * t, y, z * k); } flame.computeVertexNormals(); }
  add(flame, gold, 119.6);
  return g;
}

function burjGlass() {
  const cx = BURJ.x.toFixed(1), cz = BURJ.z.toFixed(1);
  const mat = new THREE.MeshStandardMaterial({ color: '#56697c', roughness: 0.1, metalness: 0.9, envMapIntensity: 1.3 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWf; varying vec3 vNf;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWf = (modelMatrix * vec4(transformed, 1.0)).xyz; vNf = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWf; varying vec3 vNf; float gFin = 0.0;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (abs(vNf.y) < 0.5) {
          vec2 tg = normalize(vec2(-vNf.z, vNf.x)); float u = dot(vWf.xz - vec2(${cx}, ${cz}), tg) / 1.5;
          float aa = clamp(1.0 - fwidth(u) * 1.2, 0.0, 1.0);
          gFin = smoothstep(0.62, 0.8, fract(u)) * aa + 0.38 * (1.0 - aa);
          float fl = vWf.y / 3.9; float ab = clamp(1.0 - fwidth(fl) * 1.5, 0.0, 1.0);
          float band = (1.0 - step(6.5, mod(vWf.y + 40.0, 118.0))) * step(60.0, vWf.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.9), gFin * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.8, 0.78), band * 0.8);
          diffuseColor.rgb *= 1.0 - smoothstep(0.86, 0.96, fract(fl)) * ab * 0.25; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, gFin);');
  };
  return mat;
}

function wingShape(L, w) { const s = new THREE.Shape(); s.moveTo(0, -w / 2); s.lineTo(L - w / 2, -w / 2); s.absarc(L - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, w / 2); s.lineTo(0, -w / 2); return s; }

function buildBurj() {
  const g = new THREE.Group(); g.position.set(BURJ.x, 0, BURJ.z);
  const glass = burjGlass();
  const add = (geo, y) => { const m = new THREE.Mesh(geo, glass); m.position.y = y || 0; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(7, 13, 600, 6), 300);                          // hexagonal core
  // three wings, 15 setbacks each, staggered by a third of a step so the steps climb in a spiral
  const STEPS = 15;
  for (let w = 0; w < 3; w++) {
    const ang = (w / 3) * Math.PI * 2 + 0.3; let y0 = 0;
    for (let j = 0; j < STEPS; j++) {
      const k = j / (STEPS - 1), y1 = 34 + j * 37 + w * 12.3, L = 50 - k * 38, wd = 26 - k * 12;
      const geo = new THREE.ExtrudeGeometry(wingShape(L, wd), { depth: y1 - y0, bevelEnabled: false, curveSegments: 20 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); geo.rotateY(ang); add(geo); y0 = y1;
    }
  }
  // pinnacle: the core keeps narrowing in short tiers above the occupied floors, then the steel spire
  let y = 600, r = 8.5; for (let i = 0; i < 6; i++) { const h = 18 - i * 1.5, r1 = r * 0.86; add(new THREE.CylinderGeometry(r1, r, h, 6), y + h / 2); y += h; r = r1; }
  const steel = new THREE.MeshStandardMaterial({ color: '#c9d0d6', roughness: 0.25, metalness: 1 });
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, r * 0.9, 828 - y, 12), steel); sp.position.y = y + (828 - y) / 2; sp.castShadow = true; g.add(sp);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(70, 72, 8, 6).rotateY(0.3), new THREE.MeshStandardMaterial({ color: '#9aa3ab', roughness: 0.4, metalness: 0.5 })); pod.position.y = 4; pod.receiveShadow = true; g.add(pod);
  return g;
}

export function buildLandmarks(scene) {
  const monas = buildMonas(), burj = buildBurj(); monas.visible = burj.visible = false; scene.add(monas, burj);
  return { monas, burj };
}
