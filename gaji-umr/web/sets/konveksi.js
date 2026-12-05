// "konveksi" — a small jersey workshop in Bandung (our own world, sz-tes quality): bare concrete floor with fabric scraps,
// white plaster walls with a green dado, a plaster partition with a whiteboard and a wall clock, Ujang's heat-press table
// (blue jerseys get their "HAYE 33" name set), a rack of finished jerseys, two rows of industrial sewing machines by the
// tall windows, fabric rolls, cardboard boxes, the boss's desk, and a big cork wall where a month of Haye's reported
// salary is pinned up as 147.8 of Ujang's pay slips (one row = one year).
// Coordinates: y up; Ujang's table at the origin; the partition at z = -3.3; the cork wall on the left wall (x = -6.0,
// facing +x); sewing rows on the right (x 3.4..6.8); windows in the right wall (x = 7.4). The camera mostly looks -z.
// Jerseys carry no club badge, sponsor or maker logo: plain blue with tone-on-tone vertical stripes.
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, textPlane, redraw, rng, sun } from './util.js';
import { pbr, box, cyl, blob, tree } from './gang.js';

const R = rng(27), rr = (a, b) => a + (b - a) * R();
const SANS = (w, px) => `${w} ${px}px Manrope`;
const MONT = (w, px) => `${w} ${px}px Montserrat`;

// ---------------- printed things ----------------
// jersey: front or back on a transparent canvas (shirt silhouette), blue with lighter vertical stripes; back = HAYE 33
function shirtPath(g, w, h) {
  g.beginPath(); g.moveTo(w * 0.34, h * 0.05); g.quadraticCurveTo(w * 0.5, h * 0.13, w * 0.66, h * 0.05); g.lineTo(w * 0.86, h * 0.12); g.lineTo(w * 0.99, h * 0.36);
  g.lineTo(w * 0.83, h * 0.43); g.lineTo(w * 0.79, h * 0.33); g.lineTo(w * 0.8, h * 0.97); g.lineTo(w * 0.2, h * 0.97); g.lineTo(w * 0.21, h * 0.33); g.lineTo(w * 0.17, h * 0.43);
  g.lineTo(w * 0.01, h * 0.36); g.lineTo(w * 0.14, h * 0.12); g.closePath();
}
function jerseyTex(side = 'back', name = 'HAYE', num = '33', o = {}) {
  return canvasTex(512, 560, (g, w, h) => {
    g.clearRect(0, 0, w, h); shirtPath(g, w, h); g.save(); g.clip();
    g.fillStyle = o.col || '#1f4fae'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 22) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, 0, 9, h); }
    g.fillStyle = 'rgba(0,0,30,.18)'; g.fillRect(0, h * 0.9, w, h * 0.1);                                   // hem shade
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(w * 0.2, h * 0.07, w * 0.6, h * 0.03);
    if (side === 'back' && name) {
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = MONT(900, 62); g.fillText(name, w / 2, h * 0.27);
      g.font = MONT(900, 190); g.fillText(num, w / 2, h * 0.58);
    }
    if (side === 'front') { g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.38, h * 0.07); g.quadraticCurveTo(w * 0.5, h * 0.17, w * 0.62, h * 0.07); g.stroke(); }
    g.restore();
    shirtPath(g, w, h); g.lineWidth = 6; g.strokeStyle = 'rgba(10,20,50,.85)'; g.stroke();
  });
}
// pay slip (paper, printed): used on the table, in Ujang's hand, falling, and pinned on the cork wall
function slipDraw(big) { return (g, w, h) => {
  g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,100,70,.10)'; for (let i = 0; i < 40; i++) g.fillRect((i * 97) % w, (i * 53) % h, 30, 2);
  g.fillStyle = '#1d3f8a'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = MONT(900, h * 0.12); g.fillText('SLIP GAJI', w * 0.05, h * 0.1);
  if (!big) { g.fillStyle = '#3a3a3a'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.06, h * (0.32 + i * 0.13), w * (i === 3 ? 0.5 : 0.85), h * 0.05); g.fillStyle = '#1d3f8a'; g.fillRect(w * 0.55, h * 0.8, w * 0.38, h * 0.09); return; }
  g.fillStyle = '#2a2a2a'; g.font = SANS(800, h * 0.075); g.textAlign = 'left';
  g.fillText('NAMA      : UJANG', w * 0.06, h * 0.3); g.fillText('BAGIAN    : PRESS SABLON', w * 0.06, h * 0.4); g.fillText('PERIODE  : JANUARI 2027', w * 0.06, h * 0.5);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w * 0.06, h * 0.57, w * 0.88, 3);
  g.fillStyle = '#1d3f8a'; g.font = MONT(900, h * 0.115); g.fillText('Rp5.075.356', w * 0.06, h * 0.7);
  g.fillStyle = '#5a5a5a'; g.font = SANS(800, h * 0.062); g.fillText('UMK KOTA BANDUNG 2027', w * 0.06, h * 0.82);
  g.fillText('Kepgub Jabar 561/Kep.740-Kesra/2026', w * 0.06, h * 0.91);
}; }
// the hang tag on the HAYE 33 jersey (card with a string hole)
function tagDraw(g, w, h) {
  g.clearRect(0, 0, w, h); g.fillStyle = '#f3d36a'; g.beginPath(); g.moveTo(w * 0.12, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * 0.12, h); g.lineTo(0, h * 0.5); g.closePath(); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#2a2224'; g.stroke(); g.fillStyle = '#2a2224'; g.beginPath(); g.arc(w * 0.1, h * 0.5, h * 0.05, 0, 7); g.fill();
  g.fillStyle = '#2a2224'; g.textAlign = 'center'; g.textBaseline = 'middle'; const cx = w * 0.57;
  g.font = MONT(900, h * 0.13); g.fillText('THOM HAYE · 33', cx, h * 0.17);
  g.font = SANS(800, h * 0.09); g.fillText('GAJI SEBULAN', cx, h * 0.34);
  g.fillStyle = '#b8261c'; g.font = MONT(900, h * 0.2); g.fillText('± Rp750 JT', cx, h * 0.55);
  g.fillStyle = '#2a2224'; g.font = SANS(800, h * 0.085); g.fillText('(dilaporkan media)', cx, h * 0.75);
  g.font = SANS(800, h * 0.065); g.fillText('klub tidak mengumumkan gaji', cx, h * 0.88);
}

// ---------------- builders ----------------
function sewingMachine(par, x, z, ry, k = 0) {   // industrial lockstitch machine on its own table, with a stool
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G);
  const top = pbr('brown_planks_05', [1, 0.5], { color: '#f2d4a8' }), leg = mat('#3e4248', { metalness: 0.5, roughness: 0.45 });
  box(G, 1.2, 0.04, 0.55, top, 0, 0.78, 0); for (const [a, b] of [[-0.55, -0.23], [0.55, -0.23], [-0.55, 0.23], [0.55, 0.23]]) box(G, 0.04, 0.76, 0.04, leg, a, 0.38, b);
  box(G, 1.1, 0.03, 0.04, leg, 0, 0.12, 0.22); box(G, 0.34, 0.03, 0.2, leg, 0.1, 0.06, 0.05);   // treadle bar + pedal
  const body = mat(['#e8e2cf', '#d9e6d8', '#e6dccb'][k % 3], { roughness: 0.4 }), dark = mat('#2c2f35', { roughness: 0.5 });
  box(G, 0.5, 0.06, 0.2, body, 0, 0.83, 0);                 // bed
  box(G, 0.12, 0.3, 0.16, body, 0.2, 0.98, 0);              // column
  box(G, 0.5, 0.1, 0.14, body, 0.02, 1.15, 0);              // arm
  box(G, 0.09, 0.14, 0.12, body, -0.22, 1.06, 0);           // head
  cyl(G, 0.012, 0.012, 0.08, mat('#c8ccd2', { metalness: 0.8, roughness: 0.25 }), -0.22, 0.95, 0.02, 8);   // needle bar
  const wh = cyl(G, 0.08, 0.08, 0.04, dark, 0.3, 1.12, 0, 22); wh.rotation.x = Math.PI / 2;              // hand wheel
  cyl(G, 0.008, 0.008, 0.42, leg, 0.15, 1.36, -0.1, 6); cyl(G, 0.03, 0.03, 0.07, mat(['#e2483d', '#f3f0e8', '#2f6fd6', '#1f1f24'][k % 4], { roughness: 0.6 }), 0.15, 1.2, -0.1, 12);   // thread stand + cone
  box(G, 0.2, 0.12, 0.2, mat('#3a3d42', { roughness: 0.4 }), 0.25, 0.68, -0.08);                       // motor box under the top
  // fabric on the table, a lamp, a stool
  const fab = mesh(new THREE.PlaneGeometry(0.42, 0.34), mat(['#1f4fae', '#2a5dbe', '#e9e6df'][k % 3], { roughness: 0.95, side: THREE.DoubleSide }), -0.34, 0.805, 0.08); fab.rotation.x = -Math.PI / 2; fab.rotation.z = 0.2; G.add(fab);
  cyl(G, 0.22, 0.22, 0.04, mat('#c0392b', { roughness: 0.5 }), 0, 0.46, 0.62, 18); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const l = cyl(G, 0.015, 0.015, 0.46, leg, Math.cos(a) * 0.15, 0.23, 0.62 + Math.sin(a) * 0.15, 6); l.rotation.z = Math.cos(a) * 0.12; l.rotation.x = -Math.sin(a) * 0.12; }
  return G;
}
function fabricRoll(par, x, y, z, len, col, rot = 0) { const r = cyl(par, 0.11, 0.11, len, mat(col, { roughness: 0.92 }), x, y, z, 20); r.rotation.z = Math.PI / 2; r.rotation.y = rot;
  const c = cyl(par, 0.035, 0.035, len + 0.06, mat('#c9a46a'), x, y, z, 10); c.rotation.z = Math.PI / 2; c.rotation.y = rot; return r; }
function cardboard(par, x, y, z, w, h, d, ry = 0) { const b = box(par, w, h, d, mat('#c8955a', { roughness: 0.85 }), x, y + h / 2, z, ry); box(par, w * 1.002, 0.03, 0.06, mat('#e6d3a4', { roughness: 0.6 }), x, y + h, z, ry); return b; }
function tubeLamp(par, x, y, z, ry = 0) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; par.add(G);
  const hous = box(G, 1.3, 0.05, 0.14, mat('#e9e9e4', { roughness: 0.5 }), 0, 0, 0); hous.castShadow = false;
  const t = cyl(G, 0.025, 0.025, 1.2, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4fbff', emissiveIntensity: 2.2 }), 0, -0.045, 0, 10); t.rotation.z = Math.PI / 2; t.castShadow = false;
  for (const s of [-0.5, 0.5]) { const w = cyl(G, 0.004, 0.004, 0.9, mat('#555'), s, 0.47, 0, 4); w.castShadow = false; }
}

export function konveksi() {
  const S = new THREE.Group(); S.name = 'konveksi';
  S.userData.props = {};
  // ===== shell =====
  const floor = mesh(new THREE.PlaneGeometry(16, 22), pbr('concrete', [6, 8], { color: '#d9d2c6', ns: 1.1 }), 0.6, 0, -4); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; S.add(floor);
  const out = mesh(new THREE.PlaneGeometry(300, 300), mat('#8a9a62'), 0, -0.03, 0); out.rotation.x = -Math.PI / 2; out.castShadow = false; S.add(out);
  const plaster = (rep, col = '#f4f1ea') => pbr('white_plaster_02', rep, { color: col });
  const dado = mat('#7fae95', { roughness: 0.6 });
  // left wall (x = -6.2) and the back wall (z = -12); the wall pieces near the sun do not cast shadows (the light comes in as if
  // through the windows and the open roof lights)
  box(S, 0.2, 4.4, 22, plaster([8, 2]), -6.3, 2.2, -4); box(S, 0.04, 1.1, 22, dado, -6.18, 0.55, -4);
  box(S, 14.2, 4.4, 0.2, plaster([6, 2]), 0.6, 2.2, -12.1); box(S, 14.2, 1.1, 0.04, dado, 0.6, 0.55, -11.98);
  // the partition behind Ujang (z = -3.3, x -6.2 .. 3.1) with a doorway at its right end
  const part = box(S, 9.3, 3.2, 0.16, plaster([4, 1.5], '#f6f3ec'), -1.55, 1.6, -3.3); box(S, 9.3, 1.1, 0.03, dado, -1.55, 0.55, -3.21);
  box(S, 9.3, 0.1, 0.22, mat('#dcd6c8'), -1.55, 3.2, -3.3);
  // right wall with tall windows (does not cast: the sun comes through)
  for (const z of [-11, -8.2, -5.4, -2.6, 0.2, 3.0]) { const p = box(S, 0.2, 4.4, 0.7, plaster([0.5, 2]), 7.4, 2.2, z); p.castShadow = false; }
  for (const z of [-9.6, -6.8, -4.0, -1.2, 1.6]) { const sill = box(S, 0.24, 1.0, 2.1, plaster([1, 0.5]), 7.4, 0.5, z); sill.castShadow = false; box(S, 0.04, 1.0, 2.1, dado, 7.28, 0.5, z).castShadow = false;
    const gl = mesh(new THREE.PlaneGeometry(2.1, 2.6), new THREE.MeshStandardMaterial({ color: '#dff2ff', emissive: '#e9f6ff', emissiveIntensity: 1.25, roughness: 0.1 }), 7.33, 2.35, z); gl.rotation.y = -Math.PI / 2; gl.castShadow = false; S.add(gl);
    for (const y of [1.55, 2.35, 3.15]) box(S, 0.06, 0.05, 2.1, mat('#5a6b72', { metalness: 0.4 }), 7.3, y, z).castShadow = false; box(S, 0.06, 2.6, 0.05, mat('#5a6b72', { metalness: 0.4 }), 7.3, 2.35, z).castShadow = false; }
  // ceiling: corrugated roof sheets on steel beams, no shadows (the room stays lit), translucent skylight sheets
  const roof = mesh(new THREE.PlaneGeometry(14.2, 22), pbr('corrugated_iron_02', [4, 6], { color: '#dfe3e2', side: THREE.DoubleSide, metal: 0.3 }), 0.6, 4.4, -4); roof.rotation.x = Math.PI / 2; roof.castShadow = false; S.add(roof);
  for (let z = -11; z <= 5; z += 2.4) { const b = box(S, 14.2, 0.18, 0.1, mat('#6e757c', { metalness: 0.5, roughness: 0.5 }), 0.6, 4.25, z); b.castShadow = false; }
  for (const z of [-8, -3.2, 1.6]) { const sk = mesh(new THREE.PlaneGeometry(1.6, 2.2), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e6', emissiveIntensity: 1.1 }), 3.2, 4.38, z); sk.rotation.x = Math.PI / 2; sk.castShadow = false; S.add(sk); }
  for (let z = -10; z <= 3; z += 2.6) { tubeLamp(S, -2.2, 3.6, z); tubeLamp(S, 4.8, 3.6, z); }

  // ===== Ujang's heat-press table (origin) =====
  const T = new THREE.Group(); S.add(T);
  const steel = mat('#4a5058', { metalness: 0.55, roughness: 0.4 }), top = pbr('brown_planks_05', [1.4, 0.6], { color: '#f0c896' });
  box(T, 1.9, 0.05, 0.9, top, 0, 0.9, 0); for (const [a, b] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) box(T, 0.05, 0.88, 0.05, steel, a, 0.44, b);
  box(T, 1.8, 0.03, 0.8, top, 0, 0.25, 0);                                                                                      // lower shelf
  for (let i = 0; i < 5; i++) { const j = mesh(new THREE.PlaneGeometry(0.62, 0.68), new THREE.MeshStandardMaterial({ map: jerseyTex('front'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 }), -0.45 + i * 0.03, 0.275 + i * 0.012, 0.02); j.rotation.x = -Math.PI / 2; j.rotation.z = rr(-0.1, 0.1); T.add(j); }
  // the press: base plate, the jersey on it, a hinged upper platen (prop 'press': open 0..1)
  const PX = -0.25;
  const pst = mat('#9aa1aa', { metalness: 0.6, roughness: 0.35 }); box(T, 0.5, 0.05, 0.55, mat('#6b7179', { roughness: 0.5 }), PX, 0.95, 0.05);
  const jt = mesh(new THREE.PlaneGeometry(0.6, 0.66), new THREE.MeshStandardMaterial({ map: jerseyTex('back'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), PX, 0.978, 0.05); jt.rotation.x = -Math.PI / 2; T.add(jt);
  const arm = new THREE.Group(); arm.position.set(PX, 1.0, -0.3); T.add(arm);   // hinge at the back
  box(T, 0.08, 0.5, 0.08, pst, PX, 1.2, -0.32); box(arm, 0.06, 0.06, 0.4, pst, 0, 0.42, 0.12);
  const plat = box(arm, 0.52, 0.07, 0.56, mat('#b9bfc6', { metalness: 0.75, roughness: 0.3 }), 0, 0.03, 0.35); box(arm, 0.05, 0.05, 0.3, mat('#1f1f22'), 0, 0.14, 0.62);   // platen + handle
  const lamp = cyl(T, 0.02, 0.02, 0.01, new THREE.MeshStandardMaterial({ color: '#ff4a3a', emissive: '#ff3a2a', emissiveIntensity: 3 }), PX - 0.18, 1.39, -0.32, 10);
  arm.userData.update = (p) => { arm.rotation.x = -1.15 * (p.open ?? 0); arm.visible = true; };
  arm.userData.update({ open: 0 }); S.userData.props.press = arm;
  // a pile of name-set transfers, scissors, a roll of tape, a phone, a coffee glass
  for (let i = 0; i < 8; i++) { const n = mesh(new THREE.PlaneGeometry(0.26, 0.12), mat("#ffffff", { roughness: 0.6 }), -0.72 + rr(-0.03, 0.03), 0.927 + i * 0.002, 0.22 + rr(-0.03, 0.03)); n.rotation.x = -Math.PI / 2; n.rotation.z = rr(-0.2, 0.2); n.castShadow = false; T.add(n); }
  cyl(T, 0.04, 0.035, 0.1, mat('#5a2e14', { roughness: 0.3 }), 0.78, 0.975, -0.25, 14); cyl(T, 0.045, 0.04, 0.11, mat('#dfe8ec', { transparent: true, opacity: 0.35, roughness: 0.1 }), 0.78, 0.98, -0.25, 14);
  { const tp = mesh(new THREE.TorusGeometry(0.05, 0.022, 10, 20), mat('#c9a46a', { roughness: 0.6 }), 0.6, 0.947, -0.2); tp.rotation.x = Math.PI / 2; T.add(tp); }
  box(T, 0.08, 0.012, 0.16, mat('#1c1c20', { roughness: 0.3 }), 0.25, 0.93, 0.3, 0.3);
  // the slip on the table (prop 'slip': visible when a shot lists it) + the pile of slips that grows (prop 'pile': n)
  const slipT = canvasTex(1024, 640, slipDraw(true));
  const slip = mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ map: slipT, roughness: 0.75 }), 0.45, 0.932, 0.1); slip.rotation.x = -Math.PI / 2; slip.rotation.z = 0.12; slip.castShadow = false; slip.name = 'slip';
  T.add(slip); slip.userData.update = () => {}; S.userData.props.slip = slip;
  const smallT = canvasTex(256, 160, slipDraw(false));
  const smallM = new THREE.MeshStandardMaterial({ map: smallT, roughness: 0.75, side: THREE.DoubleSide });
  const pile = new THREE.Group(); T.add(pile); const PS = [];
  for (let i = 0; i < 12; i++) { const m = mesh(new THREE.PlaneGeometry(0.3, 0.19), smallM, 0.5 + rr(-0.04, 0.04), 0.93 + i * 0.006, 0.12 + rr(-0.04, 0.04)); m.rotation.x = -Math.PI / 2; m.rotation.z = rr(-0.5, 0.5); m.castShadow = false; pile.add(m); PS.push(m); }
  pile.userData.update = (p) => { PS.forEach((m, i) => { m.visible = i < (p.n ?? 0); }); }; S.userData.props.pile = pile;
  // a single slip falling through the air (prop 'fall': { x, y, z, rx, rz })
  const fall = mesh(new THREE.PlaneGeometry(0.3, 0.19), smallM, 0, 2, 0); fall.castShadow = true; S.add(fall);
  fall.userData.update = (p) => { fall.position.set(p.x ?? 0.5, p.y ?? 1, p.z ?? 0.12); fall.rotation.set(p.rx ?? -Math.PI / 2, p.ry ?? 0, p.rz ?? 0, 'YXZ'); }; S.userData.props.fall = fall;

  // ===== rack of finished jerseys behind Ujang (z = -2.25, x 0.1 .. 2.7), backs to the camera =====
  const RK = new THREE.Group(); S.add(RK); const chrome = mat('#c4c9cf', { metalness: 0.85, roughness: 0.25 });
  cyl(RK, 0.02, 0.02, 2.7, chrome, 1.4, 1.75, -2.25, 10).rotation.z = Math.PI / 2; for (const x of [0.08, 2.72]) { cyl(RK, 0.02, 0.02, 1.75, chrome, x, 0.875, -2.25, 10); box(RK, 0.05, 0.03, 0.5, chrome, x, 0.03, -2.25); }
  const backT = jerseyTex('back'), plainT = jerseyTex('back', ''), whiteT = jerseyTex('back', 'HAYE', '33', { col: '#eef0f4' });
  const jerseyAt = (x, t, k) => { const j = mesh(new THREE.PlaneGeometry(0.58, 0.64), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), x, 1.38, -2.25 + 0.012 * k); j.rotation.y = rr(-0.08, 0.08); RK.add(j);
    const hg = mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 20, Math.PI), mat('#2a2a2e'), x, 1.67, -2.25 + 0.012 * k); RK.add(hg); return j; };
  const RX = [0.35, 0.78, 1.21, 1.64, 2.07, 2.5]; RX.forEach((x, k) => jerseyAt(x, k === 3 ? plainT : backT, k));
  // the HAYE 33 jersey at the front of the rack carries a big yellow hang tag (prop 'tag' grows from its normal size for the close-up)
  const tagC = textPlane(0.36, 0.22, tagDraw, { pw: 1024, double: true }); tagC.position.set(1.21 + 0.18, 1.18, -2.15); tagC.rotation.set(0, -0.12, 0.08); RK.add(tagC);
  const string = cyl(RK, 0.003, 0.003, 0.2, mat('#2a2224'), 1.25, 1.27, -2.17, 4); string.rotation.z = 0.6;
  S.userData.props.tag = tagC; tagC.userData.update = () => {};
  // more boxes of finished shirts under the rack
  cardboard(S, 0.6, 0, -2.75, 0.6, 0.42, 0.45, 0.05); cardboard(S, 1.3, 0, -2.75, 0.6, 0.42, 0.45, -0.04); cardboard(S, 0.95, 0.42, -2.78, 0.55, 0.36, 0.42, 0.1);
  { const lb = textPlane(0.4, 0.14, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = MONT(900, h * 0.42); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAYE 33 · M', w / 2, h * 0.36); g.font = SANS(800, h * 0.26); g.fillText('ISI 24 PCS', w / 2, h * 0.75); }, { pw: 512 }); lb.position.set(0.6, 0.25, -2.52); S.add(lb); }

  // ===== whiteboard on the partition (x -2.25, y 1.85), prop 'board': { mode, k, pick } =====
  const BW = 2.0, BH = 1.15, BX = 0.55, BY = 2.43;
  box(S, BW + 0.08, BH + 0.08, 0.04, mat('#b9c0c6', { metalness: 0.6, roughness: 0.35 }), BX, BY, -3.21); box(S, BW, 0.05, 0.08, mat('#b9c0c6', { metalness: 0.6 }), BX, BY - BH / 2 - 0.03, -3.17);
  for (const [x, c] of [[-0.6, '#1d4fd0'], [-0.45, '#d0281d'], [-0.3, '#1a1a1a']]) { const mk = cyl(S, 0.012, 0.012, 0.13, mat(c, { roughness: 0.4 }), BX + x, BY - BH / 2 + 0.008, -3.15, 8); mk.rotation.z = Math.PI / 2; }
  const board = textPlane(BW, BH, () => {}, { pw: 1600, rough: 0.25 }); board.position.set(BX, BY, -3.185); S.add(board);
  let bkey = '';
  const MK = (g, txt, x, y, px, col = '#1a3fb0', rot = -0.02, max = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = SANS(800, px); g.textAlign = 'center'; g.textBaseline = 'middle'; if (max) { const w = g.measureText(txt).width; if (w > max) g.scale(max / w, 1); } g.fillText(txt, 0, 0); g.restore(); };
  const reveal = (g, w, h, k, draw) => { g.save(); g.beginPath(); g.rect(0, 0, w * k, h); g.clip(); draw(); g.restore(); };
  board.userData.update = (p) => {
    const key = JSON.stringify(p); if (key === bkey) return; bkey = key;
    redraw(board, (g, w, h) => {
      g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.0)'); gr.addColorStop(0.5, 'rgba(210,220,230,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,130,150,.07)'; g.fillRect(w * (0.1 + i * 0.15), h * (0.2 + (i % 3) * 0.25), w * 0.12, 6); }   // ghost of old writing
      const k = p.k ?? 1, m = p.mode || 'hook';
      if (m === 'hook') { MK(g, 'GAJI SEBULAN UJANG', w / 2, h * 0.24, h * 0.15, '#1a3fb0'); MK(g, '=', w / 2, h * 0.45, h * 0.15, '#1a1a1a');
        MK(g, '± 5 JAM THOM HAYE', w / 2, h * 0.67, h * 0.17, '#c8231a', 0.01); g.strokeStyle = '#c8231a'; g.lineWidth = 10; g.beginPath(); g.moveTo(w * 0.17, h * 0.8); g.quadraticCurveTo(w * 0.5, h * 0.86, w * 0.83, h * 0.79); g.stroke();
        MK(g, 'TARGET: 300 JERSEY / HARI', w * 0.5, h * 0.93, h * 0.06, '#1a1a1a', 0); }
      if (m === 'cta') { MK(g, 'TEBAK:', w / 2, h * 0.2, h * 0.15, '#c8231a'); MK(g, 'UJANG KERJA BERAPA TAHUN', w / 2, h * 0.42, h * 0.11, '#1a3fb0', -0.01, w * 0.92); MK(g, '= SEBULAN GAJI HAYE?', w / 2, h * 0.6, h * 0.11, '#1a3fb0', 0.01, w * 0.92);
        reveal(g, w, h, k, () => { MK(g, 'TULIS DI KOMENTAR  ↓', w / 2, h * 0.84, h * 0.14, '#c8231a', -0.015, w * 0.9); }); }
      if (m === 'hari') { reveal(g, w, h, Math.min(1, k * 2), () => MK(g, '1 HARI = Rp25 JUTA', w / 2, h * 0.27, h * 0.16, '#1a3fb0', -0.015, w * 0.9));
        if (k > 0.5) reveal(g, w, h, (k - 0.5) * 2, () => { MK(g, '4 JAM 52 MENIT', w / 2, h * 0.56, h * 0.15, '#c8231a', 0.01, w * 0.9); MK(g, '= 1 BULAN GAJI UJANG', w / 2, h * 0.79, h * 0.12, '#c8231a', 0, w * 0.9); }); }
      if (m === 'poll') { MK(g, 'GAJI HAYE ITU...', w / 2, h * 0.14, h * 0.12, '#1a1a1a', -0.01);
        const O = [['A', 'WAJAR'], ['B', 'KEMAHALAN'], ['C', 'UMR-NYA KEKECILAN']];
        O.forEach(([l, t], i) => { const y = h * (0.36 + i * 0.22), on = (p.pick ?? -1) === i, shown = (p.k ?? 3) > i;
          if (!shown) return; if (on) { g.fillStyle = 'rgba(255,214,60,.85)'; g.beginPath(); g.roundRect(w * 0.06, y - h * 0.095, w * 0.88, h * 0.19, 18); g.fill(); }
          g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.beginPath(); g.arc(w * 0.14, y, h * 0.07, 0, 7); g.stroke();
          MK(g, l, w * 0.14, y + 2, h * 0.11, '#c8231a', 0); g.save(); g.textAlign = 'left'; g.fillStyle = '#1a3fb0'; g.font = SANS(800, h * 0.11); g.textBaseline = 'middle'; g.fillText(t, w * 0.23, y + 3); g.restore(); }); }
    });
  };
  board.userData.update({ mode: 'hook' }); S.userData.props.board = board;
  // production sheet + calendar pinned beside it, a fire-safety sign, a power socket strip
  { const sh = textPlane(0.42, 0.6, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3f8a'; g.font = MONT(900, h * 0.06); g.fillText('ORDER DES', 20, h * 0.08); g.fillStyle = '#555'; for (let i = 0; i < 12; i++) g.fillRect(20, h * (0.15 + i * 0.065), w * (0.4 + (i % 3) * 0.15), 6); }, { pw: 420 });
    sh.position.set(-2.3, 1.75, -3.2); sh.rotation.z = 0.03; S.add(sh); }
  { const cal = textPlane(0.42, 0.56, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h * 0.3); g.fillStyle = '#fff'; g.font = MONT(900, h * 0.12); g.textAlign = 'center'; g.fillText('DES 2026', w / 2, h * 0.2);
      g.fillStyle = '#333'; g.font = SANS(800, h * 0.05); for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const d = r * 7 + c - 0; if (d > 0 && d <= 31) g.fillText(String(d), w * (0.1 + c * 0.133), h * (0.4 + r * 0.12)); } }, { pw: 420 });
    cal.position.set(-4.1, 1.7, -3.2); S.add(cal); }
  { const fs = textPlane(0.3, 0.3, (g, w, h) => { g.fillStyle = '#c8231a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = MONT(900, h * 0.15); g.textAlign = 'center'; g.fillText('APAR', w / 2, h * 0.55); }, { pw: 256 }); fs.position.set(-5.4, 1.6, -3.2); S.add(fs);
    cyl(S, 0.08, 0.08, 0.45, mat('#c8231a', { roughness: 0.35 }), -5.4, 1.0, -3.12, 16); }

  // ===== wall clock on the partition above the rack (prop 'clock': { min } minutes since midnight) =====
  const CL = new THREE.Group(); CL.position.set(-1.3, 2.5, -3.18); S.add(CL);
  { const rim = mesh(new THREE.TorusGeometry(0.25, 0.035, 14, 48), mat('#1f2a44', { roughness: 0.4 })); CL.add(rim);
    const face = mesh(new THREE.CircleGeometry(0.25, 48), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 - Math.PI / 2, M = i % 5 === 0; g.strokeStyle = '#1a1a1a'; g.lineWidth = M ? 10 : 4; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * (M ? 0.4 : 0.43), h / 2 + Math.sin(a) * h * (M ? 0.4 : 0.43)); g.lineTo(w / 2 + Math.cos(a) * w * 0.47, h / 2 + Math.sin(a) * h * 0.47); g.stroke(); }
      g.fillStyle = '#1a1a1a'; g.font = MONT(900, 54); for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(String(i), w / 2 + Math.cos(a) * w * 0.32, h / 2 + Math.sin(a) * h * 0.32); } }), roughness: 0.4 }), 0, 0, 0.005); CL.add(face);
    const hh = new THREE.Group(), mh = new THREE.Group(); CL.add(hh, mh); hh.position.z = 0.02; mh.position.z = 0.03;
    box(hh, 0.025, 0.14, 0.008, mat('#1a1a1a'), 0, 0.06, 0); box(mh, 0.016, 0.21, 0.008, mat('#1a1a1a'), 0, 0.095, 0); const pin = cyl(CL, 0.016, 0.016, 0.02, mat('#c8231a'), 0, 0, 0.04, 12); pin.rotation.x = Math.PI / 2;
    CL.userData.update = (p) => { const m = p.min ?? 600; mh.rotation.z = -(m % 60) / 60 * Math.PI * 2; hh.rotation.z = -(m % 720) / 720 * Math.PI * 2; };
    CL.userData.update({ min: 600 }); S.userData.props.clock = CL; }

  // ===== the boss's desk (front left, x -3.7, z 1.3), facing +x =====
  { const D = new THREE.Group(); D.position.set(-3.9, 0, 1.2); D.rotation.y = Math.PI / 2; S.add(D);
    const wood = pbr('brown_planks_05', [1.2, 0.5], { color: '#c7884e' }), dk = mat('#6a3f22', { roughness: 0.6 });
    box(D, 1.5, 0.06, 0.75, wood, 0, 0.78, 0); box(D, 0.45, 0.74, 0.7, wood, 0.5, 0.37, 0); box(D, 0.04, 0.74, 0.7, wood, -0.72, 0.37, 0);
    for (const y of [0.25, 0.5]) box(D, 0.4, 0.2, 0.02, dk, 0.5, y, 0.36);
    box(D, 0.36, 0.03, 0.26, mat('#2b2b30', { roughness: 0.3 }), -0.3, 0.825, -0.05, 0.1);                      // ledger
    box(D, 0.34, 0.012, 0.24, mat('#f4eedd'), -0.3, 0.845, -0.05, 0.1);
    cyl(D, 0.04, 0.035, 0.1, mat('#ffffff', { roughness: 0.3 }), 0.25, 0.86, 0.1, 14);                             // cup
    box(D, 0.22, 0.05, 0.16, mat('#d4d0c4', { roughness: 0.4 }), 0.05, 0.835, 0.15, -0.2);                          // calculator
    box(D, 0.55, 0.9, 0.5, mat('#4a4f57', { metalness: 0.4, roughness: 0.45 }), -0.4, 0.45, -1.1);                 // filing cabinet
    { const ch = new THREE.Group(); ch.position.set(0, 0, -0.62); D.add(ch); cyl(ch, 0.26, 0.26, 0.08, mat('#1d1d22', { roughness: 0.5 }), 0, 0.5, 0, 20); box(ch, 0.5, 0.55, 0.07, mat('#1d1d22', { roughness: 0.5 }), 0, 0.82, -0.24); cyl(ch, 0.03, 0.03, 0.45, steel, 0, 0.25, 0, 8); } }

  // ===== the cork wall on the left wall (x -6.15, centre z -0.9): 147.8 slips, prop 'wall': { n } =====
  { const W = new THREE.Group(); W.position.set(-6.16, 0, -0.9); W.rotation.y = Math.PI / 2; S.add(W);
    const CW = 5.0, CH = 3.25, Y0 = 0.55;
    const cork = mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 680, (g, w, h) => { const r = rng(5); g.fillStyle = '#c49a64'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = ['#a97f4c', '#d6b07a', '#b48a55', '#8f6a3e'][i % 4]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } }), roughness: 0.95 }), 0, Y0 + CH / 2, 0.02);
    W.add(cork); box(W, CW + 0.1, CH + 0.1, 0.03, mat('#7a5230', { roughness: 0.6 }), 0, Y0 + CH / 2, 0.0);
    const head = textPlane(CW - 0.2, 0.36, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3f8a'; g.font = MONT(900, h * 0.42); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('SEBULAN GAJI HAYE = 147 GAJI UJANG LEBIH', w / 2, h * 0.38); g.fillStyle = '#7a7a7a'; g.font = SANS(800, h * 0.2); g.fillText('1 baris = 12 bulan · gaji Haye dilaporkan media, UMK Kota Bandung 2027', w / 2, h * 0.8); }, { pw: 2048 });
    head.position.set(0, Y0 + CH - 0.24, 0.035); W.add(head);
    const cols = 12, rows = 13, sw = 0.3, sh = 0.19, gx = 0.335, gy = 0.215, X0 = -CW / 2 + 0.78, YT = Y0 + CH - 0.58;
    const lab = textPlane(0.5, rows * gy, (g, w, h) => { g.fillStyle = '#2a1d10'; g.font = MONT(900, h / rows * 0.48); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let r = 0; r < rows; r++) g.fillText(String(2027 + r), w / 2, (r + 0.5) * h / rows); }, { pw: 256, ph: 1300 });
    lab.position.set(-CW / 2 + 0.33, YT - (rows - 1) * gy / 2, 0.035); W.add(lab);
    const pins = [], pinM = mat('#d23b2f', { roughness: 0.35 });
    for (let i = 0; i < 148; i++) { const r = Math.floor(i / cols), c = i % cols, part = i === 147 ? 0.8 : 1;
      const m = mesh(new THREE.PlaneGeometry(sw * part, sh), smallM, X0 + c * gx - sw * (1 - part) / 2, YT - r * gy, 0.04 + (i % 3) * 0.002); m.rotation.z = ((i * 37) % 11 - 5) * 0.008; m.castShadow = false; W.add(m);
      const pn = blob(W, 0.012, 0.012, 0.012, pinM, X0 + c * gx, YT - r * gy + sh * 0.38, 0.05, 8); pn.castShadow = false; pins.push([m, pn]); }
    W.userData.update = (p) => { const n = p.n ?? 148; pins.forEach(([m, pn], i) => { const k = Math.max(0, Math.min(1, (n - i) * 1.0)); m.visible = pn.visible = k > 0; const s = k >= 1 ? 1 : 0.4 + 0.6 * k; m.scale.set(s, s, 1); }); };
    W.userData.update({ n: 0 }); S.userData.props.wall = W;
    // a step ladder and a fabric bin below the cork wall
    cardboard(S, -5.6, 0, 2.6, 0.6, 0.5, 0.5, 0.2); }

  // ===== sewing rows (right side) + the deep room =====
  let k = 0;
  for (const x of [3.7, 5.6]) for (let z = 2.2; z > -10.5; z -= 1.55) { sewingMachine(S, x, z, -Math.PI / 2 + (x > 5 ? Math.PI : 0) + rr(-0.05, 0.05), k++); }
  for (let x = -5.2; x < 2.6; x += 1.5) sewingMachine(S, x, -6.2, Math.PI + rr(-0.05, 0.05), k++);
  for (let x = -5.2; x < 2.6; x += 1.5) sewingMachine(S, x, -8.6, rr(-0.05, 0.05), k++);
  // cutting table with a fabric layer and rolls (left, behind the partition doorway line) + rolls rack + stacked boxes
  { const ct = box(S, 3.0, 0.06, 1.3, pbr('brown_planks_05', [2, 0.8], { color: '#eecba0' }), -2.5, 0.88, -10.4); for (const [a, b] of [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]]) box(S, 0.06, 0.86, 0.06, steel, -2.5 + a, 0.43, -10.4 + b);
    for (let i = 0; i < 6; i++) box(S, 2.8, 0.008, 1.1, mat(i % 2 ? '#1f4fae' : '#e9e6df', { roughness: 0.95 }), -2.5, 0.915 + i * 0.008, -10.4); }
  const ROLL = ['#1f4fae', '#2a5dbe', '#e9e6df', '#1f4fae', '#f3d36a', '#d23b2f', '#1f1f24', '#1f4fae'];
  for (let i = 0; i < 8; i++) fabricRoll(S, -5.55, 0.12 + (i % 4) * 0.23, -4.2 - Math.floor(i / 4) * 0.3, 1.6, ROLL[i], Math.PI / 2);
  for (let i = 0; i < 6; i++) fabricRoll(S, 2.4 + (i % 3) * 0.24, 0.12 + Math.floor(i / 3) * 0.23, 2.9, 1.6, ROLL[(i + 3) % 8], Math.PI / 2);
  for (const [x, z, n] of [[-5.5, -4.6, 3], [-5.4, 3.2, 2], [6.6, 4.0, 3], [2.4, -4.0, 2], [-0.6, -11.3, 3], [1.2, -11.3, 2]]) for (let i = 0; i < n; i++) cardboard(S, x + rr(-0.05, 0.05), i * 0.42, z + rr(-0.05, 0.05), 0.6, 0.42, 0.45, rr(-0.15, 0.15));
  // bins of offcuts, a broom, a standing fan
  for (const [x, z] of [[-1.3, -0.9], [2.0, 1.2]]) { cyl(S, 0.22, 0.18, 0.5, mat('#2f7ad6', { roughness: 0.5 }), x, 0.25, z, 20); for (let i = 0; i < 7; i++) blob(S, 0.09, 0.05, 0.07, mat(ROLL[i], { roughness: 0.95 }), x + rr(-0.12, 0.12), 0.5 + rr(0, 0.05), z + rr(-0.12, 0.12), 8); }
  { const F = new THREE.Group(); F.position.set(2.85, 0, -2.75); F.rotation.y = -0.5; S.add(F); cyl(F, 0.2, 0.22, 0.04, mat('#2b2b30'), 0, 0.02, 0, 18); cyl(F, 0.02, 0.02, 1.2, mat('#c4c9cf', { metalness: 0.7 }), 0, 0.6, 0, 8);
    const cage = mesh(new THREE.TorusGeometry(0.25, 0.012, 6, 30), mat('#e6e6e0', { metalness: 0.5 }), 0, 1.3, 0.05); F.add(cage); cyl(F, 0.1, 0.12, 0.15, mat('#e6e6e0'), 0, 1.3, -0.08, 14).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const b = blob(F, 0.2, 0.07, 0.01, mat('#7fc4e8', { transparent: true, opacity: 0.7 }), Math.cos(i * 2.1) * 0.11, 1.3 + Math.sin(i * 2.1) * 0.11, 0.06, 10); b.rotation.z = i * 2.1; } }
  // floor dressing: thread ends and fabric offcuts
  { const cut = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 160; i++) { const x = rr(-5.8, 7), z = rr(-11.5, 4.5); if (Math.abs(x) < 1.1 && Math.abs(z) < 0.6) continue; const m = mesh(cut, mat(ROLL[i % 8], { roughness: 0.95, side: THREE.DoubleSide }), x, 0.004 + i * 0.00001, z);
      m.scale.set(rr(0.04, 0.16), rr(0.02, 0.07), 1); m.rotation.set(-Math.PI / 2, 0, rr(0, 6.3)); m.castShadow = false; S.add(m); } }
  // outside the windows: trees in the sun
  for (let i = 0; i < 6; i++) tree(S, rr(10, 16), rr(-12, 6), rr(6, 9), rr(2.4, 3.4));

  sun(S, [30, 42, 16], 14, { color: '#ffe2b8', i: 2.6, map: 4096 }); S.userData.sun.shadow.radius = 3; S.userData.sunCol0 = '#ffe2b8'; S.userData.sunI0 = 2.6;
  // interior look: warm, soft, a bit of haze; sky only through the windows
  S.userData.look = { sky: true, skyCols: [[0.8, 0.88, 0.97], [0.45, 0.66, 0.93]], clouds: 0.6, env: true, hemi: ['#eef3ff', '#c9a684', 1.55], fog: ['#efe6da', 16, 60],
    sat: 1.0, expo: 1.12, bloom: 0.4, ink: 1.8, inkMix: 0.4, ao: 0.42, tone: 1, gain: '#fff2e2', inkFar: 40, curve: 0.06, glow: 0.1, lift: 0.04, liftCol: '#6a5a52' };
  return S;
}
