// "gang" — a sunny Bandung alley with a small motorbike workshop (our own world, Segment-Zero-like density):
// paving blocks, pastel plaster houses with clay-tile roofs, zinc awning, power poles + tangled cables, motorbikes,
// tyres, oil drums, workbench with tools, plants, banana tree, distant houses. Alley axis = z (camera usually looks -z).
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, textPlane, rng, vnoise, sun } from './util.js';
import { stopwatch } from './props.js';

const R = rng(11);
const TEX = {};
const TEX_IDS = ['hexagonal_concrete_paving', 'white_stucco', 'painted_plaster_wall', 'painted_worn_brick', 'clay_roof_tiles', 'corrugated_iron_02', 'brown_planks_05', 'blue_painted_planks', 'rusty_painted_metal', 'concrete',
  'cobblestone_01', 'red_brick', 'snow_02', 'brown_mud_dry', 'white_plaster_02', 'grey_roof_01'];
export async function preloadTex() {
  const L = new THREE.TextureLoader(); const jobs = [];
  for (const id of TEX_IDS) for (const k of ['diff', 'nor', 'rough']) jobs.push(L.loadAsync(`tex/${id}_${k}.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.mimeType = 'image/jpeg'; if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace; TEX[id + ':' + k] = t; }));
  await Promise.all(jobs);
}
// PBR material from a Poly Haven set; repeat in tiles, colour = tint (multiplies the photo)
function pbr(id, rep = [1, 1], o = {}) {
  const c = (k) => { const t = TEX[id + ':' + k].clone(); t.needsUpdate = true; t.repeat.set(...rep); if (o.rot) { t.center.set(0.5, 0.5); t.rotation = o.rot; } return t; };
  return new THREE.MeshStandardMaterial({ map: o.flat ? null : c('diff'), normalMap: c('nor'), roughnessMap: c('rough'), color: o.color || '#ffffff', roughness: o.rough ?? 1, metalness: o.metal ?? 0,
    normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), vertexColors: !!o.vc, side: o.side || THREE.FrontSide });
}
// box with darker grime at the foot (vertex colours)
function grimeBox(w, h, d, foot = 0.6, k = 0.68) { const g = new THREE.BoxGeometry(w, h, d, 1, Math.max(2, Math.round(h / 0.3)), 1); const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2, v = y < foot ? k + (1 - k) * (y / foot) : 1; col.push(v, v * 0.98, v * 0.96); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
const rr = (a, b) => a + (b - a) * R();

// ---------------- painted textures ----------------
function paveTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(3); g.fillStyle = '#3a3536'; g.fillRect(0, 0, w, h);
    const rows = 14, cols = 7, bw = w / cols, bh = h / rows;
    const pal = [[150, 150, 156], [132, 134, 142], [164, 158, 150], [120, 122, 132], [146, 138, 128], [172, 168, 164]];
    for (let y = 0; y < rows; y++) for (let x = -1; x <= cols; x++) {
      const px = x * bw + (y % 2 ? bw / 2 : 0), py = y * bh, c = pal[Math.floor(r() * pal.length)], v = (r() - 0.5) * 18;
      g.fillStyle = `rgb(${c[0] + v},${c[1] + v},${c[2] + v})`; g.beginPath(); g.roundRect(px + 4, py + 4, bw - 8, bh - 8, 9); g.fill();
      g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(px + 8, py + 6, bw - 16, 5);
      g.fillStyle = 'rgba(40,30,20,.12)'; g.fillRect(px + 8, py + bh - 12, bw - 16, 5);
      if (r() < 0.18) { g.fillStyle = 'rgba(60,45,35,.18)'; g.beginPath(); g.ellipse(px + bw * r(), py + bh * r(), 14 + r() * 20, 8 + r() * 10, r() * 3, 0, 7); g.fill(); }
    }
    for (let i = 0; i < 160; i++) { const x = r() * w, y = Math.round(r() * rows) * bh; g.fillStyle = ['#5d8a3a', '#6fa043', '#4d7a32'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 18, y + (r() - 0.5) * 6, 3, 7, (r() - 0.5) * 1.4, 0, 7); g.fill(); } }
  }, { repeat: [6, 20] });
}
function plasterTex(base, seed = 1) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(60,40,30,.05)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
    const gr = g.createLinearGradient(0, h * 0.72, 0, h); gr.addColorStop(0, 'rgba(70,50,35,0)'); gr.addColorStop(1, 'rgba(70,50,35,.35)'); g.fillStyle = gr; g.fillRect(0, h * 0.72, w, h * 0.28);
    for (let i = 0; i < 3; i++) { const x = r() * w * 0.8, y = h * (0.2 + r() * 0.5); g.fillStyle = '#b5654a'; g.beginPath(); g.ellipse(x, y, 16 + r() * 14, 9 + r() * 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,40,30,.5)'; g.lineWidth = 2; g.stroke(); }
  });
}
function tileTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a3b22'; g.fillRect(0, 0, w, h); const rows = 10, cols = 8, tw = w / cols, th = h / rows; const r = rng(5);
    for (let y = 0; y < rows; y++) for (let x = 0; x <= cols; x++) { const v = (r() - 0.5) * 26; g.fillStyle = `rgb(${196 + v},${92 + v * 0.6},${54 + v * 0.4})`;
      g.beginPath(); g.moveTo(x * tw, y * th); g.lineTo(x * tw + tw, y * th); g.lineTo(x * tw + tw, y * th + th * 0.7); g.quadraticCurveTo(x * tw + tw / 2, y * th + th * 1.05, x * tw, y * th + th * 0.7); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,220,180,.14)'; g.fillRect(x * tw + 4, y * th + 3, tw * 0.4, th * 0.4); }
  }, { repeat: [3, 2] });
}
function zincTex() {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7f8a90'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${150 + r() * 40},${80 + r() * 20},${40},${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 26, 3 + r() * 10, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, 0, 5, h); } });
}
function woodTex(base = '#b0773f') {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(4);
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(60,30,10,${0.05 + r() * 0.12})`; g.fillRect(0, y, w, 1 + r() * 2); } });
}

// ---------------- builders ----------------
const ROT = (o, y) => { o.rotation.y = y; return o; };
function box(par, w, h, d, m, x, y, z, ry = 0) { const me = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); me.rotation.y = ry; par.add(me); return me; }
function cyl(par, r0, r1, h, m, x, y, z, seg = 16) { const me = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z); par.add(me); return me; }
function blob(par, sx, sy, sz, m, x, y, z, seg = 20) { const me = mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), m, x, y, z); me.scale.set(sx, sy, sz); par.add(me); return me; }

function house(par, o) {   // o: x0,x1,z0,z1, h, wall, front:'+x'|'-x', roof color, windows
  const G = new THREE.Group(); par.add(G);
  const w = o.x1 - o.x0, d = o.z1 - o.z0, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
  const wid = o.brick ? 'painted_worn_brick' : (o.seed || 1) % 2 ? 'white_stucco' : 'painted_plaster_wall';
  const wallM = pbr(wid, [Math.max(w, d) / 2.2, o.h / 2.2], { color: o.wall, vc: true, ns: 0.8 });
  const wm = new THREE.Mesh(grimeBox(w, o.h, d), wallM); wm.position.set(cx, o.h / 2, cz); wm.castShadow = wm.receiveShadow = true; G.add(wm);
  box(G, w + 0.08, 0.32, d + 0.08, pbr('concrete', [Math.max(w, d) / 2, 0.3], { color: o.plinth || '#b0a89e' }), cx, 0.16, cz);
  // gable roof along z
  const roofM = pbr('clay_roof_tiles', [(w / 2 + 0.45) / 1.1, (d + 0.9) / 1.1], { color: o.roofCol || '#ffc2a2', ns: 1.2 }), soffit = new THREE.MeshStandardMaterial({ color: '#b08a62', roughness: 0.9, side: THREE.BackSide });
  const rh = o.rh ?? 1.5, over = 0.45;
  for (const s of [-1, 1]) { const run = w / 2 + over, L = Math.hypot(run, rh); const geo = new THREE.PlaneGeometry(L, d + over * 2); geo.rotateX(-Math.PI / 2);
    roofM.emissive = new THREE.Color('#5a2a18'); roofM.emissiveMap = roofM.map; roofM.emissiveIntensity = 0.35;
    const pl = mesh(geo, roofM, cx + s * run / 2, o.h + rh / 2 - rh * over / run, cz); pl.rotation.z = -s * Math.atan2(rh, run); G.add(pl);
    const un = mesh(geo, soffit, pl.position.x, pl.position.y - 0.02, cz); un.rotation.z = pl.rotation.z; G.add(un); }
  const gh = rh * (w / 2) / (w / 2 + over), gab = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, gh)]);
  for (const z of [o.z0, o.z1]) { const gm = mesh(new THREE.ShapeGeometry(gab), pbr(wid, [w / 2.2, 1], { color: o.wall, side: THREE.DoubleSide, ns: 0.8 }), cx, o.h, z); G.add(gm); }
  box(G, 0.16, 0.14, d + over * 2, mat('#6a2a18'), cx, o.h + gh + 0.02, cz);
  // facade details on the alley side
  const fx = o.front === '+x' ? o.x1 + 0.02 : o.x0 - 0.02, sg = o.front === '+x' ? 1 : -1, ry = sg > 0 ? Math.PI / 2 : -Math.PI / 2;
  for (const wz of o.windows || []) {
    const fr = box(G, 0.1, 1.25, 1.1, mat(o.frame || '#5a3a24'), fx, 1.55, wz); const pane = box(G, 0.12, 1.05, 0.9, mat('#2b3a4a', { roughness: 0.25, metalness: 0.2 }), fx + sg * 0.01, 1.55, wz);
    for (let i = -2; i <= 2; i++) box(G, 0.14, 1.1, 0.025, mat('#2a2a2e'), fx + sg * 0.03, 1.55, wz + i * 0.17);
    box(G, 0.22, 0.08, 1.25, mat('#e8e0d2'), fx + sg * 0.06, 0.94, wz); box(G, 0.2, 0.1, 1.3, mat('#e8e0d2'), fx + sg * 0.05, 2.22, wz);
  }
  if (o.door != null) { box(G, 0.1, 2.1, 1.0, pbr('blue_painted_planks', [1, 2], { color: o.doorCol ? o.doorCol : '#ffffff' }), fx, 1.05, o.door); box(G, 0.12, 2.2, 1.12, mat('#e8e0d2'), fx - sg * 0.01, 1.1, o.door); box(G, 0.14, 0.06, 0.06, mat('#d4b04a', { metalness: 0.6, roughness: 0.3 }), fx + sg * 0.06, 1.05, o.door + 0.36); }
  if (o.toren) { const t = cyl(G, 0.45, 0.45, 0.9, mat('#3a6fbf', { roughness: 0.55 }), cx + w * 0.15, o.h + gh * 0.6 + 0.45, cz - d * 0.2); cyl(G, 0.48, 0.48, 0.08, mat('#2f5ea6'), t.position.x, t.position.y + 0.48, t.position.z); }
  return G;
}

function scooter(par, x, z, ry, col, o = {}) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G);
  const paint = mat(col, { roughness: 0.38, metalness: 0.05 }), dark = mat('#26262b', { roughness: 0.7 }), chrome = mat('#c9ced4', { roughness: 0.25, metalness: 0.8 });
  for (const zz of [-0.62, 0.6]) { const t = mesh(new THREE.TorusGeometry(0.22, 0.075, 12, 28), dark, 0, 0.3, zz); t.rotation.y = Math.PI / 2; G.add(t); const hub = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 18), chrome, 0, 0.3, zz); hub.rotation.z = Math.PI / 2; G.add(hub); }
  blob(G, 0.24, 0.26, 0.5, paint, 0, 0.58, -0.38); box(G, 0.34, 0.08, 0.7, dark, 0, 0.36, 0.08);
  const shield = box(G, 0.38, 0.62, 0.12, paint, 0, 0.72, 0.46); shield.rotation.x = -0.25;
  blob(G, 0.15, 0.1, 0.26, paint, 0, 0.5, 0.62); blob(G, 0.18, 0.08, 0.34, mat('#1d1d22', { roughness: 0.6 }), 0, 0.84, -0.32);
  const col0 = cyl(G, 0.035, 0.035, 0.6, chrome, 0, 0.98, 0.5); col0.rotation.x = -0.25;
  const bar = cyl(G, 0.025, 0.025, 0.62, chrome, 0, 1.22, 0.56); bar.rotation.z = Math.PI / 2; for (const s of [-1, 1]) cyl(G, 0.034, 0.034, 0.13, dark, s * 0.31, 1.22, 0.56).rotation.z = Math.PI / 2;
  blob(G, 0.1, 0.09, 0.06, mat('#fff7d6', { emissive: '#fff2c0', emissiveIntensity: 0.25 }), 0, 1.12, 0.66); blob(G, 0.14, 0.11, 0.12, paint, 0, 1.14, 0.58);
  for (const s of [-1, 1]) { const st = cyl(G, 0.01, 0.01, 0.3, chrome, s * 0.22, 1.36, 0.52); st.rotation.z = s * 0.4; blob(G, 0.05, 0.035, 0.02, chrome, s * 0.3, 1.5, 0.52); }
  blob(G, 0.08, 0.05, 0.05, mat('#d63a2f', { emissive: '#7a0a0a', emissiveIntensity: 0.3 }), 0, 0.62, -0.86);
  if (o.stand) { const s = cyl(G, 0.02, 0.02, 0.36, dark, -0.18, 0.15, -0.1); s.rotation.z = 0.5; }
  return G;
}
function tyreStack(par, x, z, n = 4) { const dark = mat('#222226', { roughness: 0.85 }); for (let i = 0; i < n; i++) { const t = mesh(new THREE.TorusGeometry(0.3, 0.11, 12, 26), dark, x + rr(-0.03, 0.03), 0.11 + i * 0.21, z + rr(-0.03, 0.03)); t.rotation.x = Math.PI / 2; par.add(t); } }
function drum(par, x, z, col) { const m = col === '#c8432f' ? pbr('rusty_painted_metal', [1.5, 1], { color: '#ffffff', rough: 0.8 }) : mat(col, { roughness: 0.55 }); cyl(par, 0.29, 0.29, 0.88, m, x, 0.44, z, 22); for (const y of [0.3, 0.6]) { const r = mesh(new THREE.TorusGeometry(0.295, 0.018, 6, 26), m, x, y, z); r.rotation.x = Math.PI / 2; par.add(r); }
  const lid = cyl(par, 0.27, 0.27, 0.02, mat('#8b8f94', { metalness: 0.4, roughness: 0.4 }), x, 0.89, z, 22); }
function bench(par, x, z, ry) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G);
  const wood = pbr('brown_planks_05', [1, 1], { color: '#e8b98a' });
  box(G, 1.7, 0.08, 0.7, wood, 0, 0.92, 0); for (const [a, b] of [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]]) box(G, 0.07, 0.9, 0.07, wood, a, 0.45, b); box(G, 1.6, 0.05, 0.6, wood, 0, 0.3, 0);
  box(G, 1.8, 1.1, 0.05, mat('#c9a77a'), 0, 1.75, -0.38); for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) box(G, 0.012, 0.012, 0.06, mat('#5a4636'), -0.84 + i * 0.112, 1.27 + j * 0.15, -0.35);
  const tools = mat('#b8bfc7', { metalness: 0.7, roughness: 0.35 }); for (let i = 0; i < 7; i++) { const t = box(G, 0.04, 0.32 + rr(0, 0.18), 0.02, i % 3 ? tools : mat('#c0392b'), -0.7 + i * 0.22, 1.7, -0.33); t.rotation.z = rr(-0.15, 0.15); }
  const cans = ['#d63a2f', '#2f7ad6', '#f0b62a', '#3aa35a']; for (let i = 0; i < 5; i++) cyl(G, 0.06, 0.06, 0.16 + rr(0, 0.08), mat(cans[i % 4], { roughness: 0.4 }), -0.6 + i * 0.13, 1.04, 0.1 + rr(-0.1, 0.1), 14);
  box(G, 0.36, 0.2, 0.22, mat('#c0392b', { roughness: 0.4 }), 0.45, 1.06, 0.05); box(G, 0.38, 0.04, 0.24, mat('#a52e24'), 0.45, 1.17, 0.05);
  for (let i = 0; i < 44; i++) { const b = cyl(G, 0.016 + R() * 0.01, 0.016, 0.03, i % 4 ? tools : mat('#c9a23a', { metalness: 0.6, roughness: 0.3 }), rr(-0.75, 0.3), 0.97, rr(-0.25, 0.3), 6); }
  for (let i = 0; i < 6; i++) { const wr = box(G, 0.24, 0.015, 0.035, tools, rr(-0.7, 0.2), 0.97, rr(-0.22, 0.28)); wr.rotation.y = rr(0, 3); }
  for (let i = 0; i < 3; i++) { const sd = cyl(G, 0.008, 0.008, 0.2, tools, rr(-0.5, 0.1), 0.975, rr(-0.2, 0.2), 6); sd.rotation.z = Math.PI / 2; sd.rotation.y = rr(0, 3); const hd = cyl(G, 0.02, 0.02, 0.09, mat(['#e2483d', '#f3c53b', '#3d8fe2'][i]), sd.position.x - 0.12, 0.975, sd.position.z, 8); hd.rotation.z = Math.PI / 2; }
  cyl(G, 0.04, 0.035, 0.11, mat('#5a2e14', { roughness: 0.3 }), 0.7, 1.0, 0.18, 14); cyl(G, 0.045, 0.04, 0.12, mat('#dfe8ec', { transparent: true, opacity: 0.35, roughness: 0.1 }), 0.7, 1.0, 0.18, 14);
  const rag = box(G, 0.3, 0.012, 0.22, mat('#c94a3c', { roughness: 1 }), -0.25, 0.965, 0.12); rag.rotation.y = 0.5;
  box(G, 0.4, 0.04, 0.26, mat('#8a9096', { metalness: 0.5, roughness: 0.4 }), 0.05, 0.98, -0.1);
  const gear = mesh(new THREE.TorusGeometry(0.08, 0.03, 6, 12), tools, 0.15, 0.98, 0.18); gear.rotation.x = Math.PI / 2; G.add(gear);
  return G;
}
function chair(par, x, z, ry, col) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const m = mat(col, { roughness: 0.45 });
  box(G, 0.46, 0.05, 0.44, m, 0, 0.45, 0); box(G, 0.46, 0.48, 0.05, m, 0, 0.7, -0.22); for (const [a, b] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) { const l = box(G, 0.05, 0.46, 0.05, m, a, 0.22, b); l.rotation.z = a > 0 ? 0.08 : -0.08; } }
function plant(par, x, z, s = 1) { cyl(par, 0.16 * s, 0.12 * s, 0.32 * s, mat('#b5582f', { roughness: 0.7 }), x, 0.16 * s, z, 14); const lm = [mat('#3f8a3a'), mat('#5aa646'), mat('#2f6e2f')];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + rr(0, 0.4); const l = blob(par, 0.07 * s, 0.24 * s, 0.03 * s, lm[i % 3], x + Math.cos(a) * 0.09 * s, 0.5 * s, z + Math.sin(a) * 0.09 * s, 10); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); } }
function banana(par, x, z) { cyl(par, 0.09, 0.13, 2.4, mat('#6f8a3c'), x, 1.2, z, 10); const lm = mat('#4f9a3a', { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; const l = blob(par, 0.24, 0.035, 1.0, i % 2 ? lm : mat('#3d8030'), x + Math.cos(a) * 0.55, 2.35 + rr(-0.2, 0.2), z + Math.sin(a) * 0.55, 12); l.rotation.y = -a + Math.PI / 2; l.rotation.x = 0.35; } }
function tree(par, x, z, h = 6, s = 1.8) { cyl(par, 0.12, 0.2, h * 0.6, mat('#6b4a32'), x, h * 0.3, z, 8); const lm = [mat('#3d7f36'), mat('#4f9440'), mat('#2f6a2e')];
  for (let i = 0; i < 6; i++) blob(par, s * rr(0.55, 0.85), s * rr(0.5, 0.7), s * rr(0.55, 0.85), lm[i % 3], x + rr(-s * 0.7, s * 0.7), h * 0.62 + rr(0, s * 0.6), z + rr(-s * 0.5, s * 0.5), 14); }
function pole(par, x, z, h = 7.5) { cyl(par, 0.11, 0.15, h, pbr('concrete', [0.5, 3], { color: '#d8d6d0' }), x, h / 2, z, 10); box(par, 1.6, 0.1, 0.1, mat('#5a5a5c'), x, h - 0.5, z); for (const s of [-0.7, 0, 0.7]) cyl(par, 0.04, 0.04, 0.12, mat('#e8e2d6'), x + s, h - 0.38, z, 8); return V(x, h - 0.32, z); }
function cable(par, a, b, sag, m) { const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; const p = a.clone().lerp(b, k); p.y -= sag * 4 * k * (1 - k); pts.push(p); }
  const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 5), m); me.castShadow = true; par.add(me); }


function clothesline(par0, z, y, x0, x1) { const par = new THREE.Group(); par0.add(par); (par0.userData.tags ||= {}).clothes ||= []; par.name = 'clothes_' + par0.userData.tags.clothes.length; par0.userData.tags.clothes.push(par); const cm = mat('#e8e2d6'); cable(par, V(x0, y, z), V(x1, y, z), 0.12, cm);
  const C = ['#e2483d', '#f3c53b', '#3d8fe2', '#ffffff', '#59b85a', '#e27ac9', '#f08a2d']; let x = x0 + 0.35;
  for (let i = 0; x < x1 - 0.4; i++) { const w = 0.35 + R() * 0.3, hh = 0.45 + R() * 0.35, k = (x - x0) / (x1 - x0), yy = y - 0.12 * 4 * k * (1 - k);
    const pl = mesh(new THREE.PlaneGeometry(w, hh), mat(C[i % C.length], { side: THREE.DoubleSide, roughness: 0.9 }), x + w / 2, yy - hh / 2, z + (R() - 0.5) * 0.05); pl.rotation.y = (R() - 0.5) * 0.3; par.add(pl);
    box(par, 0.03, 0.06, 0.02, mat('#d0b07a'), x + 0.04, yy, z); x += w + 0.08 + R() * 0.2; } }
function warung(par, x, z) { const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const wood = pbr('brown_planks_05', [1, 1], { color: '#d99a62' });
  box(G, 0.6, 0.9, 1.6, wood, 0, 0.45, 0); box(G, 0.7, 0.05, 1.7, wood, 0, 0.92, 0); for (const zz of [-0.78, 0.78]) box(G, 0.05, 1.3, 0.05, wood, -0.28, 1.55, zz); box(G, 0.05, 0.05, 1.7, wood, -0.28, 2.2, 0);
  const C = ['#e2483d', '#f3c53b', '#3d8fe2', '#59b85a', '#f08a2d', '#ffffff'];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const b = box(G, 0.02, 0.16, 0.11, mat(C[(i + j) % C.length], { roughness: 0.4 }), -0.27, 2.08 - j * 0.17, -0.7 + i * 0.17); b.rotation.x = (R() - 0.5) * 0.3; }
  for (let i = 0; i < 4; i++) { cyl(G, 0.09, 0.09, 0.24, mat('#dfe8ec', { roughness: 0.2, metalness: 0.1 }), 0.05, 1.07, -0.5 + i * 0.33, 14); cyl(G, 0.095, 0.095, 0.04, mat(C[i]), 0.05, 1.21, -0.5 + i * 0.33, 14); }
  return G; }
function lpg(par, x, z) { const m = mat('#4fae4a', { roughness: 0.45 }); cyl(par, 0.15, 0.15, 0.32, m, x, 0.2, z, 18); blob(par, 0.15, 0.08, 0.15, m, x, 0.36, z, 14); cyl(par, 0.05, 0.05, 0.08, mat('#9aa0a6', { metalness: 0.6 }), x, 0.46, z, 10); cyl(par, 0.16, 0.16, 0.06, m, x, 0.03, z, 18); }
function bike(par, x, z, ry) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const dark = mat('#222226'), fr = mat('#2f8fd0', { roughness: 0.4 });
  for (const zz of [-0.5, 0.5]) { const t = mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 32), dark, 0, 0.35, zz); t.rotation.y = Math.PI / 2; G.add(t); }
  const tube = (a, b) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), fr); const A = V(...a), B = V(...b); me.position.copy(A.clone().add(B).multiplyScalar(0.5)); me.scale.y = A.distanceTo(B); me.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; G.add(me); };
  tube([0, 0.35, -0.5], [0, 0.75, -0.1]); tube([0, 0.75, -0.1], [0, 0.78, 0.38]); tube([0, 0.35, -0.5], [0, 0.4, 0.05]); tube([0, 0.4, 0.05], [0, 0.78, 0.38]); tube([0, 0.4, 0.05], [0, 0.75, -0.1]); tube([0, 0.35, 0.5], [0, 0.95, 0.4]);
  tube([-0.25, 0.98, 0.4], [0.25, 0.98, 0.4]); blob(G, 0.08, 0.04, 0.14, dark, 0, 0.84, -0.12); }
function crate(par, x, z, ry, col = '#d9a23a') { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); box(G, 0.45, 0.3, 0.32, mat(col, { roughness: 0.6 }), 0, 0.15, 0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cyl(G, 0.035, 0.035, 0.22, mat(['#3f8a3a', '#8a3a2a', '#c8a03a'][i % 3], { roughness: 0.2 }), -0.14 + i * 0.14, 0.4, -0.08 + j * 0.16, 10); }


function cloudTex(seed) { return canvasTex(512, 256, (g, w, h) => { const r = rng(seed); g.clearRect(0, 0, w, h);
  const blobs = []; for (let i = 0; i < 14; i++) { const x = w * (0.15 + 0.7 * r()), rad = h * (0.16 + 0.2 * r()) * (1 - Math.abs(x / w - 0.5)), y = h * 0.72 - rad * (0.6 + 0.5 * r()); blobs.push([x, y, rad]); }
  for (const [x, y, rad] of blobs) { const gr = g.createRadialGradient(x, y + rad * 0.5, rad * 0.2, x, y, rad); gr.addColorStop(0, 'rgba(188,200,222,1)'); gr.addColorStop(1, 'rgba(188,200,222,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
  for (const [x, y, rad] of blobs) { const gr = g.createRadialGradient(x - rad * 0.25, y - rad * 0.35, rad * 0.1, x, y, rad * 0.95); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.75, 'rgba(250,250,255,.9)'); gr.addColorStop(1, 'rgba(240,244,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y - rad * 0.08, rad * 0.92, 0, 7); g.fill(); }
}); }
function clouds(par) { for (let i = 0; i < 9; i++) { const t = cloudTex(100 + i); const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: true });
  const w = 55 + R() * 45, me = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), m); me.position.set(-110 + i * 28 + R() * 16, 26 + R() * 30, -125 - R() * 40); me.rotation.y = (R() - 0.5) * 0.3; me.renderOrder = -1; par.add(me); } }
function grassTex() { return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 26; i++) { const x = w * (0.2 + 0.6 * r()), lean = (r() - 0.5) * 60, hh = h * (0.45 + 0.5 * r());
  g.strokeStyle = ['#4f8a34', '#6aa344', '#3e7a2c', '#7db552'][i % 4]; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + lean * 0.3, h - hh * 0.6, x + lean, h - hh); g.stroke(); } }); }
function tufts(par, n, area) { const t = grassTex(), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  for (let i = 0; i < n; i++) { const [x0, x1, z0, z1] = area[i % area.length], x = x0 + (x1 - x0) * R(), z = z0 + (z1 - z0) * R(), s = 0.09 + R() * 0.12;
    for (const a of [0, Math.PI / 2]) { const me = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.4, s), m); me.position.set(x, s / 2, z); me.rotation.y = a + R(); me.castShadow = false; me.receiveShadow = true; par.add(me); } } }
function acUnit(par, x, y, z, ry) { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; par.add(G); box(G, 0.72, 0.52, 0.26, mat('#eceae4', { roughness: 0.5 }), 0, 0, 0);
  const gr = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24), mat('#3a3c40'), 0.1, 0, 0.13); gr.rotation.x = Math.PI / 2; G.add(gr); for (let i = 0; i < 4; i++) box(G, 0.36, 0.012, 0.03, mat('#9aa0a6'), 0.1, -0.15 + i * 0.1, 0.14);
  box(G, 0.05, 0.05, 0.3, mat('#d8d4cc'), -0.25, -0.3, -0.05); }

// ---------------- ground dressing (fills the empty paving the high cameras see) ----------------
function stainTex(seed) { return canvasTex(256, 256, (g, w, h) => { const r = rng(seed); g.clearRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const x = w * (0.3 + 0.4 * r()), y = h * (0.3 + 0.4 * r()), rx = w * (0.08 + 0.18 * r()), ry = rx * (0.45 + 0.5 * r());
    const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(26,20,16,.5)'); gr.addColorStop(0.7, 'rgba(26,20,16,.28)'); gr.addColorStop(1, 'rgba(26,20,16,0)'); g.fillStyle = gr; g.save(); g.translate(x, y); g.rotate(r() * 3); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); } }); }
const STAINS = [0, 1, 2].map((i) => stainTex(60 + i));
function stain(par, x, z, s, k = 0) { const m = new THREE.MeshStandardMaterial({ map: STAINS[k % 3], transparent: true, depthWrite: false, roughness: 0.3 });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.7 + 0.3 * R())), m); me.rotation.set(-Math.PI / 2, 0, rr(0, 6)); me.position.set(x, 0.007, z); me.receiveShadow = true; par.add(me); }
function litter(par, area, nLeaf, nStone) { const LC = ['#b8892f', '#9a6a2a', '#6f8f3a', '#c9a24a', '#7a5a2a'], leafG = new THREE.CircleGeometry(1, 7), stoneG = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < nLeaf; i++) { const [x0, x1, z0, z1] = area[i % area.length], l = new THREE.Mesh(leafG, mat(LC[i % LC.length], { side: THREE.DoubleSide, roughness: 0.9 }));
    l.scale.set(0.035 + R() * 0.03, 0.016 + R() * 0.012, 1); l.rotation.set(-Math.PI / 2, 0, rr(0, 6)); l.position.set(rr(x0, x1), 0.005, rr(z0, z1)); l.receiveShadow = true; par.add(l); }
  for (let i = 0; i < nStone; i++) { const [x0, x1, z0, z1] = area[i % area.length], st = mesh(stoneG, mat(['#8d8a86', '#6f6b66', '#a9a39a'][i % 3], { roughness: 0.95 }), rr(x0, x1), 0.012, rr(z0, z1), { cast: false });
    const k = 0.014 + R() * 0.022; st.scale.set(k * 1.3, k * 0.7, k); st.rotation.y = rr(0, 6); par.add(st); } }
function bucket(par, x, z, col = '#2f7ad6') { const m = mat(col, { roughness: 0.45 }); const b = cyl(par, 0.17, 0.13, 0.3, m, x, 0.15, z, 24);
  cyl(par, 0.155, 0.155, 0.01, mat('#5f8fa8', { roughness: 0.1, metalness: 0.1 }), x, 0.27, z, 24); const h = mesh(new THREE.TorusGeometry(0.17, 0.008, 6, 24, Math.PI), mat('#d8dde2', { metalness: 0.5, roughness: 0.4 }), x, 0.3, z); h.rotation.y = 0.6; par.add(h);
  const sp = box(par, 0.12, 0.05, 0.08, mat('#f3c53b', { roughness: 0.9 }), x + 0.08, 0.3, z - 0.05); sp.rotation.z = 0.3; return b; }
function jerrycan(par, x, z, ry, col = '#f0b62a') { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const m = mat(col, { roughness: 0.5 });
  box(G, 0.28, 0.36, 0.16, m, 0, 0.18, 0); const hd = mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 16, Math.PI), m, -0.05, 0.36, 0); G.add(hd); cyl(G, 0.03, 0.03, 0.05, mat('#26262b'), 0.08, 0.385, 0, 12); }
function toolbox(par, x, z, ry) { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const red = mat('#c0392b', { roughness: 0.4 }), steel = mat('#b8bfc7', { metalness: 0.7, roughness: 0.35 });
  box(G, 0.46, 0.18, 0.22, red, 0, 0.09, 0); const lid = box(G, 0.46, 0.02, 0.22, red, 0, 0.27, -0.16); lid.rotation.x = -1.2;
  for (let i = 0; i < 5; i++) { const t = box(G, 0.03, 0.02, 0.2, i % 2 ? steel : mat(['#f3c53b', '#3d8fe2', '#26262b'][i % 3]), -0.16 + i * 0.08, 0.19, 0.02); t.rotation.x = 0.2; }
  for (let i = 0; i < 6; i++) { const b = cyl(par, 0.012, 0.012, 0.02, steel, x + rr(-0.45, 0.45), 0.01, z + rr(0.15, 0.45), 6); b.rotation.z = Math.PI / 2; b.rotation.y = rr(0, 3); } }
function looseTool(par, x, z, ry, kind = 'wrench') { const steel = mat('#b8bfc7', { metalness: 0.75, roughness: 0.3 });
  if (kind === 'wrench') { const w = box(par, 0.26, 0.012, 0.035, steel, x, 0.008, z, ry); const r = mesh(new THREE.TorusGeometry(0.028, 0.01, 6, 12), steel, x + Math.cos(ry) * 0.14, 0.01, z - Math.sin(ry) * 0.14); r.rotation.x = Math.PI / 2; par.add(r); }
  else { const sd = cyl(par, 0.008, 0.008, 0.18, steel, x, 0.01, z, 6); sd.rotation.set(0, ry, Math.PI / 2); const hd = cyl(par, 0.02, 0.02, 0.09, mat('#e2483d'), x - Math.cos(ry) * 0.12, 0.02, z + Math.sin(ry) * 0.12, 8); hd.rotation.set(0, ry, Math.PI / 2); } }
function drain(par, x, z) { const d = cyl(par, 0.28, 0.28, 0.012, mat('#3b3d40', { metalness: 0.5, roughness: 0.55 }), x, 0.006, z, 28); for (let i = -3; i <= 3; i++) box(par, 0.42 - Math.abs(i) * 0.05, 0.014, 0.025, mat('#2a2b2e'), x, 0.011, z + i * 0.065); return d; }

// ---------------- the set ----------------
export function gang() {
  const S = new THREE.Group(); S.name = 'gang';
  const ground = mesh(new THREE.PlaneGeometry(14, 44), pbr('hexagonal_concrete_paving', [7, 22], { color: '#f2ece4', ns: 1.3 }), 0, 0, -12); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; S.add(ground);
  const gutter = pbr('concrete', [0.3, 20], { color: '#9a948c' }); box(S, 0.3, 0.08, 44, gutter, -2.45, 0.04, -12); box(S, 0.3, 0.08, 44, gutter, 2.45, 0.04, -12);
  const far = mesh(new THREE.PlaneGeometry(400, 400), mat('#7a8a5a'), 0, -0.02, -150); far.rotation.x = -Math.PI / 2; far.castShadow = false; S.add(far);

  // left: workshop (open front toward +x) + houses; right: houses facing -x
  const shop = house(S, { x0: -6.6, x1: -2.6, z0: -6.5, z1: 2.5, h: 3.3, wall: '#7fc9b8', seed: 2, front: '+x', windows: [1.6], toren: true });
  box(S, 0.12, 2.6, 4.8, pbr('white_stucco', [2, 1.2], { color: '#9fc4bb' }), -2.56, 1.3, -2.8);       // shop back wall (lit, not a black hole)
  for (const y of [0.75, 1.35, 1.95]) { box(S, 0.34, 0.04, 3.6, pbr('brown_planks_05', [2, 0.2], { color: '#e8b98a' }), -2.4, y, -3.4);
    for (let i = 0; i < 16; i++) { const c = ['#e2483d', '#f3c53b', '#3d8fe2', '#59b85a', '#f08a2d', '#ffffff', '#8a4fd6'][(i + Math.round(y * 7)) % 7], hh = 0.12 + R() * 0.16;
      if (i % 3) cyl(S, 0.045, 0.045, hh, mat(c, { roughness: 0.35 }), -2.42 + (R() - 0.5) * 0.12, y + 0.02 + hh / 2, -5.0 + i * 0.21, 10); else box(S, 0.16, hh, 0.16, mat(c, { roughness: 0.6 }), -2.42, y + 0.02 + hh / 2, -5.0 + i * 0.21); } }
  for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 22), mat('#26262b', { roughness: 0.85 }), -2.45, 2.25, -1.2 - i * 0.62); t.rotation.y = Math.PI / 2; S.add(t); }
  for (let i = 0; i < 6; i++) box(S, 0.1, 0.12, 1.0 + rr(0, 0.5), mat(['#c0392b', '#2f7ad6', '#f0b62a'][i % 3]), -2.62, 0.5 + i * 0.35, -4.5 + rr(0, 1.5));
  const sign = textPlane(3.2, 0.7, (g, w, h) => { g.fillStyle = '#f3e3b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a2a18'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#b8301f'; g.font = `900 ${h * 0.52}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BENGKEL UJANG', w / 2, h * 0.52); }, { pw: 1024, double: true });
  sign.position.set(-2.5, 3.0, -2.6); sign.rotation.y = Math.PI / 2; S.add(sign);
  // zinc awning on two poles
  const zg = new THREE.PlaneGeometry(2.2, 6.2, 1, 60); const zp = zg.attributes.position; for (let i = 0; i < zp.count; i++) zp.setZ(i, Math.sin(zp.getY(i) * 22) * 0.04); zg.computeVertexNormals();
  zg.rotateX(-Math.PI / 2); zg.rotateZ(-0.14);
  const zinc = mesh(zg, pbr('corrugated_iron_02', [1.2, 3.2], { rot: Math.PI / 2, metal: 0.35, rough: 0.9, side: THREE.DoubleSide, color: '#e6ecef' }), -1.5, 2.72, -2.7); S.add(zinc);
  for (const z of [-5.4, -2.7, 0.0]) { const b = box(S, 1.5, 0.05, 0.05, mat('#7a8288', { metalness: 0.5, roughness: 0.4 }), -1.85, 2.3, z); b.rotation.z = 0.42; }
  house(S, { x0: -6.8, x1: -2.8, z0: -13.5, z1: -7.2, h: 3.1, wall: '#f2c9a0', seed: 3, front: '+x', windows: [-9.0, -11.6], door: -10.3, doorCol: '#8a4a2a' });
  house(S, { x0: -6.8, x1: -2.8, z0: -21, z1: -14.2, h: 3.5, wall: '#c9d7f0', seed: 4, front: '+x', windows: [-16, -19], door: -17.5 });
  house(S, { x0: 2.7, x1: 7, z0: -4.5, z1: 3.5, h: 3.2, wall: '#f4d26a', seed: 5, front: '-x', windows: [1.6, -2.6], door: -0.5, doorCol: '#2f6f8a' });
  house(S, { x0: 2.7, x1: 7, z0: -12.5, z1: -5.2, h: 3.6, wall: '#e89a8a', seed: 6, front: '-x', windows: [-7, -10.5], door: -8.8, toren: true });
  house(S, { x0: 2.7, x1: 7, z0: -21, z1: -13.2, h: 3.0, wall: '#a8d8a0', seed: 7, front: '-x', windows: [-15, -18.5], door: -16.8 });
  for (let i = 0; i < 6; i++) { const z = -23 - i * 4.2; house(S, { x0: -7, x1: -2.8, z0: z - 3.8, z1: z, h: 3 + rr(0, 1), wall: ['#f0e2c8', '#bfe0e6', '#f2b8a0', '#d8e8a8'][i % 4], seed: 20 + i, front: '+x', windows: [z - 2] });
    house(S, { x0: 2.8, x1: 7, z0: z - 3.8, z1: z, h: 3 + rr(0, 1), wall: ['#f6d79a', '#e6c4e0', '#a9cfe8', '#f2c9a0'][i % 4], seed: 40 + i, front: '-x', windows: [z - 2] }); }
  // terrace fence + plants on the right house
  for (let i = 0; i < 11; i++) box(S, 0.04, 0.9, 0.04, mat('#2d3a33'), 2.45, 0.45, 2.9 - i * 0.3); box(S, 0.06, 0.06, 3.1, mat('#2d3a33'), 2.45, 0.9, 1.4);
  plant(S, 2.2, -0.9, 1.2); plant(S, 2.2, -4.6, 1.0); plant(S, -2.25, 2.9, 1.3); plant(S, 2.25, -12.9, 1.1); banana(S, 3.6, 4.3);
  // workshop clutter
  bench(S, -2.05, -4.3, Math.PI / 2); tyreStack(S, -2.0, 1.5, 4); tyreStack(S, -1.45, 1.95, 3); drum(S, -2.05, -6.1, '#2f6fb8'); drum(S, -1.5, -6.3, '#c8432f');
  chair(S, 1.9, 0.9, -1.9, '#d23b2f'); chair(S, -1.9, 0.1, 1.2, '#2f9a5a');
  box(S, 0.5, 0.28, 0.32, mat('#c0392b', { roughness: 0.4 }), -1.35, 0.14, -1.2, 0.3); box(S, 0.52, 0.04, 0.34, mat('#a52e24'), -1.35, 0.3, -1.2, 0.3);
  cyl(S, 0.13, 0.11, 0.3, mat('#2f7ad6', { roughness: 0.5 }), -0.9, 0.15, -2.2, 16); box(S, 0.34, 0.42, 0.18, mat('#e0402f', { roughness: 0.45 }), -1.8, 0.21, -2.9, 0.4);
  clothesline(S, -8.4, 2.75, -2.8, 2.7); clothesline(S, -15.5, 2.9, -2.8, 2.7);
  warung(S, 2.25, -9.0); lpg(S, 1.85, -8.0); lpg(S, 2.1, -7.75); lpg(S, -2.15, -5.15); bike(S, -2.0, -8.6, 0.1); crate(S, 1.95, 2.0, 0.3); crate(S, -1.55, 0.9, -0.4, '#c0392b');
  cyl(S, 0.16, 0.13, 0.3, mat('#e8463a', { roughness: 0.5 }), 2.0, 0.15, -1.1, 16); const broom = cyl(S, 0.015, 0.015, 1.3, mat('#c9a46a'), 2.55, 0.68, 0.6, 6); broom.rotation.z = 0.18;
  for (const [x, z] of [[-2.2, -2.0], [2.25, -2.0], [-2.25, -7.6], [2.25, -14.5]]) plant(S, x, z, 0.8 + R() * 0.5);
  // motorbikes: the one being fixed + parked ones along the right side
  scooter(S, -0.75, -1.4, 0.15, '#d8342c', { stand: true });
  const COLS = ['#2f6fd6', '#f2f2ee', '#1f1f24', '#f0b62a', '#3aa35a', '#7a3ad6', '#d8342c', '#ee7a2a', '#2fa8c8', '#c8c8cc'];
  for (let i = 0; i < 10; i++) scooter(S, 1.55, -3.6 - i * 1.25, -0.55, COLS[i]);
  // power poles + cables
  const tops = [pole(S, -2.25, 3.6), pole(S, 2.3, -3.2), pole(S, -2.25, -10.5), pole(S, 2.3, -17), pole(S, -2.25, -24), pole(S, 2.3, -31)];
  const cm = mat('#1c1c20', { roughness: 0.6 });
  for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 4; k++) cable(S, tops[i].clone().add(V(-0.6 + k * 0.4, -k * 0.08, 0)), tops[i + 1].clone().add(V(-0.6 + k * 0.4, -k * 0.08, 0)), 0.45 + k * 0.12, cm);
  for (const t of tops.slice(0, 3)) cable(S, t.clone(), V(t.x > 0 ? 2.7 : -2.6, 3.0, t.z + 0.8), 0.25, cm);
  clouds(S);
  tufts(S, 110, [[-2.4, -2.25, -22, 3], [2.25, 2.4, -22, 3]]);
  acUnit(S, 2.55, 2.2, -1.6, -Math.PI / 2); acUnit(S, -2.68, 2.4, -9.8, Math.PI / 2); acUnit(S, 2.55, 2.5, -10.3, -Math.PI / 2);
  // backdrop: trees + hills
  for (let i = 0; i < 14; i++) tree(S, rr(-16, 16), rr(-60, -30), rr(6, 10), rr(1.8, 3.2));
  tree(S, 7.6, -2, 7, 2.2); tree(S, -7.8, -8, 7.5, 2.4); tree(S, 8, -15, 8, 2.6);
  const hill = blob(S, 90, 14, 30, mat('#6f9a58', { roughness: 1 }), 0, -4, -120, 24); hill.castShadow = false;

  // ground dressing: oil stains, litter, bucket, jerrycan, open toolbox, loose tools, drip tray, drain covers
  for (const [x, z, sz, k] of [[-0.6, -1.25, 1.0, 0], [0.35, 0.45, 0.7, 1], [-1.05, 0.75, 0.6, 2], [0.95, -0.85, 0.55, 0], [0.2, -2.4, 0.8, 1], [-0.9, -3.4, 0.7, 2]]) stain(S, x, z, sz, k);
  for (let z = -2.6; z > -18; z -= 2.3) stain(S, 0.55 + rr(-0.5, 0.6), z + rr(-0.6, 0.6), 0.55 + R() * 0.5, Math.round(R() * 2));
  litter(S, [[-2.25, 2.25, -18, 2.6], [-2.3, -1.6, -18, 2.6], [1.6, 2.3, -18, 2.6]], 170, 70);
  box(S, 0.62, 0.03, 0.42, mat('#3a3c40', { roughness: 0.5 }), -0.72, 0.015, -1.6, 0.15); box(S, 0.56, 0.005, 0.36, mat('#141416', { roughness: 0.12 }), -0.72, 0.032, -1.6, 0.15);
  bucket(S, 1.6, -1.2); jerrycan(S, -1.9, -2.3, 0.5); toolbox(S, -0.1, -1.85, -0.3);
  looseTool(S, 0.28, 0.12, 0.7, 'wrench'); looseTool(S, -0.42, 0.32, -0.3, 'driver'); looseTool(S, 1.05, -0.35, 2.2, 'wrench');
  drain(S, 0.15, -6.6); drain(S, -0.4, -12.9);
  // extra dressing used only by some shots (tag 'extra', hidden unless a shot lists it in show): wooden crate on the seat of the red scooter
  { const G = new THREE.Group(); G.name = 'crate_0'; S.add(G); (S.userData.tags ||= {}).crate = [G]; S.userData.tagsOff = ['crate', 'table'];
    const wood = pbr('brown_planks_05', [1, 1], { color: '#f0c08a' }), dark = mat('#7a4a26', { roughness: 0.8 });
    const C = new THREE.Group(); C.position.set(-0.8, 0.9, -1.72); C.rotation.y = 0.15; G.add(C);
    box(C, 0.62, 0.4, 0.46, wood, 0, 0.2, 0); for (const y of [0.04, 0.36]) for (const z of [-0.235, 0.235]) box(C, 0.64, 0.05, 0.02, dark, 0, y, z);
    for (const x of [-0.3, 0.3]) for (const z of [-0.235, 0.235]) box(C, 0.04, 0.42, 0.04, dark, x, 0.21, z); }
  // free-standing work table in the alley (tag 'table', only for shots that list it): drawers on the right, a tyre, tools, coffee
  { const G = new THREE.Group(); G.name = 'table_0'; S.add(G); S.userData.tags.table = [G];
    const T = new THREE.Group(); T.position.set(-0.75, 0, -3.95); T.rotation.y = 0.12; G.add(T);
    const wood = pbr('brown_planks_05', [1.2, 0.5], { color: '#f2b27a' }), legM = mat('#b8743e', { roughness: 0.7 });
    box(T, 1.5, 0.06, 0.68, wood, 0, 0.8, 0); for (const [a, b] of [[-0.7, -0.29], [0.7, -0.29], [-0.7, 0.29], [0.7, 0.29]]) box(T, 0.06, 0.78, 0.06, legM, a, 0.39, b);
    box(T, 1.38, 0.04, 0.05, legM, 0, 0.12, 0.29); box(T, 0.46, 0.36, 0.62, wood, 0.47, 0.58, 0); for (const y of [0.49, 0.67]) { box(T, 0.4, 0.14, 0.02, legM, 0.47, y, 0.315); box(T, 0.1, 0.025, 0.03, mat('#d4b04a', { metalness: 0.6, roughness: 0.3 }), 0.47, y, 0.33); }
    const ty = mesh(new THREE.TorusGeometry(0.2, 0.07, 12, 28), mat('#26262b', { roughness: 0.85 }), -0.12, 0.9, 0.02); ty.rotation.x = Math.PI / 2; T.add(ty); cyl(T, 0.1, 0.1, 0.06, mat('#c9ced4', { metalness: 0.8, roughness: 0.25 }), -0.12, 0.9, 0.02, 18);
    cyl(T, 0.04, 0.035, 0.11, mat('#5a2e14', { roughness: 0.3 }), -0.55, 0.89, 0.12, 14); cyl(T, 0.045, 0.04, 0.12, mat('#dfe8ec', { transparent: true, opacity: 0.35, roughness: 0.1 }), -0.55, 0.89, 0.12, 14);
    box(T, 0.3, 0.12, 0.18, mat('#2f7ad6', { roughness: 0.4 }), 0.4, 0.89, -0.12); const tools = mat('#b8bfc7', { metalness: 0.7, roughness: 0.35 });
    for (let i = 0; i < 4; i++) { const w = box(T, 0.24, 0.015, 0.035, tools, 0.2 + i * 0.06, 0.84, 0.18 - i * 0.05); w.rotation.y = 0.3 + i * 0.4; } }
  const watch = stopwatch(); S.add(watch); S.userData.props = { watch };
  sun(S, [38, 62, 30], 26, { color: '#ffd9a8', i: 3.1, map: 4096 }); S.userData.sun.shadow.radius = 3.5;
  // v5 look: softer contrast, milky lifted blacks, warm haze and a whole-picture glow (closer to the reference's dreamy light)
  S.userData.look = { sky: true, skyCols: [[0.72, 0.84, 0.97], [0.33, 0.57, 0.92]], clouds: 0.6, env: true, hemi: ['#d6e4ff', '#b09478', 1.3], fog: ['#e9e4dc', 14, 120],
    sat: 0.98, expo: 1.1, bloom: 0.45, ink: 1.8, inkMix: 0.42, ao: 0.4, tone: 1, gain: '#fff4e8', inkFar: 90, curve: 0.06, glow: 0.22, lift: 0.045, liftCol: '#6a5a52' };
  return S;
}

export { pbr, box, cyl, blob, tree, pole, cable, grassTex, mesh, mat, R, rr };
