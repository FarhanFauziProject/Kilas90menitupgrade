// Open comparison field: clean 3D plain, golden-hour sky, cloud deck at 1-1.25 km. No photographs are shown.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { canvas, texFrom, rng } from './util.js';
// sun from the left and slightly in front of the camera row, low (golden hour), so the towers are side-lit
export const PLAIN_SUN = new THREE.Vector3(-0.85, 0.26, 0.46).normalize();
const SUN_DIR = PLAIN_SUN;

function cloudTexture(seed) {
  const S = 512, c = canvas(S, S), g = c.getContext('2d'), r = rng(seed);
  const puffs = [];
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.283, d = Math.sqrt(r());
    const x = S / 2 + Math.cos(a) * d * S * 0.36, base = S * 0.68, dome = (1 - Math.abs(x - S / 2) / (S * 0.42)) ** 0.8;
    const y = base - r() * dome * S * 0.42;
    puffs.push([x, y, S * (0.035 + 0.07 * r() * (0.4 + dome))]);
  }
  puffs.sort((p1, p2) => p2[1] - p1[1]);
  const disc = (x, y, rad, inner, outer) => { const gr = g.createRadialGradient(x, y, rad * 0.05, x, y, rad); gr.addColorStop(0, inner); gr.addColorStop(0.6, inner.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.6).toFixed(2) + ')')); gr.addColorStop(1, outer); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill(); };
  for (const [x, y, rad] of puffs) disc(x + rad * 0.18, y + rad * 0.22, rad * 1.05, 'rgba(150,146,164,0.55)', 'rgba(150,146,164,0)');
  for (const [x, y, rad] of puffs) disc(x - rad * 0.15, y - rad * 0.2, rad * 0.8, 'rgba(255,246,228,0.6)', 'rgba(255,246,228,0)');
  const id = g.getImageData(0, 0, S, S), dd = id.data;
  for (let y = 0; y < S; y++) { const cut = 1 - THREE.MathUtils.smoothstep(y / S, 0.70, 0.76); for (let x = 0; x < S; x++) dd[(y * S + x) * 4 + 3] *= cut; }
  g.putImageData(id, 0, 0);
  return texFrom(c);
}

function cloudSeaTexture() { // tileable deck seen from above: lit clusters with gaps between them
  const S = 2048, c = canvas(S, S), g = c.getContext('2d'), r = rng(909);
  const put = (x, y, rad, col, al) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    const X = x + dx, Y = y + dy; if (X < -rad || X > S + rad || Y < -rad || Y > S + rad) continue;
    const gr = g.createRadialGradient(X, Y, rad * 0.05, X, Y, rad); gr.addColorStop(0, `rgba(${col},${al})`); gr.addColorStop(0.55, `rgba(${col},${al * 0.55})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(X, Y, rad, 0, 6.283); g.fill(); } };
  const clusters = []; for (let i = 0; i < 230; i++) clusters.push([r() * S, r() * S, 50 + r() ** 1.5 * 190]);
  for (const [cx, cy, cr] of clusters) for (let j = 0; j < 26; j++) { const a = r() * 6.283, d = Math.sqrt(r()) * cr; put(cx + Math.cos(a) * d + cr * 0.12, cy + Math.sin(a) * d + cr * 0.14, cr * (0.18 + r() * 0.25), '128,122,140', 0.5); }
  for (const [cx, cy, cr] of clusters) for (let j = 0; j < 34; j++) { const a = r() * 6.283, d = Math.sqrt(r()) * cr * 0.9; put(cx + Math.cos(a) * d - cr * 0.08, cy + Math.sin(a) * d - cr * 0.1, cr * (0.14 + r() * 0.22), '255,247,232', 0.62); }
  return texFrom(c, { repeat: true });
}


export async function buildPlain(scene, renderer) {
  const G = new THREE.Group(); G.visible = false; scene.add(G);
  const sky = new Sky(); sky.scale.setScalar(400000); const u = sky.material.uniforms;
  u.turbidity.value = 7; u.rayleigh.value = 1.8; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.85; u.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000);
  sky.material.depthWrite = false; sky.renderOrder = -10; G.add(sky);
  // lighting environment from the same sky
  const envScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = u[k].value;
  sky2.material.uniforms.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000); envScene.add(sky2);
  const g2 = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#56623a' })); g2.position.y = -5; envScene.add(g2);
  const env = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0.02).texture;
  // ground: real scanned lawn at three scales + very large soft variation, so it reads at 1 m and at 2 km
  const gt = await new THREE.TextureLoader().loadAsync('assets/env/grass.jpg'); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 16;
  const gm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, map: gt });
  gm.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWg;').replace('#include <project_vertex>', '#include <project_vertex>\nvWg = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWg;')
      .replace('#include <map_fragment>', `
        vec3 a = texture2D(map, vWg.xz * 0.5).rgb, b = texture2D(map, vWg.xz * 0.031 + 0.31).rgb, c = texture2D(map, vWg.xz * 0.0019 + 0.71).rgb;
        float d = length(vWg - cameraPosition); float nearW = 1.0 - smoothstep(30.0, 140.0, d), midW = 1.0 - smoothstep(600.0, 3000.0, d);
        vec3 col = mix(mix(c, b, midW), a, nearW);
        float big = texture2D(map, vWg.xz * 0.00021 + 0.13).g; col *= mix(0.78, 1.12, smoothstep(0.25, 0.6, big));
        diffuseColor.rgb *= col * vec3(0.74, 0.84, 0.6);`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), gm); ground.receiveShadow = true; G.add(ground);
  // cloud deck
  const cloudTex = [cloudTexture(1), cloudTexture(2), cloudTexture(3), cloudTexture(4)]; const rc = rng(404), clouds = [];
  const addCloud = (x, y, z, s, op) => { const m = new THREE.SpriteMaterial({ map: cloudTex[Math.floor(rc() * 4)], color: new THREE.Color().setHSL(0.09, 0.3, 0.92 + rc() * 0.06).multiplyScalar(1.7), transparent: true, depthWrite: false, fog: true, opacity: op });
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s * 0.55, 1); sp.userData = { base: op, s, x0: x }; sp.renderOrder = 2; G.add(sp); clouds.push(sp); };
  for (let i = 0; i < 170; i++) { const a = rc() * 6.283, d = 60 + Math.sqrt(rc()) * 2600; addCloud(Math.cos(a) * d, 1010 + rc() * 230, Math.sin(a) * d, 220 + rc() * 360, 0.8); }
  for (let i = 0; i < 380; i++) { const a = rc() * 6.283, d = 2600 + rc() * 9000; addCloud(Math.cos(a) * d, 1000 + rc() * 300, Math.sin(a) * d, 500 + rc() * 900, 0.9); }
  for (let i = 0; i < 150; i++) { const a = rc() * 6.283, d = 260 + Math.sqrt(rc()) * 4200; addCloud(Math.cos(a) * d, 1250 + rc() * 160, Math.sin(a) * d, 240 + rc() * 520, 0.95); }
  const seaTex = cloudSeaTexture(); seaTex.repeat.set(9, 9);
  { const base = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4eee6').multiplyScalar(1.7), transparent: true, opacity: 0.9, depthWrite: false, fog: false })); base.position.y = 1120; base.renderOrder = 0; G.add(base); }
  for (const [y, op, off] of [[1150, 1.0, 0], [1235, 0.8, 0.37]]) { const st = seaTex.clone(); st.needsUpdate = true; st.offset.set(off, off * 0.7);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, color: new THREE.Color(1.9, 1.9, 1.9), transparent: true, opacity: op, depthWrite: false, fog: false })); sea.position.y = y; sea.renderOrder = 1; G.add(sea); }
  const fog = new THREE.FogExp2('#c4cfd9', 0.00013);
  const P = { group: G, env, fog };
  P.update = (t, cam) => { for (const c of clouds) { c.position.x = c.userData.x0 + t * 2.2; const d = c.position.distanceTo(cam.position), s = c.userData.s; c.material.opacity = c.userData.base * THREE.MathUtils.smoothstep(d, s * 0.18, s * 0.75); c.visible = c.material.opacity > 0.003; } };
  return P;
}
