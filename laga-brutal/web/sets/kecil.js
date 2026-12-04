// Small sets: Rome newspaper office (1962, night), referee's dressing room (Santiago, after the match),
// Kensington High Street London (1966, dusk, wet), boxing ring flashback (Sánchez's father).
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, textPlane, Merger, BOX, beamMatrix, boxMatrix, rng, sun, flagGeo } from './util.js';
import { carGeo } from './stadion.js';

const VC = () => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85 });
function room(set, w, d, h, o = {}) { // floor, back + side walls, ceiling (front open towards the camera at +z)
  const floor = mesh(new THREE.PlaneGeometry(w, d), mat('#ffffff', { map: o.floorTex || null, color: o.floor || '#8a6a4a', roughness: 0.8 }), 0, 0, 0, { cast: false }); floor.rotation.x = -Math.PI / 2; set.add(floor);
  const wm = mat('#ffffff', { map: o.wallTex || null, color: o.wall || '#d9c7a4', roughness: 0.9 });
  const back = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d / 2, { cast: false }); set.add(back);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(d, h), wm, s * w / 2, h / 2, 0, { cast: false }); sw.rotation.y = -s * Math.PI / 2; set.add(sw); }
  const ceil = mesh(new THREE.PlaneGeometry(w, d), mat(o.ceil || '#e8e0d0'), 0, h, 0, { cast: false }); ceil.rotation.x = Math.PI / 2; set.add(ceil);
  return { back };
}
function windowHole(set, x, y, z, w, h, frameCol = '#5a4632') { // frame + glass-less opening drawn as a frame in front of a cut wall
  const m = new Merger(); m.add(BOX, boxMatrix(x, y + h / 2, z, w + 0.2, 0.12, 0.16)); m.add(BOX, boxMatrix(x, y - h / 2, z, w + 0.3, 0.12, 0.3)); for (const s of [-1, 0, 1]) m.add(BOX, boxMatrix(x + s * w / 2, y, z, 0.1, h, 0.16)); m.add(BOX, boxMatrix(x, y, z, w, 0.08, 0.12));
  set.add(mesh(m.build(), mat(frameCol)));
}
// back wall with a rectangular opening: built from 4 boxes so the outside world shows through
function wallWithWindow(set, w, h, z, wx, wy, ww, wh, m) {
  const t = 0.2, parts = [[-(w / 2) + (wx - ww / 2 + w / 2) / 2, h / 2, (wx - ww / 2 + w / 2), h], [(wx + ww / 2 + w / 2) / 2, h / 2, (w / 2 - wx - ww / 2), h], [wx, (wy - wh / 2) / 2, ww, wy - wh / 2], [wx, (h + wy + wh / 2) / 2, ww, h - wy - wh / 2]];
  for (const [cx, cy, sx, sy] of parts) if (sx > 0.01 && sy > 0.01) set.add(mesh(new THREE.BoxGeometry(sx, sy, t), m, cx, cy, z - t / 2));
}

// ================= Rome office, night =================
export function roma() {
  const set = new THREE.Group(); set.name = 'roma'; const W = 6, D = 5, H = 3.3;
  const wallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d7b98a'; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,80,40,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2 + r() * 20, 2 + r() * 20); } g.fillStyle = '#6b4a2e'; g.fillRect(0, h * 0.68, w, h * 0.32); g.fillStyle = '#5a3d25'; g.fillRect(0, h * 0.66, w, 10); }, { repeat: [2, 1] });
  const floorTex = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#8b2f24' : '#d8c8a8'; g.fillRect(i * 64, j * 64, 64, 64); } }, { repeat: [4, 3] });
  const wm = mat('#ffffff', { map: wallTex });
  const floor = mesh(new THREE.PlaneGeometry(W, D), mat('#ffffff', { map: floorTex, roughness: 0.6 }), 0, 0, 0, { cast: false }); floor.rotation.x = -Math.PI / 2; set.add(floor);
  wallWithWindow(set, W, H, -D / 2, -0.9, 1.85, 1.5, 1.7, wm); windowHole(set, -0.9, 1.85, -D / 2 + 0.02, 1.5, 1.7);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(D, H), wm, s * W / 2, H / 2, 0); sw.rotation.y = -s * Math.PI / 2; set.add(sw); }
  const ceil = mesh(new THREE.PlaneGeometry(W, D), mat('#efe6d6'), 0, H, 0, { cast: false }); ceil.rotation.x = Math.PI / 2; set.add(ceil);
  // desk group: built along local z (typist at local z = +0.75 facing -z), turned so he faces +x with the window behind him
  const desk = new THREE.Group(); desk.position.set(0.3, 0, -1.15); desk.rotation.y = -Math.PI / 2; set.add(desk);
  const D0 = new THREE.Group(); D0.position.set(0, 0, 1.2); desk.add(D0); const add = (o) => { D0.add(o); return o; };
  const wood = mat('#6e4a2c', { roughness: 0.55 }), dk = new Merger();
  dk.add(BOX, boxMatrix(0, 0.68, -1.2, 1.7, 0.06, 0.85)); for (const [x, z] of [[-0.78, -1.55], [0.78, -1.55], [-0.78, -0.85], [0.78, -0.85]]) dk.add(BOX, boxMatrix(x, 0.34, z, 0.07, 0.68, 0.07));
  dk.add(BOX, boxMatrix(0.55, 0.4, -1.2, 0.5, 0.5, 0.78)); add(mesh(dk.build(), wood));
  // typewriter
  const tw = new THREE.Group(); tw.position.set(-0.05, 0.71, -1.12); add(tw); set.userData.typewriter = tw;
  const tb = new Merger(); tb.add(BOX, boxMatrix(0, 0.07, 0, 0.42, 0.14, 0.34)); tb.add(BOX, boxMatrix(0, 0.15, -0.1, 0.46, 0.1, 0.1)); tb.add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), boxMatrix(0, 0.2, -0.13, 1, 1, 1, 0, 0, Math.PI / 2));
  for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k < 10; k++) tb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), boxMatrix(-0.16 + k * 0.036 + r2 * 0.008, 0.12 + r2 * 0.012, r2 * 0.03, 1, 1, 1));
  tw.add(mesh(tb.build(), mat('#2a2b2e', { roughness: 0.35, metalness: 0.3 })));
  const sheet = textPlane(0.24, 0.3, (g, w, h) => { g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2622'; const r3 = rng(9); for (let i = 0; i < 12; i++) g.fillRect(20, 30 + i * 26, 60 + r3() * 150, 6); }, { pw: 256, ph: 320, double: true });
  sheet.position.set(0, 0.32, -0.15); sheet.rotation.x = -0.25; tw.add(sheet); set.userData.sheet = sheet;
  // lamp (with its light), papers, phone, ashtray, cup
  const lamp = new THREE.Group(); lamp.position.set(-0.66, 0.71, -1.45); add(lamp); const lm = new Merger(); lm.add(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 16), boxMatrix(0, 0.015, 0, 1, 1, 1)); lm.add(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), boxMatrix(0, 0.2, 0, 1, 1, 1));
  lamp.add(mesh(lm.build(), mat('#b08a3a', { metalness: 0.6, roughness: 0.35 }))); const shade = mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.12, 16, 1, true), mat('#1f5a3a', { side: THREE.DoubleSide, roughness: 0.4 }), 0, 0.38, 0.05); shade.rotation.x = 0.5; lamp.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff3c8', emissive: '#ffd890', emissiveIntensity: 3 }), 0, 0.36, 0.07, { cast: false }); lamp.add(bulb);
  const pl = new THREE.PointLight('#ffc98a', 2.4, 6, 1.6); pl.position.set(0, 0.3, 0.15); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; lamp.add(pl); set.userData.deskLight = pl;
  const pm = new Merger(), r = rng(12); for (let i = 0; i < 9; i++) pm.add(BOX, boxMatrix(0.45 + r() * 0.2, 0.72 + i * 0.008, -1.0 - r() * 0.25, 0.21, 0.006, 0.29, (r() - 0.5) * 0.6));
  add(mesh(pm.build(), mat('#ece4d2')));
  const ph = new Merger(); ph.add(BOX, boxMatrix(0, 0.04, 0, 0.18, 0.08, 0.22)); ph.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), boxMatrix(0, 0.11, 0, 1, 1, 1, 0, 0, Math.PI / 2)); add(mesh(ph.build(), mat('#151515', { roughness: 0.3 }), 0.5, 0.71, -0.9));
  add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.03, 16), mat('#7a7f86', { metalness: 0.5, roughness: 0.3 }), 0.25, 0.72, -1.5));
  add(mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 14), mat('#f2ede2'), -0.35, 0.75, -1.45));
  // chair
  const ch = new Merger(); ch.add(BOX, boxMatrix(0, 0.36, 0, 0.46, 0.05, 0.44)); ch.add(BOX, boxMatrix(0, 0.7, 0.2, 0.44, 0.6, 0.05)); for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) ch.add(BOX, boxMatrix(x, 0.18, z, 0.04, 0.36, 0.04));
  add(mesh(ch.build(), wood, -0.05, 0, -0.45));
  set.updateMatrixWorld(true); set.userData.typist = D0.localToWorld(V(-0.05, 0, -0.38)); set.userData.typewriterW = tw.localToWorld(V(0, 0.12, 0));
  // filing cabinet + shelf + wall calendar + clock
  set.add(mesh(new THREE.BoxGeometry(0.6, 1.3, 0.5), mat('#6f7468', { roughness: 0.45, metalness: 0.2 }), 2.4, 0.65, -2.15));
  const sh = new Merger(); for (let i = 0; i < 4; i++) sh.add(BOX, boxMatrix(-2.4, 0.4 + i * 0.5, 0.6, 0.35, 0.04, 1.6)); sh.add(BOX, boxMatrix(-2.58, 1.15, 0.6, 0.03, 2.2, 1.6)); set.add(mesh(sh.build(), wood));
  const bm = new Merger(), bc = ['#7a2e2a', '#2e4a6a', '#5a6a3a', '#a08050', '#3a3a3a', '#8a5a2a']; for (let i = 0; i < 4; i++) for (let k = 0; k < 12; k++) { const hh = 0.25 + r() * 0.12; bm.add(BOX, boxMatrix(-2.4, 0.42 + i * 0.5 + hh / 2, -0.1 + k * 0.12, 0.22, hh, 0.07 + r() * 0.03), bc[(i * 12 + k) % bc.length]); }
  set.add(mesh(bm.build(), VC()));
  const cal = textPlane(0.5, 0.66, (g, w, h) => { g.fillStyle = '#f2ecdf'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a2b22'; g.fillRect(0, 0, w, h * 0.26); g.fillStyle = '#fff'; g.font = '900 64px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1962', w / 2, h * 0.13);
    g.fillStyle = '#3a332c'; g.font = '700 26px Manrope'; for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) g.fillText(String(i * 7 + k + 1 > 31 ? '' : i * 7 + k + 1), 34 + k * 64, h * 0.36 + i * 62); }, { pw: 480, ph: 634 });
  cal.position.set(1.3, 1.85, -D / 2 + 0.01); set.add(cal);
  // Rome outside the window: rooftops + a dome, moonlit
  const out = new Merger(), rr = rng(21); for (let i = 0; i < 90; i++) { const x = -110 + rr() * 140, z = -20 - rr() * 120, h = 6 + rr() * 16; out.add(BOX, boxMatrix(x, h / 2 - 4, z, 6 + rr() * 10, h, 6 + rr() * 8), ['#c9a27a', '#b98d62', '#d8b48a', '#a97c55'][i % 4]); }
  const dome = new THREE.Group(); dome.position.set(-62, -4, -105); set.add(dome);
  dome.add(mesh(new THREE.CylinderGeometry(11, 11, 14, 32), mat('#cdb89a'), 0, 18, 0)); dome.add(mesh(new THREE.SphereGeometry(11.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9fb0b8'), 0, 25, 0)); dome.add(mesh(new THREE.CylinderGeometry(1.6, 2, 5, 12), mat('#cdb89a'), 0, 38, 0)); dome.add(mesh(new THREE.ConeGeometry(1.4, 3, 12), mat('#9fb0b8'), 0, 42, 0));
  set.add(mesh(out.build(), VC(), 0, 0, 0, { cast: false }));
  const moon = new THREE.DirectionalLight('#9fb4ff', 0.55); moon.position.set(-20, 40, -60); set.add(moon);
  sun(set, [8, 16, 30], 6, { i: 0.0, far: 80 });   // shadow caster used by the light layer (off by default here)
  set.userData.look = { sky: true, skyCols: [[0.12, 0.13, 0.26], [0.03, 0.04, 0.1]], clouds: 1, fog: ['#141a30', 60, 400], hemi: ['#5a6690', '#2a1e18', 0.38], sat: 1.05, gain: '#ffe8cc', bloom: 0.6, expo: 1.1, ink: 2.4, inkFar: 40, ao: 0.5, env: false };
  set.update = () => {};
  return set;
}

// ================= referee's dressing room (afternoon light) =================
export function ruang() {
  const set = new THREE.Group(); set.name = 'ruang'; const W = 5.4, D = 4.4, H = 3.2;
  const tile = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bdb6a5'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, h * 0.42); g.lineTo(i * 64, h); g.stroke(); } for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(0, h * 0.42 + j * 64); g.lineTo(w, h * 0.42 + j * 64); g.stroke(); }
    g.fillStyle = '#3f6a5a'; g.fillRect(0, h * 0.4, w, 14); g.fillStyle = '#d9d0bb'; g.fillRect(0, 0, w, h * 0.4); }, { repeat: [3, 1] });
  room(set, W, D, H, { wallTex: tile, floor: '#8c8578', ceil: '#e5dfd2' });
  // high window on the side wall with a sun shaft
  const wnd = mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#fff1cc', emissiveIntensity: 1.4 }), -W / 2 + 0.01, 2.6, -0.6, { cast: false }); wnd.rotation.y = Math.PI / 2; set.add(wnd);
  // bench along the back wall + coat hooks + jacket + kit bag + sink + mirror
  const wood = mat('#8a6440', { roughness: 0.6 }), bm = new Merger(); bm.add(BOX, boxMatrix(0, 0.34, -D / 2 + 0.32, 3.6, 0.06, 0.42)); for (const x of [-1.6, 0, 1.6]) bm.add(BOX, boxMatrix(x, 0.16, -D / 2 + 0.32, 0.08, 0.32, 0.34));
  bm.add(BOX, boxMatrix(0, 1.72, -D / 2 + 0.05, 3.8, 0.12, 0.06)); set.add(mesh(bm.build(), wood));
  const hk = new Merger(); for (let i = 0; i < 8; i++) hk.add(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), boxMatrix(-1.7 + i * 0.48, 1.72, -D / 2 + 0.12, 1, 1, 1, 0, Math.PI / 2 - 0.3)); set.add(mesh(hk.build(), mat('#8a8a8a', { metalness: 0.7, roughness: 0.3 })));
  const jk = new Merger(); jk.add(BOX, boxMatrix(0, 0, 0, 0.5, 0.75, 0.08)); jk.add(BOX, boxMatrix(-0.3, -0.05, 0, 0.12, 0.65, 0.07, 0, 0, -0.12)); jk.add(BOX, boxMatrix(0.3, -0.05, 0, 0.12, 0.65, 0.07, 0, 0, 0.12)); set.add(mesh(jk.build(), mat('#2b2d33'), 0.7, 1.32, -D / 2 + 0.16));
  set.add(mesh(new THREE.BoxGeometry(0.6, 0.32, 0.3), mat('#5a3f2a', { roughness: 0.5 }), 1.4, 0.53, -D / 2 + 0.3));
  set.add(mesh(new THREE.BoxGeometry(0.6, 0.18, 0.42), mat('#f2f0ea', { roughness: 0.25 }), W / 2 - 0.3, 0.88, 0.6)); set.add(mesh(new THREE.BoxGeometry(0.06, 0.6, 0.45), mat('#c9d4da', { metalness: 0.8, roughness: 0.1 }), W / 2 - 0.04, 1.5, 0.6));
  // lockers on the right wall
  const lk = new Merger(); for (let i = 0; i < 4; i++) { lk.add(BOX, boxMatrix(W / 2 - 0.25, 0.95, -1.6 + i * 0.5, 0.5, 1.9, 0.46)); } set.add(mesh(lk.build(), mat('#5f7a6a', { roughness: 0.45, metalness: 0.2 })));
  // clipboard on the bench
  const cb = textPlane(0.22, 0.3, (g, w, h) => { g.fillStyle = '#f2ecdf'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2622'; g.font = '800 30px Manrope'; g.fillText('CHILE', 20, 50); g.fillText('ITALIA', 20, 90); g.fillRect(150, 30, 4, 70); g.font = '700 20px Manrope'; for (let i = 0; i < 7; i++) g.fillRect(20, 130 + i * 24, 80 + (i * 37) % 90, 5); }, { pw: 220, ph: 300 });
  cb.position.set(-1.1, 0.375, -D / 2 + 0.34); cb.rotation.x = -Math.PI / 2; cb.rotation.z = 0.2; set.add(cb);
  sun(set, [-14, 9, -3], 5, { i: 2.2, far: 60, color: '#ffe4b8', map: 2048 });
  const fill = new THREE.PointLight('#ffe2bc', 0.8, 9, 1.5); fill.position.set(0.5, 2.9, 0.8); set.add(fill);
  set.userData.look = { sky: false, fog: ['#3a332c', 30, 200], hemi: ['#ffe9cf', '#5a4a3a', 0.55], sat: 1.0, gain: '#fff0dc', bloom: 0.4, expo: 1.0, ink: 2.4, inkFar: 30, ao: 0.55, env: false };
  set.update = () => {};
  return set;
}

// ================= London, Kensington High Street 1966 (dusk, wet) =================
export function london() {
  const set = new THREE.Group(); set.name = 'london'; const r = rng(31);
  // road along z, width 12; pavements 4 m; stop line at z = 0, junction at z < -2
  const road = mesh(new THREE.PlaneGeometry(12, 440), mat('#3a3b3f', { roughness: 0.28, metalness: 0.0 }), 0, 0, -50, { cast: false }); road.rotation.x = -Math.PI / 2; set.add(road);
  const cross = mesh(new THREE.PlaneGeometry(300, 12), mat('#3a3b3f', { roughness: 0.28 }), 0, 0.001, -9, { cast: false }); cross.rotation.x = -Math.PI / 2; set.add(cross);
  const lines = new Merger(); for (let z = 160; z > -260; z -= 6) if (z > 2 || z < -18) lines.add(BOX, boxMatrix(0, 0.006, z, 0.12, 0.004, 3)); lines.add(BOX, boxMatrix(-3, 0.006, 0, 6, 0.004, 0.3));
  for (let i = 0; i < 8; i++) lines.add(BOX, boxMatrix(-5 + i * 1.4, 0.006, 2.2, 0.6, 0.004, 2.4)); // zebra-ish crossing before the line
  set.add(mesh(lines.build(), mat('#e9e6dc'), 0, 0, 0, { cast: false }));
  for (const s of [-1, 1]) { const pv = mesh(new THREE.BoxGeometry(4.2, 0.15, 440), mat('#8d8a84', { roughness: 0.45 }), s * 8.1, 0.075, -50); set.add(pv);
    const kb = mesh(new THREE.BoxGeometry(0.25, 0.16, 440), mat('#b5b0a6'), s * 6.1, 0.08, -50); set.add(kb); }
  // terraced buildings both sides (facades with windows + shopfronts)
  const facade = (base, trim) => canvasTex(512, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = trim; g.fillRect(0, 0, w, 26); for (let fl = 0; fl < 4; fl++) { const y = 70 + fl * 190; g.fillStyle = trim; g.fillRect(0, y + 150, w, 10);
      for (let k = 0; k < 3; k++) { const x = 50 + k * 160; g.fillStyle = trim; g.fillRect(x - 10, y - 10, 104, 154); g.fillStyle = fl === 1 && k === 1 ? '#ffd890' : '#2a3140'; g.fillRect(x, y, 84, 134); g.fillStyle = trim; g.fillRect(x + 40, y, 4, 134); g.fillRect(x, y + 60, 84, 4); } }
    g.fillStyle = '#2f2a26'; g.fillRect(0, h - 230, w, 230); g.fillStyle = '#ffcf86'; g.fillRect(30, h - 200, w - 60, 150); g.fillStyle = '#7a2e2a'; g.fillRect(0, h - 260, w, 40); });
  const fT = [facade('#e9e2d4', '#f7f3ea'), facade('#a8563f', '#e8dfcf'), facade('#d8cdb8', '#f2ece0'), facade('#8f4a36', '#e1d6c2')];
  for (const s of [-1, 1]) { let z = 165; let i = 0; while (z > -260) { const w = 7 + r() * 3, h = 14 + r() * 5, d = 12, fm = new THREE.MeshStandardMaterial({ map: fT[(i + (s > 0 ? 1 : 0)) % 4], roughness: 0.85 });
      const b = mesh(new THREE.BoxGeometry(d, h, w), [mat('#cfc4b0'), mat('#cfc4b0'), mat('#4a4440'), mat('#4a4440'), mat('#cfc4b0'), mat('#cfc4b0')], s * (10.2 + d / 2), h / 2, z - w / 2);
      b.material = [fm, fm, mat('#4a4440'), mat('#4a4440'), fm, fm]; b.material[s > 0 ? 1 : 0] = fm; set.add(b);
      { const rel = new Merger(), fx = s * (10.2 + 0.0) - s * 0.0, face = s * 10.2; for (let fl = 0; fl < 4; fl++) { const y = h - 2.0 - fl * 3.1; if (y < 3.4) continue;
          for (let k = 0; k < 3; k++) { const zz = z - w / 2 + (k - 1) * (w / 3.2); rel.add(BOX, boxMatrix(face - s * 0.06, y - 0.85, zz, 0.18, 0.1, 1.15)); rel.add(BOX, boxMatrix(face - s * 0.05, y + 0.85, zz, 0.14, 0.16, 1.2)); rel.add(BOX, boxMatrix(face + s * 0.02, y, zz, 0.08, 1.6, 0.9)); } }
        rel.add(BOX, boxMatrix(face - s * 0.15, h - 0.3, z - w / 2, 0.35, 0.35, w)); rel.add(BOX, boxMatrix(face - s * 0.12, 3.2, z - w / 2, 0.3, 0.5, w)); rel.add(BOX, boxMatrix(face + s * 0.05, 1.5, z - w / 2, 0.1, 2.4, w * 0.8));
        const dz = z - w * 0.82; rel.add(BOX, boxMatrix(face - s * 0.12, 1.3, dz, 0.24, 2.6, 0.12)); rel.add(BOX, boxMatrix(face - s * 0.12, 1.3, dz + 1.1, 0.24, 2.6, 0.12)); rel.add(BOX, boxMatrix(face - s * 0.12, 2.68, dz + 0.55, 0.3, 0.2, 1.4));
        rel.add(BOX, boxMatrix(face - s * 0.45, 0.07, dz + 0.55, 0.9, 0.14, 1.5)); rel.add(BOX, boxMatrix(face - s * 0.75, 0.0, dz + 0.55, 0.5, 0.07, 1.6));
        if (i % 2 === 0 && h > 15) { rel.add(BOX, boxMatrix(face - s * 0.45, h - 5.1, z - w / 2, 0.9, 2.2, 2.6)); rel.add(BOX, boxMatrix(face - s * 0.5, h - 3.95, z - w / 2, 1.0, 0.12, 2.8)); }
        void fx; set.add(mesh(rel.build(), mat(i % 2 ? '#ede6d6' : '#d9cdb5'))); }
      // chimney stacks
      set.add(mesh(new THREE.BoxGeometry(1.2, 1.6, 2.4), mat('#8a5a46'), s * (10.2 + d * 0.7), h + 0.8, z - w / 2)); z -= w; i++; if (z < -2 && z > -16) z = -16; } }
  // traffic lights (black & white striped poles) — the one Aston faces is at the left kerb by the stop line
  const tl = new THREE.Group(); tl.position.set(-6.4, 0, -0.4); set.add(tl); set.userData.tl = tl;
  const poleTex = canvasTex(64, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#111' : '#f2f2f2'; g.fillRect(0, i * h / 16, w, h / 16); } });
  tl.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.0, 12), mat('#ffffff', { map: poleTex }), 0, 1.5, 0));
  const head = new Merger(); head.add(BOX, boxMatrix(0, 0, 0, 0.36, 1.05, 0.28)); for (let k = 0; k < 3; k++) head.add(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 16, 1, true, Math.PI * 0.5, Math.PI), boxMatrix(0, 0.33 - k * 0.33, 0.26, 1, 1, 1, 0, Math.PI / 2, 0));
  const headM = mesh(head.build(), mat('#151515', { roughness: 0.5, side: THREE.DoubleSide }), 0, 3.4, 0); tl.add(headM);
  const lampG = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20); lampG.rotateX(Math.PI / 2);
  const LC = { red: '#ff2a1a', amber: '#ffb000', green: '#2aff7a' }; set.userData.lamps = {};
  ['red', 'amber', 'green'].forEach((k, i) => { const m = new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: LC[k], emissiveIntensity: 0, roughness: 0.3 }); const l = mesh(lampG, m, 0, 3.4 + 0.33 - i * 0.33, 0.15, { cast: false }); tl.add(l); set.userData.lamps[k] = l; });
  tl.rotation.y = Math.PI / 6; // faces the waiting car (+z), turned a little towards the road
  const tl2 = tl.clone(); tl2.position.set(6.4, 0, -17.6); tl2.rotation.y = Math.PI; set.add(tl2);
  const tl3 = tl.clone(); tl3.position.set(-6.4, 0, -18.4); tl3.rotation.y = 0; set.add(tl3); set.userData.tlFar = tl3;
  const tlLight = new THREE.PointLight('#ff3a2a', 0, 9, 1.6); tlLight.position.set(-6.2, 3.5, 0.4); set.add(tlLight); set.userData.tlLight = tlLight;
  // street lamps
  const sl = new Merger(); for (const s of [-1, 1]) for (let z = 152; z > -250; z -= 22) { sl.add(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8), boxMatrix(s * 6.6, 3.1, z)); sl.add(BOX, boxMatrix(s * 6.1, 6.2, z, 1.1, 0.08, 0.08)); }
  set.add(mesh(sl.build(), mat('#2a2c2e', { roughness: 0.4 })));
  const lampMat = new THREE.MeshStandardMaterial({ color: '#ffe7b0', emissive: '#ffcf80', emissiveIntensity: 2.2 }), lg = new Merger(); for (const s of [-1, 1]) for (let z = 152; z > -250; z -= 22) lg.add(new THREE.SphereGeometry(0.22, 12, 8), boxMatrix(s * 5.6, 6.05, z, 1, 1.2, 1));
  set.add(mesh(lg.build(), lampMat, 0, 0, 0, { cast: false })); set.userData.streetLamp = lampMat;
  // bus (red double-decker, generic), cab, cars
  const bus = new Merger(); bus.add(BOX, boxMatrix(0, 1.35, 0, 2.5, 2.1, 8.4), '#b8231c'); bus.add(BOX, boxMatrix(0, 3.4, 0, 2.5, 1.9, 8.4), '#b8231c'); bus.add(BOX, boxMatrix(0, 1.75, 0, 2.54, 0.7, 7.8), '#28303a'); bus.add(BOX, boxMatrix(0, 3.55, 0, 2.54, 0.75, 7.8), '#28303a');
  bus.add(BOX, boxMatrix(0, 2.45, 0, 2.54, 0.12, 8.4), '#e6dcc4'); for (const [x, z] of [[1.0, 2.8], [-1.0, 2.8], [1.0, -2.6], [-1.0, -2.6]]) bus.add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), boxMatrix(x, 0.5, z, 1, 1, 1, 0, 0, Math.PI / 2), '#151515');
  const busM = mesh(bus.build(), VC(), 3.0, 0, 16); set.add(busM); set.userData.bus = busM;
  // red telephone kiosk on the corner by the lights
  { const pb = new THREE.Group(); pb.position.set(-8.4, 0.15, 2.6); pb.rotation.y = Math.PI / 2; set.add(pb); const red = mat('#c41e1a', { roughness: 0.45 }), m = new Merger();
    m.add(BOX, boxMatrix(0, 0.08, 0, 1.0, 0.16, 1.0)); for (const [x, z] of [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]]) m.add(BOX, boxMatrix(x, 1.25, z, 0.12, 2.3, 0.12));
    for (const s of [-1, 1]) { m.add(BOX, boxMatrix(0, 2.25, s * 0.45, 0.9, 0.3, 0.06)); m.add(BOX, boxMatrix(s * 0.45, 2.25, 0, 0.06, 0.3, 0.9)); for (let i = 0; i < 6; i++) { m.add(BOX, boxMatrix(0, 0.55 + i * 0.27, s * 0.44, 0.84, 0.03, 0.03)); m.add(BOX, boxMatrix(s * 0.44, 0.55 + i * 0.27, 0, 0.03, 0.03, 0.84)); } for (const x of [-0.14, 0.14]) { m.add(BOX, boxMatrix(x, 1.25, s * 0.44, 0.03, 1.5, 0.03)); m.add(BOX, boxMatrix(s * 0.44, 1.25, x, 0.03, 1.5, 0.03)); } }
    m.add(BOX, boxMatrix(0, 2.45, 0, 1.0, 0.1, 1.0)); const dome = new THREE.CylinderGeometry(0.5, 0.5, 1.0, 16, 1, false, 0, Math.PI); dome.rotateZ(Math.PI / 2); m.add(dome, boxMatrix(0, 2.5, 0, 1, 0.35, 1));
    pb.add(mesh(m.build(), red)); const glass = mesh(new THREE.BoxGeometry(0.84, 1.55, 0.84), new THREE.MeshStandardMaterial({ color: '#cfe0e6', transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 1.25, 0, { cast: false }); pb.add(glass);
    for (const s of [-1, 1]) { const t = textPlane(0.8, 0.2, (g, w, h) => { g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1d1d'; g.font = '900 44px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TELEPHONE', w / 2, h / 2 + 2); }, { pw: 320, ph: 80 }); t.position.set(0, 2.25, s * 0.485); if (s < 0) t.rotation.y = Math.PI; pb.add(t); } }
  // pillar box
  { const m = new Merger(); m.add(new THREE.CylinderGeometry(0.28, 0.3, 1.45, 18), boxMatrix(0, 0.73, 0, 1, 1, 1)); m.add(new THREE.CylinderGeometry(0.34, 0.3, 0.12, 18), boxMatrix(0, 1.5, 0, 1, 1, 1)); m.add(new THREE.SphereGeometry(0.3, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), boxMatrix(0, 1.55, 0, 1, 0.5, 1));
    set.add(mesh(m.build(), mat('#c41e1a', { roughness: 0.4 }), -8.9, 0.15, 6.4)); }
  // street name plate on the corner building + shop awnings
  { const sn = textPlane(2.6, 0.5, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d1d1d'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#1d1d1d'; g.font = '900 64px Manrope'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('KENSINGTON HIGH ST.', 30, h / 2 + 2); g.fillStyle = '#c41e1a'; g.textAlign = 'right'; g.fillText('W8', w - 28, h / 2 + 2); }, { pw: 1040, ph: 200 });
    sn.position.set(-10.15, 3.6, 6.0); sn.rotation.y = Math.PI / 2; set.add(sn);
    const aw = new Merger(); for (const s of [-1, 1]) for (let z = 160; z > -240; z -= 8.6) { if (z < -2 && z > -16) continue; aw.add(BOX, boxMatrix(s * 9.4, 3.0, z - 3, 1.6, 0.08, 6.5, 0, 0, s * 0.35)); }
    set.add(mesh(aw.build(), mat('#2f5d4a', { roughness: 0.8 }))); }
  set.add(mesh(carGeo('#1a1a1c', '#1a1a1c'), VC(), 3.0, 0, -12).rotateY(Math.PI));
  for (let i = 0; i < 6; i++) set.add(mesh(carGeo(['#3a4f7a', '#7a2e2a', '#c9b48a', '#2f4f3f', '#d8d2c4', '#5b84b1'][i], '#e9e4d8'), VC(), (i % 2 ? 5.2 : -5.2), 0, -50 - i * 26).rotateY(i % 2 ? Math.PI : 0));
  // Aston's car (small 1960s saloon, generic) — stopped at the line, driver at left-hand... British cars: driver on the right
  const car = new THREE.Group(); car.position.set(-3.0, 0, 3.6); set.add(car); set.userData.car = car;
  // open two-seater (roof down) so the driver's head reads above the windscreen
  const cg = new Merger(); cg.add(BOX, boxMatrix(0, 0.55, 0, 1.55, 0.5, 3.6), '#2f5d4a'); cg.add(BOX, boxMatrix(0, 0.84, -0.95, 1.5, 0.12, 1.5), '#2f5d4a'); cg.add(BOX, boxMatrix(0, 0.84, 1.3, 1.5, 0.12, 1.0), '#2f5d4a');
  for (const x of [-0.73, 0.73]) cg.add(BOX, boxMatrix(x, 0.86, 0.3, 0.08, 0.16, 1.2), '#2f5d4a');
  cg.add(BOX, boxMatrix(0, 0.72, 0.42, 1.36, 0.12, 0.9), '#5a3a2a'); cg.add(BOX, boxMatrix(0.36, 0.95, 0.72, 0.5, 0.5, 0.1), '#5a3a2a'); cg.add(BOX, boxMatrix(-0.36, 0.95, 0.72, 0.5, 0.5, 0.1), '#5a3a2a');
  cg.add(BOX, boxMatrix(0, 1.12, -0.26, 1.42, 0.42, 0.04, 0, 0.35), '#9fb0b8'); cg.add(BOX, boxMatrix(0, 1.32, -0.18, 1.46, 0.05, 0.06), '#d0d3d6');
  cg.add(BOX, boxMatrix(0, 0.52, -1.82, 1.4, 0.18, 0.08), '#d0d3d6'); cg.add(BOX, boxMatrix(0, 0.52, 1.82, 1.4, 0.18, 0.08), '#d0d3d6');
  for (const [x, z] of [[0.72, 1.15], [-0.72, 1.15], [0.72, -1.15], [-0.72, -1.15]]) cg.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), boxMatrix(x, 0.3, z, 1, 1, 1, 0, 0, Math.PI / 2), '#151515');
  for (const x of [-0.5, 0.5]) cg.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), boxMatrix(x, 0.6, -1.84, 1, 1, 1, Math.PI / 2, Math.PI / 2), '#f3eed8');
  car.add(mesh(cg.build(), VC())); const wheel = mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 24), mat('#151515'), 0.36, 1.02, 0.05); wheel.rotation.x = -1.1; car.add(wheel); set.userData.wheel = wheel;
  // rain puddle reflections are a light-layer effect; drizzle later
  sun(set, [-60, 30, 50], 60, { i: 0.5, color: '#ffc8a0', far: 300 });
  set.userData.look = { sky: true, skyCols: [[0.95, 0.58, 0.42], [0.2, 0.24, 0.42]], clouds: 0.7, fog: ['#6f6270', 30, 420], hemi: ['#a9a7c8', '#3a3030', 0.5], sat: 1.05, gain: '#fff0e6', bloom: 0.6, expo: 1.05, ink: 2.4, inkFar: 80, ao: 0.45 };
  set.update = (st) => { if (st.car !== undefined) set.userData.car.position.z = st.car; set.userData.bus.position.z = st.busZ ?? 16; const L = st.light || 'green'; for (const k in set.userData.lamps) set.userData.lamps[k].material.emissiveIntensity = k === L ? 3.2 : 0.0; set.userData.tlLight.color.set(L === 'red' ? '#ff3a2a' : L === 'amber' ? '#ffb020' : '#3aff8a'); set.userData.tlLight.intensity = st.tlGlow ?? 1.5; };
  return set;
}

// ================= boxing ring flashback =================
export function ring() {
  const set = new THREE.Group(); set.name = 'ring';
  const floor = mesh(new THREE.PlaneGeometry(60, 60), mat('#2a2420'), 0, 0, 0, { cast: false }); floor.rotation.x = -Math.PI / 2; set.add(floor);
  const S = 6.2, Y = 1.0;
  set.add(mesh(new THREE.BoxGeometry(S + 0.8, Y, S + 0.8), mat('#3a3230'), 0, Y / 2, 0));
  const canvasM = mat('#e6dcc6', { roughness: 0.95 }); const top = mesh(new THREE.PlaneGeometry(S + 0.6, S + 0.6), canvasM, 0, Y + 0.01, 0, { cast: false }); top.rotation.x = -Math.PI / 2; set.add(top);
  const pm = new Merger(), rp = new Merger(); for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) pm.add(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 10), boxMatrix(x * S / 2, Y + 0.75, z * S / 2));
  for (const h of [0.45, 0.85, 1.25]) for (let k = 0; k < 4; k++) { const a = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k], b = [[1, 1], [-1, 1], [-1, -1], [1, -1]][(k + 1) % 4]; rp.add(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), beamMatrix(V(a[0] * S / 2, Y + h, a[1] * S / 2), V(b[0] * S / 2, Y + h, b[1] * S / 2), 0.06)); }
  set.add(mesh(pm.build(), mat('#c8c2b6', { metalness: 0.5, roughness: 0.3 }))); set.add(mesh(rp.build(), mat('#b8302a'), 0, 0, 0));
  // ringside chairs + a few spectators' silhouettes are characters (shots)
  const ch = new Merger(); for (let i = -4; i <= 4; i++) { ch.add(BOX, boxMatrix(i * 0.9, 0.4, -S / 2 - 1.9, 0.45, 0.05, 0.45)); ch.add(BOX, boxMatrix(i * 0.9, 0.7, -S / 2 - 2.1, 0.45, 0.6, 0.05)); ch.add(BOX, boxMatrix(S / 2 + 1.9, 0.4, i * 0.9, 0.45, 0.05, 0.45)); ch.add(BOX, boxMatrix(S / 2 + 2.1, 0.7, i * 0.9, 0.05, 0.6, 0.45)); }
  set.add(mesh(ch.build(), mat('#5a4636')));
  const spot = new THREE.SpotLight('#fff0d0', 160, 30, 0.5, 0.6, 1.4); spot.position.set(0, 12, 2); spot.target.position.set(0, Y, 0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); set.add(spot, spot.target);
  const fill = new THREE.SpotLight('#ffd9b0', 70, 30, 0.6, 0.8, 1.4); fill.position.set(-2.6, 4.6, 7.8); fill.target.position.set(0.3, Y + 0.9, 0.3); set.add(fill, fill.target);   // front fill from the crowd side so the boxer reads
  sun(set, [3, 14, 6], 8, { i: 0.0, far: 60 });
  set.userData.groundY = Y;
  set.userData.look = { sky: false, fog: ['#1a1410', 12, 45], hemi: ['#a08a70', '#2a2018', 0.6], sat: 0.35, gain: '#ffe2b8', bloom: 0.5, expo: 1.2, ink: 2.4, inkFar: 40, ao: 0.5, env: false };
  set.update = () => {};
  return set;
}

// ================= plain studio for model sheets (light grey, ground line, height grid) =================
export function studio() {
  const set = new THREE.Group(); set.name = 'studio';
  const floor = mesh(new THREE.PlaneGeometry(80, 40), mat('#d6d6d8', { roughness: 1 }), 0, 0, -6, { cast: false }); floor.rotation.x = -Math.PI / 2; set.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(80, 30), mat('#dcdcde', { roughness: 1 }), 0, 15, -3, { cast: false }); set.add(wall);
  const m = new Merger(); for (let i = 0; i <= 10; i++) m.add(BOX, boxMatrix(0, i * 0.2, -2.98, 60, 0.012, 0.01)); set.add(mesh(m.build(), mat('#b9b9bc'), 0, 0, 0, { cast: false }));
  set.add(mesh(new THREE.BoxGeometry(60, 0.02, 0.02), mat('#4a4a4c'), 0, 0.01, 0.25, { cast: false }));
  sun(set, [-3, 9, 10], 8, { i: 1.4, far: 60, map: 2048 });
  set.userData.look = { sky: false, fog: ['#dcdcde', 200, 400], hemi: ['#ffffff', '#c9c9cc', 1.15], sat: 1.0, gain: '#ffffff', bloom: 0.0, expo: 1.0, ink: 2.4, inkFar: 60, ao: 0.25, env: true, envCols: [[0.95, 0.95, 0.95], [0.85, 0.85, 0.87]], tone: 0 };
  set.update = () => {};
  return set;
}
