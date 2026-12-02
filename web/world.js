// World: golden-hour football pitch in a city park, sky, haze, city, trees, floodlights, cloud deck.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { ZONES } from './landmarks.js';
const blocked = (x, z) => ZONES.some(([zx, zz, r]) => (x - zx) ** 2 + (z - zz) ** 2 < r * r);

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (i, k = 0) => { let x = Math.imul((i | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(k + 7, 0xC2B2AE35); x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 12; x = Math.imul(x, 0x297A2D39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };

// sun: 13 deg above the horizon, from the camera-left side (camera usually sits at +z looking at -z)
export const SUN_DIR = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 9), THREE.MathUtils.degToRad(-64)).normalize();

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function texFrom(c, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

// soft noise: random blobs drawn on a small canvas and scaled up (the upscale is the blur; no canvas filters)
function blobs(g, w, h, r, n, minR, maxR, colors, alpha, blur) {
  const k = blur >= 3 ? Math.max(2, Math.round(blur / 1.5)) : 1;
  const c = k > 1 ? canvas(Math.ceil(w / k), Math.ceil(h / k)) : null, cg = c ? c.getContext('2d') : g;
  for (let i = 0; i < n; i++) {
    cg.globalAlpha = alpha * (0.4 + 0.6 * r()); cg.fillStyle = colors[Math.floor(r() * colors.length)];
    const x = r() * w / k, y = r() * h / k, rad = Math.max(0.6, (minR + (maxR - minR) * r() ** 2) / k);
    cg.beginPath(); cg.ellipse(x, y, rad, rad * (0.6 + 0.8 * r()), r() * 3.14, 0, 6.283); cg.fill();
  }
  cg.globalAlpha = 1;
  if (c) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); g.restore(); }
}

// world-space detail multiplier (keeps grass crisp in macro shots)
function addDetail(mat, detail, scale, strength = 1, fadeDist = 30) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = { value: detail }; sh.uniforms.uDScale = { value: scale }; sh.uniforms.uDStr = { value: strength }; sh.uniforms.uFade = { value: fadeDist };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPd = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPd; uniform sampler2D uDetail; uniform float uDScale, uDStr, uFade;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float dA = texture2D(uDetail, vWPd.xz * uDScale).r;
        float dB = texture2D(uDetail, vWPd.xz * uDScale * 0.11 + 0.37).r;
        float dC = texture2D(uDetail, vWPd.xz * uDScale * 7.0 + 0.71).r;
        float near = 1.0 - smoothstep(uFade * 0.2, uFade, length(vWPd - cameraPosition));
        float dm = mix(0.86, 1.14, dA) * mix(0.93, 1.07, dB) * mix(1.0, mix(0.8, 1.2, dC), near);
        diffuseColor.rgb *= mix(1.0, dm, uDStr);`);
  };
}

function detailTexture() {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { const v = Math.floor(60 + r() * 140); g.fillStyle = `rgb(${v},${v},${v})`; const x = r() * 512, y = r() * 512; g.fillRect(x, y, 1 + r() * 2, 1 + r() * 5); }
  blobs(g, 512, 512, r, 220, 6, 40, ['#5a5a5a', '#a8a8a8'], 0.18, 6);
  // make it tile: copy wrapped borders by drawing the canvas offset (cheap approximation)
  const c2 = canvas(512, 512), g2 = c2.getContext('2d');
  for (const [dx, dy] of [[0, 0], [-512, 0], [0, -512], [-512, -512]]) g2.drawImage(c, dx + 256, dy + 256);
  g2.globalAlpha = 0.5; g2.drawImage(c, 0, 0);
  return texFrom(c2, { srgb: false, repeat: true });
}

function pitchTexture() {
  const PPM = 32.768, W = Math.round(85 * PPM), H = Math.round(125 * PPM);
  const c = canvas(W, H), g = c.getContext('2d'), r = rng(3);
  const X = (x) => (x + 42.5) * PPM, Z = (z) => (z + 62.5) * PPM;
  g.fillStyle = '#4c7d33'; g.fillRect(0, 0, W, H);
  // mowing stripes across the playing area (20 bands of 5.25 m)
  for (let k = 0; k < 20; k++) { g.fillStyle = k % 2 ? 'rgba(255,250,210,0.075)' : 'rgba(10,30,0,0.06)'; g.fillRect(X(-34), Z(-52.5 + k * 5.25), 68 * PPM, 5.25 * PPM); }
  blobs(g, W, H, r, 900, 20, 160, ['#2f5a22', '#6f9a45', '#5a7a2c', '#3e6b2a'], 0.10, 18);
  blobs(g, W, H, r, 6000, 2, 14, ['#335c25', '#79a64e', '#2a4a1d'], 0.12, 2);
  // wear around the goalmouths and centre
  g.strokeStyle = 'rgba(246,246,238,0.93)'; g.lineWidth = 0.12 * PPM; g.lineCap = 'butt';
  const L = (pts) => { g.beginPath(); g.moveTo(X(pts[0][0]), Z(pts[0][1])); for (const p of pts.slice(1)) g.lineTo(X(p[0]), Z(p[1])); g.stroke(); };
  L([[-34, -52.5], [34, -52.5], [34, 52.5], [-34, 52.5], [-34, -52.5]]);
  L([[-34, 0], [34, 0]]);
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * PPM, 0, 6.2832); g.stroke();
  g.fillStyle = 'rgba(246,246,238,0.93)'; g.beginPath(); g.arc(X(0), Z(0), 0.15 * PPM, 0, 6.2832); g.fill();
  for (const s of [-1, 1]) {
    const gz = 52.5 * s;
    L([[-20.16, gz], [-20.16, gz - 16.5 * s], [20.16, gz - 16.5 * s], [20.16, gz]]);
    L([[-9.16, gz], [-9.16, gz - 5.5 * s], [9.16, gz - 5.5 * s], [9.16, gz]]);
    g.beginPath(); g.arc(X(0), Z(gz - 11 * s), 0.15 * PPM, 0, 6.2832); g.fill();
    const a0 = Math.acos(5.5 / 9.15);
    g.beginPath(); if (s > 0) g.arc(X(0), Z(gz - 11), 9.15 * PPM, -Math.PI / 2 - a0, -Math.PI / 2 + a0); else g.arc(X(0), Z(gz + 11), 9.15 * PPM, Math.PI / 2 - a0, Math.PI / 2 + a0); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); const cx = X(34 * sx), cz = Z(gz); const st = s > 0 ? (sx > 0 ? Math.PI : -Math.PI / 2) : (sx > 0 ? Math.PI / 2 : 0); g.arc(cx, cz, 1 * PPM, st, st + Math.PI / 2); g.stroke(); }
  }
  return texFrom(c, { aniso: 16 });
}

function parkTexture() { // 420 m square around the pitch, 0.2 m/px
  const c = canvas(2048, 2048), g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#56803a'; g.fillRect(0, 0, 2048, 2048);
  blobs(g, 2048, 2048, r, 700, 10, 120, ['#3d6a2a', '#6b8f43', '#7a8b46', '#4a7432'], 0.16, 10);
  blobs(g, 2048, 2048, r, 5000, 1, 6, ['#2f5520', '#86a456'], 0.15, 1);
  // footpaths
  g.strokeStyle = 'rgba(190,175,145,0.9)'; g.lineWidth = 12; g.lineCap = 'round';
  const P = (x) => (x / 420 + 0.5) * 2048;
  g.beginPath(); g.moveTo(P(-210), P(95)); g.bezierCurveTo(P(-90), P(80), P(80), P(105), P(210), P(84)); g.stroke();
  g.beginPath(); g.moveTo(P(-70), P(-210)); g.bezierCurveTo(P(-65), P(-120), P(-90), P(-90), P(-92), P(-70)); g.stroke();
  g.beginPath(); g.moveTo(P(150), P(-210)); g.bezierCurveTo(P(120), P(-60), P(95), P(30), P(60), P(84)); g.stroke();
  return texFrom(c, { aniso: 16 });
}

function cityGroundTexture() { // 24 km square
  const c = canvas(2048, 2048), g = c.getContext('2d'), r = rng(21);
  g.fillStyle = '#8d8676'; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 9000; i++) { const x = r() * 2048, y = r() * 2048, w = 2 + r() * 9, h = 2 + r() * 9; const t = ['#9a9282', '#7c776c', '#a89d88', '#857a66', '#6f6d66', '#a38b6f'][Math.floor(r() * 6)]; g.fillStyle = t; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(x, y, w, h); }
  g.globalAlpha = 1;
  blobs(g, 2048, 2048, r, 160, 10, 70, ['#5d7540', '#6b7f48', '#4f6a39'], 0.55, 4);
  g.strokeStyle = 'rgba(70,68,64,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) { const y = r() * 2048; g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y + (r() - 0.5) * 300); g.stroke(); const x = r() * 2048; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 300, 2048); g.stroke(); }
  // river
  g.strokeStyle = '#5c6a6e'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 1500); g.bezierCurveTo(600, 1300, 900, 1750, 1400, 1600); g.bezierCurveTo(1700, 1500, 1900, 1650, 2048, 1580); g.stroke();
  // the park itself (green disc in the middle)
  g.fillStyle = '#56803a'; g.beginPath(); g.ellipse(1024, 1024, 22, 22, 0, 0, 6.283); g.fill();
  return texFrom(c, { aniso: 16 });
}

function stoneTexture(seed, base = '#2a2927') {
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  blobs(g, 512, 512, r, 260, 4, 40, ['#1d1c1b', '#3a3835', '#34312d'], 0.35, 5);
  for (let i = 0; i < 9000; i++) { const v = 30 + r() * 50; g.fillStyle = `rgba(${v + 8},${v + 6},${v},0.5)`; g.fillRect(r() * 512, r() * 512, 1, 1); }
  return c;
}

function netTexture() {
  const c = canvas(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(245,245,240,0.95)'; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const t = texFrom(c, { repeat: true }); return t;
}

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

export function buildWorld(scene, renderer) {
  const W = {};
  const detail = detailTexture();

  // --- sky + environment
  const sky = new Sky(); sky.scale.setScalar(400000);
  const u = sky.material.uniforms;
  u.turbidity.value = 9; u.rayleigh.value = 2.2; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.86;
  u.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000);
  sky.renderOrder = -10; sky.material.depthWrite = false;
  scene.add(sky); W.sky = sky;
  const envScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = u[k].value;
  sky2.material.uniforms.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000);
  envScene.add(sky2);
  const ground2 = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7d6646' })); ground2.position.y = -5; envScene.add(ground2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture; scene.environmentIntensity = 0.85;

  scene.fog = new THREE.FogExp2('#d6c2a8', 0.00026);

  // --- lights
  const sun = new THREE.DirectionalLight('#ffd2a0', 3.4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.002;
  scene.add(sun, sun.target); W.sun = sun;
  const hemi = new THREE.HemisphereLight('#b4c8ee', '#5d5134', 0.55); scene.add(hemi);

  // --- ground layers
  const cityMat = new THREE.MeshStandardMaterial({ map: cityGroundTexture(), roughness: 0.95 });
  cityMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPc;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPc = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPc;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float cgA = ${Math.cos(0.3).toFixed(5)}, sgA = ${Math.sin(0.3).toFixed(5)};
          vec2 g = vec2(vWPc.x * cgA + vWPc.z * sgA, -vWPc.x * sgA + vWPc.z * cgA) / vec2(13.0, 17.0) + 0.5;
          vec2 blk = floor(g / vec2(7.0, 5.0)); vec2 loc = g - blk * vec2(7.0, 5.0);
          vec2 fw = fwidth(g); float aaS = clamp(1.0 - max(fw.x, fw.y) * 0.9, 0.0, 1.0);
          float road = max(1.0 - smoothstep(0.0, fw.x + 0.02, abs(loc.x - 0.5) - 0.34), 1.0 - smoothstep(0.0, fw.y + 0.02, abs(loc.y - 0.5) - 0.26));
          float hb = fract(sin(dot(blk, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 plot = mix(vec3(0.52, 0.50, 0.40), vec3(0.40, 0.47, 0.30), step(0.72, hb)) * (0.9 + 0.2 * fract(hb * 5.0));
          vec3 st = mix(plot, vec3(0.30, 0.30, 0.31), road);
          vec3 avg = mix(vec3(0.49, 0.48, 0.38), vec3(0.30, 0.30, 0.31), 0.22);
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.5 + avg * 0.5, st, aaS * 0.9); }`);
  };
  const city = new THREE.Mesh(new THREE.PlaneGeometry(24000, 24000).rotateX(-Math.PI / 2), cityMat);
  city.position.y = -0.08; city.receiveShadow = true; scene.add(city);
  const parkMat = new THREE.MeshStandardMaterial({ map: parkTexture(), roughness: 0.96 }); addDetail(parkMat, detail, 1.7, 1, 40);
  const park = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), parkMat); park.position.y = -0.03; park.receiveShadow = true; scene.add(park);
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.93 }); addDetail(pitchMat, detail, 2.2, 1, 25);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(85, 125).rotateX(-Math.PI / 2), pitchMat); pitch.receiveShadow = true; scene.add(pitch);

  // --- goals
  const white = new THREE.MeshStandardMaterial({ color: '#f3f3ef', roughness: 0.35, metalness: 0.1 });
  const netMat = new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const gz = 52.5 * s, grp = new THREE.Group();
    const post = new THREE.CylinderGeometry(0.06, 0.06, 2.44, 16).translate(0, 1.22, 0);
    for (const x of [-3.66, 3.66]) { const m = new THREE.Mesh(post, white); m.position.set(x, 0, gz); m.castShadow = true; grp.add(m); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 16).rotateZ(Math.PI / 2), white); bar.position.set(0, 2.44, gz); bar.castShadow = true; grp.add(bar);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), netMat); back.material.map.repeat.set(7.32 / 0.6, 2.44 / 0.6); back.position.set(0, 1.22, gz + 2 * s); grp.add(back);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2).rotateX(Math.PI / 2), netMat); roof.position.set(0, 2.44, gz + s); grp.add(roof);
    for (const x of [-3.66, 3.66]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.44).rotateY(Math.PI / 2), netMat); side.position.set(x, 1.22, gz + s); grp.add(side); }
    scene.add(grp);
  }

  // --- floodlight masts (40 m): scale reference for the 50 m stack
  const mastMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.45, metalness: 0.75 });
  const headC = canvas(512, 256), hg = headC.getContext('2d'); hg.fillStyle = '#3b3f44'; hg.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const gr = hg.createRadialGradient(32 + x * 64, 32 + y * 64, 4, 32 + x * 64, 32 + y * 64, 26); gr.addColorStop(0, '#f6f3ea'); gr.addColorStop(1, '#8d9196'); hg.fillStyle = gr; hg.beginPath(); hg.arc(32 + x * 64, 32 + y * 64, 26, 0, 6.283); hg.fill(); }
  const headMat = [mastMat, mastMat, mastMat, mastMat, new THREE.MeshStandardMaterial({ map: texFrom(headC), roughness: 0.3, metalness: 0.2 }), mastMat];
  for (const [mx, mz] of [[-46, -63], [46, -63], [-46, 63], [46, 63]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 40, 20).translate(0, 20, 0), mastMat); m.position.set(mx, 0, mz); m.castShadow = true; scene.add(m);
    const h = new THREE.Mesh(new THREE.BoxGeometry(7, 3.5, 0.6), headMat); h.position.set(mx, 40.5, mz); h.lookAt(0, 0, 0); h.rotateY(Math.PI); h.rotateX(-0.25); h.castShadow = true; scene.add(h);
  }

  // --- trees: painted billboards (leaf clumps, light from the upper left), anchored at the ground
  const r = rng(77);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const treeTex = [0, 1, 2, 3].map((k) => {
    const c = canvas(512, 768), g = c.getContext('2d'), rr = rng(500 + k);
    g.fillStyle = '#3b2c20'; g.beginPath(); g.moveTo(238, 768); g.lineTo(250, 430); g.lineTo(262, 430); g.lineTo(276, 768); g.fill();
    for (let j = 0; j < 9; j++) { g.strokeStyle = '#3b2c20'; g.lineWidth = 6 - j * 0.4; g.beginPath(); g.moveTo(256, 520 - j * 20); g.lineTo(256 + (rr() - 0.5) * 260, 380 - j * 25 - rr() * 60); g.stroke(); }
    const cx = 256, cy = 300, rx = 170 + rr() * 50, ry = 230 + rr() * 50;
    const hue = 92 + rr() * 22;
    for (let pass = 0; pass < 3; pass++) for (let j = 0; j < 900; j++) {
      const ang = rr() * 6.283, d = Math.sqrt(rr()); const x = cx + Math.cos(ang) * d * rx, y = cy + Math.sin(ang) * d * ry;
      const lit = THREE.MathUtils.clamp(0.55 - ((x - cx) / rx) * 0.25 - ((y - cy) / ry) * 0.35 + (rr() - 0.5) * 0.25, 0, 1);
      const L = [12, 20, 30][pass] + lit * [10, 18, 26][pass];
      g.fillStyle = `hsla(${hue + (rr() - 0.5) * 10}, ${38 + rr() * 18}%, ${L}%, ${pass === 0 ? 1 : 0.9})`;
      const rad = [16, 11, 7][pass] * (0.6 + rr() * 0.8); g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
    }
    const t = texFrom(c); return t;
  });
  const treeMats = treeTex.map((t) => new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.35, fog: true, color: '#d8d2b8' }));
  let ti = 0;
  while (ti < 560) {
    const a = r() * 6.283, d = 64 + r() * 150; const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 1.25;
    if ((Math.abs(x) < 50 && Math.abs(z) < 70) || blocked(x, z)) continue;
    const sp = new THREE.Sprite(treeMats[Math.floor(r() * 4)]); const hgt = 9 + r() * 8; sp.center.set(0.5, 0.0); sp.scale.set(hgt * 0.68, hgt, 1); sp.position.set(x, -0.05, z); scene.add(sp); ti++;
  }

  // --- city blocks with procedural windows
  const NB = 26000, bGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const bMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.05 });
  bMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPb; varying vec3 vNb;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPb = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vNb = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPb; varying vec3 vNb;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (abs(vNb.y) < 0.5) { float fl = fract(vWPb.y / 3.3); float cx = fract((abs(vNb.x) > 0.5 ? vWPb.z : vWPb.x) / 2.8);
          float win = step(0.35, fl) * step(fl, 0.75) * step(0.3, cx) * step(cx, 0.7); float aa = clamp(1.0 - max(fwidth(vWPb.y / 3.3), fwidth((abs(vNb.x) > 0.5 ? vWPb.z : vWPb.x) / 2.8)) * 2.2, 0.0, 1.0);
          diffuseColor.rgb *= mix(0.83, mix(0.92, 0.36, win), aa); }
        else { vec2 cell = floor(vWPb.xz / 23.0); float hh = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 roof = hh < 0.7 ? vec3(0.50, 0.24, 0.15) : hh < 0.8 ? vec3(0.32, 0.31, 0.30) : vec3(0.55, 0.53, 0.5); diffuseColor.rgb = roof * (0.85 + 0.3 * fract(hh * 7.0)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.46, 0.38, 0.31);');
  };
  // houses: gabled roofs, laid out on a street grid (rows of plots, a road every few plots); towers stay boxes further out
  const houseGeo = (() => { const e = 0.62, o = 0.56, v = [];
    const quad = (p, q, r2, t) => v.push(...p, ...q, ...r2, ...p, ...r2, ...t), tri = (p, q, r2) => v.push(...p, ...q, ...r2);
    quad([-.5, 0, .5], [.5, 0, .5], [.5, e, .5], [-.5, e, .5]); quad([.5, 0, -.5], [-.5, 0, -.5], [-.5, e, -.5], [.5, e, -.5]);
    quad([.5, 0, .5], [.5, 0, -.5], [.5, e, -.5], [.5, e, .5]); quad([-.5, 0, -.5], [-.5, 0, .5], [-.5, e, .5], [-.5, e, -.5]);
    tri([-.5, e, .5], [.5, e, .5], [0, 1, .5]); tri([.5, e, -.5], [-.5, e, -.5], [0, 1, -.5]);
    quad([o, e - .04, .56], [o, e - .04, -.56], [0, 1, -.56], [0, 1, .56]); quad([-o, e - .04, -.56], [-o, e - .04, .56], [0, 1, .56], [0, 1, -.56]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; })();
  const NH = 30000, NBX = 9000, houses = new THREE.InstancedMesh(houseGeo, bMat, NH), blds = new THREE.InstancedMesh(bGeo, bMat, NBX); const rb = rng(99);
  const tones = ['#d8cdb8', '#cfc3ad', '#e0d6c4', '#c7b9a0', '#d2c2a6', '#bfb4a2', '#c9a98c', '#b9c0bd'];
  const wallTones = ['#e9e2d2', '#d9cfba', '#cfc7b6', '#e3d6bd', '#e6dccb', '#d6c3a8', '#dcd3c2'];
  const GA = 0.3, cg = Math.cos(GA), sg = Math.sin(GA), PX = 13, PZ = 17, used = new Set();
  const toWorld = (gx, gz) => [gx * cg - gz * sg, gx * sg + gz * cg];
  const downtownAt = (x, z) => Math.exp(-((x + 1700) ** 2 + (z + 2600) ** 2) / (2 * 900 ** 2));
  const isTowerBlock = (bx, bz) => { const [x, z] = toWorld((bx * 7 + 3.5) * PX, (bz * 5 + 2.5) * PZ); const d = Math.hypot(x, z); if (d < 330) return false; return hash(bx * 7919 + bz * 104729, 5) < 0.05 + 0.75 * downtownAt(x, z) + (d > 900 ? 0.04 : 0); };
  // long golden-hour shadows as ground decals (buildings are outside the sun's shadow map)
  const sdx = -SUN_DIR.x / Math.hypot(SUN_DIR.x, SUN_DIR.z), sdz = -SUN_DIR.z / Math.hypot(SUN_DIR.x, SUN_DIR.z), sAng = Math.atan2(sdx, sdz);
  const shGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), NS = NH + NBX;
  const shadows = new THREE.InstancedMesh(shGeo, new THREE.MeshBasicMaterial({ color: '#2a2433', transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), NS); let si = 0;
  const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sAng, 0));
  const addShadow = (x, z, wid, h, cap) => { const L = Math.min(cap, h * 3.2); M.compose(new THREE.Vector3(x + sdx * L / 2, -0.03, z + sdz * L / 2), qs, new THREE.Vector3(wid, 1, L)); shadows.setMatrixAt(si++, M); };
  let hi = 0, tries = 0;
  while (hi < NH && tries++ < NH * 6) {
    const a = rb() * 6.283, d = 235 + Math.pow(rb(), 1.25) * 5200; const gx0 = Math.cos(a) * d, gz0 = Math.sin(a) * d;
    const ix = Math.round(gx0 / PX), iz = Math.round(gz0 / PZ); if (((ix % 7) + 7) % 7 === 0 || ((iz % 5) + 5) % 5 === 0) continue;
    if (isTowerBlock(Math.floor(ix / 7), Math.floor(iz / 5))) continue;
    const key = ix * 100003 + iz; if (used.has(key)) continue; used.add(key);
    const [x, z] = toWorld(ix * PX, iz * PZ); if (Math.hypot(x, z) < 230 || blocked(x, z)) continue;
    const w = 8 + rb() * 3, dd = 10 + rb() * 4.5, h = 5.5 + rb() * 3.5 + (rb() < 0.25 ? 3 : 0);
    M.compose(new THREE.Vector3(x, -0.05, z), q.setFromEuler(new THREE.Euler(0, -GA, 0)), new THREE.Vector3(w, h, dd)); houses.setMatrixAt(hi, M);
    col.set(wallTones[Math.floor(rb() * wallTones.length)]); col.multiplyScalar(0.9 + rb() * 0.15); houses.setColorAt(hi, col); hi++;
    addShadow(x, z, 11, h * 0.75, 16);
  }
  houses.count = hi; houses.receiveShadow = true; scene.add(houses);
  let bi = 0; const qg = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -GA, 0));
  const putBox = (x, y, z, w, h, dd) => { if (bi >= NBX) return; M.compose(new THREE.Vector3(x, y, z), qg, new THREE.Vector3(w, h, dd)); blds.setMatrixAt(bi, M); blds.setColorAt(bi, col); bi++; };
  for (let bx = -60; bx <= 60; bx++) for (let bz = -64; bz <= 64; bz++) {
    if (!isTowerBlock(bx, bz)) continue;
    const cgx = (bx * 7 + 3.5) * PX, cgz = (bz * 5 + 2.5) * PZ; const [cx0, cz0] = toWorld(cgx, cgz); if (Math.hypot(cx0, cz0) > 6500) continue;
    const dt = downtownAt(cx0, cz0), two = rb() < 0.6;
    for (let k = 0; k < (two ? 2 : 1); k++) {
      const [x, z] = toWorld(cgx + (two ? (k ? 20 : -20) : 0), cgz + (rb() - 0.5) * 8); if (blocked(x, z)) continue;
      const w = two ? 26 + rb() * 8 : 40 + rb() * 24, dd = 34 + rb() * 22, h = 18 + rb() ** 2 * 50 + dt * (40 + rb() * 170);
      col.set(tones[Math.floor(rb() * tones.length)]); col.multiplyScalar(0.92 + rb() * 0.14);
      putBox(x, -0.05, z, w, h, dd); addShadow(x, z, Math.max(w, dd) * 0.95, h, 140);
      if (h > 30) { const kk = 0.55 + rb() * 0.2, h2 = h * (0.15 + rb() * 0.2); putBox(x, h - 0.05, z, w * kk, h2, dd * kk); if (h > 70) putBox(x, h + h2 - 0.05, z, w * kk * 0.4, h2 * 0.9, dd * kk * 0.4); }
    }
  }
  blds.count = bi; shadows.count = si; shadows.renderOrder = -1; scene.add(shadows);
  blds.castShadow = false; blds.receiveShadow = true; scene.add(blds);

  // --- cloud deck (sprites), denser around the tall towers
  const cloudTex = [cloudTexture(1), cloudTexture(2), cloudTexture(3), cloudTexture(4)];
  const clouds = []; const rc = rng(404);
  const addCloud = (x, y, z, s, op) => {
    const m = new THREE.SpriteMaterial({ map: cloudTex[Math.floor(rc() * 4)], color: new THREE.Color().setHSL(0.09, 0.45, 0.9 + rc() * 0.08), transparent: true, depthWrite: false, fog: true, opacity: op });
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s * 0.55, 1); sp.userData = { base: op, s, x0: x, z0: z }; sp.renderOrder = 2; scene.add(sp); clouds.push(sp);
  };
  for (let i = 0; i < 520; i++) { const a = rc() * 6.283, d = Math.sqrt(rc()) * 2600; addCloud(70 + Math.cos(a) * d, 1010 + rc() * 230, Math.sin(a) * d, 220 + rc() * 360, 0.72); }
  for (let i = 0; i < 380; i++) { const a = rc() * 6.283, d = 2600 + rc() * 9000; addCloud(Math.cos(a) * d, 1000 + rc() * 300, Math.sin(a) * d, 500 + rc() * 900, 0.9); }
  for (let i = 0; i < 420; i++) { const a = rc() * 6.283, d = 260 + Math.sqrt(rc()) * 4200; addCloud(70 + Math.cos(a) * d, 1250 + rc() * 160, Math.sin(a) * d, 240 + rc() * 520, 0.95); }
  W.clouds = clouds;
  const seaTex = cloudSeaTexture(); seaTex.repeat.set(9, 9);
  { const base = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#efe6da', transparent: true, opacity: 0.82, depthWrite: false, side: THREE.FrontSide, fog: false })); base.position.y = 1120; base.renderOrder = 0; scene.add(base); }
  for (const [y, op, off] of [[1150, 1.0, 0], [1235, 0.8, 0.37]]) {
    const st = seaTex.clone(); st.needsUpdate = true; st.offset.set(off, off * 0.7);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, color: '#ffffff', transparent: true, opacity: op, depthWrite: false, side: THREE.FrontSide, fog: false }));
    sea.position.y = y; sea.renderOrder = 1; scene.add(sea);
  }

  W.update = (t, cam) => {
    for (const c of clouds) {
      c.position.x = c.userData.x0 + t * 2.2; // slow drift
      const d = c.position.distanceTo(cam.position), s = c.userData.s;
      c.material.opacity = c.userData.base * THREE.MathUtils.smoothstep(d, s * 0.18, s * 0.75);
      c.visible = c.material.opacity > 0.003;
    }
  };
  W.fitShadow = (center, radius) => {
    const s = W.sun; s.target.position.copy(center); s.position.copy(center).addScaledVector(SUN_DIR, radius * 4 + 5);
    const sc = s.shadow.camera; sc.left = -radius; sc.right = radius; sc.top = radius; sc.bottom = -radius; sc.near = 0.1; sc.far = radius * 8 + 10; sc.updateProjectionMatrix();
    s.shadow.normalBias = radius * 0.0006; s.shadow.bias = -0.00005;
  };
  return W;
}
