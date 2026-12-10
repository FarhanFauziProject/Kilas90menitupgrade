// "Klub MU = Berapa Dapur MBG?" — three worlds, built as realistic as the engine allows (PBR, real textures, soft light):
//  dapur:   the inside of an MBG kitchen (SPPG) in Bandung: stainless prep tables full of ompreng (rice, chicken, vegetables, tempe, banana),
//           a gas range with huge woks, a rice steamer, white wall tiles, epoxy floor, fluorescent tubes, a whiteboard (prop 'board'),
//           a desk calculator (prop 'calc');
//  kota:    from the air: kitchen buildings appearing one by one over the fields until there are 29.467 (prop 'field', billboard 'count');
//  stadion: an empty stadium in red (Old Trafford-like, no club logos): the pitch fills with ompreng (prop 'heap'), the big screen counts
//           (prop 'screen'), a second stadium grows beside it (prop 'twin'). Facts: ../../FACTS.md.
import * as THREE from '../lib/three.module.js';
import { mat, mesh, canvasTex, textPlane, redraw, sun, rng } from './util.js';
import { pbr, box, cyl } from './gang.js';
import { omprengGeo, steelMat, riceGrains } from './ompreng.js';
import { put, inst, pbrA, hasAset, img } from './aset.js';

const SANS = (w, px) => `${w} ${Math.round(px)}px Manrope, sans-serif`, MONT = (w, px) => `${w} ${Math.round(px)}px Montserrat, sans-serif`;
const fmt = (n) => Math.round(n).toLocaleString('id-ID');
const steel = () => steelMat({ rough: 0.3, rep: [6, 60] });
const brushed = () => steelMat({ color: '#d3d7db', rough: 0.42, rep: [6, 60] });

// ---------- the ompreng (a stainless five-compartment food tray, 36 x 27 cm) and its food, as a top texture ----------
export function foodTex(seed = 3) { return canvasTex(512, 384, (g, w, h) => { const r = rng(seed);
  g.fillStyle = '#cfd4d9'; g.fillRect(0, 0, w, h);
  const cell = (x, y, cw, ch, base) => { const gr = g.createLinearGradient(x, y, x, y + ch); gr.addColorStop(0, '#aeb4ba'); gr.addColorStop(1, '#e2e6ea'); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.fillStyle = base; g.beginPath(); g.roundRect(x + 8, y + 8, cw - 16, ch - 16, 14); g.fill(); };
  // rice (big left cell): grain speckle
  cell(14, 14, 240, 356, '#f4f1e8'); for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#e4dfd2'; g.fillRect(24 + r() * 220, 24 + r() * 336, 4, 2); }
  // chicken (fried, top middle)
  cell(266, 14, 232, 170, '#7a4520'); for (let i = 0; i < 3; i++) { const x = 300 + i * 62 + r() * 10, y = 60 + r() * 40; const gr = g.createRadialGradient(x, y, 4, x, y, 40); gr.addColorStop(0, '#c98a3e'); gr.addColorStop(1, '#8a4c1c'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 38, 28, r() * 3, 0, 7); g.fill(); }
  // vegetables (green), tempe (tan), banana (yellow)
  cell(266, 196, 112, 174, '#3f7a2a'); for (let i = 0; i < 90; i++) { g.fillStyle = ['#4f9a33', '#2f6a20', '#6db244', '#e07a2a'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(280 + r() * 84, 212 + r() * 142, 9, 5, r() * 3, 0, 7); g.fill(); }
  cell(386, 196, 112, 82, '#b8894a'); for (let i = 0; i < 4; i++) { g.fillStyle = '#d6a860'; g.fillRect(398 + i * 23, 210, 18, 54); }
  cell(386, 288, 112, 82, '#e8d27a'); g.fillStyle = '#f3dc5a'; g.beginPath(); g.ellipse(442, 329, 46, 16, -0.2, 0, 7); g.fill(); g.fillStyle = '#5a4020'; g.fillRect(486, 318, 6, 8);
}); }
const TRAY_G = (() => { const g = new THREE.BoxGeometry(0.36, 0.035, 0.27); g.translate(0, 0.0175, 0); return g; })();
const FOOD_G = (() => { const g = new THREE.PlaneGeometry(0.35, 0.26); g.rotateX(-Math.PI / 2); g.translate(0, 0.0362, 0); return g; })();
const RICE_G = (() => { const g = new THREE.SphereGeometry(0.07, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); const P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = 1 + 0.05 * Math.sin(v.x * 300) * Math.sin(v.z * 260 + 1) + 0.03 * Math.sin(v.y * 500); P.setXYZ(i, v.x * n, v.y * n, v.z * n); } g.computeVertexNormals(); g.scale(0.9, 0.55, 1.3); g.translate(-0.075, 0.034, 0); return g; })();
// a set of instanced ompreng (tray + food top + a rice dome), placed by matrices
export function trays(mats, o = {}) { const G = new THREE.Group(), n = mats.length, lod = o.lod || 'mid';
  const add = (geo, m, list) => { const I = new THREE.InstancedMesh(geo, m, list.length); list.forEach((M, i) => I.setMatrixAt(i, M)); I.castShadow = !o.noShadow; I.receiveShadow = true; G.add(I); return I; };
  if (lod === 'lo') {   // far away (the heap on the pitch): a box with the food painted on top
    const tm = new THREE.MeshStandardMaterial({ color: '#e6e8ea', metalness: 0.6, roughness: 0.28 }), fm = new THREE.MeshStandardMaterial({ map: foodTex(o.seed || 3), roughness: 0.55 });
    add(TRAY_G, tm, mats); if (!o.empty) add(FOOD_G, fm, mats); G.userData.inst = G.children; return G; }
  const OG = omprengGeo(lod === 'hero' ? 200 : 56);
  add(OG.tray, steelMat(), mats); if (o.empty) { G.userData.inst = G.children; return G; }
  add(OG.food, new THREE.MeshStandardMaterial({ map: foodTex(o.seed || 3), roughness: 0.62, bumpMap: crumbTex(), bumpScale: 0.6 }), mats);
  if (o.rich) { const r = rng(o.seed || 3), each = (geo, m, f) => { const L = []; for (let i = 0; i < n; i++) for (const q of f) L.push(mats[i].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(q.rx || 0, (q.ry || 0) + (r() - 0.5) * 0.5, q.rz || 0)), new THREE.Vector3(...(q.s || [1, 1, 1]))))); return add(geo, m, L); };
    each(CHICK_G, CHICK_M, [{ p: [0.06, 0.013, -0.072] }, { p: [0.125, 0.013, -0.058], ry: 1.2 }]);
    each(TEMPE_G, new THREE.MeshStandardMaterial({ color: '#c99a55', roughness: 0.8, bumpMap: crumbTex(), bumpScale: 2 }), [{ p: [0.131, 0.012, 0.018] }, { p: [0.131, 0.014, 0.044], rz: 0.08 }]);
    const leaves = []; for (let j = 0; j < 12; j++) leaves.push({ p: [0.02 + (j % 3) * 0.026 + (r() - 0.5) * 0.01, 0.02 + (j % 2) * 0.005, 0.022 + Math.floor(j / 3) * 0.026], ry: j * 1.7 });
    each(LEAF_G, new THREE.MeshStandardMaterial({ color: '#3f8f2a', roughness: 0.45 }), leaves); each(LEAF_G, new THREE.MeshStandardMaterial({ color: '#7ab83e', roughness: 0.5 }), leaves.slice(0, 6).map((q) => ({ p: [q.p[0] + 0.01, q.p[1] + 0.006, q.p[2] - 0.01], ry: q.ry + 1 })));
    each(CARROT_G, new THREE.MeshStandardMaterial({ color: '#e8722a', roughness: 0.5 }), [0, 1, 2, 3, 4].map((j) => ({ p: [0.024 + j * 0.013, 0.028, 0.04 + (j % 2) * 0.03], ry: j })));
    if (hasAset('pisang_scan')) { const L = []; for (let i = 0; i < n; i++) L.push(mats[i].clone().multiply(M4(0.131, 0.006, 0.096, 0.25 + (r() - 0.5) * 0.2, 1))); G.add(inst(new THREE.Group(), 'pisang_scan', L, { w: 0.1 })); }
    else each(BAN_G, new THREE.MeshStandardMaterial({ color: '#f2d24e', roughness: 0.5 }), [{ p: [0.131, 0.02, 0.096], ry: 0.2 }]);
    if (lod === 'hero') { const L = []; for (let i = 0; i < n; i++) for (const g of riceGrains(2600, i + 1)) L.push(mats[i].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(g[0], g[1], g[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(g[4], g[3], g[5])), new THREE.Vector3(1, 1, 1))));
      const gr = add(GRAIN_G, new THREE.MeshStandardMaterial({ color: '#fbf8f0', roughness: 0.42 }), L); gr.castShadow = false; } }
  G.userData.inst = G.children; return G; }
const GRAIN_G = (() => { const g = new THREE.CapsuleGeometry(0.0011, 0.0042, 2, 6); g.rotateZ(Math.PI / 2); return g; })();
function riceBump() { const t = canvasTex(256, 256, (g, w, h) => { const r = rng(8); g.fillStyle = '#606060'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3.14); g.fillStyle = r() < 0.5 ? '#ffffff' : '#c8c8c8'; g.beginPath(); g.ellipse(0, 0, 5, 2.2, 0, 0, 7); g.fill(); g.restore(); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }
function crumbTex() { const t = canvasTex(256, 256, (g, w, h) => { const r = rng(4); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = Math.floor(r() * 255); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); } }); t.colorSpace = THREE.NoColorSpace; return t; }
// fried chicken: a lumpy ellipsoid with a crumb crust; tempe slices; a vegetable mound; a banana
const CHICK_G = (() => { const g = new THREE.SphereGeometry(0.045, 20, 14); const P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = 1 + 0.12 * Math.sin(v.x * 140) * Math.sin(v.y * 160 + 1) * Math.sin(v.z * 120 + 2); P.setXYZ(i, v.x * 1.3 * n, Math.max(0, v.y) * 0.75 * n, v.z * 0.9 * n); } g.computeVertexNormals(); return g; })();
const CHICK_M = new THREE.MeshStandardMaterial({ color: '#9c5a1e', roughness: 0.5, bumpScale: 12 });
const TEMPE_G = (() => { const g = new THREE.BoxGeometry(0.07, 0.016, 0.03); g.translate(0, 0.008, 0); return g; })();
const LEAF_G = (() => { const g = new THREE.SphereGeometry(0.018, 10, 6); g.scale(1.3, 0.35, 0.8); return g; })(), CARROT_G = (() => { const g = new THREE.BoxGeometry(0.012, 0.006, 0.012); return g; })();
const VEG_G = (() => { const g = new THREE.SphereGeometry(0.045, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.4, 1.3); return g; })();
const BAN_G = (() => { const g = new THREE.CapsuleGeometry(0.014, 0.08, 4, 10); g.rotateZ(Math.PI / 2); g.scale(1, 1, 1); return g; })();
const M4 = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));

// ---------- wall tiles (20 x 20 cm, white, grey grout) with a bump ----------
function tileTex(col = '#f3f4f2', grout = '#b9bcb8') { return canvasTex(512, 512, (g, w, h) => { const r = rng(5); g.fillStyle = grout; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 240 + Math.floor(r() * 12); g.fillStyle = col === '#f3f4f2' ? `rgb(${v},${v + 1},${v - 2})` : col; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122); } }, { repeat: [1, 1] }); }
function tileBump() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }); }
function tileMat(rep) { const t = tileTex(), b = tileBump(); for (const x of [t, b]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rep); } b.colorSpace = THREE.NoColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.2, roughness: 0.18, metalness: 0 }); }

// ---------- boards ----------
// the whiteboard: modes hook (MU = ? DAPUR), cta (A/B/C guesses), sum (the working), poll
export function boardDraw(p) { return (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, h * (0.1 + i * 0.12) + Math.sin(i) * 4); g.lineTo(w, h * (0.12 + i * 0.12)); g.stroke(); }
  const blue = '#1d3fb0', red = '#c8231a', k = p.k ?? 1; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (p.mode === 'hook') { g.fillStyle = blue; g.font = MONT(900, h * 0.16); g.fillText('1 KLUB MU', w / 2, h * 0.24); g.fillStyle = '#222'; g.font = MONT(900, h * 0.15); g.fillText('=', w / 2, h * 0.45); g.fillStyle = red; g.font = MONT(900, h * 0.2); g.fillText('? DAPUR MBG', w / 2, h * 0.7); }
  if (p.mode === 'cta' || p.mode === 'poll') { const poll = p.mode === 'poll';
    g.fillStyle = '#222'; g.font = MONT(900, h * 0.11); g.fillText(poll ? 'KAMU PILIH:' : 'TEBAK:', w / 2, h * 0.13);
    const rows = poll ? [['A', 'BELI MU'], ['B', 'BANGUN 29.467 DAPUR'], ['C', 'MU MASAK DI DAPUR UJANG']] : [['A', '300'], ['B', '3.000'], ['C', '30.000']];
    rows.forEach(([a, b], i) => { if (poll && (p.n ?? 3) <= i) return; const y = h * (0.34 + i * 0.2), hi = poll && p.pick === i; if (hi) { g.fillStyle = '#ffd84a'; g.fillRect(w * 0.06, y - h * 0.085, w * 0.88, h * 0.17); }
      g.fillStyle = red; g.font = MONT(900, h * 0.12); g.textAlign = 'left'; g.fillText(a, w * 0.1, y); g.fillStyle = blue; g.font = MONT(900, poll ? h * 0.085 : h * 0.12); g.fillText(b, w * (poll ? 0.2 : 0.3), y); g.textAlign = 'center'; });
    if (!poll && k > 0) { g.globalAlpha = Math.min(1, k); g.fillStyle = red; g.font = MONT(900, h * 0.085); g.fillText('TULIS DI KOMENTAR ↓', w / 2, h * 0.92); g.globalAlpha = 1; } }
  if (p.mode === 'sum') { const L = [['MU (FORBES 2026) = US$7,2 M', '', blue], ['= Rp132,6 TRILIUN', '', red], ['1 DAPUR = Rp4,5 MILIAR', '', '#222'], ['= 29.467 DAPUR', '', red]];
    L.forEach(([a, b, c], i) => { if (k * 4 < i + 0.2) return; g.fillStyle = c; g.font = MONT(900, i % 2 ? h * 0.12 : h * 0.085); g.fillText(a + (b ? '  ' + b : ''), w / 2, h * (0.15 + i * 0.22)); }); }
  g.strokeStyle = '#9aa0a6'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); }; }
// the desk calculator's LCD: grows digit by digit
function calcDraw(p) { return (g, w, h) => { g.fillStyle = '#b9c4a8'; g.fillRect(0, 0, w, h); const s = String(p.v ?? '0'); g.fillStyle = '#20261c'; let fs = h * 0.6; g.font = `700 ${fs}px "Courier New", monospace`; const tw = g.measureText(s).width; if (tw > w * 0.92) { fs *= w * 0.92 / tw; g.font = `700 ${fs}px "Courier New", monospace`; } g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(s, w * 0.96, h * 0.56);
  g.font = `700 ${h * 0.16}px Manrope`; g.textAlign = 'left'; g.fillText(p.unit || '', w * 0.04, h * 0.16); }; }
// the wall sign
// the SPPG signboard (navy + gold like the real ones) with the Badan Gizi Nasional logo (aset3d/logo, Wikimedia Commons, public domain insignia)
function logoAt(g, cx, cy, R) { const im = img('logo/bgn_2024.png'); if (im) { g.drawImage(im, cx - R, cy - R * im.height / im.width, R * 2, R * 2 * im.height / im.width); return; }
  g.fillStyle = '#cfe6ef'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
function signDraw(g, w, h) {
  g.fillStyle = '#0f2347'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
  logoAt(g, h * 0.62, h / 2, h * 0.37);
  const x0 = h * 1.12; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.34); g.fillText('DAPUR MBG', x0, h * 0.34);
  g.fillStyle = '#e3c06a'; g.font = SANS(800, h * 0.11); g.fillText('SATUAN PELAYANAN PEMENUHAN GIZI · BANDUNG', x0, h * 0.62);
  g.fillStyle = '#cfe6ef'; g.font = SANS(700, h * 0.1); g.fillText('BADAN GIZI NASIONAL · 3.000 PORSI / HARI', x0, h * 0.8); }
// the big facade sign of an SPPG building (outside)
export function sppgFacade(g, w, h) {
  g.fillStyle = '#0f2347'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a24a'; g.fillRect(0, h * 0.9, w, h * 0.1); g.fillRect(0, 0, w, h * 0.04);
  logoAt(g, h * 0.52, h * 0.47, h * 0.36);
  const x0 = h * 1.0; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.2); g.fillText('SATUAN PELAYANAN PEMENUHAN GIZI', x0, h * 0.3);
  g.fillStyle = '#e3c06a'; g.font = MONT(900, h * 0.17); g.fillText('SPPG BANDUNG · DAPUR MBG', x0, h * 0.56);
  g.fillStyle = '#cfe6ef'; g.font = SANS(800, h * 0.1); g.fillText('BADAN GIZI NASIONAL REPUBLIK INDONESIA', x0, h * 0.77); }

// ================= the kitchen =================
export const ASET_MODELS = ['rollershutter_door', 'exterior_aircon_unit', 'lemari_stainless', 'kitchen_set_resto', 'pisang_scan', 'plastic_crate_01', 'plastic_crate_03', 'small_lpg_tank', 'steel_frame_shelves_03', 'plastic_container', 'industrial_storage_cart', 'metal_trash_can', 'WetFloorSign_01', 'pot_enamel_01', 'metal_jug'];
export const ASET_TEX = ['factory_brick', 'anti_skid_tiles', 'long_white_tiles', 'white_plaster_02', 'box_profile_metal_sheet', 'concrete_floor_01'];
export const ASET_HDRI = ['newman_cafeteria', 'empty_warehouse_01'];
export function dapur() {
  const S = new THREE.Group(); S.name = 'dapur'; const P = S.userData.props = {}; S.userData.tags = {};
  const X0 = -5, X1 = 5, Z0 = -6.4, Z1 = 3, H = 3.6;
  // floor: grey epoxy with a soft sheen; walls: tiles to 1.8 m, painted plaster above; ceiling
  const floor = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), pbrA('anti_skid_tiles', [(X1 - X0) / 2, (Z1 - Z0) / 2], { color: '#b9bcbf', rough: 0.9, ns: 0.8 }), 0, 0, (Z0 + Z1) / 2); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const wallT = (w, rep) => pbrA('long_white_tiles', [w / 0.9, 1.8 / 0.9], { color: '#ffffff', rough: 0.5 }), plaster = pbrA('white_plaster_02', [3, 1], { color: '#ffffff' });
  const wall = (w, x, z, ry) => { const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    G.add(mesh(new THREE.PlaneGeometry(w, 1.8), wallT(w, [w / 0.8, 1.8 / 0.8]), 0, 0.9, 0)); G.add(mesh(new THREE.PlaneGeometry(w, H - 1.8), plaster, 0, 1.8 + (H - 1.8) / 2, 0));
    G.add(mesh(new THREE.BoxGeometry(w, 0.04, 0.02), mat('#2f7a4a', { roughness: 0.4 }), 0, 1.8, 0.01)); return G; };
  wall(X1 - X0, 0, Z0, 0); wall(Z1 - Z0, X0, (Z0 + Z1) / 2, Math.PI / 2); wall(Z1 - Z0, X1, (Z0 + Z1) / 2, -Math.PI / 2);
  const ceil = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), mat('#f2f2ee', { roughness: 0.9 }), 0, H, (Z0 + Z1) / 2); ceil.rotation.x = Math.PI / 2; S.add(ceil);
  // fluorescent tube fittings in rows (emissive), with a little housing
  const tubeM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 2.2 }), houseM = mat('#e9ebec', { roughness: 0.5, metalness: 0.2 });
  for (let x = -3; x <= 3; x += 3) for (let z = -5; z <= 2; z += 2.4) { box(S, 1.25, 0.06, 0.16, houseM, x, H - 0.04, z); const t = cyl(S, 0.018, 0.018, 1.2, tubeM, x, H - 0.09, z, 8); t.rotation.z = Math.PI / 2; t.castShadow = false; }
  // windows on the left wall (louvred glass, sunlight through them)
  for (const z of [-4.2, -1.4, 1.4]) { const W = new THREE.Group(); W.position.set(X0 + 0.01, 2.35, z); W.rotation.y = Math.PI / 2; S.add(W);
    W.add(mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshStandardMaterial({ color: '#dfeeff', emissive: '#eaf4ff', emissiveIntensity: 1.3, roughness: 0.1 }), 0, 0, 0.005));
    for (let i = 0; i < 6; i++) box(W, 1.6, 0.02, 0.06, mat('#9fb0bc', { metalness: 0.5, roughness: 0.3 }), 0, -0.5 + i * 0.2, 0.03).rotation.x = 0.5; box(W, 1.7, 0.06, 0.08, mat('#e8e8e8'), 0, -0.58, 0.04); box(W, 1.7, 0.06, 0.08, mat('#e8e8e8'), 0, 0.58, 0.04); }
  // ---- prep table 1 (front, Ujang's): stainless, 2.4 x 0.8, ompreng being filled ----
  const table = (x, z, L, D = 0.8) => { const G = new THREE.Group(); G.position.set(x, 0, z); S.add(G); const sm = steel(), bm = brushed();
    box(G, L, 0.04, D, sm, 0, 0.9, 0); box(G, L, 0.12, 0.03, sm, 0, 0.84, D / 2 - 0.015); box(G, L - 0.1, 0.02, D - 0.1, bm, 0, 0.18, 0);
    for (const [a, b] of [[-L / 2 + 0.05, -D / 2 + 0.05], [L / 2 - 0.05, -D / 2 + 0.05], [-L / 2 + 0.05, D / 2 - 0.05], [L / 2 - 0.05, D / 2 - 0.05]]) cyl(G, 0.02, 0.02, 0.88, bm, a, 0.44, b, 10); return G; };
  table(0.2, -1.4, 2.6);
  { const m = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) m.push(M4(-0.85 + i * 0.4 + 0.2, 0.92, -1.58 + j * 0.34, 0, 1)); CHICK_M.bumpMap = crumbTex(); S.add(trays(m, { seed: 3, rich: true, lod: 'hero' })); }
  // pans of food on table 1 (rice, chicken, vegetables) for the line
  const pan = (x, z, col) => { box(S, 0.5, 0.1, 0.32, steel(), x, 0.97, z); box(S, 0.46, 0.02, 0.28, mat(col, { roughness: 0.6 }), x, 1.01, z); };
  pan(-0.95, -1.1, '#f2eee4'); pan(-0.4, -1.1, '#8a5a2a'); pan(0.15, -1.1, '#3f7a2a');
  // ---- prep table 2 (behind): rows of filled ompreng, lids stacked ----
  table(0.2, -3.3, 3.6); { const m = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) m.push(M4(-1.4 + i * 0.4, 0.92, -3.47 + j * 0.34, 0, 1)); S.add(trays(m, { seed: 7 })); }
  // ---- the gas range along the back wall: three burners with big woks, a stainless hood, steam ----
  { const G = new THREE.Group(); G.position.set(2.6, 0, Z0 + 0.5); S.add(G); const sm = brushed();
    box(G, 3.2, 0.7, 0.9, sm, 0, 0.35, 0); box(G, 3.2, 0.05, 0.9, mat('#2b2b2e', { roughness: 0.6 }), 0, 0.72, 0);
    for (const x of [-1.05, 0, 1.05]) { cyl(G, 0.22, 0.22, 0.06, mat('#1c1c1e', { metalness: 0.5, roughness: 0.5 }), x, 0.77, 0, 20);
      const wok = mesh(new THREE.SphereGeometry(0.44, 28, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), new THREE.MeshStandardMaterial({ color: '#2e2b28', metalness: 0.7, roughness: 0.42, side: THREE.DoubleSide }), x, 1.18, 0); G.add(wok);
      const fd = mesh(new THREE.CircleGeometry(0.33, 24), new THREE.MeshStandardMaterial({ map: foodTex(11), roughness: 0.6 }), x, 0.98, 0); fd.rotation.x = -Math.PI / 2; G.add(fd); }
    const hood = box(G, 3.4, 0.5, 1.0, steel(), 0, 2.75, 0.05); hood.castShadow = false; box(G, 3.4, 0.6, 0.05, steel(), 0, 3.3, -0.45); }
  S.userData.steam = [[1.55, 1.1, Z0 + 0.5], [2.6, 1.1, Z0 + 0.5], [3.65, 1.1, Z0 + 0.5]];
  // ---- rice steamer cabinet (back left), sacks of rice, blue delivery crates ----
  { const G = new THREE.Group(); G.position.set(-4.3, 0, Z0 + 0.55); S.add(G); box(G, 0.8, 1.8, 0.7, steel(), 0, 0.9, 0); for (let i = 0; i < 6; i++) box(G, 0.7, 0.24, 0.02, brushed(), 0, 0.22 + i * 0.28, 0.36); box(G, 0.5, 0.06, 0.04, mat('#222'), 0, 1.65, 0.37); }
  for (let i = 0; i < 4; i++) { const s = box(S, 0.5, 0.22, 0.75, mat(i % 2 ? '#eae2cc' : '#e4dbc2', { roughness: 0.95 }), -3.1 + (i % 2) * 0.05, 0.11 + Math.floor(i / 2) * 0.22, Z0 + 0.6 + (i % 2) * 0.55); s.rotation.y = 0.1 * i; }
  if (hasAset('plastic_crate_01')) { for (let i = 0; i < 9; i++) put(S, i % 3 ? 'plastic_crate_01' : 'plastic_crate_03', { w: 0.6, x: X1 - 0.45, y: (i % 4) * 0.33, z: -4.4 + Math.floor(i / 4) * 0.5, ry: Math.PI / 2 + (i % 2) * 0.05 }); }
  else { const crate = mat('#1f5fc0', { roughness: 0.45 }); for (let i = 0; i < 9; i++) box(S, 0.6, 0.32, 0.42, crate, X1 - 0.5, 0.17 + (i % 5) * 0.33, -4.4 + Math.floor(i / 5) * 0.5); }
  // ---- the real-world clutter of a working SPPG kitchen (aset3d, CC0 Poly Haven / CC-BY Sketchfab) ----
  const lpg = (m) => { const c = m.clone(); c.color.set('#2f62b8'); c.map = null; c.roughness = 0.42; c.metalness = 0.35; return c; };
  for (const [x, z] of [[0.95, Z0 + 1.15], [1.4, Z0 + 1.2], [4.35, Z0 + 1.15]]) put(S, 'small_lpg_tank', { h: 0.62, x, z, ry: x * 2, mat: lpg });
  put(S, 'steel_frame_shelves_03', { h: 1.9, x: -3.2, z: Z1 - 0.45, ry: Math.PI, tint: '#d8d8d8' });
  for (const [x, y] of [[-3.8, 0.26], [-3.2, 0.26], [-2.7, 0.26], [-3.5, 1.0], [-2.9, 1.0]]) put(S, 'plastic_container', { w: 0.5, x, y, z: Z1 - 0.45, ry: Math.PI });
  put(S, 'industrial_storage_cart', { h: 0.95, x: 3.1, z: -1.2, ry: -Math.PI / 2, mat: (m) => { const c = m.clone(); c.color.set('#c9ccd0'); c.map = null; c.metalness = 0.8; c.roughness = 0.35; return c; } });
  put(S, 'metal_trash_can', { h: 0.7, x: -4.45, z: -1.0, ry: 0.3 });
  put(S, 'WetFloorSign_01', { h: 0.62, x: 2.3, z: 1.6, ry: -0.6 });
  put(S, 'pot_enamel_01', { h: 0.4, x: 3.95, y: 0.92, z: -1.2, mat: (m) => { const c = m.clone(); c.color.set('#e8eaec'); c.map = null; c.metalness = 1; c.roughness = 0.25; return c; } });
  put(S, 'metal_jug', { h: 0.3, x: 3.6, y: 0.92, z: -1.0 });
  // left wall under the windows: a long stainless counter with the cookware set on it
  { const st = (m) => { const c = steelMat({ rough: 0.3, rep: [4, 30] }); return c; };
    put(S, 'lemari_stainless', { d: 4.4, x: X0 + 0.35, z: -1.4, mat: st });
    put(S, 'kitchen_set_resto', { w: 2.2, x: X0 + 0.4, y: 0.92, z: -1.6, ry: Math.PI / 2 }); }
  // the ceiling: a long exhaust duct over the range and table 2
  { const dm = steelMat({ rough: 0.35, rep: [2, 20] }); const d1 = box(S, 0.5, 0.4, 0.5, dm, 2.6, H - 0.2, Z0 + 0.45); d1.castShadow = false; const d2 = box(S, 6.5, 0.36, 0.42, dm, -0.6, H - 0.22, Z0 + 0.5); d2.castShadow = false;
    for (let x = -3.6; x <= 2.4; x += 1.2) box(S, 0.03, 0.42, 0.48, dm, x, H - 0.22, Z0 + 0.5).castShadow = false; }
  // big stock pots on the floor by the range, a stack of rice sacks with printed labels, crates of vegetables
  const potM = (m) => { const c = m.clone(); c.color.set('#e4e7ea'); c.map = null; c.metalness = 1; c.roughness = 0.28; return c; };
  for (const [x, z, h] of [[-0.2, Z0 + 0.75, 0.55], [0.45, Z0 + 0.8, 0.45], [-0.75, Z0 + 1.35, 0.38]]) put(S, 'pot_enamel_01', { h, x, z, ry: x * 3, mat: potM });
  { const sack = textPlane(0.42, 0.62, (g, w, h) => { g.fillStyle = '#f1ede2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6b3a'; g.textAlign = 'center'; g.font = MONT(900, h * 0.14); g.fillText('BERAS', w / 2, h * 0.36); g.font = SANS(800, h * 0.06); g.fillText('PREMIUM · 25 KG', w / 2, h * 0.5); g.fillStyle = '#c23b2a'; g.fillRect(w * 0.1, h * 0.62, w * 0.8, h * 0.06); }, { pw: 400, rough: 0.95 });
    for (let i = 0; i < 6; i++) { const sx = -3.9 + (i % 3) * 0.5, sy = 0.11 + Math.floor(i / 3) * 0.22; const sb = box(S, 0.44, 0.2, 0.64, mat('#ece7da', { roughness: 0.95 }), sx, sy, Z0 + 0.55); sb.rotation.y = (i % 2 - 0.5) * 0.08;
      const lb = sack.clone(); lb.rotation.x = -Math.PI / 2; lb.scale.set(0.95, 0.95, 1); lb.position.set(sx, sy + 0.102, Z0 + 0.55); S.add(lb); } }
  { const vegM = [mat('#3f8f2a', { roughness: 0.6 }), mat('#e8722a', { roughness: 0.5 }), mat('#7ab83e', { roughness: 0.6 })];
    for (let i = 0; i < 4; i++) { const x = X1 - 1.3 - (i % 2) * 0.62, z = -4.9 + Math.floor(i / 2) * 0.46; put(S, 'plastic_crate_01', { w: 0.6, x, z, ry: Math.PI / 2 });
      const r = rng(40 + i); for (let k = 0; k < 26; k++) { const v = mesh(new THREE.SphereGeometry(0.045, 10, 8), vegM[i % 3], x + (r() - 0.5) * 0.42, 0.24 + r() * 0.05, z + (r() - 0.5) * 0.3); v.scale.set(1, 0.8, i % 3 === 1 ? 1.8 : 1); S.add(v); } } }
  // wall details: a clock, the SOP hygiene poster, an electrical panel, a wall exhaust fan
  { const clk = textPlane(0.34, 0.34, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, 7); g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = '#222'; g.stroke(); g.fillStyle = '#222';
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(w / 2 + Math.sin(a) * w * 0.4 - 2, h / 2 - Math.cos(a) * h * 0.4 - 6, 4, 12); } g.lineCap = 'round'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + w * 0.2, h / 2 - h * 0.12); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - w * 0.05, h / 2 - h * 0.33); g.stroke(); }, { pw: 400 });
    clk.position.set(0.9, 2.95, Z0 + 0.03); S.add(clk);
    const sop = textPlane(0.6, 0.85, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6b3a'; g.fillRect(0, 0, w, h * 0.16); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = MONT(900, h * 0.07); g.fillText('SOP HIGIENE', w / 2, h * 0.1);
      g.fillStyle = '#222'; g.textAlign = 'left'; g.font = SANS(700, h * 0.045); ['1. Cuci tangan 20 detik', '2. Pakai masker & topi', '3. Sarung tangan saat porsi', '4. Suhu nasi > 60°C', '5. Ompreng dicuci & dikeringkan', '6. Sampel makanan disimpan'].forEach((t, i) => g.fillText(t, w * 0.07, h * (0.27 + i * 0.11))); }, { pw: 600, rough: 0.6 });
    sop.position.set(X1 - 0.02, 1.5, -2.9); sop.rotation.y = -Math.PI / 2; S.add(sop);
    box(S, 0.5, 0.7, 0.14, mat('#d9dcd8', { roughness: 0.5, metalness: 0.3 }), -4.0, 1.95, Z0 + 0.08);
    const fan = new THREE.Group(); fan.position.set(-3.7, 2.75, Z0 + 0.04); S.add(fan); box(fan, 0.5, 0.5, 0.06, mat('#d8d8d4', { roughness: 0.5 }), 0, 0, 0); cyl(fan, 0.2, 0.2, 0.02, mat('#333', { roughness: 0.6 }), 0, 0, 0.035, 24).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const bl = box(fan, 0.36, 0.06, 0.01, mat('#9aa0a6', { metalness: 0.5, roughness: 0.4 }), 0, 0, 0.05); bl.rotation.z = i / 5 * Math.PI; } }
  // ---- shelves of empty ompreng stacks on the right wall ----
  { const G = new THREE.Group(); G.position.set(X1 - 0.35, 0, -1.5); S.add(G); const sm = brushed(); for (const y of [0.4, 1.0, 1.6]) box(G, 0.5, 0.03, 2.4, sm, 0, y, 0); for (const z of [-1.18, 1.18]) for (const x of [-0.23, 0.23]) cyl(G, 0.015, 0.015, 1.8, sm, x, 0.9, z, 8);
    const m = []; for (const y of [0.415, 1.015, 1.615]) for (let i = 0; i < 6; i++) for (let s = 0; s < 8; s++) m.push(M4(0, y + s * 0.012, -1.0 + i * 0.4, Math.PI / 2, 1)); G.add(trays(m, { empty: true, noShadow: true })); }
  // ---- the whiteboard on the back wall (prop 'board') and the green sign above it ----
  { const G = new THREE.Group(); G.position.set(-1.6, 1.75, Z0 + 0.03); S.add(G); box(G, 1.86, 1.16, 0.03, mat('#9aa0a6', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0);
    const b = textPlane(1.8, 1.1, () => {}, { pw: 1400, rough: 0.25 }); b.position.z = 0.02; G.add(b); box(G, 1.6, 0.03, 0.08, mat('#9aa0a6'), 0, -0.6, 0.05);
    let bk = ''; const G0 = G.position.clone(); G.userData.update = (p) => { if (p.p) G.position.set(...p.p); else G.position.copy(G0); G.scale.setScalar(p.s || 1); const key = JSON.stringify({ ...p, p: 0, s: 0 }); if (key !== bk) { bk = key; redraw(b, boardDraw(p)); } }; G.userData.update({ mode: 'hook' }); P.board = G; }
  { const sg = textPlane(2.6, 0.62, signDraw, { pw: 1600, rough: 0.5 }); sg.position.set(-1.6, 2.95, Z0 + 0.03); S.add(sg); }
  // ---- the desk calculator on table 1 (prop 'calc') ----
  { const G = new THREE.Group(); G.position.set(0.85, 0.92, -1.05); G.rotation.y = -0.35; S.add(G); const body = mat('#2a2c30', { roughness: 0.45 });
    box(G, 0.2, 0.03, 0.26, body, 0, 0.015, 0); const top = box(G, 0.2, 0.02, 0.09, body, 0, 0.04, -0.085); top.rotation.x = 0.35;
    const lcd = textPlane(0.17, 0.05, () => {}, { pw: 680, emissive: '#ffffff', ei: 0.35, rough: 0.2 }); lcd.position.set(0, 0.054, -0.088); lcd.rotation.x = -Math.PI / 2 + 0.35; G.add(lcd);
    const keyM = mat('#e9e9e4', { roughness: 0.5 }), opM = mat('#e07a2a', { roughness: 0.5 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) box(G, 0.034, 0.012, 0.028, i === 3 ? opM : keyM, -0.065 + i * 0.043, 0.035, -0.02 + j * 0.04);
    let ck = ''; G.userData.update = (p) => { const key = JSON.stringify(p); if (key !== ck) { ck = key; redraw(lcd, calcDraw(p)); } }; G.userData.update({ v: '0' }); P.calc = G; }
  // ---- a stack of filled ompreng on table 1 (the one Ujang holds up is drawn on his card) and a ladle ----
  cyl(S, 0.012, 0.012, 0.5, brushed(), -1.25, 0.95, -1.25, 6).rotation.z = 1.2;
  sun(S, [-30, 22, 6], 9, { color: '#fff3e2', i: 2.2, map: 4096 });
  S.userData.look = { sky: true, skyCols: [[0.8, 0.88, 0.97], [0.4, 0.6, 0.9]], clouds: 0.5, env: true, hdri: 'empty_warehouse_01', hemi: ['#f4f6ff', '#b8b0a4', 1.55], fog: ['#e9e6e0', 30, 200],
    sat: 0.98, expo: 1.15, bloom: 0.22, ink: 1.4, inkMix: 0.1, ao: 0.55, tone: 1, gain: '#f6f9ff', inkFar: 40, curve: 0.03, glow: 0.06, lift: 0.012, liftCol: '#5a5550' };
  return S;
}

// ================= the field of kitchens (from the air) =================
const N_DAPUR = 29467;
const SIGN_G = (() => { const g = new THREE.BoxGeometry(14.2, 2.8, 0.4); g.translate(0, 5.6, 12.4); return g; })();
// the first kitchen, close up (S15 opens on it): an SPPG building like the real ones: white walls, a navy fascia with the big sign, a zinc roof,
// louvred windows, roller shutters at the loading bay, AC units, a delivery van, plants and a fence; front faces +z, 14 x 24 m
export function sppgBuilding() {
  const G = new THREE.Group(), wall = pbrA('white_plaster_02', [5, 2], { color: '#f4f3ef', flat: true, ns: 0.6 }), wallS = pbrA('white_plaster_02', [8, 2], { color: '#f4f3ef', flat: true, ns: 0.6 });
  const navy = mat('#0f2347', { roughness: 0.55 }), gold = mat('#c9a24a', { roughness: 0.4, metalness: 0.4 }), glass = new THREE.MeshStandardMaterial({ color: '#1b2a36', metalness: 0.2, roughness: 0.08 }), frame = mat('#e9ebee', { roughness: 0.4, metalness: 0.3 });
  box(G, 14, 4.2, 24, wall, 0, 2.1, 0).material = [wallS, wallS, wall, wall, wall, wall];
  box(G, 14.3, 0.35, 24.3, mat('#9a968e', { roughness: 0.9 }), 0, 0.17, 0);
  const roof = mesh(new THREE.ExtrudeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(-7.6, 0); sh.lineTo(7.6, 0); sh.lineTo(0, 2.3); sh.closePath(); return sh; })(), { depth: 25, bevelEnabled: false }), pbrA('box_profile_metal_sheet', [4, 6], { color: '#c4c9ce', flat: true, metal: 0.4, rough: 0.55 }), 0, 4.2, -12.5); G.add(roof);
  box(G, 14.4, 2.9, 0.4, wall, 0, 5.65, 12.75); box(G, 13.6, 2.3, 0.1, navy, 0, 5.6, 12.98); box(G, 13.6, 0.1, 0.14, gold, 0, 4.42, 13.0); box(G, 13.6, 0.1, 0.14, gold, 0, 6.78, 13.0);
  const sg = textPlane(13.2, 2.1, sppgFacade, { pw: 2400, rough: 0.5 }); sg.position.set(0, 5.6, 13.04); G.add(sg);
  // front: glass door with a canopy, windows; side: louvred windows; back corner: the loading bay with roller shutters
  box(G, 2.4, 2.5, 0.08, glass, -3.2, 1.6, 12.02); box(G, 2.6, 0.1, 0.12, frame, -3.2, 2.88, 12.04); box(G, 0.06, 2.5, 0.12, frame, -3.2, 1.6, 12.04);
  box(G, 3.4, 0.14, 1.6, navy, -3.2, 3.2, 12.8);
  for (const x of [1.0, 4.4]) { box(G, 2.4, 1.3, 0.06, glass, x, 2.2, 12.02); box(G, 2.6, 0.08, 0.1, frame, x, 2.88, 12.04); box(G, 2.6, 0.08, 0.1, frame, x, 1.52, 12.04); for (let i = 0; i < 5; i++) box(G, 2.4, 0.04, 0.12, frame, x, 1.65 + i * 0.27, 12.06).rotation.x = 0.5; }
  for (let z = -9; z <= 9; z += 4.5) { box(G, 0.06, 1.2, 2.4, glass, 7.02, 2.4, z); for (let i = 0; i < 5; i++) box(G, 0.12, 0.04, 2.4, frame, 7.05, 1.9 + i * 0.25, z).rotation.z = -0.5; }
  if (hasAset('rollershutter_door')) for (const z of [-6, -9.4]) put(G, 'rollershutter_door', { w: 3.0, x: 7.05, z, ry: Math.PI / 2 });
  if (hasAset('exterior_aircon_unit')) for (const [x, y] of [[5.6, 3.3], [2.6, 3.3]]) put(G, 'exterior_aircon_unit', { w: 1.6, x, y, z: 12.1 });
  // forecourt: paving, a low fence with a gate, potted plants, the delivery van (white box van with the MBG livery)
  const pave = mesh(new THREE.PlaneGeometry(20, 12), pbrA('concrete_floor_01', [5, 3], { color: '#ffffff', flat: true }), 0, 0.02, 18); pave.rotation.x = -Math.PI / 2; pave.castShadow = false; G.add(pave);
  for (let x = -9.5; x <= 9.5; x += 0.25) if (Math.abs(x) > 2.2) box(G, 0.05, 1.1, 0.05, mat('#2a2d33', { metalness: 0.6, roughness: 0.4 }), x, 0.55, 24);
  box(G, 19, 0.06, 0.06, mat('#2a2d33', { metalness: 0.6, roughness: 0.4 }), 0, 1.08, 24); box(G, 19, 0.4, 0.3, mat('#d8d4cc', { roughness: 0.9 }), 0, 0.2, 24);
  const plant = (x, z) => { cyl(G, 0.3, 0.25, 0.5, mat('#3a3a3a', { roughness: 0.8 }), x, 0.25, z, 12); const r = rng(Math.round(x * 10 + z)); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.28, 10, 8), mat(i % 2 ? '#2f6e2a' : '#3f8a34', { roughness: 0.7 }), x + (r() - 0.5) * 0.4, 0.75 + r() * 0.5, z + (r() - 0.5) * 0.4); l.scale.set(1, 1.3, 1); G.add(l); } };
  for (const x of [-6.2, -0.4, 6.4]) plant(x, 12.9);
  { const V = new THREE.Group(); V.position.set(4.2, 0, 18.5); V.rotation.y = -0.35; G.add(V); const white = mat('#f4f4f2', { roughness: 0.35, metalness: 0.1 }), dark = mat('#1a1c20', { roughness: 0.6 });
    box(V, 2.0, 2.2, 3.6, white, 0, 1.5, -0.6); box(V, 1.9, 1.5, 1.5, white, 0, 1.15, 1.9); box(V, 1.8, 0.7, 0.05, glass, 0, 1.55, 2.66).rotation.x = -0.3;
    for (const [x, z] of [[-0.85, 1.7], [0.85, 1.7], [-0.85, -1.7], [0.85, -1.7]]) cyl(V, 0.36, 0.36, 0.26, dark, x, 0.36, z, 16).rotation.z = Math.PI / 2;
    for (const sd of [-1, 1]) { const lv = textPlane(3.2, 1.6, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f2347'; g.fillRect(0, h * 0.72, w, h * 0.28); logoAt(g, h * 0.36, h * 0.36, h * 0.28);
        g.fillStyle = '#0f2347'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = MONT(900, h * 0.22); g.fillText('MAKAN BERGIZI', h * 0.75, h * 0.26); g.fillText('GRATIS', h * 0.75, h * 0.5);
        g.fillStyle = '#ffffff'; g.font = SANS(800, h * 0.12); g.fillText('SPPG BANDUNG · PENGANTARAN', w * 0.06, h * 0.86); }, { pw: 1000, rough: 0.4 });
      lv.position.set(sd * 1.01, 1.55, -0.6); lv.rotation.y = sd * Math.PI / 2; G.add(lv); V.add(lv); } }
  return G; }
export function kota() {
  const S = new THREE.Group(); S.name = 'kota'; const P = S.userData.props = {};
  // terrain: rice fields and green, a procedural photo-ish texture, very large
  const fieldT = canvasTex(1024, 1024, (g, w, h) => { const r = rng(21); g.fillStyle = '#5f7f3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, sw = 40 + r() * 120, sh = 30 + r() * 90; g.fillStyle = ['#6f9440', '#7fa64a', '#577a33', '#8a9a50', '#6a8a3a', '#9aa860'][Math.floor(r() * 6)]; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.3); g.fillRect(-sw / 2, -sh / 2, sw, sh); g.restore(); }
    g.strokeStyle = 'rgba(80,70,50,.35)'; g.lineWidth = 2; for (let i = 0; i < 60; i++) { g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); } }, { repeat: [40, 40] });
  const ground = mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ map: fieldT, roughness: 1 }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; S.add(ground);
  // the kitchens: one building (14 x 24 m, white walls, a grey zinc roof, a green band) instanced on a jittered grid, ordered by distance from the first one,
  // so 'count' grows outward; roads between the blocks
  const bodyG = new THREE.BoxGeometry(14, 4.2, 24); bodyG.translate(0, 2.1, 0);
  const roofG = (() => { const sh = new THREE.Shape(); sh.moveTo(-7.4, 0); sh.lineTo(7.4, 0); sh.lineTo(0, 2.3); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 24.8, bevelEnabled: false }); g.translate(0, 4.2, -12.4); return g; })();
  const bandG = new THREE.BoxGeometry(14.05, 0.6, 24.05); bandG.translate(0, 3.2, 0);
  const pts = []; const r = rng(4), SP = 44, NN = Math.ceil(Math.sqrt(N_DAPUR) / 2) + 2;
  for (let i = -NN; i <= NN; i++) for (let j = -NN; j <= NN; j++) { const x = i * SP + (r() - 0.5) * 12, z = j * SP * 1.25 + (r() - 0.5) * 12; pts.push([x, z, Math.hypot(x, z * 0.9) + r() * 20, (r() - 0.5) * 0.25]); }
  pts.sort((a, b) => a[2] - b[2]); pts[0] = [0, 0, 0, 0]; const n = Math.min(N_DAPUR, pts.length);
  const I = []; for (const [geo, m] of [[bodyG, mat('#eceae4', { roughness: 0.8 })], [roofG, new THREE.MeshStandardMaterial({ color: '#8d969e', metalness: 0.55, roughness: 0.45 })], [bandG, mat('#0f2347', { roughness: 0.6 })], [SIGN_G, new THREE.MeshStandardMaterial({ map: canvasTex(1024, 256, sppgFacade), roughness: 0.6 })]]) {
    const M = new THREE.InstancedMesh(geo, m, n); for (let k = 0; k < n; k++) { const [x, z, , ry] = pts[k]; M.setMatrixAt(k, k === 0 ? M4(0, -50, 0, 0, 0.001) : M4(x, 0, z, ry, 1)); } M.castShadow = true; M.receiveShadow = true; M.count = 1; S.add(M); I.push(M); }
  S.add(sppgBuilding());
  // roads: a grey grid
  const roadM = mat('#6d6a64', { roughness: 0.95 }); for (let i = -NN; i <= NN; i++) { const a = mesh(new THREE.PlaneGeometry(8, NN * 2 * SP * 1.25), roadM, i * SP + SP / 2, 0.05, 0); a.rotation.x = -Math.PI / 2; a.castShadow = false; S.add(a); }
  // the counter billboard on a pylon near the first kitchen
  const bb = textPlane(36, 14, () => {}, { pw: 1600, rough: 0.5, double: true }); bb.position.set(0, 26, -30); S.add(bb); box(S, 1.2, 19, 1.2, mat('#5a5f66', { metalness: 0.5, roughness: 0.4 }), 0, 9.5, -30.6); box(S, 37, 15, 0.6, mat('#2b2b30'), 0, 26, -30.4);
  let bk = ''; bb.userData.update = (p) => { const key = JSON.stringify(p); if (key === bk) return; bk = key; redraw(bb, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h * 0.22);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = MONT(900, h * 0.13); g.fillText('NILAI KLUB MU = Rp132,6 TRILIUN', w / 2, h * 0.11);
    g.fillStyle = '#1d3fb0'; g.font = MONT(900, h * 0.42); g.fillText(fmt(p.n || 1), w / 2, h * 0.55); g.fillStyle = '#222'; g.font = MONT(900, h * 0.14); g.fillText('DAPUR MBG  (Rp4,5 MILIAR / DAPUR)', w / 2, h * 0.86); }); };
  bb.userData.update({ n: 1 }); P.count = bb;
  const field = new THREE.Group(); S.add(field); field.userData.update = (p) => { const c = Math.max(1, Math.min(n, Math.round(p.n || 1))); for (const M of I) M.count = c; }; P.field = field;
  sun(S, [-300, 380, 200], 120, { color: '#fff0d8', i: 3.0, map: 4096, far: 4000 });
  S.userData.look = { sky: true, skyCols: [[0.86, 0.9, 0.96], [0.36, 0.58, 0.9]], clouds: 0.55, env: true, hemi: ['#dbe6ff', '#8a8a6a', 1.25], fog: ['#dfe4e8', 300, 2600],
    sat: 1.0, expo: 1.12, bloom: 0.2, ink: 1.2, inkMix: 0.06, ao: 0.4, tone: 1, gain: '#fffaf2', inkFar: 300, curve: 0.03, glow: 0.07, lift: 0.01, liftCol: '#5a5550' };
  return S;
}

// ================= the stadium in red (no club marks) =================
function seatTex(col = '#b3121b') { return canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#5b5f66'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = 0; i < 32; i++) { const x = i * 16, y = r * 32; g.fillStyle = col; g.fillRect(x + 2, y + 6, 12, 14); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 2, y + 18, 12, 4); } }, { repeat: [1, 1] }); }
function stand(len, rows, rowD, rowH, col, label, kids) {   // a stand along x, rising toward -z; seats as a texture on stepped tiers; a cantilever roof with white trusses
  const G = new THREE.Group(); const st = seatTex(col); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(len / 8, 1);
  const tierM = new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 }), concrete = pbr('concrete', [len / 6, 1], { color: '#b9b7b0' });
  for (let r = 0; r < rows; r++) { const tier = mesh(new THREE.BoxGeometry(len, rowH, rowD), concrete, 0, rowH / 2 + r * rowH, -r * rowD); G.add(tier);
    const seats = mesh(new THREE.PlaneGeometry(len, rowD * 0.9), tierM, 0, (r + 1) * rowH + 0.01, -r * rowD); seats.rotation.x = -Math.PI / 2 + 0.25; seats.castShadow = false; G.add(seats); }
  const top = rows * rowH, back = -rows * rowD; { const hb = Math.min(7, top * 0.45), hc = top + 6 - hb;   // outside: red brick plinth, light grey ribbed cladding above, a red band (the Old Trafford look)
    G.add(mesh(new THREE.BoxGeometry(len, hb, 1), pbrA('factory_brick', [len / 3, hb / 3], { color: '#c98a7a' }), 0, hb / 2, back - 0.5));
    G.add(mesh(new THREE.BoxGeometry(len, hc, 1), pbrA('box_profile_metal_sheet', [len / 4, hc / 4], { color: '#dfe3e8', flat: true, metal: 0.5, rough: 0.45 }), 0, hb + hc / 2, back - 0.5));
    G.add(mesh(new THREE.BoxGeometry(len, 0.9, 1.1), mat('#c4101c', { roughness: 0.5 }), 0, hb + 0.45, back - 0.5)); G.add(mesh(new THREE.BoxGeometry(len, 0.6, 1.1), mat('#c4101c', { roughness: 0.5 }), 0, top + 5.7, back - 0.5)); }
  const roofM = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }); const roof = mesh(new THREE.PlaneGeometry(len, rows * rowD + 10), roofM, 0, top + 9, back / 2 + 2); roof.rotation.x = -Math.PI / 2 - 0.05; G.add(roof);
  const truss = mat('#f4f4f4', { roughness: 0.4 }); for (let x = -len / 2; x <= len / 2; x += 12) { const b = mesh(new THREE.BoxGeometry(0.5, 0.9, rows * rowD + 10), truss, x, top + 9.6, back / 2 + 2); G.add(b); }
  if (label) { const t = textPlane(len * 0.6, rows * rowD * 0.3, (g, w, h) => { g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h * 0.55); }, { pw: 2048 });
    t.position.set(0, top * 0.55 + 0.4, back * 0.55); t.rotation.x = -Math.atan2(rowH, rowD); G.add(t); }
  if (kids) { const per = [], r = rng(len + rows); for (let row = 0; row < rows; row++) for (let x = -len / 2 + 0.4; x < len / 2 - 0.4; x += 0.55) per.push([x + (r() - 0.5) * 0.08, (row + 1) * rowH + 0.01, -row * rowD - rowD * 0.15, r()]);
    const n = per.length, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), K = new THREE.Group(); K.visible = false;
    const part = (geo, m, f) => { const I = new THREE.InstancedMesh(geo, m, n); per.forEach(([x, y, z, q], i) => { const [dx, dy, dz, sc] = f(q); I.setMatrixAt(i, M.compose(V.set(x + dx, y + dy, z + dz), Q, S1.setScalar(sc))); }); I.castShadow = false; I.receiveShadow = true; K.add(I); return I; };
    part(KID.shirt, mat('#f4f4f2', { roughness: 0.8 }), (q) => [0, 0.36 + q * 0.04, 0, 1 + q * 0.12]);
    part(KID.shorts, mat('#b3121b', { roughness: 0.8 }), (q) => [0, 0.12, 0.08, 1 + q * 0.12]);
    const hd = part(KID.head, mat('#ffffff', { roughness: 0.7 }), (q) => [0, 0.64 + q * 0.06, 0, 1 + q * 0.1]); const skins = ['#c68a5e', '#d9a57a', '#b87a50', '#e0b48a'].map((c) => new THREE.Color(c)); per.forEach((_, i) => hd.setColorAt(i, skins[i % 4]));
    part(KID.hair, mat('#17120f', { roughness: 0.9 }), (q) => [0, 0.67 + q * 0.06, -0.01, 1 + q * 0.1]);
    part(KID.tray, mat('#dfe3e7', { metalness: 0.85, roughness: 0.25 }), (q) => [0, 0.3 + q * 0.04, 0.17, 1]);
    G.add(K); G.userData.kids = K; }
  return G; }
const KID = { shirt: (() => { const g = new THREE.CapsuleGeometry(0.13, 0.18, 4, 10); g.scale(1.15, 1, 0.8); return g; })(), shorts: new THREE.BoxGeometry(0.3, 0.14, 0.3), head: new THREE.SphereGeometry(0.12, 14, 10),
  hair: new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), tray: new THREE.BoxGeometry(0.34, 0.03, 0.24) };
// a footballer in a red home kit (no badge): ~1.8 m, standing, arms down; faces +z
function player(seed) { const G = new THREE.Group(), r = rng(seed), skin = mat(['#e3b48c', '#8a5a3a', '#c68a5e', '#f0c8a0'][seed % 4], { roughness: 0.6 });
  const shirt = mat('#c4101c', { roughness: 0.55 }), white = mat('#f4f4f2', { roughness: 0.7 }), black = mat('#151515', { roughness: 0.7 });
  const cap = (rad, len, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 10), m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  for (const sx of [-1, 1]) { cap(0.075, 0.38, black, sx * 0.11, 0.3, 0); cap(0.085, 0.2, white, sx * 0.11, 0.78, 0); cap(0.05, 0.42, shirt, sx * 0.3, 1.2, 0).rotation.z = sx * 0.12; const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skin); h.position.set(sx * 0.33, 0.94, 0); G.add(h);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.26), black); b.position.set(sx * 0.11, 0.035, 0.05); G.add(b); }
  const t = cap(0.2, 0.36, shirt, 0, 1.22, 0); t.scale.set(1.05, 1, 0.7); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.26), white); sh.position.y = 0.9; G.add(sh);
  const nk = cap(0.06, 0.06, skin, 0, 1.55, 0); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), skin); hd.position.y = 1.7; hd.castShadow = true; G.add(hd);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(r() < 0.5 ? '#141010' : '#5a3a20', { roughness: 0.9 })); hr.position.y = 1.72; G.add(hr);
  const num = textPlane(0.26, 0.26, (g, w, h) => { g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(seed + 1), w / 2, h * 0.55); }, { pw: 128 }); num.position.set(0, 1.28, -0.15); num.rotation.y = Math.PI; G.add(num);
  return G; }
// a bundle of Rp100.000 notes (side and top), for the money cube
function cashTex(top) { return canvasTex(512, 512, (g, w, h) => { const r = rng(top ? 31 : 37);
  if (top) { for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) { const X = x * w / 3, Y = y * h / 8; g.fillStyle = r() < 0.5 ? '#e2566a' : '#d94458'; g.fillRect(X + 2, Y + 2, w / 3 - 4, h / 8 - 4); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X + w / 6 - 8, Y + 2, 16, h / 8 - 4);
      g.fillStyle = '#7a1424'; g.font = MONT(900, h / 22); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('100000', X + 10, Y + 8); g.fillStyle = '#f2b8c0'; g.beginPath(); g.ellipse(X + w / 3 - 40, Y + h / 16, 22, 16, 0, 0, 7); g.fill(); } return; }
  for (let y = 0; y < h; y += 2) { const v = r(); g.fillStyle = v < 0.7 ? '#e0566a' : v < 0.9 ? '#f3c2c8' : '#b52a40'; g.fillRect(0, y, w, 2); }
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x * w / 3, 0, 3, h); g.fillRect(0, y * h / 4, w, 3); g.fillStyle = '#f5efe0'; g.fillRect(x * w / 3 + w / 6 - 10, y * h / 4 + 3, 20, h / 4 - 3); } }, { repeat: [1, 1] }); }
export function stadionBuild(o = {}) {
  const G = new THREE.Group();
  const grass = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3d8a3a' : '#46983f'; g.fillRect(0, i * h / 16, w, h / 16); } const r = rng(9); for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; g.fillRect(r() * w, r() * h, 2, 2); } });
  const pitch = mesh(new THREE.PlaneGeometry(76, 114), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.92 }), 0, 0, 0); pitch.rotation.x = -Math.PI / 2; G.add(pitch);
  const lines = textPlane(68, 105, (g, w, h) => { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, w * 0.134, 0, 7); g.stroke();
    for (const sd of [0, 1]) { g.strokeRect(w * 0.205, sd ? h - h * 0.157 : 3, w * 0.59, h * 0.157); g.strokeRect(w * 0.365, sd ? h - h * 0.052 : 3, w * 0.27, h * 0.052); } }, { pw: 1024 });
  lines.rotation.x = -Math.PI / 2; lines.position.y = 0.02; G.add(lines);
  const s1 = stand(110, 34, 0.8, 0.42, '#b3121b', 'STRETFORD END', o.kids); s1.position.set(0, 0, -62); G.add(s1);
  const s2 = stand(110, 34, 0.8, 0.42, '#b3121b', '', o.kids); s2.position.set(0, 0, 62); s2.rotation.y = Math.PI; G.add(s2);
  const s3 = stand(130, 40, 0.8, 0.45, '#b3121b', '', o.kids); s3.position.set(-44, 0, 0); s3.rotation.y = Math.PI / 2; G.add(s3);
  const s4 = stand(130, 40, 0.8, 0.45, '#b3121b', '', o.kids); s4.position.set(44, 0, 0); s4.rotation.y = -Math.PI / 2; G.add(s4);
  for (const [x, z] of [[-44, -62], [44, -62], [-44, 62], [44, 62]]) { const c = mesh(new THREE.CylinderGeometry(14, 14, 24, 24, 1, false, 0, Math.PI / 2), pbr('concrete', [4, 2], { color: '#c7c3bb' }), x, 12, z); c.rotation.y = x < 0 ? (z < 0 ? Math.PI : Math.PI / 2) : (z < 0 ? -Math.PI / 2 : 0); G.add(c); }
  G.userData.kids = [s1, s2, s3, s4].map((x) => x.userData.kids).filter(Boolean);
  return G; }
export function stadion() {
  const S = new THREE.Group(); S.name = 'stadion'; const P = S.userData.props = {};
  const ground = mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#7d8a63', roughness: 0.95 }), 0, -0.05, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; S.add(ground);
  const park = mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshStandardMaterial({ color: '#a4a39e', roughness: 0.9 }), 85, -0.03, 0); park.rotation.x = -Math.PI / 2; park.castShadow = false; S.add(park);
  const A = stadionBuild({ kids: true }); S.add(A);
  // the hook (S02): one SPPG kitchen outside the stadium, MU and MBG in one frame; tags only while prop 'vs' is on
  { const sp = sppgBuilding(); sp.position.set(-10, 0, 116); sp.rotation.y = 0.12; S.add(sp);
    const tag = (w, h, top, big, col) => textPlane(w, h, (g, W, H) => { g.fillStyle = 'rgba(12,14,20,0.9)'; g.beginPath(); g.roundRect(0, 0, W, H, H * 0.18); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = MONT(900, H * 0.28); g.fillText(top, W / 2, H * 0.3); g.fillStyle = col; g.font = MONT(900, H * 0.36); g.fillText(big, W / 2, H * 0.68); }, { pw: 1400, emissive: '#ffffff', ei: 0.9 });
    const V = new THREE.Group(); S.add(V); const a1 = tag(30, 11, '1 KLUB BOLA', 'MAN. UNITED', '#ff4a4a'); a1.position.set(-4, 33, 80); V.add(a1);
    const a2 = tag(9.5, 3.6, '= ? DAPUR', 'MBG', '#ffd84a'); a2.position.set(-9, 16.5, 128); V.add(a2);
    for (const o of [a1, a2]) o.material.fog = false; V.userData.update = (p, cam) => { for (const o of [a1, a2]) o.lookAt(cam.position); }; P.vs = V; }
  const KG = { userData: { update: () => {} }, set visible(v) { for (const k of A.userData.kids) k.visible = v; }, get visible() { return A.userData.kids[0].visible; } }; P.kids = KG;
  // the sale banner hung from the Stretford End roof: DIJUAL CEPAT (the way an Indonesian house is sold)
  const ban = textPlane(72, 13, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4101c'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c4101c'; g.font = MONT(900, h * 0.56); g.fillText('DIJUAL CEPAT', w / 2, h * 0.4); g.fillStyle = '#1a1a1a'; g.font = MONT(900, h * 0.2); g.fillText('NEGO · TANPA PERANTARA · HUB. BOS', w / 2, h * 0.8); }, { pw: 2048 });
  ban.material.side = THREE.DoubleSide; ban.position.set(0, 16.8, -55.4); S.add(ban);
  for (const x of [-35, 35]) box(S, 0.15, 10, 0.15, mat('#333'), x, 18.5, -55.5);
  // the money cube (prop 'cash': k 0..1 rises): Rp132,6 T in Rp100.000 notes = 1,3 miliar lembar ≈ an 11 m cube, on the centre circle
  { const side = cashTex(false), top = cashTex(true); side.wrapS = side.wrapT = top.wrapS = top.wrapT = THREE.RepeatWrapping; side.repeat.set(4, 6); top.repeat.set(4, 4);
    const sm = new THREE.MeshStandardMaterial({ map: side, roughness: 0.75 }), tm = new THREE.MeshStandardMaterial({ map: top, roughness: 0.7 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(11, 11, 11), [sm, sm, tm, sm, sm, sm]); cube.castShadow = cube.receiveShadow = true; cube.geometry.translate(0, 5.5, 0);
    const CG = new THREE.Group(); CG.add(cube); const r = rng(41), loose = new THREE.InstancedMesh(new THREE.BoxGeometry(0.151 * 4, 0.011 * 10, 0.065 * 4), tm, 160);
    for (let i = 0; i < 160; i++) { const a = r() * 6.28, d = 6.2 + r() * 2.5; loose.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d, 0.06 + Math.floor(r() * 3) * 0.11, Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(1, 1, 1))); }
    loose.castShadow = true; CG.add(loose);
    const lab = textPlane(26, 7, (g, w, h) => { g.fillStyle = 'rgba(12,12,16,0.9)'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd84a'; g.font = MONT(900, h * 0.4); g.fillText('Rp132,6 TRILIUN', w / 2, h * 0.32);
      g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.2); g.fillText('= 1,3 MILIAR LEMBAR Rp100.000', w / 2, h * 0.75); }, { pw: 2048, emissive: '#ffffff', ei: 0.8 }); lab.position.set(0, 16, 0); CG.add(lab); S.add(CG);
    CG.userData.update = (p) => { const k = p.k ?? 0; cube.scale.y = Math.max(0.001, k); cube.visible = k > 0.005; loose.visible = k > 0.05; lab.visible = k > 0.6; lab.scale.setScalar(Math.min(1, Math.max(0.01, (k - 0.6) / 0.3))); lab.position.y = 11 * k + 6; if (p.face != null) lab.rotation.y = p.face; }; P.cash = CG; }
  // eleven players in the red home kit, in a loose ring on the centre circle (prop 'players')
  { const PG = new THREE.Group(); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28 + 0.3, d = 10 + (i % 3) * 1.2, pl = player(i); pl.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); pl.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); PG.add(pl); } S.add(PG); PG.userData.update = () => {}; P.players = PG; }
  // the second stadium (prop 'twin': k 0..1 rises out of the ground; ghosted until whole) beside the first: 240,2 T = 1,8 x MU
  const B = stadionBuild(); B.position.set(170, 0, 0); S.add(B); const bmat = []; B.traverse((o) => { if (o.material) bmat.push(o); });
  const tag = textPlane(150, 34, (g, w, h) => { g.fillStyle = 'rgba(12,12,16,0.92)'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd84a'; g.font = MONT(900, h * 0.36); g.fillText('MBG 2027: Rp240 T', w / 2, h * 0.32); g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.3); g.fillText('= 1,8 × KLUB MU', w / 2, h * 0.74); }, { pw: 2048, emissive: '#ffffff', ei: 0.85 });
  tag.material.fog = false; tag.position.set(170, 70, 0); tag.rotation.y = -0.25; S.add(tag);
  B.userData.update = (p) => { const k = p.k ?? 0; B.scale.set(1, Math.max(0.001, k), 1); tag.visible = k > 0.15; const z = Math.min(1, Math.max(0.01, (k - 0.15) / 0.25)); tag.scale.setScalar(z); tag.position.y = 40 + 40 * k; }; P.twin = B;
  // the heap of ompreng on the pitch (prop 'heap': level in metres): instanced trays at a slight random tilt on top of a solid body with a tray texture
  const heap = new THREE.Group(); S.add(heap); { const r = rng(13), m = []; for (let x = -36; x <= 36; x += 0.4) for (let z = -54; z <= 54; z += 0.3) if (r() < 0.55) m.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (r() - 0.5) * 0.2, 0, z + (r() - 0.5) * 0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5)), new THREE.Vector3(1, 1, 1)));
    const top = trays(m, { seed: 17, noShadow: true, lod: 'lo' }); heap.add(top); const bodyT = foodTex(19); bodyT.wrapS = bodyT.wrapT = THREE.RepeatWrapping; bodyT.repeat.set(60, 80);
    const body = mesh(new THREE.BoxGeometry(76, 1, 114), new THREE.MeshStandardMaterial({ color: '#d0d4d8', metalness: 0.6, roughness: 0.35, map: bodyT }), 0, -0.5, 0); body.castShadow = false; heap.add(body); heap.userData.top = top; heap.userData.body = body; }
  heap.userData.update = (p) => { const L = p.level || 0; heap.visible = L > 0.01; heap.userData.top.position.y = L; heap.userData.body.scale.y = Math.max(0.01, L); heap.userData.body.position.y = L / 2; }; P.heap = heap;
  // the big screen on the corner (prop 'screen'): ompreng count, days
  const scr = textPlane(30, 12, () => {}, { pw: 1600, emissive: '#ffffff', ei: 0.9, rough: 0.3, double: true }); scr.position.set(-30, 30, -70); scr.rotation.y = 0.35; S.add(scr); box(S, 31, 13, 0.6, mat('#111'), -30, 30, -70.4).rotation.y = 0.35;
  let sk = ''; scr.userData.update = (p) => { const key = JSON.stringify(p); if (key === sk) return; sk = key; redraw(scr, (g, w, h) => { g.fillStyle = '#0b0b10'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (p.mode === 'mbg') { g.fillStyle = '#ffd84a'; g.font = MONT(900, h * 0.14); g.fillText('ANGGARAN MBG 2027', w / 2, h * 0.16); g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.3); g.fillText('Rp240 T', w / 2, h * 0.47); g.fillStyle = '#ff5a4a'; g.font = MONT(900, h * 0.18); g.fillText('= 1,8 × KLUB MU', w / 2, h * 0.8); return; }
    g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.12); g.fillText('OMPRENG MBG (Rp10.000)', w / 2, h * 0.13); g.fillStyle = '#ffd84a'; g.font = MONT(900, h * 0.26); g.fillText(fmt(p.n || 0), w / 2, h * 0.42);
    g.fillStyle = '#ffffff'; g.font = MONT(900, h * 0.13); g.fillText('70 JUTA ANAK MAKAN GRATIS', w / 2, h * 0.68); g.fillStyle = '#ff5a4a'; g.font = MONT(900, h * 0.2); g.fillText(fmt(p.days || 0) + ' HARI', w / 2, h * 0.88); }); };
  scr.userData.update({ n: 0, days: 0 }); P.screen = scr;
  sun(S, [-120, 160, 90], 120, { color: '#fff0d8', i: 3.1, map: 4096, far: 3000 });
  S.userData.look = { sky: true, skyCols: [[0.86, 0.9, 0.96], [0.4, 0.6, 0.9]], clouds: 0.62, env: true, hemi: ['#dbe6ff', '#9a8a7a', 1.25], fog: ['#e2e4e6', 400, 3000],
    sat: 1.0, expo: 1.1, bloom: 0.2, ink: 1.2, inkMix: 0.06, ao: 0.45, tone: 1, gain: '#fffaf2', inkFar: 200, curve: 0.03, glow: 0.07, lift: 0.01, liftCol: '#5a5550' };
  return S;
}
