// Episode "MU pindah ke Liga Indonesia" — worlds for the first act (S01–S02): the Old Trafford dressing room (rainy, cold),
// the management office (laptop, wall map), the 3D globe with the flight arc, the airliner above the clouds.
// Ready-made models: web/models/sf (Sketchfab via Objaverse, CC BY; credits in models/sf/CREDITS.md) and Poly Haven (CC0).
// Everything else (rooms, boards, screens, the map, rain) is built here. Each set is a THREE.Group with userData.look/sun/update.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { mat, mesh, canvasTex, textPlane, redraw, sun, BOX } from '../sets/util.js';

const L = new GLTFLoader(), LIB = {};
const SF = ['loker', 'laptop', 'globe_kantor', 'pesawat', 'koper_troli', 'pohon_pisang', 'bangku_cadangan', 'mikrofon', 'pesawat_n219', 'pinus'];
const PH = ['metal_office_desk', 'modern_arm_chair_01', 'mounted_fluorescent_lights', 'potted_plant_01', 'projector_screen'];
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const IMG = {};
let DEM = null, DEMM = null;
// a gold cup trophy (code): lathe body on a two-step base, two loop handles; height 1 (scaled by the caller)
export function piala(h = 0.6) {
  const G = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 0.55, roughness: 0.3, emissive: '#5a3a00', emissiveIntensity: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.5 });
  const P = [[0, 0], [0.3, 0], [0.3, 0.08], [0.22, 0.1], [0.22, 0.16], [0.1, 0.2], [0.06, 0.34], [0.08, 0.42], [0.2, 0.5], [0.3, 0.64], [0.34, 0.8], [0.35, 0.92], [0.33, 0.93], [0.3, 0.8], [0.0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(P, 48), gold); body.castShadow = true; G.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.12, 40), dark); base.position.y = -0.06; G.add(base);
  for (const sd of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 10, 24, Math.PI * 1.2), gold); hd.position.set(sd * 0.36, 0.72, 0); hd.rotation.z = sd > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; G.add(hd); }
  G.scale.setScalar(h / 1.0); return G;
}
// falling confetti (code): many small coloured squares, positions from a seeded random, fall + flutter with st.t
function konfeti(n = 600, w = 8, top = 6) {
  const geo = new THREE.PlaneGeometry(0.06, 0.035), M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false }), I = new THREE.InstancedMesh(geo, M, n), cols = ['#ffd84a', '#d61f26', '#ffffff', '#3fb0ff', '#ff7ab6'];
  const r = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), D = []; for (let i = 0; i < n; i++) { D.push([(r() - 0.5) * w, top * r(), (r() - 0.5) * w * 0.6, r() * 6, 0.5 + r()]); I.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  I.userData.ndSkip = true; I.castShadow = false; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
  I.userData.at = (t, k) => { for (let i = 0; i < n; i++) { const [x, y, z, ph, sp] = D[i], yy = top + 1 - ((top + 1 - y + t * sp * 1.2) % (top + 1)); e.set(t * 3 + ph, t * 2 + ph, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x + 0.2 * Math.sin(t * 2 + ph), k > 0 ? yy : -10, z), q, sc); I.setMatrixAt(i, m); } I.instanceMatrix.needsUpdate = true; };
  return I;
}
export async function loadEp() {
  await Promise.all([...SF.map((k) => [k, `models/sf/${k}/${k}.glb`]), ...PH.map((k) => [k, `models/ph/${k}/${k}_1k.gltf`])].map(async ([k, url]) => {
    const g = await L.loadAsync(url); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); LIB[k] = g.scene; }));
  // the airliner carries a maker's name and its type number on the skin: paint them out (no real brand on screen), keep a plain fictional livery
  LIB.pesawat.traverse((o) => { if (!o.isMesh || !o.material.map) return; const nm = o.material.name, img = o.material.map.image; if (!/^Cylinder0[12]-/.test(nm) || !img) return;
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, cv.width, cv.height), d = D.data;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], b = d[i + 2], L = (r + gg + b) / 3;
      if (nm.startsWith('Cylinder01')) { if ((b - r > 35 && L < 130) || gg - r > 45) { d[i] = 222; d[i + 1] = 222; d[i + 2] = 222; } }   // the name and registration -> skin grey
    }
    if (nm.startsWith('Cylinder02')) {   // the tail's light numbers sit inside the navy fin: light areas not connected to the texture's border become navy
      const W2 = cv.width, H2 = cv.height, lt = (q) => d[q * 4] + d[q * 4 + 1] + d[q * 4 + 2] >= 330, seen = new Uint8Array(W2 * H2), st = [];
      for (let x = 0; x < W2; x++) for (const y of [0, H2 - 1]) st.push(y * W2 + x); for (let y = 0; y < H2; y++) for (const x of [0, W2 - 1]) st.push(y * W2 + x);
      while (st.length) { const q = st.pop(); if (seen[q] || !lt(q)) continue; seen[q] = 1; const x = q % W2, y = (q - x) / W2;
        if (x > 0) st.push(q - 1); if (x < W2 - 1) st.push(q + 1); if (y > 0) st.push(q - W2); if (y < H2 - 1) st.push(q + W2); }
      for (let q = 0; q < W2 * H2; q++) if (lt(q) && !seen[q]) { d[q * 4] = 14; d[q * 4 + 1] = 22; d[q * 4 + 2] = 78; } }
    g.putImageData(D, 0, 0); const T = new THREE.CanvasTexture(cv); T.flipY = o.material.map.flipY; T.colorSpace = o.material.map.colorSpace; T.wrapS = o.material.map.wrapS; T.wrapT = o.material.map.wrapT;
    o.material = o.material.clone(); o.material.map = T; o.material.needsUpdate = true; });
  for (const k of ['mu', 'persib', 'persebaya', 'baliutd']) IMG[k] = await img(`assets/klub/${k}.svg`);
  for (const k of ['persija', 'persiwa']) IMG[k] = await img(`assets/klub/${k}.png`);
  IMG.earth = await img('tex/ep/earth_bluemarble.jpg');
  DEM = new Uint16Array(await (await fetch('tex/ep/wamena_dem513.u16')).arrayBuffer()); DEMM = await (await fetch('tex/ep/wamena_dem513.json')).json();
}
// a clone of a model, scaled so its size along `axis` is `size` metres, resting on y = 0, centred in x/z (then placed)
export function fit(key, size, axis = 'y', o = {}) {
  const m = LIB[key].clone(true), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), k = size / s[axis];
  const P = new THREE.Group(); m.scale.setScalar(k); const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x * k, -b.min.y * k, -c.z * k); P.add(m);
  if (o.tint || o.k) m.traverse((c2) => { if (c2.isMesh) { c2.material = c2.material.clone(); if (o.tint) c2.material.color.multiply(new THREE.Color(o.tint)); if (o.k) c2.material.color.multiplyScalar(o.k); } });
  P.position.set(o.x || 0, o.y || 0, o.z || 0); P.rotation.y = o.ry || 0; return P;
}
const box = (w, h, d, m, x, y, z) => { const me = mesh(BOX, m, x, y, z); me.scale.set(w, h, d); return me; };
const COLD = { hemi: ['#9fb0c8', '#4a4a52', 0.9], sat: 0.82, expo: 1.0, bloom: 0.12, ink: 1.8, inkMix: 0.35, ao: 0.45, tone: 1, gain: '#e8f0ff', curve: 0.08, glow: 0.05, lift: 0.03, liftCol: '#3a4250', warm: 0.15, vig: 0.26 };

// ---------- the dressing room: lockers along the back wall, a bench, a rain window on the left, the results board ----------
function rainTex() { return canvasTex(512, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(220,230,255,.55)'; g.lineWidth = 2;
  for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, l = 30 + Math.random() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + l); g.stroke(); } }, { repeat: [1, 1] }); }
export function ruangGanti() {
  const S = new THREE.Group(); S.name = 'ruang';
  const wallRed = mat('#8f1d23', { roughness: 0.7 }), wallCream = mat('#e4dccd'), floor = mat('#34363c', { roughness: 0.9 }), wood = mat('#8a5a32', { roughness: 0.6 });
  S.add(box(9, 0.1, 7, floor, 0, -0.05, 0));
  for (const [x, z, w, d] of [[0, -3.5, 9, 0.2], [-4.5, 0, 0.2, 7], [4.5, 0, 0.2, 7]]) { S.add(box(w, 1.2, d, wallRed, x, 0.6, z)); S.add(box(w, 2.2, d, wallCream, x, 2.3, z)); }
  S.add(box(9, 0.1, 7, mat('#d9d4ca'), 0, 3.45, 0));
  // lockers: the model repeated along the back wall, tinted MU red; a name plate strip over them
  for (let i = 0; i < 9; i++) S.add(fit('loker', 1.95, 'y', { x: -3.2 + i * 0.8, z: -3.15, tint: '#ff6b6b', k: 0.95 }));
  S.add(box(7.4, 0.12, 0.5, mat('#5a1216'), 0, 2.02, -3.1));
  // shirts hanging in a few lockers (red, white numbers): simple flat cards
  for (const [i, n] of [[1, 10], [3, 7], [5, 18], [7, 9]]) { const p = textPlane(0.5, 0.62, (g, w, h) => { g.fillStyle = '#c8141c'; g.beginPath(); g.moveTo(w * 0.2, 0); g.lineTo(w * 0.8, 0); g.lineTo(w, h * 0.25); g.lineTo(w * 0.82, h * 0.32); g.lineTo(w * 0.82, h); g.lineTo(w * 0.18, h); g.lineTo(w * 0.18, h * 0.32); g.lineTo(0, h * 0.25); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.font = `400 ${h * 0.42}px Anton`; g.textAlign = 'center'; g.fillText(String(n), w / 2, h * 0.72); }, { pw: 256 }); p.position.set(-3.2 + i * 0.8, 1.45, -2.82); S.add(p); }
  // the bench in front of the lockers
  S.add(box(7.2, 0.07, 0.42, wood, 0, 0.46, -2.35)); for (const x of [-3.3, -1.1, 1.1, 3.3]) S.add(box(0.08, 0.44, 0.34, mat('#3a3a40'), x, 0.22, -2.35));
  // the crest over the lockers
  const crest = textPlane(0.9, 0.9, (g, w, h) => { if (IMG.mu) g.drawImage(IMG.mu, 0, 0, w, h); }, { pw: 512 }); crest.position.set(0, 2.75, -3.38); S.add(crest);
  // the results board on the right wall: a run of defeats
  const board = textPlane(2.2, 1.2, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#1a1a1a'; g.font = `800 ${h * 0.12}px Manrope`; g.textAlign = 'center'; g.fillText('HASIL 5 LAGA TERAKHIR', w / 2, h * 0.2);
    for (let i = 0; i < 5; i++) { const x = w * (0.14 + i * 0.18); g.fillStyle = '#d61f26'; g.beginPath(); g.arc(x, h * 0.6, h * 0.17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `400 ${h * 0.22}px Anton`; g.fillText('K', x, h * 0.68); } }, { pw: 1024 });
  board.rotation.y = -Math.PI / 2; board.position.set(4.38, 1.8, -1.2); S.add(board);
  // the rain window on the left wall: a pale sky plane behind glass, streaks falling (updated per shot)
  const win = box(0.05, 1.5, 2.2, mat('#aab9cc', { emissive: '#8fa3be', emissiveIntensity: 0.9 }), -4.42, 2.0, -0.6); win.castShadow = false; S.add(win);
  const rain = textPlane(2.2, 1.5, (g, w, h) => {}, { pw: 256 }); rain.material = new THREE.MeshBasicMaterial({ map: rainTex(), transparent: true, depthWrite: false }); rain.userData.ndSkip = true;
  rain.rotation.y = Math.PI / 2; rain.position.set(-4.36, 2.0, -0.6); S.add(rain);
  for (const z of [-1.8, 0.6]) S.add(box(0.1, 1.6, 0.1, mat('#e8e8e8'), -4.38, 2.0, z - (z < 0 ? -0.08 : 0.08)));
  // ceiling lights
  for (const x of [-2, 2]) { const l = fit('mounted_fluorescent_lights', 1.2, 'x', { x, y: 3.32, z: -1 }); S.add(l); }
  const lamp = new THREE.PointLight('#e6eeff', 6, 9, 1.6); lamp.position.set(0, 3.1, -1); S.add(lamp);
  sun(S, [-30, 18, 6], 8, { color: '#b7c8e6', i: 1.6, map: 2048 });
  S.userData.look = { ...COLD, sky: false, env: true, envCols: [[0.55, 0.6, 0.7], [0.3, 0.34, 0.42]], fog: ['#4a5260', 30, 120] };
  S.userData.update = (st) => { const t = st.t || 0; rain.material.map.offset.set(0, (t * 2.4) % 1); };
  return S;
}

// ---------- the management office: desk, laptop with the search, the wall map with Indonesia, rain window ----------
export function drawSearch(g, w, h, k = 1, res = 0) {
  g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3e6ea'; g.fillRect(0, 0, w, h * 0.09);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#b9bec7'; g.lineWidth = 4; g.beginPath(); g.roundRect(w * 0.06, h * 0.16, w * 0.88, h * 0.14, h * 0.07); g.fill(); g.stroke();
  const q = 'liga paling mudah di dunia', n = Math.round(q.length * Math.max(0, Math.min(1, k)));
  g.fillStyle = '#202124'; g.font = `800 ${h * 0.068}px Manrope`; { const mw = g.measureText(q + '|').width; if (mw > w * 0.62) g.font = `800 ${h * 0.068 * w * 0.62 / mw}px Manrope`; } g.textBaseline = 'middle'; g.fillText(q.slice(0, n) + (k < 1 ? '|' : ''), w * 0.1, h * 0.23);
  if (res > 0) { g.globalAlpha = Math.min(1, res); const rows = [['Liga Indonesia', '"kompetisi paling mudah dimenangkan"?', true], ['Liga Inggris', 'terlalu sulit', false], ['Liga Spanyol', 'terlalu sulit', false]];
    rows.forEach(([a, b, hi], i) => { const y = h * (0.42 + i * 0.18); if (hi) { g.fillStyle = '#fff3b0'; g.fillRect(w * 0.05, y - h * 0.07, w * 0.9, h * 0.16); }
      g.fillStyle = '#1a47b8'; g.font = `800 ${h * 0.07}px Manrope`; g.fillText(a, w * 0.08, y - h * 0.015); g.fillStyle = '#4d5156'; g.font = `700 ${h * 0.045}px Manrope`; g.fillText(b, w * 0.08, y + h * 0.05); });
    g.globalAlpha = 1; }
}
export function drawMap(g, w, h, pin = 0) {
  g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, w, h); if (IMG.earth) { g.globalAlpha = 0.92; g.drawImage(IMG.earth, w * 0.03, h * 0.05, w * 0.94, h * 0.9); g.globalAlpha = 1; }
  g.strokeStyle = '#3b2a1a'; g.lineWidth = 18; g.strokeRect(0, 0, w, h);
  const px = (lon) => w * 0.03 + w * 0.94 * (lon + 180) / 360, py = (lat) => h * 0.05 + h * 0.9 * (90 - lat) / 180;
  for (const [lon, lat] of [[-2.2, 53.5]]) { g.fillStyle = '#d61f26'; g.beginPath(); g.arc(px(lon), py(lat), w * 0.008, 0, 7); g.fill(); }
  if (pin > 0) { const x = px(118), y = py(-2.5); g.strokeStyle = `rgba(255,220,60,${Math.min(1, pin)})`; g.lineWidth = 10; g.beginPath(); g.ellipse(x, y, w * 0.07, h * 0.08, 0, 0, 7); g.stroke();
    g.fillStyle = `rgba(255,255,255,${Math.min(1, pin)})`; g.font = `900 ${h * 0.06}px Manrope`; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText('INDONESIA', x, y - h * 0.11); g.fillText('INDONESIA', x, y - h * 0.11); }
}
export function kantor() {
  const S = new THREE.Group(); S.name = 'kantor';
  const wall = mat('#d8d2c6'), wood = mat('#6b4a2e', { roughness: 0.55 }), carpet = mat('#3c3f46', { roughness: 0.95 });
  S.add(box(8, 0.1, 7, carpet, 0, -0.05, 0)); S.add(box(8, 3.4, 0.2, wall, 0, 1.7, -3.5)); S.add(box(0.2, 3.4, 7, wall, -4, 1.7, 0)); S.add(box(0.2, 3.4, 7, mat('#c9c2b5'), 4, 1.7, 0));
  S.add(box(8, 0.1, 7, mat('#e6e2da'), 0, 3.4, 0)); S.add(box(8, 0.5, 0.22, wood, 0, 0.25, -3.42));
  // desk, chair, laptop (screen built here so the search reads), the office globe
  const desk = fit('metal_office_desk', 1.6, 'x', { x: 0.6, z: -1.2, ry: 0, tint: '#6d5a48' }); S.add(desk);
  S.add(fit('modern_arm_chair_01', 0.95, 'y', { x: 0.6, z: -0.25, ry: Math.PI }));
  S.add(fit('potted_plant_01', 1.1, 'y', { x: -3.3, z: -3.0 }));
  const lap = new THREE.Group(); lap.position.set(0.45, 0.77, -1.15); S.add(lap);
  lap.add(box(0.36, 0.018, 0.25, mat('#2c2f36', { roughness: 0.4, metalness: 0.3 }), 0, 0.009, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.12); lid.rotation.x = -0.25; lap.add(lid);
  lid.add(box(0.36, 0.24, 0.012, mat('#2c2f36', { roughness: 0.4, metalness: 0.3 }), 0, 0.12, -0.006));
  const screen = textPlane(0.33, 0.21, (g, w, h) => drawSearch(g, w, h, 0, 0), { pw: 1024, emissive: '#ffffff' }); screen.material.emissiveMap = screen.material.map; screen.material.emissiveIntensity = 0.9;
  screen.position.set(0, 0.12, 0.001); lid.add(screen);
  // the wall map (left wall), with the pin on Indonesia
  const map = textPlane(3.0, 1.6, (g, w, h) => drawMap(g, w, h, 0), { pw: 1600 }); map.rotation.y = Math.PI / 2; map.position.set(-3.88, 1.75, -0.6); S.add(map);
  // window behind the desk with the rain
  const win = box(2.6, 1.6, 0.05, mat('#9fb0c6', { emissive: '#8a9ebb', emissiveIntensity: 1.0 }), 1.2, 1.9, -3.38); win.castShadow = false; S.add(win);
  const rain = textPlane(2.6, 1.6, () => {}, { pw: 256 }); rain.material = new THREE.MeshBasicMaterial({ map: rainTex(), transparent: true, depthWrite: false }); rain.userData.ndSkip = true; rain.position.set(1.2, 1.9, -3.33); S.add(rain);
  const crest = textPlane(0.55, 0.55, (g, w, h) => { if (IMG.mu) g.drawImage(IMG.mu, 0, 0, w, h); }, { pw: 512 }); crest.position.set(-1.6, 2.1, -3.38); S.add(crest);
  const lamp = new THREE.PointLight('#ffe7c8', 5, 8, 1.6); lamp.position.set(0.5, 2.9, -0.8); S.add(lamp);
  sun(S, [10, 14, -30], 8, { color: '#c2d0e6', i: 1.4, map: 2048 });
  S.userData.look = { ...COLD, sky: false, env: true, envCols: [[0.6, 0.63, 0.7], [0.32, 0.35, 0.42]], fog: ['#525a66', 30, 120], warm: 0.3 };
  let key = '';
  S.userData.update = (st) => { const t = st.t || 0; rain.material.map.offset.set(0, (t * 2.4) % 1);
    const k = JSON.stringify([st.type ?? 0, st.res ?? 0, st.pin ?? 0]); if (k !== key) { key = k; redraw(screen, (g, w, h) => drawSearch(g, w, h, st.type ?? 0, st.res ?? 0)); screen.material.emissiveMap = screen.material.map; redraw(map, (g, w, h) => drawMap(g, w, h, st.pin ?? 0)); } };
  S.userData.spots = { laptop: lap.position.clone(), screen: [0.45, 0.89, -1.27], map: [-3.88, 1.75, -0.6] };
  return S;
}

// ---------- the globe: the Earth in the dark, the flight arc from Manchester to Jakarta drawing on, the plane at its head ----------
const ll2v = (lat, lon, r) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)); };
export function globe() {
  const S = new THREE.Group(); S.name = 'globe'; const R = 6;
  // G spins; inside it the textured Earth (turned so its texture matches ll2v: lon 0 toward +z, lon 90 toward +x) and the arc
  const G = new THREE.Group(); S.add(G);
  const tex = new THREE.CanvasTexture(IMG.earth || document.createElement('canvas')); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })); earth.rotation.y = -Math.PI / 2; earth.castShadow = false; earth.receiveShadow = false; G.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 64, 32), new THREE.MeshBasicMaterial({ color: '#7fb4ff', transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false })); atm.userData.ndSkip = true; S.add(atm);
  const A = ll2v(53.48, -2.24, 1), B = ll2v(-6.2, 106.85, 1), N = 160, pts = [];
  const om = A.angleTo(B); for (let i = 0; i <= N; i++) { const t = i / N, v = A.clone().multiplyScalar(Math.sin((1 - t) * om)).add(B.clone().multiplyScalar(Math.sin(t * om))).divideScalar(Math.sin(om)); pts.push(v.normalize().multiplyScalar(R * (1.01 + 0.12 * Math.sin(Math.PI * t)))); }
  const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.045, 8, false), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); tube.userData.ndSkip = true; G.add(tube);
  for (const [v, c] of [[A, '#d61f26'], [B, '#ffd84a']]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8), new THREE.MeshBasicMaterial({ color: c })); d.position.copy(v.clone().multiplyScalar(R * 1.01)); d.userData.ndSkip = true; G.add(d); }
  const plane = fit('pesawat', 0.55, 'z'); plane.traverse((c) => { if (c.isMesh) c.castShadow = false; }); G.add(plane);
  S.add(new THREE.AmbientLight('#ffffff', 0.25));
  sun(S, [30, 20, 40], 12, { color: '#fff4e2', i: 3.0, map: 1024 }); S.userData.sun.castShadow = false;
  S.userData.look = { sky: false, env: false, hemi: ['#8fa6d0', '#101018', 0.6], fog: ['#05070d', 400, 900], sat: 1.05, expo: 1.0, bloom: 0.25, ink: 1.4, inkMix: 0.2, ao: 0.1, tone: 1, gain: '#ffffff', curve: 0.06, glow: 0.12, lift: 0.0, warm: 0.2, vig: 0.35 };
  S.userData.update = (st) => { const k = Math.max(0.001, Math.min(1, st.arc ?? 0)); tube.geometry.setDrawRange(0, Math.floor(tube.geometry.index.count * k / 3) * 3);
    G.rotation.y = st.spin ?? 0; const p = curve.getPointAt(k), q = curve.getTangentAt(k); plane.position.copy(p); plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(p.clone().add(q), p, p.clone().normalize())); plane.visible = (st.arc ?? 0) > 0.02; };
  S.userData.R = R;
  return S;
}
export { ll2v };

// ---------- above the clouds: the airliner cruising, cloud banks below and around ----------
function cloudTex() { return canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 14; i++) { const x = w * (0.25 + Math.random() * 0.5), y = h * (0.35 + Math.random() * 0.3), r = w * (0.12 + Math.random() * 0.16);
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.6, 'rgba(245,248,255,.55)'); gr.addColorStop(1, 'rgba(240,245,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }); }
export function awan() {
  const S = new THREE.Group(); S.name = 'awan';
  const plane = fit('pesawat', 38, 'z', { y: 0 }); S.add(plane); S.userData.plane = plane;
  // livery: paint the fuselage red-and-white (no airline marks): every bright material gets a slight red tail via vertex height is overkill; tint the whole a cool white
  const tex = cloudTex(), M = new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, opacity: 0.92 });
  const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 160; i++) { const sp = new THREE.Sprite(M); const x = (rng() - 0.5) * 900, z = (rng() - 0.5) * 900, y = -55 - rng() * 45, s = 60 + rng() * 120;
    sp.position.set(x, y, z); sp.scale.set(s, s * 0.55, 1); S.add(sp); }
  for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(M); sp.position.set(-120 - rng() * 300, -10 + (rng() - 0.5) * 40, (rng() - 0.5) * 600); const s = 40 + rng() * 80; sp.scale.set(s, s * 0.6, 1); S.add(sp); }
  sun(S, [40, 60, 30], 40, { color: '#fff3df', i: 2.8, map: 2048 });
  S.userData.look = { sky: true, skyCols: [[0.9, 0.93, 0.98], [0.32, 0.55, 0.92]], clouds: 0.75, env: true, hemi: ['#dfe9ff', '#b9c4d6', 1.3], fog: ['#dfe8f5', 500, 2200],
    sat: 1.05, expo: 1.05, bloom: 0.2, ink: 1.6, inkMix: 0.3, ao: 0.3, tone: 1, gain: '#fff8ee', curve: 0.06, glow: 0.08, lift: 0.02, warm: 0.5, vig: 0.16 };
  S.userData.update = (st) => { plane.position.z = st.planeZ ?? 0; plane.rotation.z = st.bank ?? 0; };
  return S;
}

// ===================== act 2: Indonesia, the dream, Bandung =====================
const WARM = { hemi: ['#ffe6c4', '#9a7a5c', 1.25], sat: 1.12, expo: 1.06, bloom: 0.22, ink: 1.8, inkMix: 0.32, ao: 0.4, tone: 1, gain: '#fff2e0', curve: 0.06, glow: 0.12, lift: 0.03, liftCol: '#6a5040', warm: 0.9, vig: 0.18 };
// ---------- the arrival: an Indonesian terminal front in warm tropical sun, a covered walkway, palms, press waiting ----------
export function bandara() {
  const S = new THREE.Group(); S.name = 'bandara';
  const paving = mat('#cdbfa6', { roughness: 0.85 }), glass = mat('#7fa6b8', { roughness: 0.15, metalness: 0.3 }), roofM = mat('#5a3b28', { roughness: 0.7 }), col = mat('#efe7d8');
  S.add(box(120, 0.1, 80, paving, 0, -0.05, 0));
  // the terminal: a long glass front under a deep tiered roof (pendopo-like), columns, a red-and-white kerb
  S.add(box(60, 6, 0.4, glass, 0, 3, -14)); S.add(box(60, 0.5, 0.6, col, 0, 6.2, -14));
  for (let x = -27; x <= 27; x += 6) S.add(box(0.6, 7.5, 0.6, col, x, 3.75, -10));
  const r1 = box(64, 0.5, 12, roofM, 0, 7.8, -12); r1.rotation.x = -0.12; S.add(r1); const r2 = box(40, 0.5, 8, roofM, 0, 10.2, -14); r2.rotation.x = -0.18; S.add(r2);
  const sign = textPlane(5.2, 1.1, (g, w, h) => { g.fillStyle = '#1f3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 ${h * 0.5}px Manrope`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KEDATANGAN', w / 2, h * 0.52); }, { pw: 1024 });
  sign.position.set(0, 5.4, -9.65); S.add(sign);
  for (let x = -30; x <= 30; x += 1.2) S.add(box(1.2, 0.18, 0.4, mat(Math.round(x / 1.2) % 2 ? '#d61f26' : '#f4f4f4'), x, 0.09, -6));
  // palms and banana trees along the kerb, flags of Indonesia
  for (const [x, z, h] of [[-14, -7.5, 7], [14, -7.5, 7.5], [-22, -6.5, 6], [22, -7, 6.5], [-8, 6, 5], [9, 7, 5.5]]) S.add(fit('pohon_pisang', h, 'y', { x, z, ry: x }));
  for (const x of [-18, -12, 12, 18]) { S.add(box(0.12, 9, 0.12, mat('#dcdcdc'), x, 4.5, -8.5)); const f = textPlane(2.4, 1.6, (g, w, h) => { g.fillStyle = '#e1191f'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#ffffff'; g.fillRect(0, h / 2, w, h / 2); }, { pw: 256, double: true }); f.position.set(x + 1.25, 8.1, -8.5); S.add(f); }
  // the press pen: a rope line on chrome posts
  for (const sd of [-1, 1]) { for (let z = -6; z <= 10; z += 2) S.add(box(0.08, 1.0, 0.08, mat('#c9ccd2', { metalness: 0.7, roughness: 0.3 }), sd * 2.6, 0.5, z)); S.add(box(0.05, 0.05, 16, mat('#b3161c'), sd * 2.6, 0.95, 2)); }
  sun(S, [30, 45, 40], 30, { color: '#ffe2b0', i: 3.3, map: 4096 });
  S.userData.look = { ...WARM, sky: true, skyCols: [[0.98, 0.9, 0.78], [0.3, 0.58, 0.95]], clouds: 0.62, env: true, fog: ['#f3e3c8', 60, 420] };
  const bags = []; for (let i = 0; i < 3; i++) { const b = fit('koper_troli', 0.95, 'y'); S.add(b); bags.push(b); }
  const trophy = piala(0.55); S.add(trophy);
  S.userData.update = (st) => { const T = st.trophy; trophy.visible = !!T; if (T) { trophy.position.set(...T.p); trophy.rotation.set(T.rx || 0, T.ry || 0, T.rz || 0); } (st.bags || []).forEach((p, i) => { if (!bags[i]) return; bags[i].visible = !!p; if (p) { bags[i].position.set(p[0], 0, p[1]); bags[i].rotation.y = p[2] || 0; } }); for (let i = (st.bags || []).length; i < 3; i++) bags[i].visible = false; };
  return S;
}
// ---------- the dream: a dark stage, warm spots, confetti, the trophy, the dream table on a screen ----------
export function drawTable(g, w, h, rows, hi = -1, title = 'KLASEMEN') {
  g.fillStyle = '#0f1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4c430'; g.font = `900 ${h * 0.075}px Manrope`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, w * 0.06, h * 0.08);
  const rh = h * 0.8 / rows.length; rows.forEach(([name, logo, pts], i) => { const y = h * 0.17 + i * rh;
    g.fillStyle = i === hi ? '#d61f26' : i % 2 ? '#1a2133' : '#151b2a'; g.fillRect(w * 0.04, y, w * 0.92, rh * 0.9);
    g.fillStyle = '#ffffff'; g.font = `900 ${rh * 0.5}px Manrope`; g.fillText(String(i + 1), w * 0.07, y + rh * 0.45);
    if (IMG[logo]) g.drawImage(IMG[logo], w * 0.15, y + rh * 0.08, rh * 0.74, rh * 0.74);
    g.font = `800 ${rh * 0.42}px Manrope`; g.fillText(name, w * 0.15 + rh * 0.9, y + rh * 0.45); g.textAlign = 'right'; g.fillText(String(pts), w * 0.93, y + rh * 0.45); g.textAlign = 'left'; });
}
export function fantasi() {
  const S = new THREE.Group(); S.name = 'fantasi';
  S.add(box(30, 0.1, 30, mat('#221a2a', { roughness: 0.5, metalness: 0.2 }), 0, -0.05, 0));
  const pod = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), mat('#d4a630', { roughness: 0.35, metalness: 0.6 }), 0, 0.2, 0); S.add(pod);
  const back = textPlane(16, 9, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.6); gr.addColorStop(0, '#ffcf6a'); gr.addColorStop(0.35, '#d6402b'); gr.addColorStop(1, '#1a0d14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.2; g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { g.save(); g.translate(w / 2, h); g.rotate(-Math.PI / 2 + (i - 6.5) * 0.12); g.fillRect(-6, 0, 12, -h * 1.2); g.restore(); } }, { pw: 1600, emissive: '#ffffff' });
  back.material.emissiveMap = back.material.map; back.material.emissiveIntensity = 0.8; back.position.set(0, 4.5, -6); S.add(back);
  const table = textPlane(3.2, 3.6, (g, w, h) => drawTable(g, w, h, [['Man United', 'mu', 102], ['Persib', 'persib', 58], ['Persija', 'persija', 55], ['Persebaya', 'persebaya', 51], ['Bali United', 'baliutd', 49]], 0, 'KLASEMEN'), { pw: 1024, emissive: '#ffffff' });
  table.material.emissiveMap = table.material.map; table.material.emissiveIntensity = 0.85; table.position.set(3.6, 2.4, -2.5); table.rotation.y = -0.35; S.add(table); S.userData.table = table;
  const trophy = piala(0.62); S.add(trophy);
  const conf = konfeti(700, 9, 6); S.add(conf);
  for (const [x, c] of [[-3, '#ffd28a'], [3, '#ffb070']]) { const L = new THREE.SpotLight(c, 60, 30, 0.45, 0.5, 1.2); L.position.set(x, 9, 3); L.target.position.set(0, 1, 0); S.add(L, L.target); }
  sun(S, [-10, 25, 18], 10, { color: '#ffd9a0', i: 2.4, map: 2048 });
  S.userData.look = { ...WARM, sky: false, env: true, envCols: [[0.9, 0.6, 0.4], [0.3, 0.15, 0.2]], fog: ['#1a0d14', 30, 80], bloom: 0.35, glow: 0.2 };
  S.userData.update = (st) => { const T = st.trophy; trophy.visible = !!T; if (T) { trophy.position.set(...T.p); trophy.rotation.set(T.rx || 0, T.ry || 0, T.rz || 0); }
    conf.userData.at(st.t || 0, st.confetti ?? 0); table.visible = st.table !== false; };
  return S;
}
// ---------- the tactics room: a whiteboard (its words change through the story), a projector ----------
export function drawStrategi(g, w, h, txt, sub) {
  g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa0a8'; g.lineWidth = 22; g.strokeRect(0, 0, w, h);
  g.fillStyle = '#1b3e9c'; g.font = `400 ${h * 0.09}px "Permanent Marker"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sub || 'STRATEGI', w / 2, h * 0.16);
  const lines = String(txt).split('\n'), fs = Math.min(h * 0.75 / lines.length, w * 1.25 / Math.max(...lines.map((l) => l.length)));
  g.fillStyle = '#c4161c'; g.font = `400 ${fs}px "Permanent Marker"`; lines.forEach((l, i) => g.fillText(l, w / 2, h * (0.57 + (i - (lines.length - 1) / 2) * (0.78 / lines.length))));
}
export function taktik() {
  const S = new THREE.Group(); S.name = 'taktik';
  S.add(box(10, 0.1, 8, mat('#3a3d44'), 0, -0.05, 0)); S.add(box(10, 3.6, 0.2, mat('#d9d2c4'), 0, 1.8, -3.5)); S.add(box(0.2, 3.6, 8, mat('#cfc7b8'), -5, 1.8, 0)); S.add(box(10, 1.0, 0.22, mat('#8f1d23'), 0, 0.5, -3.42));
  const wb = textPlane(1.9, 2.5, (g, w, h) => drawStrategi(g, w, h, 'DATANG\n↓\nMENANG\n↓\nJUARA'), { pw: 1024 }); wb.position.set(0, 1.75, -3.26); S.add(wb);
  S.add(box(2.0, 2.6, 0.04, mat('#9aa0a8'), 0, 1.75, -3.29)); S.add(box(1.9, 0.06, 0.12, mat('#9aa0a8'), 0, 0.48, -3.2)); const crest = textPlane(0.5, 0.5, (g, w, h) => { if (IMG.mu) g.drawImage(IMG.mu, 0, 0, w, h); }, { pw: 512 }); crest.position.set(2.4, 2.75, -3.38); S.add(crest);
  const lamp = new THREE.PointLight('#fff0dc', 6, 9, 1.5); lamp.position.set(0, 3.2, -1); S.add(lamp);
  sun(S, [12, 20, 15], 8, { color: '#fff0dc', i: 1.8, map: 2048 });
  S.userData.look = { ...WARM, warm: 0.5, sat: 1.0, sky: false, env: true, envCols: [[0.75, 0.72, 0.68], [0.35, 0.33, 0.32]], fog: ['#4a4442', 30, 100] };
  let key = ''; S.userData.update = (st) => { const k = JSON.stringify([st.wb, st.wbSub]); if (k !== key) { key = k; redraw(wb, (g, w, h) => drawStrategi(g, w, h, st.wb || 'DATANG\n↓\nMENANG\n↓\nJUARA', st.wbSub)); } };
  return S;
}
// ---------- a stadium bowl: pitch, goals, tiered stands with a sprite crowd in the home colours, banners, floodlights ----------
function crowdTex(cols) { return canvasTex(1024, 256, (g, w, h) => { for (let i = 0; i < 16; i++) { const x = i * 64 + 32, c = cols[i % cols.length], up = i % 3 === 0;
  g.fillStyle = c; g.beginPath(); g.roundRect(x - 20, 120, 40, 120, 14); g.fill(); g.fillStyle = ['#f1cfb2', '#c98d63', '#8a5a3c', '#5c3a26'][i % 4]; g.beginPath(); g.arc(x, 100, 18, 0, 7); g.fill();
  g.fillStyle = '#1b1412'; g.beginPath(); g.arc(x, 92, 18, Math.PI, 0); g.fill(); if (up) { g.strokeStyle = c; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 16, 140); g.lineTo(x - 26, 40); g.moveTo(x + 16, 140); g.lineTo(x + 26, 40); g.stroke(); } } }); }
function ballTex() { return canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f7f7f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1d'; for (let i = 0; i < 10; i++) { const x = (i % 5) * w / 5 + (i > 4 ? w / 10 : 0), y = i > 4 ? h * 0.7 : h * 0.3; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 2 * Math.PI / 5 - Math.PI / 2; g.lineTo(x + 26 * Math.cos(a), y + 26 * Math.sin(a)); } g.fill(); } }); }
export function stadion(o = {}) {
  const C = { name: 'GBLA', home: ['#1f4fbf', '#ffffff', '#163a8c'], koreo: 'PERSIB', koreoCol: ['#1f4fbf', '#ffffff'], ...o };
  const S = new THREE.Group(); S.name = 'stadion';
  const grass = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3f8f3a' : '#4aa043'; g.fillRect(0, i * h / 10, w, h / 10); } }); grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  const pitch = mesh(new THREE.PlaneGeometry(70, 108), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }), 0, 0, 0); pitch.rotation.x = -Math.PI / 2; S.add(pitch);
  const lines = textPlane(68, 105, (g, w, h) => { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, w * 0.134, 0, 7); g.stroke();
    for (const sd of [0, 1]) { const y0 = sd ? h : 0, d = sd ? -1 : 1; g.strokeRect(w * 0.205, sd ? h - h * 0.157 : 0, w * 0.59, h * 0.157); g.strokeRect(w * 0.365, sd ? h - h * 0.052 : 0, w * 0.27, h * 0.052); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, y0 + d * h * 0.105, 5, 0, 7); g.fill(); } }, { pw: 1300 });
  lines.rotation.x = -Math.PI / 2; lines.position.y = 0.02; lines.receiveShadow = true; S.add(lines);
  const outer = mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#3d7a37', roughness: 1 }), 0, -0.03, 0); outer.rotation.x = -Math.PI / 2; S.add(outer);
  const track = mesh(new THREE.PlaneGeometry(84, 124), mat('#7a3b2c', { roughness: 0.95 }), 0, -0.015, 0); track.rotation.x = -Math.PI / 2; S.add(track);
  // goals at z = +-52.5 (posts, bar, a net box)
  const post = mat('#f4f4f4', { roughness: 0.4 }), netM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }, { repeat: [4, 2] }), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 });
  S.userData.goals = [];
  for (const sd of [-1, 1]) { const G = new THREE.Group(); G.position.z = sd * 52.5; G.rotation.y = sd > 0 ? 0 : Math.PI; S.add(G); S.userData.goals.push(G);
    for (const x of [-3.66, 3.66]) G.add(box(0.12, 2.44, 0.12, post, x, 1.22, 0)); G.add(box(7.44, 0.12, 0.12, post, 0, 2.44, 0));
    const back = mesh(new THREE.PlaneGeometry(7.32, 2.44), netM, 0, 1.22, 2); G.add(back); const top = mesh(new THREE.PlaneGeometry(7.32, 2), netM, 0, 2.44, 1); top.rotation.x = Math.PI / 2; G.add(top);
    for (const x of [-3.66, 3.66]) { const sdn = mesh(new THREE.PlaneGeometry(2, 2.44), netM, x, 1.22, 1); sdn.rotation.y = Math.PI / 2; G.add(sdn); } }
  // stands: four tiered blocks around the pitch with crowd sprites (one InstancedMesh per side), a roof edge, banners
  const CT = crowdTex(C.home), CM = new THREE.MeshStandardMaterial({ map: CT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), seatM = mat('#5b6270');
  const quad = new THREE.PlaneGeometry(4.2, 1.05); quad.translate(0, 0.52, 0);
  const side = (cx, cz, ry, len, rows) => { const G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = ry; S.add(G);
    for (let r = 0; r < rows; r++) G.add(box(len, 0.5, 0.9, seatM, 0, 0.6 + r * 0.55, -r * 0.9));
    const n = Math.floor(len / 4.2) * rows, I = new THREE.InstancedMesh(quad, CM, n); let k = 0; const m4 = new THREE.Matrix4();
    for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(len / 4.2); i++) { m4.makeTranslation(-len / 2 + 2.1 + i * 4.2, 0.85 + r * 0.55, -r * 0.9 + 0.1); I.setMatrixAt(k++, m4); }
    I.castShadow = false; G.add(I); G.add(box(len, 1.0, 0.4, mat(C.home[2]), 0, 0.45 + rows * 0.55 + 0.6, -rows * 0.9));
    const roof = box(len, 0.3, rows * 0.5, mat('#3a3f4a'), 0, rows * 0.55 + 9, -rows * 0.7); roof.castShadow = false; G.add(roof); return G; };
  side(0, -62, 0, 90, 26); side(0, 62, Math.PI, 90, 26); side(-45, 0, Math.PI / 2, 120, 26); side(45, 0, -Math.PI / 2, 120, 26);
  // the koreo on the long stand behind the camera's usual view: a huge two-colour banner
  const ko = textPlane(80, 12, (g, w, h) => { g.fillStyle = C.koreoCol[0]; g.fillRect(0, 0, w, h); g.fillStyle = C.koreoCol[1]; g.font = `900 ${h * 0.7}px Manrope`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(C.koreo, w / 2, h * 0.55); }, { pw: 2048, double: true });
  ko.position.set(-46, 8, 0); ko.rotation.y = Math.PI / 2; ko.rotation.x = 0; ko.rotation.order = 'YXZ'; ko.rotation.x = -0.5; S.add(ko);
  // floodlight towers (code: the downloaded model carried a 118 m ground slab): a lattice-ish pole and a head of lamps aimed at the pitch
  const poleM = mat('#9aa1ab', { metalness: 0.6, roughness: 0.4 }), lampM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6dc', emissiveIntensity: 1.4 });
  for (const [x, z] of [[-52, -68], [52, -68], [-52, 68], [52, 68]]) { const T = new THREE.Group(); T.position.set(x, 0, z); T.rotation.y = Math.atan2(-x, -z); S.add(T);
    T.add(mesh(new THREE.CylinderGeometry(0.5, 0.9, 34, 12), poleM, 0, 17, 0)); const H = box(7, 4.5, 0.6, mat('#3a3f48'), 0, 35, 0.4); H.rotation.x = 0.35; T.add(H);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const l = mesh(new THREE.CircleGeometry(0.62, 16), lampM, -2.55 + i * 1.7, 33.8 + j * 1.35 + 0.1, 0.78 + (j - 1) * 0.47); l.rotation.x = 0.35; l.castShadow = false; T.add(l); } }
  S.add(fit('bangku_cadangan', 2.2, 'y', { x: 36, z: -8, ry: -Math.PI / 2 })); S.add(fit('bangku_cadangan', 2.2, 'y', { x: 36, z: 8, ry: -Math.PI / 2 }));
  // the ball
  const ball = mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.5 }), 0, 0.11, 0); ball.scale.setScalar(1.6); S.add(ball);
  const streak = mesh(new THREE.CylinderGeometry(0.02, 0.17, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), 0, 0, 0); streak.userData.ndSkip = true; streak.castShadow = false; S.add(streak);
  sun(S, [-40, 70, 30], 70, { color: '#fff0d8', i: 3.0, map: 4096 });
  S.userData.look = { ...WARM, warm: 0.6, sky: true, skyCols: [[0.95, 0.9, 0.82], [0.32, 0.55, 0.92]], clouds: 0.6, env: true, fog: ['#e8dfd0', 300, 1600] };
  S.userData.update = (st) => { const B = st.ball; ball.visible = !!B; if (B) { ball.position.set(...B); ball.rotation.x = (st.t || 0) * 12; }
    const V = st.ballVel; streak.visible = !!(B && V && Math.hypot(...V) > 1); if (streak.visible) { const v = new THREE.Vector3(...V), L = Math.min(5, v.length() * 0.12); streak.scale.set(1, L, 1); streak.position.copy(new THREE.Vector3(...B).addScaledVector(v.clone().normalize(), -L / 2)); streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); }
    const gN = S.userData.goals[1]; gN.children.forEach((c) => { if (c.geometry && c.geometry.type === 'PlaneGeometry' && c.position.z === 2) c.position.z = 2 + (st.netBulge || 0); }); };
  return S;
}
// ---------- the scoreboard: an LED board in the dark (re-used for every result) ----------
export function drawSkor(g, w, h, S0) {   // a portrait LED board for 9:16: home on top, the score, away below
  g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d1020'; g.fillRect(w * 0.04, h * 0.03, w * 0.92, h * 0.94);
  const logo = (k, y) => { if (IMG[k]) g.drawImage(IMG[k], w / 2 - w * 0.17, y - w * 0.17, w * 0.34, w * 0.34); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  logo(S0.hl, h * 0.15); g.fillStyle = '#ffffff'; g.font = `900 ${w * 0.1}px Manrope`; g.fillText(S0.home, w / 2, h * 0.29);
  g.fillStyle = '#ffd84a'; g.font = `400 ${w * 0.36}px Anton`; g.fillText(`${S0.hs}–${S0.as}`, w / 2, h * 0.5);
  logo(S0.al, h * 0.7); g.fillStyle = '#ffffff'; g.font = `900 ${w * 0.1}px Manrope`; g.fillText(S0.away, w / 2, h * 0.84);
  g.fillStyle = '#9aa3b8'; g.font = `800 ${w * 0.06}px Manrope`; g.fillText(S0.note || 'FULL TIME', w / 2, h * 0.93);
}
export function skor() {
  const S = new THREE.Group(); S.name = 'skor';
  const brd = textPlane(2.7, 4.6, (g, w, h) => drawSkor(g, w, h, { home: 'PERSIB', away: 'MAN UNITED', hs: 3, as: 0, hl: 'persib', al: 'mu' }), { pw: 1600, emissive: '#ffffff' });
  brd.material.emissiveMap = brd.material.map; brd.material.emissiveIntensity = 1.0; brd.position.set(0, 2.6, 0); S.add(brd);
  S.add(box(3.0, 4.9, 0.3, mat('#14161c', { metalness: 0.4, roughness: 0.5 }), 0, 2.6, -0.2));
  S.add(box(60, 0.1, 60, mat('#0b0c10'), 0, -0.05, 0));
  sun(S, [5, 10, 10], 6, { color: '#ffffff', i: 0.6, map: 1024 });
  S.userData.look = { sky: false, env: false, hemi: ['#606a80', '#0a0a0c', 0.5], fog: ['#030306', 20, 60], sat: 1.05, expo: 1.0, bloom: 0.35, ink: 1.4, inkMix: 0.2, ao: 0.1, tone: 1, gain: '#ffffff', curve: 0.06, glow: 0.25, lift: 0.0, warm: 0.3, vig: 0.4 };
  let key = ''; S.userData.update = (st) => { const k = JSON.stringify(st.skor || {}); if (st.skor && k !== key) { key = k; redraw(brd, (g, w, h) => drawSkor(g, w, h, st.skor)); brd.material.emissiveMap = brd.material.map; } };
  return S;
}

// ===================== act 3: the slide, the rebuild =====================
// ---------- the league table on a portrait LED board: Man United's row slides down into the red zone ----------
const LIGA = [['Persib', 'persib'], ['Persija', 'persija'], ['Persebaya', 'persebaya'], ['Bali United', 'baliutd'], ['Klub A', null], ['Klub B', null], ['Klub C', null], ['Klub D', null], ['Man United', 'mu']];
export function drawLiga(g, w, h, pos) {   // pos: Man United's row position (0 = top .. 8 = bottom), fractional while it slides
  g.fillStyle = '#070910'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4c430'; g.font = `900 ${w * 0.085}px Manrope`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('KLASEMEN', w * 0.07, h * 0.06);
  const n = 9, rh = h * 0.86 / n, y0 = h * 0.12; g.fillStyle = 'rgba(214,31,38,.35)'; g.fillRect(w * 0.03, y0 + rh * 7, w * 0.94, rh * 2); g.fillStyle = '#ff6b6b'; g.font = `800 ${w * 0.04}px Manrope`; g.textAlign = 'right'; g.fillText('ZONA DEGRADASI', w * 0.95, y0 + rh * 7 - rh * 0.18);
  const others = LIGA.slice(0, 8), rows = []; let oi = 0; for (let i = 0; i < n; i++) { if (Math.round(pos) === i) continue; rows.push([others[oi++], i]); }
  const row = (it, yy, hi) => { g.fillStyle = hi ? '#d61f26' : '#151b2a'; g.fillRect(w * 0.05, yy, w * 0.9, rh * 0.86); g.fillStyle = '#fff'; g.font = `800 ${rh * 0.42}px Manrope`; g.textAlign = 'left';
    if (it[1] && IMG[it[1]]) g.drawImage(IMG[it[1]], w * 0.08, yy + rh * 0.1, rh * 0.66, rh * 0.66); else { g.fillStyle = '#39415a'; g.beginPath(); g.arc(w * 0.08 + rh * 0.33, yy + rh * 0.43, rh * 0.28, 0, 7); g.fill(); g.fillStyle = '#fff'; }
    g.fillText(it[0], w * 0.08 + rh * 0.85, yy + rh * 0.44); };
  for (const [it, i] of rows) row(it, y0 + i * rh, false);
  row(LIGA[8], y0 + pos * rh, true);
}
export function tabel() {
  const S = new THREE.Group(); S.name = 'tabel';
  const brd = textPlane(2.7, 4.6, (g, w, h) => drawLiga(g, w, h, 0), { pw: 1200, emissive: '#ffffff' }); brd.material.emissiveMap = brd.material.map; brd.material.emissiveIntensity = 1.0; brd.position.set(0, 2.6, 0); S.add(brd);
  S.add(box(3.0, 4.9, 0.3, mat('#14161c', { metalness: 0.4, roughness: 0.5 }), 0, 2.6, -0.2)); S.add(box(60, 0.1, 60, mat('#0b0c10'), 0, -0.05, 0));
  sun(S, [5, 10, 10], 6, { color: '#ffffff', i: 0.6, map: 1024 });
  S.userData.look = { sky: false, env: false, hemi: ['#606a80', '#0a0a0c', 0.5], fog: ['#030306', 20, 60], sat: 0.95, expo: 1.0, bloom: 0.3, ink: 1.4, inkMix: 0.2, ao: 0.1, tone: 1, gain: '#ffffff', curve: 0.06, glow: 0.22, lift: 0.0, warm: 0.2, vig: 0.42 };
  let key = -1; S.userData.update = (st) => { const p = Math.round((st.muPos ?? 0) * 40) / 40; if (p !== key) { key = p; redraw(brd, (g, w, h) => drawLiga(g, w, h, p)); brd.material.emissiveMap = brd.material.map; } };
  return S;
}
// ---------- the press room: an MU-red backdrop, a top table with microphones, a projector screen for the slides ----------
export function drawSlide(g, w, h, k) {
  g.fillStyle = '#0d1220'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (k === 'rebuild') { g.fillStyle = '#d61f26'; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = '#ffffff'; g.font = `400 ${h * 0.26}px Anton`; g.fillText('THE REBUILD', w / 2, h * 0.42);
    g.font = `700 ${h * 0.07}px Manrope`; g.fillStyle = '#c9d2e6'; g.fillText('Rencana kebangkitan · Liga 2', w / 2, h * 0.64); if (IMG.mu) g.drawImage(IMG.mu, w * 0.04, h * 0.06, h * 0.18, h * 0.18); }
  else if (k === 'easy') { g.fillStyle = '#ffffff'; g.font = `800 ${h * 0.085}px Manrope`; g.fillText('COMPETITION DIFFICULTY:', w / 2, h * 0.34); g.fillStyle = '#3ddc84'; g.font = `400 ${h * 0.3}px Anton`; g.fillText('EASY', w / 2, h * 0.62);
    g.strokeStyle = '#3ddc84'; g.lineWidth = h * 0.02; g.strokeRect(w * 0.2, h * 0.46, w * 0.6, h * 0.32); }
  else if (k === 'jadwal') { g.fillStyle = '#c9d2e6'; g.font = `800 ${h * 0.08}px Manrope`; g.fillText('LAWAN BERIKUTNYA', w / 2, h * 0.18);
    if (IMG.mu) g.drawImage(IMG.mu, w * 0.12, h * 0.3, h * 0.36, h * 0.36); g.fillStyle = '#ffffff'; g.font = `400 ${h * 0.16}px Anton`; g.fillText('VS', w / 2, h * 0.48);
    g.fillStyle = '#1f2638'; g.beginPath(); g.arc(w * 0.88 - h * 0.18, h * 0.48, h * 0.18, 0, 7); g.fill(); g.fillStyle = '#7f8aa8'; g.font = `400 ${h * 0.2}px Anton`; g.fillText('?', w * 0.88 - h * 0.18, h * 0.5);
    g.fillStyle = '#c9d2e6'; g.font = `800 ${h * 0.07}px Manrope`; g.fillText('??? · TANDANG', w / 2, h * 0.82); }
}
export function konpers() {
  const S = new THREE.Group(); S.name = 'konpers';
  S.add(box(14, 0.1, 10, mat('#2c2e34'), 0, -0.05, 0)); S.add(box(14, 4, 0.2, mat('#d9d4ca'), 0, 2, -4.2)); S.add(box(0.2, 4, 10, mat('#cfc8bb'), -7, 2, 0)); S.add(box(0.2, 4, 10, mat('#cfc8bb'), 7, 2, 0));
  // backdrop: red with a repeated crest + wordmark (no sponsors)
  const bd = textPlane(5.2, 2.8, (g, w, h) => { g.fillStyle = '#b5141b'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = w * (0.09 + c * 0.165) + (r % 2) * w * 0.08, y = h * (0.14 + r * 0.24);
    if (IMG.mu) g.drawImage(IMG.mu, x - h * 0.07, y - h * 0.07, h * 0.14, h * 0.14); } }, { pw: 1600 }); bd.position.set(-2.2, 1.9, -4.08); S.add(bd);
  // top table with microphones
  S.add(box(3.4, 0.08, 0.9, mat('#1d1f25'), -2.2, 0.76, -3.0)); S.add(box(3.4, 0.72, 0.06, mat('#b5141b'), -2.2, 0.38, -2.56));
  for (const x of [-3.0, -1.4]) S.add(fit('mikrofon', 0.28, 'y', { x, y: 0.8, z: -2.75, ry: Math.PI }));
  // the projector screen with the slides (right of the backdrop)
  // the screen (code): a dark frame on a stand, the slide inside it
  S.add(box(2.5, 1.5, 0.08, mat('#1a1c22'), 3.2, 1.9, -3.78)); for (const x of [2.2, 4.2]) S.add(box(0.06, 1.2, 0.06, mat('#8a8f98', { metalness: 0.6 }), x, 0.6, -3.78));
  const sl = textPlane(2.3, 1.3, (g, w, h) => drawSlide(g, w, h, 'rebuild'), { pw: 1400, emissive: '#ffffff' }); sl.material.emissiveMap = sl.material.map; sl.material.emissiveIntensity = 0.9; sl.position.set(3.2, 1.9, -3.72); S.add(sl);
  // the audience: rows of chairs
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) S.add(box(0.5, 0.45, 0.5, mat('#3b3f4a'), -3.5 + c * 1.1, 0.22, 0.6 + r * 1.1));
  const lamp = new THREE.PointLight('#fff4e6', 7, 12, 1.5); lamp.position.set(0, 3.6, -1); S.add(lamp);
  sun(S, [8, 20, 18], 10, { color: '#fff4e6', i: 1.8, map: 2048 });
  S.userData.look = { hemi: ['#f2ece2', '#5a5650', 1.1], sat: 0.98, expo: 1.03, bloom: 0.15, ink: 1.8, inkMix: 0.3, ao: 0.4, tone: 1, gain: '#fffaf2', curve: 0.06, glow: 0.08, lift: 0.02, liftCol: '#4a4440', warm: 0.45, vig: 0.22,
    sky: false, env: true, envCols: [[0.78, 0.75, 0.7], [0.36, 0.34, 0.33]], fog: ['#4a4644', 40, 120] };
  let key = ''; S.userData.update = (st) => { const k = st.slide || 'rebuild'; if (k !== key) { key = k; redraw(sl, (g, w, h) => drawSlide(g, w, h, k)); sl.material.emissiveMap = sl.material.map; } };
  S.userData.spots = { slide: [3.2, 1.9, -3.7], table: [-2.2, 0.8, -3.0] };
  return S;
}

// ===================== act 4: Papua =====================
// ---------- the real Baliem valley around Wamena: 24.4 km of real elevation (AWS Terrain Tiles / SRTM), centred on Stadion Pendidikan
// (y = 0 at the stadium, x east, z south), coloured by height and slope (valley gardens, forest, high moss) — no photo pasted ----------
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
let TERR = null;
function terrainGeo() {
  if (TERR) return TERR; const n = DEMM.n, size = DEMM.size_m, h0 = DEMM.stadion_h, geo = new THREE.PlaneGeometry(size, size, n - 1, n - 1); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), H = (i, j) => DEM[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
  const c = new THREE.Color(), garden = ['#5a8436', '#8a6f3e', '#497632', '#a08a52', '#6d8a3c'].map((x) => new THREE.Color(x));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, h = H(i, j) - h0; P.setY(k, h);
    const sl = Math.hypot(H(i + 1, j) - H(i - 1, j), H(i, j + 1) - H(i, j - 1)) / (2 * size / (n - 1)), x = P.getX(k), z = P.getZ(k);
    if (h < 90 && sl < 0.12) c.copy(garden[Math.floor(hash(Math.floor(x / 140), Math.floor(z / 110)) * 5)]).lerp(new THREE.Color('#3f6f2c'), hash(x, z) * 0.25);
    else if (h < 1300) c.set('#2c5a27').lerp(new THREE.Color('#1f4520'), Math.min(1, sl * 0.8)).lerp(new THREE.Color('#3a6a2e'), hash(Math.floor(x / 60), Math.floor(z / 60)) * 0.3);
    else c.set('#3e5e3a').lerp(new THREE.Color('#6d7768'), Math.min(1, (h - 1300) / 1200));
    C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeVertexNormals(); TERR = geo; return geo;
}
export function heightAt(x, z) { const n = DEMM.n, size = DEMM.size_m, fi = (x / size + 0.5) * (n - 1), fj = (z / size + 0.5) * (n - 1), i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j, H = (ii, jj) => DEM[Math.min(n - 1, Math.max(0, jj)) * n + Math.min(n - 1, Math.max(0, ii))];
  return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b - DEMM.stadion_h; }
function terrain(S) { const m = mesh(terrainGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 0, 0, 0); m.receiveShadow = true; m.castShadow = false; S.add(m); return m; }
// montane forest on the slopes: instanced conifers (cone crown + trunk), jittered on a grid, only where the ground rises off the valley floor
function hutan(S, x0, x1, z0, z1, step = 34, max = 26000) {
  const crown = new THREE.ConeGeometry(4.2, 15, 7); crown.translate(0, 11, 0); const trunk = new THREE.CylinderGeometry(0.5, 0.7, 5, 5); trunk.translate(0, 2.5, 0);
  const Mc = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), Mt = mat('#4a3626');
  const pts = []; for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) { const jx = x + (hash(x, z) - 0.5) * step, jz = z + (hash(z, x) - 0.5) * step, h = heightAt(jx, jz);
    if (h < 55 || hash(jx * 0.1, jz * 0.1) < 0.18) continue; pts.push([jx, h, jz, 0.7 + hash(jz, jx) * 0.8]); if (pts.length >= max) break; }
  const I = new THREE.InstancedMesh(crown, Mc, pts.length), J = new THREE.InstancedMesh(trunk, Mt, pts.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
  pts.forEach(([x, y, z, k], i) => { m4.makeScale(k, k * (0.9 + 0.3 * hash(x, y)), k).setPosition(x, y - 0.5, z); I.setMatrixAt(i, m4); J.setMatrixAt(i, m4); I.setColorAt(i, c.set(['#21451f', '#2a5326', '#1b3c1b', '#30592a'][i % 4])); });
  I.castShadow = J.castShadow = true; S.add(I, J); return pts.length; }
function cloudBanks(S, n, seed, y0, y1, r0, r1) { const tex = cloudTex(), M = new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, opacity: 0.85, fog: true });
  let s0 = seed; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = r0 + r() * (r1 - r0), sp = new THREE.Sprite(M), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 500 + r() * 1100;
    sp.position.set(x, Math.max(heightAt(x, z) + 150, y0 + r() * (y1 - y0)), z); sp.scale.set(s, s * 0.42, 1); S.add(sp); } }
// the MU team bus (code): red body, white band, dark window strip, crest on the side, wheels; nose toward +z, length 12 m
export function busTim() {
  const G = new THREE.Group(), red = mat('#c8141c', { roughness: 0.35, metalness: 0.2 }), dark = mat('#14171d', { roughness: 0.2, metalness: 0.4 }), white = mat('#f4f4f4', { roughness: 0.4 });
  G.add(box(2.5, 2.9, 12, red, 0, 1.85, 0)); G.add(box(2.52, 0.9, 11.4, dark, 0, 2.35, -0.1)); G.add(box(2.52, 0.18, 12.02, white, 0, 1.55, 0)); G.add(box(2.3, 1.2, 0.05, dark, 0, 2.3, 6.01));
  G.add(box(2.52, 0.12, 12.02, mat('#8a0c12'), 0, 3.3, 0)); for (const sd of [-1, 1]) { const c = textPlane(1.1, 1.1, (g, w, h) => { if (IMG.mu) g.drawImage(IMG.mu, 0, 0, w, h); }, { pw: 256 }); c.position.set(sd * 1.27, 1.0, 1.8); c.rotation.y = sd * Math.PI / 2; G.add(c); }
  for (const z of [-3.8, 3.6]) for (const sd of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 18), mat('#111'), sd * 1.15, 0.5, z); w.rotation.z = Math.PI / 2; G.add(w); }
  for (const sd of [-1, 1]) G.add(mesh(new THREE.CircleGeometry(0.16, 12), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 1.2 }), sd * 0.85, 0.95, 6.03));
  return G; }
// an open briefcase of cash (code): base, lid tilted open, bundles of notes in rows; width 0.55 m
export function koperUang() {
  const G = new THREE.Group(), leather = mat('#1d1a18', { roughness: 0.5 }), steel = mat('#c9ccd2', { metalness: 0.8, roughness: 0.3 });
  G.add(box(0.55, 0.12, 0.38, leather, 0, 0.06, 0)); const lid = new THREE.Group(); lid.position.set(0, 0.12, -0.19); lid.rotation.x = -1.9; G.add(lid); lid.add(box(0.55, 0.04, 0.38, leather, 0, 0.02, 0.19));
  const note = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#5f8f5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f5a30'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#e9f2e0'; g.font = '900 34px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('£', w / 2, h / 2 + 2); });
  const nm = new THREE.MeshStandardMaterial({ map: note, roughness: 0.8 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const b = box(0.12, 0.05, 0.1, nm, -0.19 + i * 0.127, 0.14, -0.12 + j * 0.115); G.add(b); }
  for (const x of [-0.2, 0.2]) G.add(box(0.05, 0.03, 0.02, steel, x, 0.1, 0.195)); return G; }
// a honai: round wall of wood, a domed thatch roof (code; used in small groups on the valley floor)
function honai(r = 2.2) { const G = new THREE.Group(); G.add(mesh(new THREE.CylinderGeometry(r, r, 1.6, 20), mat('#6b4a30', { roughness: 0.9 }), 0, 0.8, 0));
  const roof = mesh(new THREE.SphereGeometry(r * 1.18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8c7a52', { roughness: 1 }), 0, 1.5, 0); roof.scale.y = 1.05; G.add(roof); return G; }
const PAPUA_LOOK = { hemi: ['#dfe9f2', '#55684a', 1.2], sat: 1.12, expo: 1.05, bloom: 0.18, ink: 1.5, inkMix: 0.28, ao: 0.35, tone: 1, gain: '#fff6e6', curve: 0.07, glow: 0.12, lift: 0.03, liftCol: '#4a5a60', warm: 0.75, vig: 0.2,
  sky: true, skyCols: [[0.93, 0.9, 0.84], [0.32, 0.55, 0.88]], clouds: 0.7, env: true };
export function papua() {
  const S = new THREE.Group(); S.name = 'papua'; terrain(S);
  // the town around the stadium: low houses with tin roofs (green / red / grey), the airstrip to the east, a few honai groups out in the gardens
  const roofs = ['#3f7a4a', '#b5452f', '#8a8f96', '#2f5f8a'].map((c) => mat(c, { roughness: 0.6, metalness: 0.3 })), wall = mat('#e6dfd2');
  for (let i = 0; i < 260; i++) { const a = hash(i, 1) * Math.PI * 2, d = 120 + hash(i, 2) * 1300, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d; if (Math.abs(x - 930) < 120 && Math.abs(z - 337) < 900) continue; const y = heightAt(x, z), w = 7 + hash(i, 3) * 8;
    S.add(box(w, 3, w * 0.8, wall, x, y + 1.5, z)); const rf = box(w * 1.1, 0.6, w * 0.9, roofs[i % 4], x, y + 3.3, z); rf.rotation.y = hash(i, 4) * 0.4; S.add(rf); }
  const rw = mesh(new THREE.PlaneGeometry(30, 1700), mat('#4a4a4e', { roughness: 0.9 }), 930, heightAt(930, 337) + 0.3, 337); rw.rotation.x = -Math.PI / 2; rw.rotation.z = 0.35; S.add(rw);
  const road = mesh(new THREE.PlaneGeometry(2600, 7), mat('#9a7d58', { roughness: 1 }), -1300, heightAt(-1300, 650) + 0.35, 650); road.rotation.x = -Math.PI / 2; S.add(road);
  for (let k = 0; k < 14; k++) { const x = -1800 + (k % 5) * 11 + (hash(k, 3) - 0.5) * 4, z = 690 + Math.floor(k / 5) * 12 + (hash(k, 4) - 0.5) * 4, h = honai(2.6 + hash(k, 5) * 0.8); h.position.set(x, heightAt(x, z), z); S.add(h); }
  for (let k = 0; k < 40; k++) { const x = -1812 + k * 1.6, z = 682; S.add(box(0.15, 1.3, 0.15, mat('#6b4a30'), x, heightAt(x, z) + 0.65, z)); }
  S.add(box(64, 0.5, 0.08, mat('#7a583a'), -1780, heightAt(-1780, 682) + 0.9, 682));
  for (const [gx, gz] of [[-1400, -900], [1700, -1300], [-600, 1700], [2300, 900]]) for (let k = 0; k < 6; k++) { const x = gx + (hash(k, gx) - 0.5) * 60, z = gz + (hash(k, gz) - 0.5) * 60, h = honai(2.4); h.position.set(x, heightAt(x, z), z); S.add(h); }
  // the stadium seen from afar: a green rectangle with a white edge and a stand
  const pf = mesh(new THREE.PlaneGeometry(80, 115), mat('#47b04a'), 0, 0.3, 0); pf.rotation.x = -Math.PI / 2; S.add(pf); S.add(box(70, 6, 8, mat('#d9d4ca'), -46, 3, 0));
  // the plane and the team bus (moved per shot), clouds on the ridges
  const plane = fit('pesawat_n219', 19, 'x'); S.add(plane); S.userData.plane = plane;
  const bus = busTim(); S.add(bus); S.userData.bus = bus;
  hutan(S, -4000, 3500, 2600, 9500, 30, 30000); hutan(S, -6000, 6000, -9000, -2500, 60, 12000);
  cloudBanks(S, 70, 3, 700, 1500, 3000, 11000);
  sun(S, [-0.3, 0.55, 0.6].map((v) => v * 100), 2500, { color: '#ffe2b4', i: 3.2, map: 4096 });
  S.userData.look = { ...PAPUA_LOOK, sat: 1.05, fog: ['#c9d6dc', 5000, 40000] };
  S.userData.update = (st) => { const P = st.plane; plane.visible = !!P; if (P) { plane.position.set(...P.p); plane.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0); }
    const B = st.bus; bus.visible = !!B; if (B) { bus.position.set(B[0], heightAt(B[0], B[1]) + 0.2, B[1]); bus.rotation.y = B[2] || 0; } };
  return S;
}
// ---------- inside the small plane: a narrow cabin, two seats a row, round windows full of bright sky ----------
export function kabin() {
  const S = new THREE.Group(); S.name = 'kabin';
  const shell = mesh(new THREE.CylinderGeometry(1.25, 1.25, 12, 28, 1, true, 0, Math.PI * 2), mat('#e9e6df', { side: THREE.BackSide, roughness: 0.7 }), 0, 1.0, 0); shell.rotation.x = Math.PI / 2; S.add(shell);
  S.add(box(2.2, 0.1, 12, mat('#4a4f5a'), 0, 0.0, 0));
  const seatM = mat('#2f3b55', { roughness: 0.8 });
  for (let r = 0; r < 5; r++) for (const x of [-0.6, 0.6]) { const z = -4 + r * 1.6; S.add(box(0.5, 0.45, 0.5, seatM, x, 0.3, z)); S.add(box(0.5, 0.75, 0.12, seatM, x, 0.85, z + 0.26)); }
  const skyT = canvasTex(128, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb2e8'); gr.addColorStop(0.55, '#dfeaf2'); gr.addColorStop(0.62, '#3f6a3a'); gr.addColorStop(1, '#2c5a27'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, r] of [[30, 60, 18], [55, 66, 22], [90, 58, 16]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  const winM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: skyT, emissive: '#ffffff', emissiveMap: skyT, emissiveIntensity: 1.1 });
  for (let r = 0; r < 7; r++) for (const sd of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.17, 20), winM, sd * 1.2, 1.25, -4.8 + r * 1.6); w.rotation.y = -sd * Math.PI / 2; w.scale.y = 1.35; w.castShadow = false; S.add(w); }
  const lamp = new THREE.PointLight('#fff6ea', 4, 8, 1.5); lamp.position.set(0, 2.0, 0); S.add(lamp);
  sun(S, [-40, 30, 10], 6, { color: '#fff1da', i: 1.6, map: 2048 });
  S.userData.look = { ...PAPUA_LOOK, sky: false, env: true, envCols: [[0.85, 0.88, 0.92], [0.4, 0.42, 0.46]], fog: ['#cfd8e0', 30, 90], warm: 0.5 };
  return S;
}
// ---------- Stadion Pendidikan (after the 2025 renovation): synthetic pitch, a low white wall with red posts, a green fence, one covered stand and
// open terraces, pines, tin-roof houses outside, and the real mountains behind (same terrain) ----------
export function pendidikan(o = {}) {
  const S = new THREE.Group(); S.name = 'pendidikan'; const T = terrain(S); T.position.y = -0.4;
  const grass = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3fae46' : '#4cbd52'; g.fillRect(0, i * h / 12, w, h / 12); } });
  const pitch = mesh(new THREE.PlaneGeometry(74, 112), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.9 }), 0, 0.01, 0); pitch.rotation.x = -Math.PI / 2; S.add(pitch);
  const lines = textPlane(68, 105, (g, w, h) => { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, w * 0.134, 0, 7); g.stroke();
    for (const sd of [0, 1]) { g.strokeRect(w * 0.205, sd ? h - h * 0.157 : 0, w * 0.59, h * 0.157); g.strokeRect(w * 0.365, sd ? h - h * 0.052 : 0, w * 0.27, h * 0.052); } }, { pw: 1300 });
  lines.rotation.x = -Math.PI / 2; lines.position.y = 0.03; S.add(lines);
  const ring = mesh(new THREE.PlaneGeometry(96, 136), mat('#b7ab92', { roughness: 0.95 }), 0, -0.01, 0); ring.rotation.x = -Math.PI / 2; S.add(ring);
  // the wall: white panels with red posts; the fence behind it (green mesh)
  const white = mat('#f2f0ea'), red = mat('#c62a2a'), fenceM = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.strokeStyle = '#1f6a3a'; g.lineWidth = 4; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i * 16 + 128, 0); g.lineTo(i * 16, 128); g.stroke(); } }, { repeat: [40, 2] }), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  const edge = (cx, cz, len, ry) => { const G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = ry; S.add(G); G.add(box(len, 1.1, 0.2, white, 0, 0.55, 0)); for (let x = -len / 2; x <= len / 2; x += 5) G.add(box(0.3, 1.2, 0.3, red, x, 0.6, 0));
    const f = mesh(new THREE.PlaneGeometry(len, 3), fenceM, 0, 2.6, 0.2); G.add(f); return G; };
  edge(0, -60, 90, 0); edge(0, 60, 90, 0); edge(-45, 0, 120, Math.PI / 2); edge(45, 0, 120, Math.PI / 2);
  // stands: a covered grandstand on the west (x<0), open terraces east; supporters in green
  const CT = crowdTex(o.crowd || ['#1d8a3e', '#0f0f10', '#1d8a3e', '#f2f2f2']), CM = new THREE.MeshStandardMaterial({ map: CT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), seat = mat('#8e949c'), quad = new THREE.PlaneGeometry(4.2, 1.05); quad.translate(0, 0.52, 0);
  const terrace = (cx, cz, ry, len, rows, roof) => { const G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = ry; S.add(G);
    for (let r = 0; r < rows; r++) G.add(box(len, 0.5, 0.9, seat, 0, 0.6 + r * 0.55, -r * 0.9));
    const cnt = Math.floor(len / 4.2) * rows, I = new THREE.InstancedMesh(quad, CM, cnt); let k = 0; const m4 = new THREE.Matrix4();
    for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(len / 4.2); i++) { m4.makeTranslation(-len / 2 + 2.1 + i * 4.2, 0.85 + r * 0.55, -r * 0.9 + 0.1); I.setMatrixAt(k++, m4); }
    I.castShadow = false; G.add(I); if (roof) { const rf = box(len, 0.3, rows * 0.9 + 3, mat('#3d7a4a', { metalness: 0.3, roughness: 0.6 }), 0, rows * 0.55 + 5, -rows * 0.45); rf.castShadow = true; G.add(rf);
      for (let x = -len / 2; x <= len / 2; x += 10) G.add(box(0.3, rows * 0.55 + 5, 0.3, mat('#d9d4ca'), x, (rows * 0.55 + 5) / 2, -rows * 0.9)); } return G; };
  terrace(-52, 0, Math.PI / 2, 80, 12, true); terrace(52, 0, -Math.PI / 2, 80, 7, false); terrace(0, -66, 0, 60, 5, false); terrace(0, 66, Math.PI, 60, 5, false);
  // goals, the ball
  const post = mat('#f4f4f4', { roughness: 0.4 }), netM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }, { repeat: [4, 2] }), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) { const G = new THREE.Group(); G.position.z = sd * 52.5; G.rotation.y = sd > 0 ? 0 : Math.PI; S.add(G); for (const x of [-3.66, 3.66]) G.add(box(0.12, 2.44, 0.12, post, x, 1.22, 0)); G.add(box(7.44, 0.12, 0.12, post, 0, 2.44, 0)); G.add(mesh(new THREE.PlaneGeometry(7.32, 2.44), netM, 0, 1.22, 2)); }
  // pines around (the downloaded pine, instanced by cloning), houses outside, a floodlight pole, flags
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + hash(i, 9) * 0.1, x = Math.cos(a) * (78 + hash(i, 5) * 30), z = Math.sin(a) * (95 + hash(i, 6) * 30); S.add(fit('pinus', 16 + hash(i, 7) * 10, 'y', { x, z, ry: hash(i, 8) * 6 })); }
  const roofs = ['#3f7a4a', '#b5452f', '#8a8f96'].map((c) => mat(c, { roughness: 0.6, metalness: 0.3 }));
  for (let i = 0; i < 60; i++) { const a = hash(i, 11) * Math.PI * 2, d = 140 + hash(i, 12) * 260, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.2, w = 7 + hash(i, 13) * 6; S.add(box(w, 3, w * 0.8, mat('#e6dfd2'), x, 1.5, z)); S.add(box(w * 1.1, 0.6, w * 0.9, roofs[i % 3], x, 3.3, z)); }
  for (const [x, z] of [[-60, -70], [60, 70]]) { S.add(mesh(new THREE.CylinderGeometry(0.4, 0.7, 26, 10), mat('#9aa1ab', { metalness: 0.6 }), x, 13, z)); S.add(box(5, 3, 0.5, mat('#3a3f48'), x, 26, z)); }
  S.userData.flags = []; for (const x of [-30, -10, 10, 30]) { S.add(box(0.1, 8, 0.1, mat('#dcdcdc'), x, 4, -64)); const f = textPlane(3, 2, (g, w, h) => { g.fillStyle = '#1d8a3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f0f10'; g.fillRect(0, h * 0.7, w, h * 0.3); }, { pw: 256, double: true }); f.position.set(x + 1.55, 7, -64); S.add(f); S.userData.flags.push(f); }
  const ball = mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.5 }), 0, 0.11, 0); S.add(ball);
  const bus = busTim(); S.add(bus);
  const cash = koperUang(); S.add(cash);
  const paper = textPlane(0.21, 0.297, (g, w, h) => drawKontrak(g, w, h, 0), { pw: 256, double: true }); S.add(paper);
  cloudBanks(S, 40, 5, 500, 1300, 2500, 9000);
  sun(S, [-35, 40, 45], 90, { color: '#ffe2b4', i: 3.2, map: 4096 });
  S.userData.look = { ...PAPUA_LOOK, fog: ['#c9d6dc', 4000, 40000] };
  S.userData.update = (st) => { const t = st.t || 0; S.userData.flags.forEach((f, i) => { f.rotation.y = 0.25 * Math.sin(t * 3 + i); });
    const B = st.ball; ball.visible = !!B; if (B) ball.position.set(...B);
    const U = st.bus; bus.visible = !!U; if (U) { bus.position.set(U[0], 0, U[1]); bus.rotation.y = U[2] || 0; }
    const K = st.cash; cash.visible = !!K; if (K) { cash.position.set(...K.p); cash.rotation.y = K.ry || 0; }
    const Q = st.paper; paper.visible = !!Q; if (Q) { paper.position.set(...Q.p); paper.rotation.set(Q.rx || 0, Q.ry || 0, Q.rz || 0); } };
  return S;
}
// ---------- the players' tunnel: concrete, dim, the bright pitch at the end ----------
export function lorong() {
  const S = new THREE.Group(); S.name = 'lorong'; const conc = mat('#7d7a74', { roughness: 0.95 });
  S.add(box(3.2, 0.1, 16, mat('#4a4844'), 0, -0.05, 0)); S.add(box(0.2, 2.8, 16, conc, -1.6, 1.4, 0)); S.add(box(0.2, 2.8, 16, conc, 1.6, 1.4, 0)); S.add(box(3.2, 0.2, 16, conc, 0, 2.8, 0));
  const end = textPlane(3.0, 2.6, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6f1e2'); gr.addColorStop(0.55, '#e9eef2'); gr.addColorStop(0.62, '#7fc96b'); gr.addColorStop(1, '#4cbd52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(60,110,70,.55)'; g.beginPath(); g.moveTo(0, h * 0.58); for (let x = 0; x <= w; x += w / 12) g.lineTo(x, h * (0.42 + 0.12 * Math.abs(Math.sin(x * 0.01)))); g.lineTo(w, h * 0.6); g.closePath(); g.fill(); }, { pw: 512, emissive: '#ffffff' });
  end.material.emissiveMap = end.material.map; end.material.emissiveIntensity = 1.8; end.position.set(0, 1.3, -8); S.add(end);
  const back = new THREE.PointLight('#fff2da', 30, 14, 1.4); back.position.set(0, 1.6, -7.2); S.add(back);
  sun(S, [0, 10, -30], 6, { color: '#fff2da', i: 1.2, map: 2048 });
  S.userData.look = { ...PAPUA_LOOK, sky: false, env: true, envCols: [[0.45, 0.45, 0.45], [0.12, 0.12, 0.12]], fog: ['#1c1b19', 8, 30], bloom: 0.45, glow: 0.3, vig: 0.4 };
  return S;
}
// ---------- the contract on a desk: "KONTRAK TRANSFER", £80.000.000, a pen; the briefcase of cash beside it ----------
export function drawKontrak(g, w, h, sign = 0) {
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `800 ${w * 0.06}px Manrope`; g.fillText('KONTRAK TRANSFER', w / 2, h * 0.1);
  if (IMG.mu) g.drawImage(IMG.mu, w * 0.06, h * 0.03, w * 0.12, w * 0.12);
  g.fillStyle = '#7a7a7a'; for (let i = 0; i < 6; i++) g.fillRect(w * 0.1, h * (0.18 + i * 0.035), w * (0.8 - (i % 3) * 0.1), h * 0.012);
  g.fillStyle = '#5a5a5a'; g.font = `700 ${w * 0.04}px Manrope`; g.fillText('NILAI TRANSFER', w / 2, h * 0.45);
  g.fillStyle = '#0f6a2f'; g.font = `400 ${w * 0.15}px Anton`; g.fillText('£80.000.000', w / 2, h * 0.58);
  g.fillStyle = '#7a7a7a'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.1, h * (0.66 + i * 0.035), w * 0.8, h * 0.012);
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.55, h * 0.9); g.lineTo(w * 0.9, h * 0.9); g.stroke();
  if (sign > 0) { g.strokeStyle = '#1f3a9c'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const n = Math.floor(40 * Math.min(1, sign)); for (let i = 0; i <= n; i++) { const u = i / 40; const x = w * (0.57 + 0.3 * u), y = h * (0.875 - 0.03 * Math.sin(u * 18) * (1 - u * 0.5)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
}
export function kontrak() {
  const S = new THREE.Group(); S.name = 'kontrak';
  S.add(box(3, 0.08, 1.6, mat('#5a3e2a', { roughness: 0.5 }), 0, 0.76, 0)); S.add(box(10, 0.1, 10, mat('#2a2522'), 0, -0.05, 0));
  const paper = textPlane(0.42, 0.594, (g, w, h) => drawKontrak(g, w, h, 0), { pw: 1024 }); paper.rotation.x = -Math.PI / 2; paper.position.set(0, 0.805, 0.1); S.add(paper);
  const pen = new THREE.Group(); pen.add(mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.15, 10), mat('#141414', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0)); pen.rotation.z = Math.PI / 2.4; S.add(pen);
  const ku = koperUang(); ku.position.set(-0.62, 0.8, -0.15); ku.rotation.y = 0.5; S.add(ku);
  const lamp = new THREE.PointLight('#ffe9c4', 6, 4, 1.5); lamp.position.set(0.3, 1.6, 0.4); S.add(lamp);
  sun(S, [10, 25, 12], 3, { color: '#fff0d6', i: 2.0, map: 2048 });
  S.userData.look = { ...WARM, sky: false, env: true, envCols: [[0.7, 0.62, 0.52], [0.25, 0.2, 0.18]], fog: ['#2a2522', 10, 40], warm: 0.7 };
  let key = -1; S.userData.update = (st) => { const k = Math.round((st.sign ?? 0) * 20) / 20; if (k !== key) { key = k; redraw(paper, (g, w, h) => drawKontrak(g, w, h, k)); }
    const p = st.pen || [0.12, 0.83, 0.32]; pen.position.set(...p); };
  return S;
}
