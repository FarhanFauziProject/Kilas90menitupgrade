// Scale references built to real proportions: Monas (132 m), Burj Khalifa (828 m), a 1.7 m person.
import * as THREE from 'three';

export const MONAS = { x: 62, z: -85, h: 132 };
export const BURJ = { x: -110, z: -150, h: 828 };
export const PERSON = { x: -9 + 0.75, z: -0.05, h: 1.7 };
export const ZONES = [[MONAS.x, MONAS.z, 45], [BURJ.x, BURJ.z, 80], [66, 0, 8], [104, 0, 8], [151, 0, 50]];

const sq = (wBottom, wTop, h) => new THREE.CylinderGeometry(wTop / Math.SQRT2, wBottom / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);

function facade(mat, floor, fin) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPf; varying vec3 vNf;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPf = (modelMatrix * vec4(transformed,1.0)).xyz; vNf = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPf; varying vec3 vNf;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (abs(vNf.y) < 0.5) { float a = fract(vWPf.y / ${floor.toFixed(2)}); float b = fract((vWPf.x + vWPf.z) / ${fin.toFixed(2)});
          float l = step(0.88, a) + step(0.9, b); float aa = clamp(1.0 - fwidth(vWPf.y / ${floor.toFixed(2)}) * 1.5, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, mix(1.0, 0.62, clamp(l, 0.0, 1.0)), aa); }`);
  };
  return mat;
}

export function buildLandmarks(scene) {
  const marble = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.45, metalness: 0.0 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f0bf4c', roughness: 0.22, metalness: 1.0 });

  // Monas: 45 m square platform at 17 m, 115 m obelisk, golden flame on top (total 132 m)
  const m = new THREE.Group(); m.position.set(MONAS.x, 0, MONAS.z);
  const add = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; m.add(o); return o; };
  add(sq(80, 80, 0.6), marble, 0.3);                       // plaza
  add(sq(30, 45, 16), marble, 8.6);                        // the "cawan" (cup) widening upward
  add(sq(46, 46, 1.2), marble, 17.2);                      // platform lip at 17 m
  add(sq(8.2, 6.0, 97), marble, 17.8 + 48.5);             // obelisk
  add(sq(6.0, 10.5, 2.6), marble, 115.6);                 // top viewing cup
  const prof = [[0, 0], [2.6, 0], [3.1, 1.6], [2.7, 3.4], [3.2, 5.2], [2.5, 7.6], [1.9, 9.6], [1.0, 11.8], [0.35, 13.6], [0, 14.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const flame = new THREE.LatheGeometry(prof, 48);
  { const p = flame.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.16 * Math.sin(a * 5 + y * 0.9) * Math.min(1, y / 3); p.setXYZ(i, x * k, y, z * k); } flame.computeVertexNormals(); }
  add(flame, gold, 117.0);
  scene.add(m);

  // Burj Khalifa: Y-shaped plan, three wings stepping back in a spiral, central core and spire (828 m)
  const glass = facade(new THREE.MeshStandardMaterial({ color: '#aebdc8', roughness: 0.16, metalness: 0.85 }), 4.2, 1.6);
  const b = new THREE.Group(); b.position.set(BURJ.x, 0, BURJ.z);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(10, 16, 600, 6), glass); core.position.y = 300; core.castShadow = true; b.add(core);
  for (let w = 0; w < 3; w++) {
    const ang = (w / 3) * Math.PI * 2 + 0.3;
    let y0 = 0;
    for (let j = 0; j < 9; j++) {
      const y1 = 45 + j * 60 + w * 20, L = 50 - j * 4.6, wd = 24 - j * 1.1;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(L, y1 - y0, wd), glass);
      seg.position.set(Math.cos(ang) * L / 2, (y0 + y1) / 2, -Math.sin(ang) * L / 2); seg.rotation.y = ang; seg.castShadow = seg.receiveShadow = true; b.add(seg);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(wd / 2, wd / 2, y1 - y0, 20, 1, false, 0, Math.PI), glass);
      cap.position.set(Math.cos(ang) * L, (y0 + y1) / 2, -Math.sin(ang) * L); cap.rotation.y = ang - Math.PI / 2; b.add(cap);
      y0 = y1;
    }
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(6, 10, 60, 6), glass); crown.position.y = 630; b.add(crown);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 6, 168, 12), new THREE.MeshStandardMaterial({ color: '#c9d1d6', roughness: 0.2, metalness: 1 })); spire.position.y = 660 + 84; spire.castShadow = true; b.add(spire);
  scene.add(b);

  // person, 1.70 m, standing beside the 1961 stack (dark silhouette, human proportions)
  const skin = new THREE.MeshBasicMaterial({ color: '#15181c' });
  const p = new THREE.Group(); p.position.set(PERSON.x, 0, PERSON.z); p.rotation.y = -0.35;
  const limb = (r0, r1, len, x, y, z, rz = 0, rx = 0) => { const g = new THREE.CylinderGeometry(r1, r0, len, 14).translate(0, -len / 2, 0); const o = new THREE.Mesh(g, skin); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; p.add(o); };
  limb(0.075, 0.05, 0.86, -0.1, 0.9, 0); limb(0.075, 0.05, 0.86, 0.1, 0.9, 0);               // legs
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.62, 18), skin); torso.position.y = 1.2; torso.scale.z = 0.6; torso.castShadow = true; p.add(torso);
  const hip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), skin); hip.position.y = 0.9; hip.scale.set(1, 0.6, 0.65); p.add(hip);
  limb(0.05, 0.035, 0.62, -0.23, 1.47, 0, 0.1, 0.12); limb(0.05, 0.035, 0.34, 0.23, 1.47, 0, -0.5, -0.3); limb(0.04, 0.032, 0.3, 0.39, 1.18, 0.1, -2.3, -0.2);  // arms
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 10), skin); neck.position.y = 1.55; p.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), skin); head.position.y = 1.6 + 0.005; head.scale.set(0.85, 1.05, 0.95); head.castShadow = true; p.add(head);
  for (const x of [-0.1, 0.1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.24), skin); f.position.set(x, 0.025, 0.05); p.add(f); }
  scene.add(p);
  return { monas: m, burj: b, person: p };
}
