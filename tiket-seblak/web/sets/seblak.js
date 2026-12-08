// Ujang's seblak stall, built into the front of the alley (sets/gang.js, the old workshop front): a cart with a glass case of
// toppings and a wok, a plastic table with stools, a menu board on an easel, a TV on the shop wall, a receipt printer, a phone,
// the golden final ticket, and the bowls: knee-deep around the stall (7.707), up to the roofs along the whole alley (60.720),
// a sea over the whole kampung (1.095.811). Numbers live on things: the menu board, the tally sign on its pole, the receipts,
// the phone, the banner on the sea of bowls. Facts: ../../FACTS.md (no club, FIFA or sponsor logos anywhere).
// Coordinates (the gang set): alley along z, x -2.45..2.45; the shop front (old workshop) on the left, back wall x = -2.56.
import * as THREE from '../lib/three.module.js';
import { mat, mesh, canvasTex, textPlane, redraw, rng } from './util.js';
import { pbr, box, cyl, blob } from './gang.js';

const R = rng(51), rr = (a, b) => a + (b - a) * R();
const SANS = (w, px) => `${w} ${px}px Manrope`, MONT = (w, px) => `${w} ${px}px Montserrat`;
export const ID = (n) => Math.round(n).toLocaleString('id-ID');   // 7707 -> "7.707"

// ---------------- the bowl ----------------
function seblakTex(seed = 3) {   // a bowl of seblak from above: red-orange broth, kerupuk, makaroni, sosis, bakso, egg, greens
  return canvasTex(256, 256, (g, w, h) => { const r = rng(seed); const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#e0582a'); gr.addColorStop(1, '#b5341c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#f2d27a', '#f6e2a6', '#e9c060'][i % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 16 + r() * 12, 9 + r() * 6, r() * 3, 0, 7); g.fill(); }   // kerupuk
    for (let i = 0; i < 14; i++) { g.strokeStyle = '#f0c968'; g.lineWidth = 7; g.beginPath(); g.arc(r() * w, r() * h, 8, 0.3, 3.6); g.stroke(); }                                      // makaroni
    for (let i = 0; i < 6; i++) { g.fillStyle = '#d0473a'; g.beginPath(); g.ellipse(r() * w, r() * h, 14, 7, r() * 3, 0, 7); g.fill(); }                                               // sosis
    for (let i = 0; i < 4; i++) { g.fillStyle = '#c9b39a'; g.beginPath(); g.arc(r() * w, r() * h, 11, 0, 7); g.fill(); }                                                              // bakso
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.ellipse(w * 0.62, h * 0.4, 30, 22, 0.4, 0, 7); g.fill(); g.fillStyle = '#f4b829'; g.beginPath(); g.arc(w * 0.64, h * 0.41, 11, 0, 7); g.fill();
    for (let i = 0; i < 20; i++) { g.fillStyle = '#3f8f3a'; g.fillRect(r() * w, r() * h, 9, 4); }                                                                                    // daun bawang
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(150,20,10,.6)'; g.fillRect(r() * w, r() * h, 3, 3); } });                                                                     // chilli flakes
}
// bowl body (lathe), open top; the food is a disc just under the rim
const BOWL = (() => { const P = [[0, 0], [0.045, 0], [0.05, 0.006], [0.075, 0.035], [0.092, 0.07], [0.095, 0.075], [0.088, 0.073], [0.07, 0.04], [0.04, 0.012], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(P, 22); })();
const FOOD = (() => { const g = new THREE.CircleGeometry(0.086, 22); g.rotateX(-Math.PI / 2); g.translate(0, 0.064, 0); return g; })();
const bowlMat = () => { const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6fbf'; g.fillRect(0, h * 0.72, w, h * 0.1); for (let x = 0; x < w; x += 32) { g.fillStyle = '#d23b2f'; g.beginPath(); g.arc(x + 16, h * 0.4, 7, 0, 7); g.fill(); } });
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, side: THREE.DoubleSide }); };
export function bowl(par, x, y, z, s = 1) { const G = new THREE.Group(); G.position.set(x, y, z); G.scale.setScalar(s); par.add(G); G.add(mesh(BOWL, bowlMat())); G.add(mesh(FOOD, new THREE.MeshStandardMaterial({ map: seblakTex(), roughness: 0.55 }))); return G; }

// ---------------- printed things ----------------
// the golden ticket: no logos, only words
function ticketDraw(g, w, h) {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f8dc7a'); gr.addColorStop(0.5, '#e7b63c'); gr.addColorStop(1, '#f3d06a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a5410'; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); g.setLineDash([10, 10]); g.beginPath(); g.moveTo(w * 0.74, 20); g.lineTo(w * 0.74, h - 20); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#4a3208'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = MONT(900, h * 0.2); g.fillText('FINAL', w * 0.07, h * 0.27); g.font = MONT(900, h * 0.12); g.fillText('PIALA DUNIA 2026', w * 0.07, h * 0.48);
  g.font = SANS(800, h * 0.085); g.fillText('19 JULI 2026 · NEW JERSEY', w * 0.07, h * 0.66); g.fillText('KATEGORI 1 · KURSI DEPAN', w * 0.07, h * 0.8);
  g.textAlign = 'center'; g.font = MONT(900, h * 0.12); g.fillText('ADMIT', w * 0.87, h * 0.4); g.fillText('ONE', w * 0.87, h * 0.58);
}
// the menu board on the easel (prop 'menu': { mode, k, pick })
const MK = (g, txt, x, y, px, col, rot = 0, max = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = SANS(800, px); g.textAlign = 'center'; g.textBaseline = 'middle'; if (max) { const w = g.measureText(txt).width; if (w > max) g.scale(max / w, 1); } g.fillText(txt, 0, 0); g.restore(); };
function menuDraw(p) { return (g, w, h) => {
  g.fillStyle = '#20302a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(R() * w, R() * h, 60, 3); }
  const Y = '#ffe066', W = '#f4f1ea', RD = '#ff7a5c', m = p.mode || 'hook', k = p.k ?? 1;
  g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h * 0.17); MK(g, 'SEBLAK Rp10.000 / MANGKUK', w / 2, h * 0.087, h * 0.085, '#ffffff', 0, w * 0.92);
  if (m === 'hook') { MK(g, '1 TIKET FINAL', w / 2, h * 0.33, h * 0.12, Y, -0.02, w * 0.9); MK(g, 'PIALA DUNIA', w / 2, h * 0.47, h * 0.1, Y, -0.02, w * 0.9);
    MK(g, '=', w / 2, h * 0.61, h * 0.12, W); MK(g, '? MANGKUK', w / 2, h * 0.79, h * 0.16, RD, 0.015, w * 0.9); }
  if (m === 'cta') { MK(g, 'TEBAK:', w / 2, h * 0.27, h * 0.09, W, -0.02);
    [['A', '600'], ['B', '6.000'], ['C', '60.000']].forEach(([l, t], i) => { const y = h * (0.42 + i * 0.13); MK(g, l, w * 0.2, y, h * 0.1, RD); MK(g, t, w * 0.58, y, h * 0.1, Y, 0, w * 0.6); });
    if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, w * k, h); g.clip(); MK(g, 'TULIS DI KOMENTAR ↓', w / 2, h * 0.88, h * 0.075, W, -0.015, w * 0.9); g.restore(); } }
  if (m === 'poll') { MK(g, 'KAMU PILIH:', w / 2, h * 0.26, h * 0.085, W, -0.01);
    [['A', 'NONTON FINAL 90\''], ['B', 'SEBLAK 3.000 TAHUN'], ['C', 'DITRAKTIR UJANG']].forEach(([l, t], i) => { const y = h * (0.42 + i * 0.17), on = (p.pick ?? -1) === i;
      if ((p.k ?? 3) <= i) return; if (on) { g.fillStyle = 'rgba(255,214,60,.9)'; g.beginPath(); g.roundRect(w * 0.05, y - h * 0.065, w * 0.9, h * 0.13, 16); g.fill(); }
      MK(g, l, w * 0.13, y, h * 0.09, on ? '#c8231a' : RD); g.save(); g.textAlign = 'left'; g.fillStyle = on ? '#20302a' : Y; g.font = SANS(800, h * 0.062); g.textBaseline = 'middle'; const tw = g.measureText(t).width; g.translate(w * 0.22, y + 2); if (tw > w * 0.72) g.scale(w * 0.72 / tw, 1); g.fillText(t, 0, 0); g.restore(); }); }
}; }
// the tally sign on its pole (prop 'tally': { n, year, k })
function tallyDraw(p) { return (g, w, h) => {
  g.fillStyle = '#f3e3b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a2a18'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#7a2a18'; g.fillRect(0, 0, w, h * 0.2); MK(g, 'MANGKUK SEBLAK', w * 0.36, h * 0.1, h * 0.12, '#ffffff', 0, w * 0.66); MK(g, 'HABIS TAHUN', w * 0.84, h * 0.1, h * 0.1, '#ffffff', 0, w * 0.28);
  MK(g, ID(p.n || 0), w * 0.36, h * 0.6, h * 0.42, '#b8301f', 0, w * 0.66);
  g.fillStyle = '#ffffff'; g.fillRect(w * 0.71, h * 0.27, w * 0.26, h * 0.62); g.fillStyle = '#c8231a'; g.fillRect(w * 0.71, h * 0.27, w * 0.26, h * 0.12);
  MK(g, String(Math.round(p.year || 2026)), w * 0.84, h * 0.64, h * 0.26, '#1a1a1a', 0, w * 0.24); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.strokeRect(w * 0.71, h * 0.27, w * 0.26, h * 0.62);
}; }
// a receipt from the printer (prop 'nota': { which: 1|2, k 0..1 printed length })
const NOTA = { 1: ['TIKET FINAL', 'KATEGORI TERMURAH', 'US$4.185', 'Rp77.075.145', '= Rp77 JUTA', '7.707 MANGKUK'], 2: ['TIKET FINAL', 'KURSI DEPAN · KAT. 1', 'US$32.970', 'Rp607.208.490', '= Rp607 JUTA', '60.720 MANGKUK'] };
function notaDraw(p) { return (g, w, h) => { g.clearRect(0, 0, w, h); const L = NOTA[p.which || 1], k = p.k ?? 1, top = h * (1 - k);
  g.save(); g.beginPath(); g.rect(0, top, w, h - top); g.clip(); g.translate(0, top);
  g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 24) { g.fillStyle = '#fbfaf5'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, -10); g.lineTo(x + 24, 0); g.fill(); }
  g.fillStyle = '#222'; const C = (t, y, px, col = '#222') => MK(g, t, w / 2, h * y, h * px, col, 0, w * 0.88);
  C('WARUNG SEBLAK UJANG', 0.05, 0.035); C('- - - - - - - - - - - - -', 0.09, 0.03); C(L[0], 0.15, 0.045); C(L[1], 0.21, 0.032);
  C(L[2], 0.32, 0.085, '#1d3f8a'); C('KURS Rp18.417 / US$', 0.4, 0.028, '#555'); C(L[3], 0.48, 0.05); C(L[4], 0.58, 0.07, '#b8231a');
  C('- - - - - - - - - - - - -', 0.65, 0.03); C(': Rp10.000 / MANGKUK', 0.71, 0.034); C(L[5], 0.8, 0.075, '#b8231a'); C('harga tiket: FIFA, 2026', 0.9, 0.026, '#777');
  g.restore(); }; }
// the phone screen (prop 'hp': { k 0..1 how much of the resale listing shows })
function hpDraw(p) { return (g, w, h) => { const k = p.k ?? 1; g.fillStyle = '#0f1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a40'; g.fillRect(0, 0, w, h * 0.1); MK(g, 'JUAL-ULANG TIKET', w / 2, h * 0.05, h * 0.04, '#ffffff', 0, w * 0.9);
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(w * 0.06, h * 0.14, w * 0.88, h * 0.5, 22); g.fill();
  MK(g, 'FINAL · FRONT KAT. 1', w / 2, h * 0.2, h * 0.04, '#333', 0, w * 0.8); MK(g, 'US$595.000', w / 2, h * 0.32, h * 0.085, '#c8231a', 0, w * 0.82);
  if (k > 0.3) MK(g, '≈ Rp10,96 MILIAR', w / 2, h * 0.43, h * 0.055, '#1a1a1a', 0, w * 0.82);
  if (k > 0.6) { MK(g, '= 1.095.811 MANGKUK', w / 2, h * 0.53, h * 0.05, '#b8301f', 0, w * 0.82); MK(g, '≈ 3.000 TAHUN', w / 2, h * 0.6, h * 0.04, '#555', 0, w * 0.82); }
  g.fillStyle = '#2fb24a'; g.beginPath(); g.roundRect(w * 0.15, h * 0.72, w * 0.7, h * 0.09, 30); g.fill(); MK(g, 'BELI', w / 2, h * 0.765, h * 0.045, '#ffffff');
  MK(g, 'harga pasang penjual, pasar jual-ulang resmi', w / 2, h * 0.88, h * 0.024, '#8a93a6', 0, w * 0.9); }; }
// the TV: a stadium seen from the very top row, the seat circled (prop 'tv': { k })
function tvDraw(p) { return (g, w, h) => { const k = p.k ?? 0; const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#6fa6e0'); sky.addColorStop(1, '#bcd8f0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a6270'; g.beginPath(); g.moveTo(0, h * 0.25); g.quadraticCurveTo(w / 2, h * 0.05, w, h * 0.25); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  for (let r = 0; r < 14; r++) { g.fillStyle = r % 2 ? '#8a5a4a' : '#9a6a56'; const y = h * (0.3 + r * 0.03); g.fillRect(0, y, w, h * 0.02); }
  g.fillStyle = '#3a8a3a'; g.beginPath(); g.ellipse(w / 2, h * 0.8, w * 0.42, h * 0.12, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, h * 0.8, w * 0.42, h * 0.12, 0, 0, 7); g.stroke();
  for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ffd84a'; g.beginPath(); g.arc(w * 0.3 + (i % 11) * w * 0.04, h * (0.78 + (i > 10 ? 0.04 : 0)), 3, 0, 7); g.fill(); }
  g.strokeStyle = '#ff3a2a'; g.lineWidth = 12; g.beginPath(); g.arc(w * 0.2, h * 0.31, 34 + 10 * k, 0, 7); g.stroke(); g.font = SANS(900, h * 0.1); g.textAlign = 'left'; { const tx = w * 0.2 + 64, tw = g.measureText('← Rp77 JUTA').width; g.fillStyle = '#c8231a'; g.fillRect(tx - 14, h * 0.31 - h * 0.075, tw + 28, h * 0.13); g.fillStyle = '#ffffff'; g.fillText('← Rp77 JUTA', tx, h * 0.31 + h * 0.035); }
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, h * 0.86, w, h * 0.14); MK(g, 'KURSI PALING BELAKANG', w / 2, h * 0.93, h * 0.08, '#ffffff', 0, w * 0.9); }; }

// ---------------- builders ----------------
function cart(par) {   // the seblak cart, along z (x -1.65..-1.05, z -1.8..-0.2), Ujang behind it on the shop side
  const G = new THREE.Group(); G.position.set(-1.35, 0, -1.0); par.add(G);
  const wood = pbr('brown_planks_05', [1.2, 0.6], { color: '#e6a970' }), blue = pbr('blue_painted_planks', [1, 0.6], { color: '#6fb0e8' }), steel = mat('#b9c0c8', { metalness: 0.7, roughness: 0.3 });
  box(G, 0.62, 0.82, 1.62, blue, 0, 0.47, 0); box(G, 0.66, 0.05, 1.68, wood, 0, 0.9, 0);
  for (const z of [-0.62, 0.62]) { const w = mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 22), mat('#26262b', { roughness: 0.85 }), 0.33, 0.17, z); w.rotation.y = Math.PI / 2; G.add(w); }
  const sign = textPlane(1.5, 0.3, (g, w, h) => { g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe066'; g.font = MONT(900, h * 0.6); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEBLAK PEDAS', w / 2, h * 0.54); }, { pw: 1024 });
  sign.position.set(0.32, 0.62, 0); sign.rotation.y = Math.PI / 2; G.add(sign);
  // glass case of toppings (front half of the top)
  const glass = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.22, roughness: 0.05 });
  box(G, 0.5, 0.36, 0.8, glass, 0.02, 1.11, 0.32).castShadow = false; box(G, 0.52, 0.02, 0.82, steel, 0.02, 1.3, 0.32);
  const TOP = [['#f2d27a', 'kerupuk'], ['#f0c968', 'makaroni'], ['#d0473a', 'sosis'], ['#c9b39a', 'bakso'], ['#f6e9c8', 'telur'], ['#9ad06a', 'sawi']];
  TOP.forEach(([c], i) => { const x = -0.12 + (i % 2) * 0.24, z = 0.08 + Math.floor(i / 2) * 0.24; box(G, 0.2, 0.06, 0.2, steel, x, 0.95, z); for (let j = 0; j < 7; j++) blob(G, 0.035, 0.02, 0.03, mat(c, { roughness: 0.6 }), x + rr(-0.06, 0.06), 1.0 + rr(0, 0.02), z + rr(-0.06, 0.06), 8); });
  // stove + wok on the back half, a ladle, a stack of empty bowls, chilli jar
  box(G, 0.34, 0.08, 0.34, mat('#2b2b30', { roughness: 0.4 }), 0, 0.96, -0.45); const wok = mesh(new THREE.SphereGeometry(0.2, 22, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), mat('#33302c', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }), 0, 1.2, -0.45); G.add(wok);
  { const broth = mesh(new THREE.CircleGeometry(0.15, 22), new THREE.MeshStandardMaterial({ map: seblakTex(9), roughness: 0.4 }), 0, 1.06, -0.45); broth.rotation.x = -Math.PI / 2; G.add(broth); }
  const lad = cyl(G, 0.012, 0.012, 0.45, steel, 0.12, 1.22, -0.35, 6); lad.rotation.z = 0.9;
  for (let i = 0; i < 6; i++) { const b = mesh(BOWL, bowlMat(), -0.18, 0.925 + i * 0.025, -0.72); G.add(b); }
  cyl(G, 0.06, 0.06, 0.14, mat('#c8231a', { roughness: 0.3 }), 0.2, 0.99, -0.74, 14); cyl(G, 0.062, 0.062, 0.03, mat('#2b2b30'), 0.2, 1.07, -0.74, 14);
  // receipt printer at the front corner (z +0.75) and its paper (prop 'nota')
  box(G, 0.16, 0.1, 0.16, mat('#e8e6e0', { roughness: 0.4 }), 0.12, 0.98, 0.72); box(G, 0.12, 0.01, 0.02, mat('#1a1a1a'), 0.12, 1.035, 0.68);
  return G;
}
function stool(par, x, z, col) { const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const m = mat(col, { roughness: 0.4 }); cyl(G, 0.17, 0.17, 0.03, m, 0, 0.45, 0, 20);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6, l = cyl(G, 0.018, 0.018, 0.45, m, Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12, 6); l.rotation.z = Math.cos(a) * 0.15; l.rotation.x = -Math.sin(a) * 0.15; } }

export function seblak(S) {
  const P = S.userData.props ||= {};
  const ST = new THREE.Group(); ST.name = 'stall'; S.add(ST);
  cart(ST);
  // table + stools, with the bowl and the golden ticket
  { const red = mat('#d23b2f', { roughness: 0.4 }); box(ST, 1.1, 0.04, 0.7, mat('#e9e4d8', { roughness: 0.35 }), 0.35, 0.74, -0.9); for (const [a, b] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) cyl(ST, 0.02, 0.02, 0.72, red, 0.35 + a, 0.36, -0.9 + b, 6);
    stool(ST, -0.3, -0.35, '#2f7ad6'); stool(ST, 0.4, -1.55, '#2f7ad6'); stool(ST, 1.5, -0.2, '#d23b2f');
    cyl(ST, 0.05, 0.05, 0.16, mat('#d9e8f2', { transparent: true, opacity: 0.45, roughness: 0.1 }), 0.72, 0.84, -1.12, 14); cyl(ST, 0.045, 0.045, 0.1, mat('#d98a2a', { roughness: 0.2 }), 0.72, 0.81, -1.12, 14);   // es teh
    box(ST, 0.1, 0.12, 0.08, mat('#f4f1ea', { roughness: 0.6 }), 0.0, 0.82, -1.15); cyl(ST, 0.006, 0.006, 0.2, mat('#c9a46a'), -0.02, 0.92, -1.15, 4);                                                // tissue + chopsticks
    const tb = bowl(ST, 0.3, 0.76, -0.85, 1.25); tb.name = 'tableBowl'; P.tableBowl = tb; tb.userData.update = () => {};
    const tk = textPlane(0.34, 0.15, ticketDraw, { pw: 1024, rough: 0.3 }); tk.rotation.x = -Math.PI / 2; tk.rotation.z = 0.25; tk.position.set(0.62, 0.763, -0.72); tk.material.metalness = 0.4; ST.add(tk); P.ticket = tk; tk.userData.update = () => {};
    // the phone, face up beside the ticket (prop 'hp')
    const ph = new THREE.Group(); ph.position.set(0.02, 0.762, -0.66); ph.rotation.y = -0.2; ST.add(ph); box(ph, 0.085, 0.01, 0.17, mat('#1c1c20', { roughness: 0.3 }), 0, 0, 0);
    const scr = textPlane(0.077, 0.158, () => {}, { pw: 360, emissive: '#ffffff', ei: 0.9, rough: 0.2 }); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.006; ph.add(scr);
    const ph0 = { p: ph.position.clone(), r: ph.rotation.clone() }; let hk = ''; ph.userData.update = (p) => { if (p.pos) { ph.position.set(...p.pos); ph.rotation.set(Math.PI / 2 - 0.15, p.yaw ?? 0, 0, 'YXZ'); ph.scale.setScalar(p.scale ?? 1); } else { ph.position.copy(ph0.p); ph.rotation.copy(ph0.r); ph.scale.setScalar(1); } const key = JSON.stringify({ k: p.k }); if (key !== hk) { hk = key; redraw(scr, hpDraw(p)); } }; ph.userData.update({ k: 0 }); P.hp = ph; }
  // the receipt (grows out of the printer upward, curling a little)
  { const n = textPlane(0.14, 0.52, () => {}, { pw: 340, double: true, rough: 0.7 }); n.position.set(-1.23, 1.3, -0.28); n.rotation.y = Math.PI / 2 - 0.45; n.rotation.x = -0.1; ST.add(n);
    let nk = ''; n.userData.update = (p) => { const key = JSON.stringify(p); if (key !== nk) { nk = key; redraw(n, notaDraw(p)); } }; n.userData.update({ which: 1, k: 1 }); P.nota = n; }
  // the menu board on the shop's back wall, right behind Ujang (prop 'menu')
  { const E = new THREE.Group(); E.position.set(-2.47, 0, -1.0); E.rotation.y = Math.PI / 2; ST.add(E); box(E, 1.18, 1.32, 0.04, mat('#8a5a32', { roughness: 0.7 }), 0, 2.3, -0.02);
    const mb = textPlane(1.08, 1.22, () => {}, { pw: 1100, rough: 0.5 }); mb.position.set(0, 2.3, 0.002); E.add(mb);
    let mk = ''; mb.userData.update = (p) => { const key = JSON.stringify(p); if (key !== mk) { mk = key; redraw(mb, menuDraw(p)); } }; mb.userData.update({ mode: 'hook' }); P.menu = mb; }
  // the tally sign on a pole behind the table (prop 'tally'), high enough to stay above the bowls
  { const T = new THREE.Group(); T.position.set(0.9, 0, -3.4); ST.add(T); cyl(T, 0.04, 0.04, 3.4, mat('#5a5f66', { metalness: 0.5, roughness: 0.4 }), 0, 1.7, 0, 10);
    const ts = textPlane(1.7, 0.9, () => {}, { pw: 1300, double: true, rough: 0.6 }); ts.position.set(0, 3.55, 0.05); ts.rotation.y = -0.2; T.add(ts); box(T, 1.78, 0.98, 0.04, mat('#7a2a18'), 0, 3.55, 0.0).rotation.y = -0.2;
    let tk = ''; ts.userData.update = (p) => { const key = JSON.stringify(p); if (key !== tk) { tk = key; redraw(ts, tallyDraw(p)); } }; ts.userData.update({ n: 0, year: 2026 }); P.tally = ts; }
  // the TV on the shop wall (prop 'tv')
  { const tv = new THREE.Group(); tv.position.set(-1.9, 2.25, -4.0); tv.rotation.y = Math.PI / 2 - 0.15; tv.scale.setScalar(1.3); cyl(S, 0.015, 0.015, 0.9, mat('#2b2b30'), -1.9, 3.05, -4.0, 6); S.add(tv); box(tv, 0.96, 0.6, 0.05, mat('#141416', { roughness: 0.3 }), 0, 0, 0);
    const sc = textPlane(0.9, 0.53, () => {}, { pw: 900, emissive: '#ffffff', ei: 0.85, rough: 0.2 }); sc.position.z = 0.03; tv.add(sc); box(tv, 0.04, 0.3, 0.2, mat('#2b2b30'), 0, 0.0, -0.12);
    let vk = ''; tv.userData.update = (p) => { const key = JSON.stringify(p); if (key !== vk) { vk = key; redraw(sc, tvDraw(p)); } }; tv.userData.update({ k: 0 }); P.tv = tv; }
  // a string of plastic sachets (kerupuk, chips) hanging from the awning front, a banner on the awning edge
  for (let i = 0; i < 9; i++) { const c = ['#f2c43a', '#e2483d', '#3d8fe2', '#59b85a'][i % 4]; const sp = box(S, 0.12, 0.18, 0.01, mat(c, { roughness: 0.3 }), -0.85, 2.15 - (i % 3) * 0.2, -4.4 + i * 0.45); sp.castShadow = false; }

  // ===== the bowls (prop 'bowls': { level, sea }) =====
  // a heap whose TOP is real bowls (instanced, on a gently lumpy surface) and whose sides are a printed stack; level = metres of bowls.
  // zone W: the stall (x -2.4..2.4, z -5.4..1.3); zone A: the whole alley (z 1.3..-34) up to the roofs; sea: a printed plane over the kampung.
  const bm = bowlMat(), fm = new THREE.MeshStandardMaterial({ map: seblakTex(4), roughness: 0.55 });
  const step = 0.2, XS = [], cells = [];
  for (let x = -2.35; x <= 2.35; x += step) XS.push(x);
  for (let z = 1.3; z >= -34; z -= step) for (const x of XS) cells.push([x + rr(-0.04, 0.04), z + rr(-0.04, 0.04), rr(0, 6.28), rr(-0.25, 0.25), rr(-0.25, 0.25), rr(-0.05, 0.05)]);
  const N = cells.length, IB = new THREE.InstancedMesh(BOWL, bm, N), IF = new THREE.InstancedMesh(FOOD, fm, N); IB.castShadow = IF.castShadow = false; IB.receiveShadow = IF.receiveShadow = true;
  IB.frustumCulled = IF.frustumCulled = false; S.add(IB, IF);
  // printed bowl-stack texture for the heap's body
  const stackT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a3a22'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = '#f2ede2'; g.beginPath(); g.ellipse(x + 16, y + 10, 15, 7, 0, 0, Math.PI); g.fill(); g.fillStyle = '#2f6fbf'; g.fillRect(x + 3, y + 11, 26, 2); g.fillStyle = '#d0502a'; g.beginPath(); g.ellipse(x + 16, y + 8, 13, 3, 0, 0, 7); g.fill(); } }, { repeat: [12, 4] });
  const bodyM = new THREE.MeshStandardMaterial({ map: stackT, roughness: 0.6 });
  const body = mesh(new THREE.BoxGeometry(4.9, 1, 1), bodyM, 0, 0, 0); body.castShadow = false; S.add(body);
  const lump = (x, z) => 0.06 * Math.sin(x * 3.1 + z * 1.7) + 0.05 * Math.sin(z * 2.3 - x * 1.1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  let bk = '';
  const heap = new THREE.Group(); heap.userData.update = (p) => { const key = JSON.stringify(p); if (key === bk) return; bk = key;
    const lw = p.w ?? 0, la = p.a ?? 0, front = p.front ?? 1.3;   // level in the stall zone, in the alley, the heap's front edge
    let zmin = 1e9, zmax = -1e9, top = 0;
    for (let i = 0; i < N; i++) { const [x, z, ry, rx, rz, j] = cells[i], inW = z > -5.4, L = Math.max(inW ? lw : 0, la);
      if (L <= 0.02 || z > front) { IB.setMatrixAt(i, HIDE); IF.setMatrixAt(i, HIDE); continue; }
      const y = Math.max(0, L + lump(x, z) * Math.min(1, L * 3) + j - 0.06); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); top = Math.max(top, L);
      M.compose(V3.set(x, y, z), Q.setFromEuler(E.set(rx * Math.min(1, L * 4), ry, rz * Math.min(1, L * 4))), ONE); IB.setMatrixAt(i, M); IF.setMatrixAt(i, M); }
    IB.instanceMatrix.needsUpdate = IF.instanceMatrix.needsUpdate = true;
    const L = Math.max(lw, la); body.visible = L > 0.05; if (body.visible) { const z0 = Math.min(front, 1.3) + 0.1, z1 = la > 0.05 ? -34 : -5.4, d = z0 - z1, hgt = Math.max(0.01, L - 0.03);
      body.scale.set(1, hgt, d); body.position.set(0, hgt / 2, (z0 + z1) / 2); stackT.repeat.set(12, Math.max(1, hgt * 6)); }
    IB.visible = IF.visible = L > 0.02; sea.visible = (p.sea ?? 0) > 0; if (sea.visible) { sea.scale.setScalar(Math.max(0.01, p.sea)); }
    banner.visible = (p.banner ?? 0) > 0; if (banner.visible) banner.scale.setScalar(0.72 * Math.min(1, p.banner)); };
  S.add(heap); P.bowls = heap;
  // the sea of bowls over the kampung (drone shot): a printed plane at roof height, grows out from the alley
  const seaT = canvasTex(512, 512, (g, w, h) => { const r = rng(12); g.fillStyle = '#b5341c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? -12 : 0; x < w; x += 24) { const cx = x + 12 + (r() - 0.5) * 4, cy = y + 12 + (r() - 0.5) * 4;
      g.fillStyle = '#f4efe4'; g.beginPath(); g.arc(cx, cy, 11.5, 0, 7); g.fill(); g.fillStyle = ['#e0582a', '#d24a22', '#e86a32'][(x + y) % 3]; g.beginPath(); g.arc(cx, cy, 8.5, 0, 7); g.fill(); g.fillStyle = '#f2d27a'; g.fillRect(cx - 3, cy - 4, 5, 3); } }, { repeat: [60, 60] });
  const sea = mesh(new THREE.CircleGeometry(220, 64), new THREE.MeshStandardMaterial({ map: seaT, roughness: 0.6, fog: false }), 0, 4.6, -12); sea.rotation.x = -Math.PI / 2; sea.castShadow = false; sea.visible = false; S.add(sea);
  // the banner floating on the sea: the count, readable from the drone
  const banner = textPlane(26, 9, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8231a'; g.lineWidth = 30; g.strokeRect(15, 15, w - 30, h - 30);
    MK(g, '1.095.811 MANGKUK', w / 2, h * 0.36, h * 0.3, '#c8231a', 0, w * 0.9); MK(g, '= 3.000 TAHUN MAKAN SEBLAK', w / 2, h * 0.74, h * 0.16, '#1a1a1a', 0, w * 0.9); }, { pw: 2048 });
  banner.material.fog = false; banner.rotation.x = -Math.PI / 2 + 0.75; banner.position.set(0, 8.0, -19); banner.visible = false; S.add(banner);
  heap.userData.update({ w: 0, a: 0 });
  return S;
}
