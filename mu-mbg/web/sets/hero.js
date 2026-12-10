// Hero props for the reconstructed MU-MBG (praproduksi v1): the boss's phone with the stadium on screen and his hands around it,
// the kerupuk jar. Added to the dapur set by shots_hero.js (augment); every prop is placed relative to the camera or the world by its update.
import * as THREE from '../lib/three.module.js';
import { mat, mesh, textPlane, canvasTex, rng, redraw } from './util.js';
import { trays, sppgBuilding } from './dapur.js';
import { loadAset, put, inst, pbrA } from './aset.js';

const INK = '#1c1517', SKIN = '#fbf7f0', SUIT = '#e9dcc0';
const ld = (src) => new Promise((ok) => new THREE.TextureLoader().load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));

// an inked cartoon hand seen from the back, gripping a phone edge (drawn like the rig: cream cuff, gold watch on the left)
function handDraw(side) { return (g, w, h) => {
  g.lineJoin = 'round'; g.lineCap = 'round'; const s = side === 'L' ? 1 : -1; g.save(); if (s < 0) { g.translate(w, 0); g.scale(-1, 1); }
  const ink = (fill, lw, path) => { path(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  ink(SUIT, 14, () => { g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.25, h * 0.5, w * 0.42, h * 0.55); g.lineTo(w * 0.42, h * 0.95); g.quadraticCurveTo(w * 0.2, h * 1.02, 0, h * 0.98); g.closePath(); });
  ink('#ffffff', 10, () => { g.beginPath(); g.roundRect(w * 0.38, h * 0.52, w * 0.1, h * 0.44, 10); });
  if (side === 'L') ink('#e8b830', 9, () => { g.beginPath(); g.roundRect(w * 0.47, h * 0.55, w * 0.07, h * 0.38, 8); });
  // palm (back of the hand) and the four fingers wrapping over the phone's edge, the thumb on the screen side
  ink(SKIN, 12, () => { g.beginPath(); g.ellipse(w * 0.68, h * 0.62, w * 0.2, h * 0.27, -0.2, 0, 7); });
  for (let i = 0; i < 4; i++) ink(SKIN, 11, () => { g.beginPath(); g.roundRect(w * (0.8 + i * 0.012), h * (0.32 + i * 0.13), w * 0.19, h * 0.11, h * 0.055); });
  g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(w * 0.66, h * 0.7, w * 0.12, h * 0.14, -0.2, 0, 7); g.fill(); g.restore(); }; }

export async function heroDapur(S) {
  const P = S.userData.props;
  // ---- the phone (landscape, held up to watch the match): rounded body, glossy screen with the stadium, two hands ----
  { const G = new THREE.Group(); S.add(G); const PW = 0.165, PH = 0.078;
    const sh = new THREE.Shape(); sh.moveTo(-PW / 2 + 0.01, -PH / 2); sh.lineTo(PW / 2 - 0.01, -PH / 2); sh.quadraticCurveTo(PW / 2, -PH / 2, PW / 2, -PH / 2 + 0.01); sh.lineTo(PW / 2, PH / 2 - 0.01);
    sh.quadraticCurveTo(PW / 2, PH / 2, PW / 2 - 0.01, PH / 2); sh.lineTo(-PW / 2 + 0.01, PH / 2); sh.quadraticCurveTo(-PW / 2, PH / 2, -PW / 2, PH / 2 - 0.01); sh.lineTo(-PW / 2, -PH / 2 + 0.01); sh.quadraticCurveTo(-PW / 2, -PH / 2, -PW / 2 + 0.01, -PH / 2);
    const body = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 3, curveSegments: 6 }), new THREE.MeshStandardMaterial({ color: '#1a1b1f', metalness: 0.6, roughness: 0.3 }), 0, 0, -0.006);
    G.add(body);
    const scrT = await ld('tex/hp_stadion.jpg');
    const scr = mesh(new THREE.PlaneGeometry(PW - 0.008, PH - 0.008), new THREE.MeshStandardMaterial({ map: scrT, emissive: '#ffffff', emissiveMap: scrT, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0 }), 0, 0, 0.0016);
    scr.castShadow = false; G.add(scr);
    // live-match bits on the screen: a red LIVE pill and the score bug (plain shapes, no club marks)
    const bug = textPlane(PW - 0.01, PH - 0.01, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e02424'; g.beginPath(); g.roundRect(w * 0.03, h * 0.05, w * 0.12, h * 0.13, h * 0.06); g.fill();
      g.fillStyle = '#fff'; g.font = `900 ${h * 0.09}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIVE', w * 0.09, h * 0.118);
      g.fillStyle = 'rgba(10,10,14,.75)'; g.beginPath(); g.roundRect(w * 0.6, h * 0.05, w * 0.37, h * 0.13, h * 0.05); g.fill(); g.fillStyle = '#fff'; g.fillText('MUN 2 - 1  78\'', w * 0.785, h * 0.118);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(w * 0.05, h * 0.9, w * 0.9, h * 0.02); g.fillStyle = '#e02424'; g.fillRect(w * 0.05, h * 0.9, w * 0.62, h * 0.02); }, { pw: 960, emissive: '#ffffff', ei: 0.9 });
    bug.position.z = 0.0022; bug.castShadow = false; G.add(bug);
    for (const sd of ['L', 'R']) { const hd = textPlane(0.11, 0.12, handDraw(sd), { pw: 512 }); hd.position.set((sd === 'L' ? -1 : 1) * (PW / 2 + 0.01), -0.022, 0.004); G.add(hd); }
    // update: cp = [right, up, distance] in front of the camera; tilt / roll in degrees
    G.userData.update = (p, cam) => { const q = cam.quaternion, pos = cam.position.clone(), [r, u, d] = p.cp || [0, -0.05, 0.4];
      pos.addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(q), d).addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(q), r).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(q), u);
      G.position.copy(pos); G.quaternion.copy(q); G.rotateX((p.tilt || 0) * Math.PI / 180); G.rotateZ((p.roll || 0) * Math.PI / 180); G.rotateY((p.yaw || 0) * Math.PI / 180); G.scale.setScalar(p.s || 1); };
    P.hp = G; }
  // ---- the kerupuk jar (the boss's snack): a clear plastic jar with a red lid, pale crackers inside ----
  { const G = new THREE.Group(); S.add(G);
    G.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0.0, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide }), 0, 0.15, 0));
    G.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 28), mat('#c4101c', { roughness: 0.35 }), 0, 0.32, 0));
    const kr = mat('#f4e6c0', { roughness: 0.7 }); for (let i = 0; i < 14; i++) { const k = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14), kr, Math.sin(i * 2.4) * 0.05, 0.03 + i * 0.018, Math.cos(i * 2.4) * 0.05); k.rotation.set(Math.sin(i) * 0.9, 0, Math.cos(i * 1.3) * 0.9); G.add(k); }
    G.userData.update = (p) => { G.position.set(...(p.p || [0, 0.92, 0])); };
    P.toples = G; }
}

// ---- the receipt (thermal paper, 57 mm) from the desk calculator, snaking over the table edge, across the floor and out of the door ----
export const STRUK_PATH = [[0.85, 0.96, -1.1], [0.95, 0.96, -0.95], [1.05, 0.9, -0.95], [1.1, 0.45, -0.88], [1.2, 0.003, -0.7], [1.45, 0.003, -0.35],
  [1.9, 0.003, -0.05], [2.25, 0.003, 0.35], [2.7, 0.003, 0.55], [3.2, 0.003, 0.75], [3.6, 0.003, 1.1], [4.1, 0.003, 1.25], [4.6, 0.003, 1.42], [5.4, 0.003, 1.45]];
function struk(path, o = {}) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.4), N = Math.max(40, Math.round(curve.getLength() * 40)), W = o.w || 0.057;
  const pos = [], uv = [], idx = [], L = curve.getLength(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), side = new THREE.Vector3().crossVectors(t, up); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
    const curl = Math.sin(u * 37) * 0.25 * (p.y < 0.05 ? 1 : 0);   // the paper curls a little where it lies on the floor
    const a = p.clone().addScaledVector(side, -W / 2), b = p.clone().addScaledVector(side, W / 2); a.y += Math.max(0, curl) * 0.01; b.y += Math.max(0, -curl) * 0.01;
    pos.push(a.x, a.y + 0.002, a.z, b.x, b.y + 0.002, b.z); uv.push(0, u * L / W, 1, u * L / W); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const lines = o.lines || ['7.200.000.000', 'x 18.417', '=', '132.602.400.000.000'];
  const t = canvasTex(256, 1024, (c, w, h) => { c.fillStyle = '#fbf6e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a2a'; c.font = `700 ${w * 0.11}px monospace`; c.textAlign = 'center';
    for (let i = 0; i < 16; i++) { c.save(); c.translate(w / 2, h * (i + 0.6) / 16); c.fillText(lines[i % lines.length], 0, 0); c.restore(); } c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(0, 0, w * 0.04, h); c.fillRect(w * 0.96, 0, w * 0.04, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1 / 16);
  const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); me.castShadow = true; me.receiveShadow = true; return me;
}

// the kitchen's side door (right wall, front): an opening with a steel frame and bright daylight beyond
function door(S) { const G = new THREE.Group(); G.position.set(4.985, 0, 1.4); G.rotation.y = -Math.PI / 2; S.add(G);
  const day = textPlane(1.1, 2.15, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dff0ff'); gr.addColorStop(0.55, '#f6fbff'); gr.addColorStop(0.56, '#c9c6bd'); gr.addColorStop(1, '#a9a59a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,150,90,.55)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (i / 8), h * 0.53, w * 0.12, 0, 7); g.fill(); } }, { pw: 512, emissive: '#ffffff', ei: 1.4 });
  day.position.set(0, 1.075, 0.005); G.add(day); const fm = mat('#b8bec4', { metalness: 0.6, roughness: 0.35 });
  for (const x of [-0.6, 0.6]) G.add(mesh(new THREE.BoxGeometry(0.08, 2.25, 0.12), fm, x, 1.125, 0.03)); G.add(mesh(new THREE.BoxGeometry(1.28, 0.08, 0.12), fm, 0, 2.21, 0.03));
  const leaf = mesh(new THREE.BoxGeometry(1.1, 2.1, 0.04), mat('#d7dbdf', { metalness: 0.4, roughness: 0.4 }), 0.55, 1.06, 0.55); leaf.rotation.y = -1.25; leaf.position.set(-0.55 + 0.55 * Math.cos(1.25), 1.06, 0.55 * Math.sin(1.25)); G.add(leaf);
  return G; }

export async function heroDapur2(S) {
  const P = S.userData.props; door(S);
  // move the wet-floor sign off the receipt's path (it stood at 2.3, 1.6 and blocked the low H2 view)
  S.traverse((o) => { if (o !== S && Math.abs(o.position.x - 2.3) < 0.01 && Math.abs(o.position.z - 1.6) < 0.01) o.position.set(-3.6, o.position.y, 2.1); });
  // H2: the receipt from the calculator on table 1 to the door
  { const G = new THREE.Group(); S.add(G); G.add(struk(STRUK_PATH));
    // k 0..1: how much of the paper has run out of the calculator (default: all of it)
    const me = G.children[0], nI = me.geometry.index.count; G.userData.update = (p) => { const k = p.k ?? 1; me.geometry.setDrawRange(0, Math.max(0, Math.floor(nI * k / 6) * 6)); }; P.struk = G; }
  // H2 v2: the absurd receipt: out of the calculator, coiling on the floor, up through the boss's hands (he reads it), down again and out of the door
  { const G = new THREE.Group(); S.add(G); G.add(struk([[0.85, 0.96, -1.1], [1.0, 0.95, -0.95], [1.1, 0.55, -0.85], [1.25, 0.003, -0.6], [1.9, 0.003, -0.75], [2.2, 0.003, -0.3], [1.6, 0.003, -0.1],
      [1.75, 0.003, 0.4], [2.2, 0.003, 0.55], [2.45, 0.4, 1.1], [2.59, 1.04, 1.06], [2.82, 1.08, 0.87], [3.05, 1.02, 0.68], [3.2, 0.45, 0.75], [3.35, 0.003, 1.0],
      [3.0, 0.003, 1.45], [3.45, 0.003, 1.75], [3.8, 0.003, 1.4], [3.55, 0.003, 1.1], [3.2, 0.003, 1.75], [3.6, 0.003, 2.4], [4.4, 0.003, 3.2]], { w: 0.08 }));
    // the heap in front of the lens: loose loops of paper piled on the floor
    { const pts = []; for (let i = 0; i <= 64; i++) { const a = i * 0.42, r = 0.22 + 0.12 * Math.sin(i * 0.9); pts.push([2.95 + r * Math.cos(a) + i * 0.004, 0.004 + 0.07 * Math.abs(Math.sin(i * 0.37)), 2.05 + r * 0.8 * Math.sin(a)]); }
      const h = struk(pts, { w: 0.08 }); h.name = 'tumpuk'; G.add(h); }
    const me = G.children[0], nI = me.geometry.index.count; G.userData.update = (p) => { const k = p.only ? 0 : p.k ?? 1; me.geometry.setDrawRange(0, Math.max(0, Math.floor(nI * k / 6) * 6)); G.children[1].visible = p.only === 'tumpuk' || k > 0.85; }; P.struk2 = G; }
  // ---- H2 (G5): the receipt as a live path through the boss's fist (p.a: from the calculator to the hand, p.b: from the hand on; the grip point
  // comes from the rig's contact mark: on 'bosR', at 'handL'), the boss's chair tipping back, his coffee cup, and the spit-take
  { const G = new THREE.Group(); S.add(G); let key = '', me = null;
    G.userData.update = (p) => { const via = p.p ? [p.p] : (p.grip ? [p.grip] : []), k = JSON.stringify([p.a, via, p.b, p.w]); if (k !== key) { key = k;
        if (me) { G.remove(me); me.geometry.dispose(); } me = struk([...(p.a || []), ...via, ...(p.b || [])], { w: p.w || 0.08 }); G.add(me); } };
    P.struk3 = G; }
  { const G = new THREE.Group(); S.add(G); await loadAset(['plastic_monobloc_chair_01']); const tip = new THREE.Group(); G.add(tip);
    put(tip, 'plastic_monobloc_chair_01', { h: 0.82, x: 0, y: 0, z: 0, ry: 0 });
    // p.p = [x, z] under the seat, p.ry = which way the seat faces (rad), p.tip = backward tilt (rad), pivoting on the back legs
    G.userData.update = (p) => { G.position.set(p.p[0], 0, p.p[1]); G.rotation.y = p.ry || 0; tip.position.set(0, 0, -0.22); tip.children.forEach((c) => (c.position.z = 0.22)); tip.rotation.x = -(p.tip || 0); }; P.kursiBos = G; }
  { const G = new THREE.Group(); S.add(G); const cup = mat('#f2f0ea', { roughness: 0.35 });
    G.add(mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.095, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0));
    G.add(mesh(new THREE.CircleGeometry(0.036, 24), cup, 0, -0.047, 0)).rotation.x = Math.PI / 2;
    const cof = mesh(new THREE.CircleGeometry(0.039, 24), mat('#3b2212', { roughness: 0.15 }), 0, 0.03, 0); cof.rotation.x = -Math.PI / 2; G.add(cof);
    const hd = mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), cup, 0.05, 0.005, 0); G.add(hd); G.children.forEach((c) => (c.castShadow = true));
    G.userData.update = (p) => { G.position.set(...(p.p || [0, 1, 0])); G.rotation.set(...(p.r || [0, 0, 0])); }; P.cangkir = G; }
  { const G = new THREE.Group(); S.add(G); const N = 420, I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#4a2a12', roughness: 0.12, metalness: 0.0 }), N);
    I.castShadow = false; I.frustumCulled = false; G.add(I); const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0);
    // the spit-take: p.p = the mouth (contact mark), p.dir = [x, y, z] where it sprays, p.k = 0..1 how far the spray has flown
    G.userData.update = (p) => { if (!p.p) { I.count = 0; return; } const r = rng(77), k = p.k ?? 0.6; D.set(...(p.dir || [0, 0.2, 1])).normalize(); const side = new THREE.Vector3().crossVectors(D, U).normalize(), up = new THREE.Vector3().crossVectors(side, D);
      for (let i = 0; i < N; i++) { const u = Math.pow(r(), 0.7) * k, sp = 0.06 + u * 0.45, a = r() * 6.28, rad = Math.sqrt(r()) * sp * 0.5, big = i < 30;
        V.set(...p.p).addScaledVector(D, u * 1.5).addScaledVector(side, Math.cos(a) * rad).addScaledVector(up, Math.sin(a) * rad - 0.9 * u * u);
        const sz = (big ? 0.01 + r() * 0.008 : 0.004 + r() * 0.006) * (1 - 0.4 * u); I.setMatrixAt(i, M.compose(V, Q, Sc.set(sz * (1 + 1.5 * u), sz, sz))); } I.count = N; I.instanceMatrix.needsUpdate = true; };
    P.semburan = G; }
  // H6: the kitchen in chaos (C: "MU-nya disuruh masak"): burnt rice in the woks, trays and chicken on the floor, a red alarm light
  { const G = new THREE.Group(); S.add(G); const burnt = mat('#1b1512', { roughness: 0.9 });
    for (const x of [1.55, 2.6, 3.65]) { const d = mesh(new THREE.CircleGeometry(0.34, 24), burnt, x, 1.0, -5.9); d.rotation.x = -Math.PI / 2; G.add(d); }
    const r = rng(77), m = []; for (let i = 0; i < 14; i++) m.push(new THREE.Matrix4().compose(new THREE.Vector3(-1.5 + r() * 4, 0.01 + (i % 3) * 0.035, -0.8 + r() * 2.2), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * 6, i % 4 === 0 ? 2.9 : (r() - 0.5) * 0.3)), new THREE.Vector3(1, 1, 1)));
    G.add(trays(m, { seed: 5, lod: 'mid' }));
    const al = mesh(new THREE.SphereGeometry(0.07, 16, 10), new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 1.2 }), 0.5, 3.55, -2.5); al.castShadow = false; G.add(al);
    const pl = new THREE.PointLight('#ff3a20', 1.5, 5, 1.8); pl.position.set(0.5, 3.3, -2.5); G.add(pl);
    G.userData.update = (p) => { const on = p.t == null || Math.sin(p.t * 2 * Math.PI * 2.2) > -0.2; al.material.emissiveIntensity = on ? 1.2 : 0.05; pl.intensity = on ? 1.5 : 0; }; P.kacau = G; }
}

// ---- H3: the field of kitchens: rice terraces and hills toward the horizon (the procedural field stays underneath) ----
export async function heroKota(S) { const P = S.userData.props;
  const hills = new THREE.Group(); S.add(hills); const hm = new THREE.MeshStandardMaterial({ color: '#4f7a3a', roughness: 1 }), fm = new THREE.MeshStandardMaterial({ color: '#6f8fa8', roughness: 1 });
  const r = rng(12); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 2600 + r() * 900, h = 220 + r() * 520, w = 700 + r() * 900;
    const c = mesh(new THREE.ConeGeometry(w, h, 24, 1), d > 3000 ? fm : hm, Math.sin(a) * d, h / 2 - 5, Math.cos(a) * d, { cast: false }); c.scale.z = 0.6 + r() * 0.5; hills.add(c); }
  hills.userData.update = () => {}; P.hills = hills;
  // the hero frames never use the counter billboard: hide its pylon and backing board too (they stay visible when 'count' is off)
  S.traverse((o) => { if (o.isMesh && Math.abs(o.position.x) < 0.1 && o.position.z < -30.3 && o.position.z > -30.7) o.visible = false; });
  S.userData.look.fog = ['#dfe4e8', 500, 4600];
  // the field's instance count grows during a shot: its bounding sphere (taken at count 1) would cull the whole field
  S.traverse((o) => { if (o.isInstancedMesh) o.frustumCulled = false; });
  // ---- H3 v2 (monumental): kampung-like clusters instead of a grid, no road grid, soft paddies, a smooth volcanic ridge, trees, door lamps
  const fieldI = []; S.traverse((o) => { if (o.isInstancedMesh && o.parent === S) fieldI.push(o); });
  const roads = []; S.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.parameters && o.geometry.parameters.width === 8 && Math.abs(o.position.y - 0.05) < 0.001) roads.push(o); });
  const ground = S.children.find((o) => o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 9000);
  const R7 = rng(77), hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; };
  const dens = (x, z) => 0.65 * vn(x / 420, z / 420) + 0.35 * vn(x / 130 + 9, z / 130 + 4);
  // H3 (G5): rolling ground beyond the first kilometre (flat around the tower so the near kitchens sit right)
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const Hh = (x, z) => ss(450, 1800, Math.hypot(x, z)) * (70 * (vn(x / 1300 + 2, z / 1300) - 0.5) + 22 * (vn(x / 340, z / 340 + 7) - 0.5));
  // roads: meandering lanes fanning out from the first kitchen, a few crossing them; kitchens in rows along both sides (facing the road)
  const lanes = []; { const L0 = (x, z, a, len, wig) => { const pts = []; let px = x, pz = z; for (let d = 0; d <= len; d += 30) { const aa = a + wig * Math.sin(d / 420 + lanes.length * 1.7) + 0.5 * wig * Math.sin(d / 130 + lanes.length); pts.push([px, pz]); px += Math.sin(aa) * 30; pz += Math.cos(aa) * 30; } lanes.push(pts); };
    for (let i = 0; i < 20; i++) { const a = Math.PI + (i / 20 - 0.5) * 2.6 + (R7() - 0.5) * 0.1; L0((R7() - 0.5) * 60, (R7() - 0.5) * 60, a, 2600 + R7() * 3200, 0.35); }
    for (let i = 0; i < 16; i++) { const z = -200 - i * 260 - R7() * 120, x0 = -3200 - R7() * 400; L0(x0, z, Math.PI / 2 + (R7() - 0.5) * 0.3, 6400, 0.22); } }
  const pts2 = [[0, 0, 0, 0, 1]], occ = new Set(), cell = (x, z) => Math.round(x / 34) + ',' + Math.round(z / 34);
  const free = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (occ.has((Math.round(x / 34) + a) + ',' + (Math.round(z / 34) + b)) && (a === 0 && b === 0)) return false; return !occ.has(cell(x, z)); };
  for (const pts of lanes) for (let i = 1; i < pts.length - 1; i++) { const [x, z] = pts[i], dx = pts[i + 1][0] - pts[i - 1][0], dz = pts[i + 1][1] - pts[i - 1][1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L;
    if (Math.hypot(x, z) < 70 || i % 3 === 1) continue; const rows = dens(x, z) > 0.66 ? 2 : 1;
    for (const sd of [-1, 1]) for (let r = 0; r < rows; r++) { if (R7() < 0.18) continue; const off = 17 + r * 32 + R7() * 5, X = x + sd * nx * off + (R7() - 0.5) * 6, Z = z + sd * nz * off + (R7() - 0.5) * 6; if (!free(X, Z)) continue; occ.add(cell(X, Z));
      pts2.push([X, Z, Math.hypot(X, Z) + R7() * 25, Math.atan2(-sd * nx, -sd * nz) + (R7() - 0.5) * 0.12, 0.8 + R7() * 0.45]); } }
  pts2.sort((a, b) => a[2] - b[2]); console.log('H3 kitchens', pts2.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const roofC = ['#ffffff', '#cfdced', '#efd9c6', '#b7bec6', '#d8e4d0'].map((c) => new THREE.Color(c));
  const layout = (which) => { const P0 = which ? pts2 : null; fieldI.forEach((I, ii) => { if (!I.userData.m0) I.userData.m0 = I.instanceMatrix.array.slice();
      if (!P0) { I.instanceMatrix.array.set(I.userData.m0); } else { for (let k = 0; k < I.instanceMatrix.count && k < P0.length; k++) { const [x, z, , ry, sc] = P0[k];
          I.setMatrixAt(k, k === 0 ? M.compose(V.set(0, -50, 0), Q, E1.clone().setScalar(0.001)) : M.compose(V.set(x, Hh(x, z), z), Q.setFromAxisAngle(Y, ry), E1.clone().set(sc, 0.9 + 0.2 * ((k * 7) % 5) / 4, 0.75 + sc * 0.3)));
          if (ii === 1) I.setColorAt(k, roofC[(k * 13) % roofC.length]); } for (let k = P0.length; k < I.instanceMatrix.count; k++) I.setMatrixAt(k, M.compose(V.set(0, -50, 0), Q.identity(), E1.clone().setScalar(0.001))); if (ii === 1 && I.instanceColor) I.instanceColor.needsUpdate = true; }
      I.instanceMatrix.needsUpdate = true; }); };
  // the paddies: irregular fields (bright young rice, golden ripe, flooded ones that catch the sky) split by thin dykes
  const padT = canvasTex(2048, 2048, (g, w, h) => { const q = rng(5); g.fillStyle = '#7d9440'; g.fillRect(0, 0, w, h);
    const cells = []; for (let i = 0; i < 260; i++) cells.push([q() * w, q() * h]);
    const cols = ['#86a53e', '#9db44a', '#6f9334', '#b9b257', '#c8b860', '#8fa9a6', '#7a9a3a', '#a6bf55'];
    const img = g.getImageData(0, 0, w, h), d = img.data, cc = cells.map((_, i) => { const c = new THREE.Color(cols[Math.floor(q() * cols.length)]); return [c.r * 255, c.g * 255, c.b * 255]; });
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { let b1 = 1e9, b2 = 1e9, bi = 0; for (let i = 0; i < cells.length; i++) { const dx = Math.min(Math.abs(cells[i][0] - x), w - Math.abs(cells[i][0] - x)), dy = Math.min(Math.abs(cells[i][1] - y), h - Math.abs(cells[i][1] - y)), dd = dx * dx * 1.6 + dy * dy; if (dd < b1) { b2 = b1; b1 = dd; bi = i; } else if (dd < b2) b2 = dd; }
      const edge = Math.sqrt(b2) - Math.sqrt(b1) < 3.5, c = cc[bi], n = 0.92 + 0.08 * ((x * 7 + y * 13) % 17) / 17;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y + oy) * w + x + ox) * 4; d[o] = edge ? 96 : c[0] * n; d[o + 1] = edge ? 104 : c[1] * n; d[o + 2] = edge ? 60 : c[2] * n; d[o + 3] = 255; } }
    g.putImageData(img, 0, 0); }, { repeat: [10, 10] });
  const groundMap0 = ground ? ground.material.map : null;
  // terrain mesh (replaces the flat plane while H3 v3 is on)
  const terr = new THREE.Group(); terr.visible = false; S.add(terr);
  { const g = new THREE.PlaneGeometry(10000, 10000, 260, 260); g.rotateX(-Math.PI / 2); const P_ = g.attributes.position; for (let i = 0; i < P_.count; i++) P_.setY(i, Hh(P_.getX(i), P_.getZ(i)) - 0.05); g.computeVertexNormals();
    const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: padT, roughness: 0.85, metalness: 0.0 })); me.receiveShadow = true; terr.add(me);
    // the lanes as asphalt ribbons on the ground
    const pos = [], idx = []; let base = 0; for (const pts of lanes) { for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L * 3.2, nz = -dx / L * 3.2, [x, z] = pts[i], y = Hh(x, z) + 0.12;
        pos.push(x - nx, y, z - nz, x + nx, y, z + nz); if (i < pts.length - 1) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } base += pts.length * 2; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, mat('#7a766e', { roughness: 0.92 })); rm.receiveShadow = true; terr.add(rm); }
  // a smooth volcanic ridge all round (sums of wide bumps, no facets), the volcano straight ahead, hazed into the sky
  const ridge = new THREE.Group(); ridge.visible = false; S.add(ridge);
  { const seg = 720, R0 = 5200, pos = [], idx = []; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      let hgt = 90 + 110 * vn(a * 3, 1) + 45 * vn(a * 11, 5) + 15 * vn(a * 40, 2); const dA = Math.atan2(Math.sin(a - Math.PI - 0.06), Math.cos(a - Math.PI - 0.06)); hgt += 430 * Math.exp(-(dA * dA) / 0.03) + 200 * Math.exp(-((dA - 0.3) ** 2) / 0.01);
      pos.push(x * R0, -20, z * R0, x * R0, hgt, z * R0); if (i < seg) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: '#b9abb0', side: THREE.DoubleSide, fog: false }); const me = new THREE.Mesh(g, m); me.userData.ndSkip = true; ridge.add(me); }
  // vegetation: coconut palms and broadleaf clumps (three blobs each, varied), bunched along the lanes and in groves; no lone balls on a grid
  const trees = new THREE.Group(); trees.visible = false; S.add(trees);
  { const crownG = (() => { const parts = [[0, 0, 0, 1], [0.7, -0.2, 0.3, 0.75], [-0.6, -0.1, -0.4, 0.8], [0.1, 0.45, -0.2, 0.6]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1); const P_ = g.attributes.position; for (let i = 0; i < P_.count; i++) { const k = 1 + 0.12 * Math.sin(P_.getX(i) * 9 + P_.getY(i) * 7); P_.setXYZ(i, P_.getX(i) * k + x, P_.getY(i) * k * 0.85 + y, P_.getZ(i) * k + z); } return g.toNonIndexed(); });
      const pos = []; parts.forEach((g) => pos.push(...g.attributes.position.array)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
    const palmG = (() => { const pos = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, c = Math.cos(a), s_ = Math.sin(a); const tip = [c * 2.4, -0.9, s_ * 2.4], mid = [c * 1.2, 0.25, s_ * 1.2], sd = [-s_ * 0.35, 0, c * 0.35];
        pos.push(0, 0, 0, mid[0] + sd[0], mid[1], mid[2] + sd[2], ...tip, 0, 0, 0, ...tip, mid[0] - sd[0], mid[1], mid[2] - sd[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
    const nB = 16000, nP = 7000, IB = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ roughness: 0.95 }), nB), IP = new THREE.InstancedMesh(palmG, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), nP);
    const IT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 1, 5), mat('#6b5a45', { roughness: 0.9 }), nP), C = new THREE.Color(); let kb = 0, kp = 0;
    const plant = (x, z, palm) => { const y = Hh(x, z); if (palm && kp < nP) { const h = 7 + R7() * 6, lean = (R7() - 0.5) * 0.25; IT.setMatrixAt(kp, M.compose(V.set(x, y + h / 2, z), Q.setFromEuler(new THREE.Euler(lean, 0, lean * 0.6)), E1.clone().set(1, h, 1)));
        IP.setMatrixAt(kp, M.compose(V.set(x + lean * h * 0.6, y + h, z - lean * h * 0.3), Q.setFromEuler(new THREE.Euler((R7() - 0.5) * 0.3, R7() * 6, (R7() - 0.5) * 0.3)), E1.clone().setScalar(0.9 + R7() * 0.4))); IP.setColorAt(kp, C.set(['#4f6b2a', '#5d7a30', '#46602a'][kp % 3])); kp++; }
      else if (!palm && kb < nB) { const s = 2.2 + R7() * 3.2; IB.setMatrixAt(kb, M.compose(V.set(x, y + s * 0.9, z), Q.setFromEuler(new THREE.Euler(0, R7() * 6, 0)), E1.clone().set(s * (0.9 + R7() * 0.3), s * (0.7 + R7() * 0.4), s * (0.9 + R7() * 0.3)))); IB.setColorAt(kb, C.set(['#2f4a22', '#3a5626', '#2a4520', '#44602a', '#55692e'][kb % 5])); kb++; } };
    for (const pts of lanes) for (let i = 2; i < pts.length - 1; i += 1) { if (R7() < 0.45) continue; const [x, z] = pts[i], sd = R7() < 0.5 ? -1 : 1, dx = pts[i + 1][0] - pts[i - 1][0], dz = pts[i + 1][1] - pts[i - 1][1], L = Math.hypot(dx, dz), o = 7 + R7() * 3;
      const X = x + sd * dz / L * o, Z = z - sd * dx / L * o; if (Math.hypot(X + 25, Z - 40) < 15) continue; plant(X, Z, R7() < 0.55); }
    for (let gr = 0; gr < 700; gr++) { const cx = (R7() - 0.5) * 9000, cz = 300 - R7() * 5400; if (Math.hypot(cx + 25, cz - 40) < 60) continue; const n = 6 + Math.floor(R7() * 24), palm = R7() < 0.4;
      for (let i = 0; i < n; i++) plant(cx + (R7() - 0.5) * 70, cz + (R7() - 0.5) * 70, palm ? R7() < 0.85 : R7() < 0.1); }
    for (const I of [IB, IP, IT]) { I.castShadow = true; I.receiveShadow = true; I.frustumCulled = false; trees.add(I); } IB.count = kb; IP.count = IT.count = kp; }
  // door lamps: a warm dot in front of every kitchen, so the field reads as a settlement at dusk
  const lamps = new THREE.Group(); lamps.visible = false; S.add(lamps);
  { const n = Math.min(29467, pts2.length), I = new THREE.InstancedMesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 2.0 }), n);
    for (let k = 1; k < n; k++) { const [x, z, , ry] = pts2[k]; V.set(0, 3.0, 12.6).applyAxisAngle(Y, ry); I.setMatrixAt(k, M.compose(V.add(new THREE.Vector3(x, Hh(x, z), z)), Q.identity(), E1.clone().setScalar(1))); }
    I.setMatrixAt(0, M.compose(V.set(0, -50, 0), Q, E1.clone().setScalar(0.001))); I.frustumCulled = false; I.castShadow = false; lamps.add(I); lamps.userData.I = I; }
  // a water tower beside the first kitchen: Ujang's lookout for the reveal (deck top at y = 33)
  const tower = new THREE.Group(); tower.visible = false; tower.position.set(-25, 0, 40); S.add(tower);
  { const st = mat('#8e949a', { metalness: 0.6, roughness: 0.45 }), tk = mat('#cfd3d7', { metalness: 0.5, roughness: 0.35 });
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = mesh(new THREE.CylinderGeometry(0.16, 0.2, 30, 8), st, x * 1.15, 15, z * 1.15); l.rotation.set(-z * 0.012, 0, x * 0.012); tower.add(l); }
    for (let y = 4; y < 30; y += 6.5) for (const [a, b, rot] of [[0, -2.3, 0], [0, 2.3, 0], [-2.3, 0, 1], [2.3, 0, 1]]) { const br = mesh(new THREE.BoxGeometry(4.6, 0.12, 0.12), st, a, y, b); br.rotation.y = rot * Math.PI / 2; tower.add(br);
      const x1 = mesh(new THREE.BoxGeometry(6.4, 0.08, 0.08), st, a, y + 3.2, b); x1.rotation.set(0, rot * Math.PI / 2, (rot ? 1 : -1) * 0.95); tower.add(x1); }
    tower.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.0, 32), tk, 0, 31.5, 0)); tower.add(mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.18, 32), st, 0, 33.05, 0));
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; tower.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), st, Math.sin(a) * 3.0, 33.6, Math.cos(a) * 3.0)); }
    const rail = mesh(new THREE.TorusGeometry(3.0, 0.04, 6, 48), st, 0, 34.1, 0); rail.rotation.x = Math.PI / 2; tower.add(rail);
    const sgn = textPlane(4.2, 1.1, (g, w, h) => { g.fillStyle = '#0f2347'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `900 ${h * 0.5}px Montserrat, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SPPG 001', w / 2, h * 0.55); }, { pw: 512 });
    sgn.position.set(0, 31.5, 2.62); tower.add(sgn); }
  const v2 = new THREE.Group(); S.add(v2); let on = null;
  v2.userData.update = (p) => { const want = !!p.on; if (want !== on) { on = want; layout(want); roads.forEach((o) => (o.visible = !want)); ridge.visible = trees.visible = lamps.visible = tower.visible = terr.visible = want; if (ground) ground.visible = !want; { const rm = fieldI[1] && fieldI[1].material; if (rm) { rm.userData.mr0 ??= [rm.metalness, rm.roughness, rm.color.getHex()]; if (want) { rm.metalness = 0.15; rm.roughness = 0.75; rm.color.set('#9aa1a8'); } else { rm.metalness = rm.userData.mr0[0]; rm.roughness = rm.userData.mr0[1]; rm.color.setHex(rm.userData.mr0[2]); } } } P.hills.visible = !want;
      if (ground) { ground.material.map = want ? padT : groundMap0; ground.material.needsUpdate = true; } }
    if (want) { const n = Math.max(1, Math.min(pts2.length, Math.round(p.n ?? 29467))); lamps.userData.I.count = n; trees.children[0].count = Math.round(trees.children[0].userData.n0 ??= trees.children[0].count); } };
  P.kota2 = v2; }

// falling trays: p.t (seconds) drops every instance at its own speed (wrapping from y1 back to y0) and tumbles it; no p.t = the still as built
function rainFall(G, base, y0, y1, v0) { const P0 = [], R0 = [], sp = [], r = rng(base.length), M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), E = new THREE.Euler();
  base.forEach((m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); P0.push(p); R0.push(new THREE.Euler().setFromQuaternion(q)); sp.push([v0 * (0.8 + 0.5 * r()), (r() - 0.5) * 6, (r() - 0.5) * 6]); });
  let last = null, IM = null; return (p) => { if (p.t === undefined || p.t === last) return; last = p.t; const H = y1 - y0; if (!IM) { IM = []; G.traverse((o) => { if (o.isInstancedMesh) IM.push(o); }); }
    for (let i = 0; i < base.length; i++) { const y = y0 + ((((P0[i].y - y0 - sp[i][0] * p.t) % H) + H) % H); M.compose(V.set(P0[i].x, y, P0[i].z), Q.setFromEuler(E.set(R0[i].x + sp[i][1] * p.t, R0[i].y, R0[i].z + sp[i][2] * p.t)), S1);
      for (const o of IM) if (i < o.instanceMatrix.count) o.setMatrixAt(i, M); }
    for (const o of IM) o.instanceMatrix.needsUpdate = true; }; }

// ---- H4 / H5: the stadium: ompreng raining onto the pitch, red seats in the foreground, the second stadium on scaffolding with a crane, Manchester terraces ----
export async function heroStadion(S) { const P = S.userData.props; await loadAset(['kursi_stadion_merah'], ['factory_brick'], ['kloofendal_48d_partly_cloudy_puresky'], []);
  // H4: five hero ompreng (full food, fine geometry) tumbling close to the lens; p.list = [[x, y, z, rx, ry, rz], ...]
  { const G = new THREE.Group(); S.add(G); const one = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.add(trays([new THREE.Matrix4()], { seed: 3 + i, lod: 'hero', rich: true })); G.add(g); one.push(g); }
    G.userData.update = (p) => { one.forEach((g, i) => { const q = (p.list || [])[i]; g.visible = !!q; if (q) { g.position.set(q[0], q[1], q[2]); g.rotation.set(q[3], q[4], q[5]); g.scale.setScalar(q[6] || 1); } }); }; P.omprengHero = G; }
  // the main tray of the umbrella gag (A4 / H4): one hero tray, placed by p.p (or arc / pin in main.js), p.r, p.s
  { const g = new THREE.Group(); S.add(g); g.add(trays([new THREE.Matrix4()], { seed: 21, lod: 'hero', rich: true }));
    g.userData.update = (p) => { if (!p.p) return; g.position.set(...p.p); g.rotation.set(...(p.r || [0, 0, 0])); g.scale.setScalar(p.s || 1); }; P.ompreng3 = g; }
  // H4: a mid-distance rain (5 - 30 m from the low corner camera), real trays not confetti
  { const r = rng(44), m = []; for (let i = 0; i < 320; i++) m.push(new THREE.Matrix4().compose(new THREE.Vector3(-47 + r() * 30, 3 + r() * 24, -16 + r() * 34), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(1, 1, 1)));
    const G = new THREE.Group(); S.add(G); G.add(trays(m, { seed: 6, lod: 'mid', noShadow: true })); G.userData.update = rainFall(G, m, 3, 27, 7); P.hujanMid = G; }
  { const r = rng(31), m = []; for (let i = 0; i < 1400; i++) m.push(new THREE.Matrix4().compose(new THREE.Vector3((r() - 0.5) * 70, 2 + r() * 34, (r() - 0.5) * 100), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(1, 1, 1)));
    const G = new THREE.Group(); S.add(G); G.add(trays(m, { seed: 9, lod: 'lo', noShadow: true }));
    // p.n thins the far rain (fewer specks that read as confetti)
    const fall = rainFall(G, m, 2, 36, 9); G.userData.update = (p) => { fall(p); const n = Math.min(m.length, p.n ?? m.length); G.traverse((o) => { if (o.isInstancedMesh) o.count = n; }); }; P.rain = G; }
  // ---- H4 (G5): the pitch-level layers. Trays that have landed near the lens (flat, tilted, in little stacks), trays bouncing just off the grass,
  // rice splashes at the impacts, and a steward's golf umbrella (3D) for trays to clang off
  { const G = new THREE.Group(); S.add(G); const r = rng(91), ms = [], E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
    const at = (x, y, z, rx, ry, rz) => ms.push(new THREE.Matrix4().compose(V.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz)).clone(), ONE));
    for (let i = 0; i < 110; i++) { const x = -31 + r() * 13, z = 5 + r() * 15; at(x, 0.01, z, (r() - 0.5) * 0.25, r() * 6.3, (r() - 0.5) * 0.25); }
    for (let k = 0; k < 10; k++) { const x = -30 + r() * 11, z = 7 + r() * 12, n = 2 + Math.floor(r() * 5); for (let j = 0; j < n; j++) at(x + (r() - 0.5) * 0.12, 0.01 + j * 0.034, z + (r() - 0.5) * 0.1, (r() - 0.5) * 0.3, r() * 6.3, (r() - 0.5) * 0.3); }
    G.add(trays(ms, { seed: 21, lod: 'mid' })); G.userData.update = () => {}; P.h4lantai = G; }
  { const G = new THREE.Group(); S.add(G); const N = 420, I = new THREE.InstancedMesh(new THREE.SphereGeometry(0.007, 6, 4), new THREE.MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.6 }), N);
    I.castShadow = false; I.frustumCulled = false; G.add(I); const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3();
    // p.list = [[x, y, z, k(0..1 burst age), size], ...]: a crown of grains thrown up and out from each impact
    G.userData.update = (p) => { const L = p.list || []; let i = 0; L.forEach(([x, y, z, k, sz = 1], j) => { const r = rng(300 + j); for (let q = 0; q < 70 && i < N; q++, i++) { const a = r() * 6.28, sp = (0.5 + r()) * sz, up = (0.6 + r() * 1.2) * sz;
          V.set(x + Math.cos(a) * sp * k, y + Math.max(0, up * k - 2.2 * k * k * sz), z + Math.sin(a) * sp * k); I.setMatrixAt(i, M.compose(V, Q, Sc.setScalar(0.8 + r() * 1.4))); } }); I.count = i; I.instanceMatrix.needsUpdate = true; };
    P.cipratan = G; }
  { const G = new THREE.Group(); S.add(G); const segs = 8, R = 0.72, cols = ['#1c2a4a', '#f4f4f2'];
    for (let i = 0; i < segs; i++) { const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2, g = new THREE.BufferGeometry(), pos = [];
      const rim = (a) => [Math.cos(a) * R, -0.24, Math.sin(a) * R], mid = [Math.cos((a0 + a1) / 2) * R * 0.93, -0.2, Math.sin((a0 + a1) / 2) * R * 0.93];
      pos.push(0, 0, 0, ...rim(a0), ...mid, 0, 0, 0, ...mid, ...rim(a1)); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const m = mesh(g, new THREE.MeshStandardMaterial({ color: cols[i % 2], roughness: 0.55, side: THREE.DoubleSide }), 0, 0, 0); G.add(m); }
    const st = mat('#2a2a2c', { metalness: 0.6, roughness: 0.4 }); G.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 8), st, 0, -0.47, 0)); G.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), st, 0, 0.03, 0));
    const hk = mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI), mat('#111'), 0.035, -0.95, 0); hk.rotation.z = Math.PI; G.add(hk);
    for (let i = 0; i < segs; i++) { const a = i / segs * Math.PI * 2; G.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), st, Math.cos(a) * R, -0.24, Math.sin(a) * R)); }
    // p.p = the handle's grip (world), p.r = [rx, ry, rz] tilt of the shaft
    G.userData.update = (p) => { G.visible = !!p.p; if (!p.p) return; G.rotation.set(...(p.r || [0, 0, 0])); G.position.set(...p.p); G.updateMatrix(); G.position.add(new THREE.Vector3(0, 0.95, 0).applyEuler(G.rotation));
      G.userData.anchor = { top: G.position.clone(), up: new THREE.Vector3(0, 1, 0).applyEuler(G.rotation) }; };   // top: the canopy's apex, up: its normal there
    G.visible = false; P.payung = G; }
  // H4 (G5): grass that holds up at pitch level: a mown-stripe map with fine noise on the pitch, and instanced blades around the lens (p.c = centre, p.r = radius)
  { const pitch = []; S.traverse((o) => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 76 && o.geometry.parameters.height === 114) pitch.push(o); });
    const gT = canvasTex(1024, 1024, (g, w, h) => { const q = rng(8); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f6e2c' : '#377a31'; g.fillRect(0, i * h / 8, w, h / 8); }
      for (let i = 0; i < 90000; i++) { const x = q() * w, y = q() * h, v = q(); g.fillStyle = v < 0.33 ? 'rgba(20,50,15,.35)' : v < 0.66 ? 'rgba(120,170,80,.22)' : 'rgba(60,110,40,.3)'; g.fillRect(x, y, 1 + q() * 2, 3 + q() * 5); } }, { repeat: [6, 9] });
    const gm0 = pitch.map((o) => o.material);
    const N = 70000, bl = new THREE.BufferGeometry(); bl.setAttribute('position', new THREE.Float32BufferAttribute([-0.006, 0, 0, 0.006, 0, 0, 0.001, 1, 0], 3)); bl.computeVertexNormals();
    const I = new THREE.InstancedMesh(bl, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, side: THREE.DoubleSide }), N), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
    I.castShadow = false; I.receiveShadow = true; I.frustumCulled = false; const G = new THREE.Group(); G.add(I); S.add(G); G.visible = false; let key = '';
    G.userData.update = (p) => { const on = !!p.c; G.visible = on; pitch.forEach((o, i) => { o.material = on ? (o.userData.gm ??= new THREE.MeshStandardMaterial({ map: gT, roughness: 0.95 })) : gm0[i]; });
      if (!on) return; const k = JSON.stringify(p); if (k === key) return; key = k; const r = rng(5);
      for (let i = 0; i < N; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (p.r || 10), h = 0.035 + r() * 0.05; V.set(p.c[0] + Math.cos(a) * d, 0, p.c[1] + Math.sin(a) * d);
        I.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set((r() - 0.5) * 0.6, r() * 6.3, (r() - 0.5) * 0.6)), Sc.set(1 + r(), h, 1)));
        I.setColorAt(i, C.setHSL(0.27 + r() * 0.05, (0.45 + r() * 0.2) * (p.sat ?? 1), 0.18 + r() * 0.16)); } I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; };
    P.rumput = G; }
  { const G = new THREE.Group(); S.add(G); const ms = []; for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) ms.push(new THREE.Matrix4().compose(new THREE.Vector3(-2 + i * 0.55, row * 0.42, row * 0.85), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
    inst(G, 'kursi_stadion_merah', ms, { h: 0.85 }); G.userData.update = (p) => { G.position.set(...(p.p || [0, 0, 0])); G.rotation.y = p.ry || 0; }; P.kursi = G; }
  // scaffolding + a tower crane on the second stadium (x = 170): poles on the unfinished top rim
  { const G = new THREE.Group(); S.add(G); const pm = mat('#c9cdd2', { metalness: 0.6, roughness: 0.4 }), ms = [];
    for (const [cx, cz, lx, lz] of [[170, -62, 110, 0], [170, 62, 110, 0], [126, 0, 0, 130], [214, 0, 0, 130]]) { const n = Math.round((lx || lz) / 2.5);
      for (let i = 0; i <= n; i++) for (let k = 0; k < 3; k++) ms.push(new THREE.Matrix4().compose(new THREE.Vector3(cx + (lx ? -lx / 2 + i * 2.5 : k * 1.6 - 1.6), 27 + 4, cz + (lz ? -lz / 2 + i * 2.5 : k * 1.6 - 1.6)), new THREE.Quaternion(), new THREE.Vector3(0.12, 10, 0.12))); }
    const I = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pm, ms.length); ms.forEach((m, i) => I.setMatrixAt(i, m)); G.add(I);
    const yel = mat('#f2b21b', { roughness: 0.5, metalness: 0.2 }); const T = new THREE.Group(); T.position.set(200, 0, 40); G.add(T);
    for (let y = 0; y < 70; y += 3) { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.add(mesh(new THREE.BoxGeometry(0.25, 3, 0.25), yel, x, y + 1.5, z)); for (const a of [0, 1]) { const b = mesh(new THREE.BoxGeometry(2.8, 0.2, 0.2), yel, 0, y + 1.5, a ? 1 : -1); b.rotation.z = 0.8; T.add(b); } }
    T.add(mesh(new THREE.BoxGeometry(60, 1.6, 1.6), yel, -18, 71, 0)); T.add(mesh(new THREE.BoxGeometry(6, 4, 4), mat('#d8d8d8'), 0, 74, 0)); T.add(mesh(new THREE.BoxGeometry(8, 3, 3), mat('#777'), 12, 70.5, 0));
    T.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 30, 6), mat('#333'), -40, 56, 0)); T.rotation.y = 0.9;
    G.userData.update = () => {}; P.scaffold = G; }
  // Manchester terraced houses in the foreground of H5 (brick, slate roofs, chimneys), along streets south of the stadiums
  { const G = new THREE.Group(); S.add(G); const brick = pbrA('factory_brick', [3, 1.5], { color: '#b8705c' }), slate = mat('#4a4f57', { roughness: 0.7 }), r = rng(5);
    const bodyG = new THREE.BoxGeometry(5.5, 6, 9); bodyG.translate(0, 3, 0); const roofG = new THREE.CylinderGeometry(0.01, 3.4, 2.4, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.15, 1, 1.9); roofG.translate(0, 7.2, 0);
    const ms = []; for (let row = 0; row < 6; row++) for (let i = 0; i < 40; i++) ms.push(new THREE.Matrix4().compose(new THREE.Vector3(-20 + i * 5.6, 0, 130 + row * 26 + (row % 2) * 10), new THREE.Quaternion(), new THREE.Vector3(1, 0.9 + r() * 0.2, 1)));
    for (const [geo, m] of [[bodyG, brick], [roofG, slate]]) { const I = new THREE.InstancedMesh(geo, m, ms.length); ms.forEach((x, i) => I.setMatrixAt(i, x)); I.castShadow = I.receiveShadow = true; G.add(I); }
    G.userData.update = () => {}; P.rumah = G; }
  // the second stadium's billboard tag ("MBG 2027") is a graphic: hidden in the reconstruction
  S.traverse((o) => { if (o.userData.text && Math.abs(o.position.x - 170) < 0.1 && o.position.y > 30) o.userData.forceHide = true; });
  const tw = P.twin, up0 = tw.userData.update; tw.userData.update = (p, c) => { up0(p, c); S.traverse((o) => { if (o.userData.forceHide) o.visible = false; }); };
}

// ---- cinematic pass (G3 ulang): light shafts from the louvred windows through the steam, a warm practical over the range ----
// P.beams {k}: additive soft-edged volumes from the three left windows (X0 = -5) slanting down toward the tables, as the sun comes in
export function heroLight(S) { const P = S.userData.props;
  const tex = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,236,205,0.9)'); gr.addColorStop(0.6, 'rgba(255,230,200,0.35)'); gr.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sg = g.createLinearGradient(0, 0, w, 0); sg.addColorStop(0, 'rgba(0,0,0,1)'); sg.addColorStop(0.25, 'rgba(0,0,0,0)'); sg.addColorStop(0.75, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = sg; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, h * (0.04 + i * 0.075), w, h * 0.018); } });   // louvre slats cut stripes into the light
  const G = new THREE.Group(); S.add(G); const mats = [];
  // three shafts from the back-left window, crossing the room behind table 1 (where the H1/H6 cameras look), louvre-striped
  for (const [x, z, w, ry] of [[-2.6, -4.3, 1.4, 0.35], [-1.7, -3.9, 1.0, 0.45], [-3.3, -1.6, 1.3, 0.3]]) {
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); mats.push(m);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.4), m); b.castShadow = false; b.receiveShadow = false; b.position.set(x, 1.7, z); b.rotation.set(0, ry, 0.62); G.add(b); }
  G.userData.update = (p) => { for (const m of mats) m.opacity = 0.22 * (p.k ?? 1); }; P.beams = G;

}

// ---- H6 (S29, "C... MU-nya disuruh masak"): the kitchen in physical chaos, every gag a football reflex in the wrong place ----
// P.api {k}: flames on the middle wok + their flickering light; P.busa {k}: extinguisher foam from the nozzle into the wok;
// P.terbang {p, r}: one ompreng flying (headed), rice bursting off it; P.ayamBola {p}: a drumstick juggled like a ball;
// P.rusuh: a tipped monobloc chair, a broom on the floor, a second wet-floor sign, the fire alarm on the back wall
export async function heroChaos(S) { const P = S.userData.props;
  await loadAset(['plastic_monobloc_chair_01', 'plastic_broom', 'fire_alarm', 'WetFloorSign_01']);
  // flames: soft teardrop sprites, additive, a few layers so they read as volume
  const fT = canvasTex(256, 512, (g, w, h) => { for (let i = 0; i < 3; i++) { const cx = w * (0.5 + (i - 1) * 0.12), gr = g.createRadialGradient(cx, h * 0.72, 4, cx, h * 0.6, h * 0.42);
      gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,190,60,.95)'); gr.addColorStop(0.6, 'rgba(240,80,20,.55)'); gr.addColorStop(1, 'rgba(160,20,0,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(cx, h * (0.06 + i * 0.08)); g.bezierCurveTo(cx + w * 0.34, h * 0.42, cx + w * 0.3, h * 0.95, cx, h * 0.97); g.bezierCurveTo(cx - w * 0.3, h * 0.95, cx - w * 0.34, h * 0.42, cx, h * (0.06 + i * 0.08)); g.fill(); } });
  const api = new THREE.Group(); api.position.set(2.6, 1.0, -5.9); S.add(api); const fm = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.MeshBasicMaterial({ map: fT, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); fm.push(m);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.85 - i * 0.08, 1.6 - i * 0.14), m); f.position.set((i - 2) * 0.1, 0.72 - i * 0.05, 0.06 * i); f.rotation.y = (i - 2) * 0.5; f.castShadow = false; api.add(f); }
  const fl = new THREE.PointLight('#ff7a2a', 4, 4.5, 1.6); fl.position.set(0, 0.7, 0.4); api.add(fl);
  api.userData.update = (p) => { const k = p.k ?? 1, t = p.t || 0; api.scale.set(1, k * (1 + 0.08 * Math.sin(t * 23)), 1); fl.intensity = 4 * k * (0.85 + 0.15 * Math.sin(t * 31)); for (const m of fm) m.opacity = Math.min(0.95, k); }; P.api = api;
  // foam: a fan of white blobs from the nozzle into the wok, piling on the range
  const foam = new THREE.Group(); S.add(foam); const fmM = new THREE.MeshStandardMaterial({ color: '#f7f7f3', roughness: 0.9 }), bG = new THREE.IcosahedronGeometry(1, 2);
  const r = rng(31), fMs = []; for (let i = 0; i < 160; i++) { const u = r(), s = 0.03 + 0.06 * u + 0.03 * r(); fMs.push([u, (r() - 0.5) * 0.25 * u, (r() - 0.5) * 0.2 * u, s]); }
  const fI = new THREE.InstancedMesh(bG, fmM, fMs.length); fI.castShadow = true; foam.add(fI);
  // p.p (the nozzle as drawn, via on / at) or p.a: where the jet leaves; p.b: the wok; p.sz: blob scale; the jet is narrow at the nozzle and fans out
  foam.userData.update = (p) => { const a = new THREE.Vector3(...(p.p || p.a || [2.05, 1.45, -5.05])), b = new THREE.Vector3(...(p.b || [2.6, 1.08, -5.85])), m4 = new THREE.Matrix4(), k = p.k ?? 1, z = p.sz ?? 1;
    fMs.forEach(([u, dx, dz, s], i) => { const uu = u * k, q = a.clone().lerp(b, uu), w = 0.25 + 0.75 * u; q.y += Math.sin(uu * Math.PI) * 0.12; m4.compose(q.add(new THREE.Vector3(dx * w, dx * 0.6 * w, dz * w)), new THREE.Quaternion(), new THREE.Vector3(s * z * (0.5 + 0.5 * u), s * z * 0.8 * (0.5 + 0.5 * u), s * z * (0.5 + 0.5 * u))); fI.setMatrixAt(i, m4); }); fI.instanceMatrix.needsUpdate = true; }; P.busa = foam;
  // the flying ompreng and its rice burst
  const fly = new THREE.Group(); S.add(fly); const tray = trays([new THREE.Matrix4()], { seed: 9, lod: 'hero', rich: true }); fly.add(tray);
  const rice = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#fbfaf3', roughness: 0.6 }), 220); rice.castShadow = false; fly.add(rice);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), rr = rng(5); for (let i = 0; i < 220; i++) { const th = rr() * 6.28, ph = rr() * 1.3, d = 0.06 + rr() * 0.42, s = 0.006 + rr() * 0.01;
      const big = i < 26, sz = big ? 0.02 + rr() * 0.03 : s;   // a few clumps among the grains
      m4.compose(new THREE.Vector3(Math.cos(th) * Math.sin(ph) * d, 0.05 + Math.cos(ph) * d * 0.6, Math.sin(th) * Math.sin(ph) * d), q.setFromEuler(new THREE.Euler(rr() * 3, rr() * 3, 0)), new THREE.Vector3(sz * 1.6, sz, sz)); rice.setMatrixAt(i, m4); } }
  fly.userData.update = (p) => { fly.position.set(...(p.p || [2.75, 2.0, -2.3])); fly.rotation.set(...(p.r || [0.7, 0.4, -0.5])); const b = p.b ?? 1; rice.visible = b > 0.01; rice.scale.setScalar(Math.max(0.001, b)); }; P.terbang = fly;
  // a fried drumstick (placeholder until the scanned chicken arrives from the laptop): lathe body, crumb bump, bone end
  const dk = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const rr = rng(8); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? 255 : 0},${rr() < 0.5 ? 255 : 0},0,.35)`.replace(/,0,/, ',0,'); const v = Math.round(90 + rr() * 120); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rr() * w, rr() * h, 2 + rr() * 5, 0, 7); g.fill(); } });
  const prof = []; for (let i = 0; i <= 24; i++) { const y = i / 24; prof.push(new THREE.Vector2(y < 0.62 ? 0.045 * Math.sin(Math.PI * Math.min(1, (y + 0.08) / 0.75)) + 0.012 : 0.012 - 0.002 * (y - 0.62), y * 0.2)); }
  const leg = new THREE.Group(), body = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshStandardMaterial({ color: '#b5642a', roughness: 0.75, bumpMap: dk, bumpScale: 3 })); body.castShadow = true; leg.add(body);
  const bone = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.5 })); bone.position.y = 0.205; leg.add(bone); S.add(leg);
  leg.userData.update = (p) => { leg.position.set(...(p.p || [0.5, 0.6, -0.3])); leg.rotation.set(...(p.r || [0.3, 0, 2.2])); leg.scale.setScalar(p.s || 1); }; P.ayamBola = leg;
  // set dressing for the chaos
  const ru = new THREE.Group(); S.add(ru);
  put(ru, 'plastic_monobloc_chair_01', { h: 0.82, x: 1.05, y: 0.42, z: -0.6, rx: 0, ry: 0.6, rz: Math.PI / 2 * 0.98 });
  put(ru, 'plastic_broom', { h: 1.3, x: 2.0, y: 0.03, z: 1.3, rx: Math.PI / 2, ry: 0.4 });
  put(ru, 'WetFloorSign_01', { h: 0.62, x: 3.65, z: -3.25, ry: -0.5 });
  put(ru, 'fire_alarm', { h: 0.18, x: 0.5, y: 2.75, z: -6.36 });
  S.traverse((o) => { if (o !== S && o.parent === S && Math.abs(o.position.x - 3.1) < 0.01 && Math.abs(o.position.z + 1.2) < 0.01) o.position.set(4.45, o.position.y, -2.7); });
  ru.userData.update = () => {}; P.rusuh = ru;
}

// ================= full film (G7): the props the remaining storyboard shots need =================
// dapur: P.kerupuk {p, r} one cracker; P.stack {p, n, r, lean} a stack of n trays (the guess towers); P.maket {p, n, s, spread} tiny SPPG
// models (one in the palm, then a row on the table); P.kalender {m} the wall calendar (month index); P.mumi {c, k} the second receipt
// coiling round the boss (c = [x, z] centre, k = 0..1 how much has wrapped); P.slide {p, r} the bartender tray.
// kota: P.label {p, sw} the giant price tag hanging off the first kitchen's corner, swinging.
export async function heroFilm(SETS) { const D = SETS.dapur.userData.props, K = SETS.kota.userData.props;
  { const G = new THREE.Group(); SETS.dapur.add(G); const k = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 18), mat('#f4e2b0', { roughness: 0.7 }), 0, 0, 0); G.add(k);
    G.userData.update = (p) => { if (!p.p) return; G.position.set(...p.p); G.rotation.set(...(p.r || [0, 0, 0])); G.scale.setScalar(p.s || 1); }; D.kerupuk = G; }
  { const G = new THREE.Group(); SETS.dapur.add(G); const N = 40, one = [];
    for (let i = 0; i < N; i++) { const g = new THREE.Group(); g.add(trays([new THREE.Matrix4()], { seed: 40 + (i % 5), lod: 'mid' })); g.position.y = i * 0.032; g.rotation.y = (i % 3 - 1) * 0.06; G.add(g); one.push(g); }
    G.userData.update = (p) => { if (!p.p) return; const n = Math.round(p.n ?? 1); one.forEach((g, i) => { g.visible = i < n; g.position.x = Math.sin(i * 0.5) * 0.004 + (p.lean || 0) * i * i * 0.0006; });
      G.position.set(...p.p); G.rotation.set(...(p.r || [0, 0, 0])); G.scale.setScalar(p.s || 1); }; D.stack = G; }
  { const G = new THREE.Group(); SETS.dapur.add(G); const N = 24, one = [], src = sppgBuilding(); src.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    for (let i = 0; i < N; i++) { const g = new THREE.Group(), b = src.clone(); b.scale.setScalar(0.011); g.add(b); G.add(g); one.push(g); }
    G.userData.update = (p) => { if (!p.p) return; const n = Math.round(p.n ?? 1), sp = p.spread ?? 0; G.position.set(...p.p); G.rotation.set(0, p.ry || 0, 0);
      one.forEach((g, i) => { const col = i % 6, row = Math.floor(i / 6), pop = Math.min(1, Math.max(0, (p.k ?? 1) * N - i)); g.visible = i < n && pop > 0;
        g.position.set(i === 0 ? 0 : (col - 2.5) * 0.19 * sp, i === 0 ? 0 : 0.08 * row * sp, i === 0 ? 0 : -row * 0.2 * sp); g.scale.setScalar((p.s || 1) * (0.2 + 0.8 * pop + 0.15 * Math.sin(pop * Math.PI))); }); }; D.maket = G; }
  // the receipt for S09 - S10, wide enough to read on a phone (same path as the H2 receipt)
  { const G = new THREE.Group(); SETS.dapur.add(G); G.add(struk(STRUK_PATH, { w: 0.15 })); const me = G.children[0], nI = me.geometry.index.count;
    G.userData.update = (p) => { me.geometry.setDrawRange(0, Math.max(0, Math.floor(nI * (p.k ?? 1) / 6) * 6)); }; D.strukW = G; }
  { const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
    const cal = textPlane(0.42, 0.56, () => {}, { pw: 420, rough: 0.7 }); cal.position.set(-1.0, 2.05, -6.38); SETS.dapur.add(cal); let last = -1;
    cal.userData.update = (p) => { const m = Math.max(0, Math.min(11, Math.floor(p.m ?? 0))); if (p.p) cal.position.set(...p.p); cal.scale.setScalar(p.s || 1); if (m === last) return; last = m;
      redraw(cal, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h * 0.26); g.fillStyle = '#fff'; g.font = `900 ${h * 0.15}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(MON[m] + ' 2027', w / 2, h * 0.13); g.fillStyle = '#333'; g.font = `700 ${h * 0.05}px Montserrat`; for (let d = 0; d < 30; d++) g.fillText(String(d + 1), w * (0.1 + (d % 7) * 0.13), h * (0.36 + Math.floor(d / 7) * 0.12));
        g.strokeStyle = '#1c1517'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }); };
    D.kalender = cal; }
  { const G = new THREE.Group(); SETS.dapur.add(G); let key = '', me = null, nI = 0;
    G.userData.update = (p) => { if (!p.c) return; const k = JSON.stringify(p.c); if (k !== key) { key = k; if (me) { G.remove(me); me.geometry.dispose(); }
        const pts = [[0.85, 0.96, -1.1], [1.0, 1.0, -0.9]]; const [cx, cz] = p.c; for (let i = 0; i <= 64; i++) { const a = i * 0.55, y = 0.2 + i * 0.0172; pts.push([cx + 0.36 * Math.cos(a), y, cz + 0.3 * Math.sin(a)]); }
        me = struk(pts, { w: 0.24 }); G.add(me); nI = me.geometry.index.count; }
      me.geometry.setDrawRange(0, Math.max(0, Math.floor(nI * (p.k ?? 1) / 6) * 6)); }; D.mumi = G; }
  { const g = new THREE.Group(); SETS.dapur.add(g); g.add(trays([new THREE.Matrix4()], { seed: 12, lod: 'hero', rich: true }));
    g.userData.update = (p) => { if (!p.p) return; g.position.set(...p.p); g.rotation.set(...(p.r || [0, 0, 0])); }; D.slide = g; }
  { const G = new THREE.Group(); SETS.kota.add(G); const tag = textPlane(4.2, 2.4, (g, w, h) => { g.fillStyle = '#fff8e6'; g.beginPath(); g.moveTo(w * 0.16, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * 0.16, h); g.lineTo(0, h / 2); g.closePath(); g.fill();
      g.lineWidth = 14; g.strokeStyle = '#1c1517'; g.stroke(); g.fillStyle = '#1c1517'; g.beginPath(); g.arc(w * 0.12, h / 2, h * 0.07, 0, 7); g.fill();
      g.fillStyle = '#c8231a'; g.font = `900 ${h * 0.36}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Rp4,5 M', w * 0.58, h * 0.42); g.fillStyle = '#333'; g.font = `800 ${h * 0.13}px Montserrat`; g.fillText('PER DAPUR', w * 0.58, h * 0.76); }, { pw: 900, double: true, cast: true });
    tag.position.set(0, -2.4, 0); G.add(tag); G.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), mat('#3a2a1a'), 0, -0.6, 0));
    G.userData.update = (p) => { if (!p.p) return; G.position.set(...p.p); G.rotation.set(0, p.ry || 0, p.sw || 0); }; K.label = G; }
}
