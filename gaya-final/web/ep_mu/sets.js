// Episode "MU pindah ke Liga Indonesia" — worlds for the first act (S01–S02): the Old Trafford dressing room (rainy, cold),
// the management office (laptop, wall map), the 3D globe with the flight arc, the airliner above the clouds.
// Ready-made models: web/models/sf (Sketchfab via Objaverse, CC BY; credits in models/sf/CREDITS.md) and Poly Haven (CC0).
// Everything else (rooms, boards, screens, the map, rain) is built here. Each set is a THREE.Group with userData.look/sun/update.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { mat, mesh, canvasTex, textPlane, redraw, sun, BOX } from '../sets/util.js';

const L = new GLTFLoader(), LIB = {};
const SF = ['loker', 'laptop', 'globe_kantor', 'pesawat', 'trofi', 'koper_troli', 'konfeti'];
const PH = ['metal_office_desk', 'modern_arm_chair_01', 'mounted_fluorescent_lights', 'potted_plant_01'];
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const IMG = {};
export async function loadEp() {
  await Promise.all([...SF.map((k) => [k, `models/sf/${k}/${k}.glb`]), ...PH.map((k) => [k, `models/ph/${k}/${k}_1k.gltf`])].map(async ([k, url]) => {
    const g = await L.loadAsync(url); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); LIB[k] = g.scene; }));
  for (const k of ['mu', 'persib', 'persebaya', 'baliutd']) IMG[k] = await img(`assets/klub/${k}.svg`);
  for (const k of ['persija', 'persiwa']) IMG[k] = await img(`assets/klub/${k}.png`);
  IMG.earth = await img('tex/ep/earth_bluemarble.jpg');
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
  const q = 'liga sepak bola paling mudah di dunia', n = Math.round(q.length * Math.max(0, Math.min(1, k)));
  g.fillStyle = '#202124'; g.font = `700 ${h * 0.058}px Manrope`; g.textBaseline = 'middle'; g.fillText(q.slice(0, n) + (k < 1 ? '|' : ''), w * 0.1, h * 0.23);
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
  S.add(fit('globe_kantor', 0.48, 'y', { x: 1.25, y: 0.76, z: -1.35 }));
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
  for (let i = 0; i < 160; i++) { const sp = new THREE.Sprite(M); const x = (rng() - 0.5) * 900, z = (rng() - 0.5) * 900, y = -40 - rng() * 40 + (Math.abs(x) < 60 && Math.abs(z) < 120 ? -30 : 0), s = 60 + rng() * 120;
    sp.position.set(x, y, z); sp.scale.set(s, s * 0.55, 1); S.add(sp); }
  for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(M); sp.position.set((rng() - 0.5) * 260, (rng() - 0.5) * 30, -60 - rng() * 400); const s = 30 + rng() * 60; sp.scale.set(s, s * 0.6, 1); S.add(sp); }
  sun(S, [40, 60, 30], 40, { color: '#fff3df', i: 2.8, map: 2048 });
  S.userData.look = { sky: true, skyCols: [[0.9, 0.93, 0.98], [0.32, 0.55, 0.92]], clouds: 0.75, env: true, hemi: ['#dfe9ff', '#b9c4d6', 1.3], fog: ['#dfe8f5', 300, 1400],
    sat: 1.05, expo: 1.05, bloom: 0.2, ink: 1.6, inkMix: 0.3, ao: 0.3, tone: 1, gain: '#fff8ee', curve: 0.06, glow: 0.08, lift: 0.02, warm: 0.5, vig: 0.16 };
  S.userData.update = (st) => { plane.position.z = st.planeZ ?? 0; plane.rotation.z = st.bank ?? 0; };
  return S;
}
