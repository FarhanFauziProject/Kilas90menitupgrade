// Scale references modelled in 3D from reference photos and published dimensions.
// Monas (Jakarta): 132 m total. Cup-shaped platform ("cawan") 45 m wide at 17 m, obelisk to 115 m, top deck, gold flame.
// Burj Khalifa (Dubai): 828 m. Y-shaped plan (three wings around a hexagonal core), wings step back in a spiral, silver glass with vertical fins, spire.
import * as THREE from 'three';

export const MONAS = { x: 70, z: -30, h: 132 };
export const BURJ = { x: -120, z: -60, h: 828 };

function marble(rep, tint) {
  const L = new THREE.TextureLoader();
  const ld = (n, srgb) => { const t = L.load('assets/env/marble_' + n + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: ld('diffuse', true), normalMap: ld('nor_gl'), roughnessMap: ld('rough'), color: tint || '#fbf7ee', roughness: 0.6, normalScale: new THREE.Vector2(0.5, 0.5) });
}
// square frustum (4-sided cylinder turned so the faces line up with the axes)
const sq = (wB, wT, h) => new THREE.CylinderGeometry(wT / Math.SQRT2, wB / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);

function buildMonas() {
  const g = new THREE.Group(); g.position.set(MONAS.x, 0, MONAS.z);
  const add = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(sq(100, 100, 0.5), marble([20, 20], '#c9c2b4'), 0.25);                    // plaza
  // cup: wide base, narrow waist, flaring out to the 45 m platform at 17 m (profile traced from photos)
  const prof = [[0, 0], [36, 0], [36, 1.6], [29, 2.6], [21, 5], [17.6, 8.5], [18.6, 12], [23.5, 15.2], [31.8, 16.6], [31.8, 17.6], [0, 17.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = new THREE.LatheGeometry(prof, 4); cup.rotateY(Math.PI / 4); cup.computeVertexNormals(); add(cup, marble([5, 2]), 0);
  add(sq(10.6, 7.4, 96.6), marble([2, 16]), 17.6 + 48.3);                      // obelisk, tapering
  add(sq(7.4, 11.4, 2.6), marble([3, 1]), 114.2 + 1.3);                         // top viewing deck
  add(sq(11.4, 11.4, 0.8), marble([3, 1]), 117.0);
  add(sq(4.2, 3.2, 1.4), marble([1, 1]), 118.1);
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.22, metalness: 1.0, emissive: '#4a2e00', emissiveIntensity: 0.6 });
  const fp = [[0, 0], [2.4, 0], [3.0, 1.6], [2.6, 3.4], [3.3, 5.2], [2.6, 7.6], [2.0, 9.4], [1.1, 11.4], [0.35, 12.8], [0, 13.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const flame = new THREE.LatheGeometry(fp, 64);
  { const p = flame.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.18 * Math.sin(a * 5 + y * 0.9) * Math.min(1, y / 3); p.setXYZ(i, x * k, y, z * k); } flame.computeVertexNormals(); }
  add(flame, gold, 118.8);
  return g;
}

function glassFacade(mat) {
  const cx = BURJ.x.toFixed(1), cz = BURJ.z.toFixed(1);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWf; varying vec3 vNf;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWf = (modelMatrix * vec4(transformed, 1.0)).xyz; vNf = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWf; varying vec3 vNf;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (abs(vNf.y) < 0.6) {
          float u = (vWf.x - ${cx}) * 0.8 + (vWf.z - ${cz}) * 0.8;
          float fin = smoothstep(0.8, 0.95, fract(u)); float fl = smoothstep(0.88, 0.97, fract(vWf.y / 4.0));
          float aa = clamp(1.0 - fwidth(u) * 1.4, 0.0, 1.0), ab = clamp(1.0 - fwidth(vWf.y / 4.0) * 1.6, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.94, 0.96), fin * aa * 0.7 + 0.1 * (1.0 - aa));
          diffuseColor.rgb *= 1.0 - fl * ab * 0.22; }`);
  };
  return mat;
}

function wingShape(L, w) { // from the core outward, rounded tip
  const s = new THREE.Shape(); s.moveTo(0, -w / 2); s.lineTo(L - w / 2, -w / 2); s.absarc(L - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, w / 2); s.lineTo(0, -w / 2); return s;
}

function buildBurj() {
  const g = new THREE.Group(); g.position.set(BURJ.x, 0, BURJ.z);
  const glass = glassFacade(new THREE.MeshStandardMaterial({ color: '#b9c6cf', roughness: 0.2, metalness: 0.65, envMapIntensity: 1.3 }));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(12, 17, 600, 6), glass); core.position.y = 300; core.castShadow = true; g.add(core);
  // three wings, each stepping back 9 times; the steps are staggered between wings so they climb in a spiral
  for (let w = 0; w < 3; w++) {
    const ang = (w / 3) * Math.PI * 2 + 0.35; let y0 = 0;
    for (let j = 0; j < 9; j++) {
      const y1 = 40 + j * 58 + w * 19, L = Math.max(60 - j * 5.4, 18), wd = Math.max(27 - j * 1.6, 12);
      const geo = new THREE.ExtrudeGeometry(wingShape(L, wd), { depth: y1 - y0, bevelEnabled: false, curveSegments: 16 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); geo.rotateY(ang); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, glass); m.castShadow = m.receiveShadow = true; g.add(m); y0 = y1;
    }
  }
  for (const [a, b, r0, r1] of [[600, 640, 12, 10], [640, 668, 9.5, 7.5], [668, 690, 7, 5.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, b - a, 6), glass); m.position.y = (a + b) / 2; m.castShadow = true; g.add(m); }
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 4.6, 138, 16), new THREE.MeshStandardMaterial({ color: '#d4dade', roughness: 0.25, metalness: 1 })); sp.position.y = 690 + 69; sp.castShadow = true; g.add(sp);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(80, 82, 6, 48), new THREE.MeshStandardMaterial({ color: '#b8b2a6', roughness: 0.8 })); pod.position.y = 3; pod.receiveShadow = true; g.add(pod);
  return g;
}

export function buildLandmarks(scene) {
  const monas = buildMonas(), burj = buildBurj(); monas.visible = burj.visible = false; scene.add(monas, burj);
  return { monas, burj };
}
