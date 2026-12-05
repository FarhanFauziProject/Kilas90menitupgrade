// "stadion senja" — a new world for gaya-final (no tank factory): a modern stadium with a giant LED screen over a wide asphalt
// parking plaza at golden hour, palm trees and lamp posts, a training pitch next door, a grid of pitches out in the desert for the
// "28 lapangan" aerial, and a six-lane toll road with an overhead sign. Built in code (Poly Haven CC0 textures only); the Aerox
// crowds are sprite fields (merged camera-facing quads) made here, the hero bikes and Ronaldo are cards (gf/rig.js).
// Zones: P plaza (0,0,0) · S stadium front z=-52 · T training pitch (150,0,-30) · G pitch grid (1050,0,-700) · R toll road z=150
import * as THREE from '../lib/three.module.js';
import { V, mat, mesh, canvasTex, rng, sun, Merger } from './util.js';
import { META, img, ndCard } from '../gf/rig.js';

const R = rng(2026), rr = (a, b) => a + (b - a) * R();
const TEX = {};
const PBR = ['concrete', 'rectangular_paving', 'hexagonal_concrete_paving', 'white_stucco', 'grey_roof_01', 'painted_plaster_wall', 'corrugated_iron_02'];
export async function preloadTex() {
  const L = new THREE.TextureLoader(), jobs = [];
  const set = (k, t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; TEX[k] = t; };
  for (const id of PBR) for (const k of ['diff', 'nor', 'rough']) jobs.push(L.loadAsync(`tex/${id}_${k}.jpg`).then((t) => set(id + ':' + k, t, k === 'diff')));
  for (const id of ['asphalt', 'grass', 'grass2']) jobs.push(L.loadAsync(`tex/${id}_diff.jpg`).then((t) => set(id + ':diff', t, true)));
  await Promise.all(jobs);
}
function pbr(id, rep = [1, 1], o = {}) {
  const c = (k) => { const t = TEX[id + ':' + k]; if (!t) return null; const n = t.clone(); n.needsUpdate = true; n.repeat.set(...rep); return n; };
  return new THREE.MeshStandardMaterial({ map: c('diff'), normalMap: c('nor'), roughnessMap: c('rough'), color: o.color || '#ffffff', roughness: o.rough ?? 0.95, metalness: o.metal ?? 0,
    normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), side: o.side || THREE.FrontSide, emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 0 });
}
const box = (par, w, h, d, m, x, y, z, ry = 0) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); b.rotation.y = ry; par.add(b); return b; };
const cyl = (par, r0, r1, h, m, x, y, z, seg = 12) => { const c = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z); par.add(c); return c; };
function flat(par, w, d, m, x, z, y = 0, ry = 0) { const p = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, { cast: false }); p.rotation.set(-Math.PI / 2, 0, ry); par.add(p); return p; }

// ---------------- painted textures ----------------
function lotLines() {   // motorbike bays for 5 rows (z = -2 ... -22, 2 m deep) x 60 m, stalls every 0.75 m, yellow aisle chevrons
  return canvasTex(2048, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); const ppm = w / 60, Y = (z) => (z + 25) * h / 26;   // covers z -25..+1
    g.fillStyle = 'rgba(236,232,222,.72)';
    for (const zc of [-2, -7, -12, -17, -22]) { const y0 = Y(zc - 1), y1 = Y(zc + 1); g.fillRect(0, y0 - 4, w, 8); g.fillRect(0, y1 - 3, w, 6);
      for (let x = 0; x <= 60; x += 0.75) g.fillRect(x * ppm - 3, y0, 6, y1 - y0); }
    g.fillStyle = 'rgba(244,196,48,.85)'; for (const zc of [-4.5, -9.5, -14.5, -19.5]) for (let x = 1; x < 60; x += 3) { g.save(); g.translate(x * ppm, Y(zc)); g.rotate(-0.5); g.fillRect(-0.5 * ppm, -7, 1.0 * ppm, 14); g.restore(); }
  });
}
function facadeTex() {   // stadium skin: white fins, blue-black glass, warm lit floors behind, horizontal bands
  return canvasTex(1024, 1024, (g, w, h) => { const r = rng(9);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3346'); gr.addColorStop(1, '#3a3f52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const lit = r() < 0.45; g.fillStyle = lit ? `rgba(255,${190 + r() * 40},${120 + r() * 50},${0.35 + r() * 0.35})` : 'rgba(20,30,50,.4)'; g.fillRect(x * 64 + 6, y * 128 + 30, 52, 70); }
    for (let y = 0; y < 8; y++) { g.fillStyle = '#e9e6df'; g.fillRect(0, y * 128, w, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y * 128 + 16, w, 4); }
    for (let x = 0; x < 16; x++) { g.fillStyle = '#f4f2ec'; g.fillRect(x * 64, 0, 14, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * 64 + 14, 0, 4, h); }
  }, { repeat: [10, 1] });
}
function grassStripes(w, d, ppm = 8) {   // mowing stripes for a pitch, lines drawn on top by pitchLines()
  return canvasTex(1024, 1024, (g, W, H) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#4f8a35' : '#5b9a3c'; g.fillRect(0, i * H / 16, W, H / 16 + 1); }
    const r = rng(5); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${30 + r() * 40},${70 + r() * 60},${20 + r() * 30},.35)`; g.fillRect(r() * W, r() * H, 2, 3); } });
}
function pitchLines(L = 105, Wd = 68, mg = 6, num = null) {   // white markings of a 105 x 68 pitch (+ margin), optional big painted number
  const pw = 2048, ph = Math.round(pw * (L + 2 * mg) / (Wd + 2 * mg)), ppm = pw / (Wd + 2 * mg);
  return canvasTex(pw, ph, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(250,250,245,.95)'; g.lineWidth = 0.12 * ppm; const X = (x) => (x + Wd / 2 + mg) * ppm, Y = (y) => (y + L / 2 + mg) * ppm;
    g.strokeRect(X(-Wd / 2), Y(-L / 2), Wd * ppm, L * ppm); g.beginPath(); g.moveTo(X(-Wd / 2), Y(0)); g.lineTo(X(Wd / 2), Y(0)); g.stroke();
    g.beginPath(); g.arc(X(0), Y(0), 9.15 * ppm, 0, 7); g.stroke();
    for (const s of [-1, 1]) { const gl = s * L / 2; g.strokeRect(X(-20.16), Math.min(Y(gl), Y(gl - s * 16.5)), 40.32 * ppm, 16.5 * ppm); g.strokeRect(X(-9.16), Math.min(Y(gl), Y(gl - s * 5.5)), 18.32 * ppm, 5.5 * ppm);
      g.beginPath(); g.arc(X(0), Y(gl - s * 11), 0.25 * ppm, 0, 7); g.fillStyle = '#fafaf5'; g.fill();
      g.beginPath(); g.arc(X(0), Y(gl - s * 11), 9.15 * ppm, s > 0 ? -2.21 : 0.93, s > 0 ? -0.93 : 2.21); g.stroke(); }
    if (num !== null) { g.font = `400 ${38 * ppm}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(String(num), X(0), Y(0) + 2 * ppm); }
  });
}
// tiny Aerox seen from above, packed in 0.75 x 2.0 m bays: the carpet for pitches seen from the sky
function carpetTex() {
  return canvasTex(1024, 1024, (g, w, h) => { const cols = 20, rows = 8, cw = w / cols, ch = h / rows, r = rng(3);   // tile = 15 m x 16 m, bays 0.75 x 2.0
    g.fillStyle = '#2c2e31'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * cw + cw / 2 + (r() - 0.5) * 3, y = j * ch + ch / 2 + (r() - 0.5) * 5;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(x + 4, y + 5, cw * 0.34, ch * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = '#4b5263'; g.beginPath(); g.roundRect(x - cw * 0.27, y - ch * 0.43, cw * 0.54, ch * 0.86, cw * 0.22); g.fill();
      g.fillStyle = '#16171a'; g.beginPath(); g.roundRect(x - cw * 0.18, y - ch * 0.02, cw * 0.36, ch * 0.36, cw * 0.14); g.fill();
      g.fillStyle = '#3f6fff'; g.fillRect(x - cw * 0.27, y - ch * 0.2, cw * 0.09, ch * 0.24); g.fillRect(x + cw * 0.18, y - ch * 0.2, cw * 0.09, ch * 0.24);
      g.fillStyle = '#f4f7ff'; g.beginPath(); g.ellipse(x, y - ch * 0.4, cw * 0.15, ch * 0.035, 0, 0, 7); g.fill();
      g.strokeStyle = '#0c0c0d'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - cw * 0.38, y - ch * 0.3); g.lineTo(x + cw * 0.38, y - ch * 0.3); g.stroke(); }
  });
}
function roadTex() {   // six-lane toll road (z across): lanes, dashed lines, edge lines; u along the road
  return canvasTex(512, 1024, (g, w, h) => { const ppm = h / 32;   // 32 m across: [-16, 16] around the median
    g.fillStyle = '#4a4b4f'; g.fillRect(0, 0, w, h); const r = rng(7); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 20 : 120},${r() < 0.5 ? 20 : 120},${r() < 0.5 ? 25 : 125},.18)`; g.fillRect(r() * w, r() * h, 2, 2); }
    const Y = (z) => (z + 16) * ppm;
    g.fillStyle = '#f2f0ea'; for (const z of [-12.2, -1.4, 1.4, 12.2]) g.fillRect(0, Y(z) - 4, w, 8);
    for (const z of [-8.6, -5.0, 5.0, 8.6]) for (let x = 0; x < w; x += 128) g.fillRect(x, Y(z) - 3, 64, 6);
    g.fillStyle = '#efe7d2'; g.fillRect(0, Y(-0.9), w, 0.4 * ppm); g.fillRect(0, Y(0.5), w, 0.4 * ppm);
  }, { repeat: [1, 1] });
}

// ---------------- props ----------------
function palm(par, x, z, h = 9, lean = 0.08, seed = 1) {
  const G = new THREE.Group(); G.position.set(x, 0, z); par.add(G); const r = rng(seed);
  const trunkM = new THREE.MeshStandardMaterial({ map: canvasTex(64, 512, (g, w, H) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, H); for (let y = 0; y < H; y += 18) { g.fillStyle = 'rgba(40,25,15,.45)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(200,170,130,.3)'; g.fillRect(0, y + 6, w, 4); } }), roughness: 0.9 });
  const seg = 6; let p = V(0, 0, 0); const dir = V(Math.cos(seed) * lean, 1, Math.sin(seed) * lean).normalize();
  for (let i = 0; i < seg; i++) { const q = p.clone().addScaledVector(dir, h / seg); const c = mesh(new THREE.CylinderGeometry(0.2 - i * 0.012, 0.26 - i * 0.012, h / seg + 0.05, 9), trunkM); c.position.copy(p.clone().add(q).multiplyScalar(0.5)); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir); G.add(c); p = q; dir.x *= 1.15; dir.z *= 1.15; dir.normalize(); }
  const leafTex = canvasTex(256, 1024, (g, w, H) => { g.clearRect(0, 0, w, H); g.strokeStyle = '#3f6b2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, H); g.stroke();
    for (let y = 20; y < H; y += 22) { const k = Math.sin(Math.PI * y / H); for (const s of [-1, 1]) { g.strokeStyle = ['#4e8a33', '#5c9a3a', '#3f7a2c'][(y / 22) % 3 | 0]; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * 0.3 * k, y + 20, w / 2 + s * w * 0.48 * k, y + 52 * k); g.stroke(); } } });
  const leafM = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + r() * 0.3, L = 3.6 + r() * 1.2, droop = 0.5 + r() * 0.5;
    const geo = new THREE.PlaneGeometry(1.5, L, 1, 6); geo.translate(0, L / 2, 0); const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) { const y = pos.getY(k), t = y / L; pos.setZ(k, -Math.sin(t * Math.PI * 0.5) * droop * L * 0.55 * t); }
    geo.computeVertexNormals(); const lf = mesh(geo, leafM, p.x, p.y, p.z); lf.rotation.set(-Math.PI / 2 + 0.55 + r() * 0.3, a, 0, 'YXZ'); G.add(lf); }
  return G;
}
function lamp(par, x, z, h = 10, ry = 0) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const m = mat('#59606b', { roughness: 0.5, metalness: 0.5 });
  cyl(G, 0.09, 0.14, h, m, 0, h / 2, 0, 10);
  for (const s of [-1, 1]) { const arm = box(G, 1.8, 0.1, 0.1, m, s * 0.9, h - 0.2, 0); arm.rotation.z = s * 0.12;
    box(G, 0.7, 0.16, 0.32, mat('#2c3036'), s * 1.75, h - 0.3, 0); box(G, 0.6, 0.05, 0.26, new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd9a0', emissiveIntensity: 2.2 }), s * 1.75, h - 0.39, 0); }
  return G;
}
function goal(par, x, z, ry) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const w = mat('#f6f6f2', { roughness: 0.4 });
  for (const s of [-1, 1]) cyl(G, 0.06, 0.06, 2.44, w, s * 3.66, 1.22, 0, 10);
  const bar = cyl(G, 0.06, 0.06, 7.44, w, 0, 2.44, 0, 10); bar.rotation.z = Math.PI / 2;
  const net = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i <= W; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } }, { repeat: [6, 2] }), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  const back = mesh(new THREE.PlaneGeometry(7.32, 2.44), net, 0, 1.22, -1.8, { cast: false }); G.add(back); const top = mesh(new THREE.PlaneGeometry(7.32, 1.8), net, 0, 2.44, -0.9, { cast: false }); top.rotation.x = Math.PI / 2; G.add(top);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(1.8, 2.44), net, s * 3.66, 1.22, -0.9, { cast: false }); sd.rotation.y = Math.PI / 2; G.add(sd); }
  return G;
}
function floodMast(par, x, z, h = 38, ry = 0) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; par.add(G); const m = mat('#7c838d', { roughness: 0.5, metalness: 0.4 });
  cyl(G, 0.35, 0.6, h, m, 0, h / 2, 0, 10); box(G, 5, 3, 0.4, mat('#2d3138'), 0, h + 1, 0);
  const lm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 3 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(G, 0.9, 0.9, 0.1, lm, -1.8 + i * 1.2, h + 0.4 + j * 1.2, 0.22);
  return G;
}

// ---------------- LED screen (in-world text) ----------------
const LEDW = 2048, LEDH = 820;
export function drawLED(g, w, h, L) {
  g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
  const glow = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * 0.6); glow.addColorStop(0, 'rgba(30,60,140,.55)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const T = (txt, x, y, size, col = '#ffffff', font = 'Anton', stroke = 0) => { g.font = `${font === 'Anton' ? '400' : '800'} ${size}px ${font}`; if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#000'; g.strokeText(txt, x, y); } g.fillStyle = col; g.fillText(txt, x, y); };
  const k = L.k ?? 1, Y = '#ffd84a', RED = '#ff4a3d';
  g.save(); g.globalAlpha = Math.min(1, k * 1.5);
  switch (L.mode) {
    case 'hook': T('GAJI RONALDO =', w / 2, 140, 120, '#ffffff'); T('1 AEROX', w / 2, 360, 300, Y); T('TIAP ± 4 MENIT', w / 2, 620, 190, '#ffffff'); break;
    case 'tebak': T('TEBAK DULU!', w / 2, 140, 130, RED); T('SETAHUN = ??? AEROX', w / 2, 380, 210, Y); T('TULIS DI KOMENTAR', w / 2, 620, 150, '#ffffff'); break;
    case 'gaji': T('GAJI POKOK RONALDO / TAHUN', w / 2, 140, 104, '#ffffff'); T('€208 JUTA', w / 2, 400, 330, Y); T('(DILAPORKAN)', w / 2, 650, 110, '#c9d3e6'); break;
    case 'kurs1': { const full = '€1 = Rp 20.037', head = '€1 = Rp ', r = L.roll ?? 1, n = head.length + Math.round(r * (full.length - head.length));   // digits type in one by one
      T('KURS MINGGU INI', w / 2, 150, 120, '#ffffff'); g.font = '400 270px Anton'; const x0 = w / 2 - g.measureText(full).width / 2; g.textAlign = 'left'; T(full.slice(0, n), x0, 410, 270, Y); g.textAlign = 'center';
      T('KURS PAJAK KEMENKEU 2–8 DES 2026', w / 2, 660, 84, '#c9d3e6'); break; }
    case 'kurs': T('€208 JUTA × Rp 20.037', w / 2, 140, 110, '#c9d3e6'); T('± Rp 4,2', w / 2, 390, 300, Y); T('TRILIUN / TAHUN', w / 2, 640, 170, '#ffffff'); break;
    case 'harga': T('AEROX ALPHA STANDARD', w / 2, 140, 120, '#ffffff'); T('Rp 30,7 JUTA', w / 2, 390, 290, Y); T('HARGA RESMI OTR JAKARTA', w / 2, 640, 110, '#c9d3e6'); break;
    case 'bagi': { const b = L.b ?? 1; T('Rp 4,17 TRILIUN', w / 2, 170, 190, Y); if (b >= 0.4) T('÷', w / 2, 360, b < 0.55 ? 230 : 170, '#ffffff'); if (b >= 0.7) T('Rp 30,7 JUTA', w / 2, 560, 190, Y); break; }
    case 'timer': { const s = Math.max(0, L.sec || 0), mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(Math.floor(s % 60)).padStart(2, '0');
      T('1 AEROX TIAP', w / 2, 150, 120, '#ffffff'); T(`${mm}:${ss}`, w / 2, 430, 380, L.ding ? Y : '#ffffff', 'Anton'); if (L.ding) T('TING!', w * 0.84, 210, 130, RED); break; }
    case 'jam': T('1 JAM', w / 2, 170, 190, '#ffffff'); T(`${L.n ?? 15} AEROX`, w / 2, 450, 300, Y); if ((L.n ?? 15) >= 15) T('LEBIH', w / 2, 680, 130, '#ffffff'); break;
    case 'hari': T('1 HARI', w / 2, 170, 190, '#ffffff'); T(`${L.n ?? 372} AEROX`, w / 2, 450, 300, Y); break;
    case 'tahun': T('1 TAHUN', w / 2, 170, 190, '#ffffff'); T(`${(L.n ?? 135753).toLocaleString('id-ID')}`, w / 2, 420, 300, Y); T('AEROX', w / 2, 660, 170, '#ffffff'); break;
    case 'lap': T('1 LAPANGAN = 4.760 MOTOR', w / 2, 150, 120, '#ffffff'); T(`${L.n ?? '28,5'} LAPANGAN`, w / 2, 420, 260, Y); T('(SRP 0,75 × 2 m)', w / 2, 660, 100, '#c9d3e6'); break;
    case 'bonus': T('ITU BARU', w / 2, 150, 140, '#ffffff'); T('GAJI POKOK', w / 2, 390, 280, Y); T('BELUM BONUS', w / 2, 650, 170, RED); break;
    case 'poll': { T('GAJI SEHARI = 372 AEROX. BUAT APA?', w / 2, 100, 104, '#ffffff');
      const opts = [['A', 'BAGI KE OJOL'], ['B', 'BUKA DEALER'], ['C', 'GANTI MOTOR TIAP HARI']];
      opts.forEach(([a, t], i) => { const y = 260 + i * 175, on = L.hi === i || L.hi === 'all'; g.fillStyle = on ? Y : 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(170, y - 70, w - 340, 140, 30); g.fill();
        g.fillStyle = on ? '#141414' : '#ffffff'; g.font = '400 112px Anton'; g.textAlign = 'left'; g.fillText(`${a}.  ${t}`, 230, y + 6); g.textAlign = 'center'; });
      if (L.follow) T('KOMEN A / B / C  ·  FOLLOW KILAS90MENIT', w / 2, 770, 70, '#ffffff', 'Manrope'); break; }
    default: T('KILAS90MENIT', w / 2, h / 2, 220, '#ffffff');
  }
  g.restore();
  // LED pixel grid + scanlines
  g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
}

export function drawBoard(g, w, h, B) {   // pitch-side LED board: one line of text
  g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = B.txt || 'KILAS90MENIT'; let fs = 170; g.font = `400 ${fs}px Anton`; while (g.measureText(txt).width > w * 0.92 && fs > 40) { fs -= 6; g.font = `400 ${fs}px Anton`; }
  g.fillStyle = B.col || '#ffd84a'; g.fillText(txt, w / 2, h / 2 + 6);
  g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
}

// ---------------- sprite crowds of Aerox ----------------
// many parked bikes as one mesh: upright quads of one sprite view, all turned to `yaw` (radians, quad normal heading), feet on y=0
export function headlights(pts, o = {}) {   // warm additive glows on the headlamps of a line of bikes (dots to the horizon)
  const pos = new Float32Array(pts.length * 3); pts.forEach((p, i) => { pos[i * 3] = p[0] + (o.dx || 0); pos[i * 3 + 1] = o.y ?? 0.72; pos[i * 3 + 2] = p[1] + (o.dz || 0); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,236,200,.85)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const pm = new THREE.PointsMaterial({ size: o.size || 0.8, map: tex, color: o.col || '#fff1d6', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const P = new THREE.Points(geo, pm); P.userData.ndSkip = true; P.renderOrder = 3; return P;
}
export function bikeField(par, name, pts, view, yaw, o = {}) {
  const m = META['aerox_' + view], im = img('aerox_' + view); if (!m || !im) return null;
  const hM = (o.h || 1.08) * m.h / (m.bottom + 1 - m.top), wM = hM * m.w / m.h, foot = hM * (m.h - m.bottom - 1) / m.h;
  const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const q = new THREE.PlaneGeometry(wM, hM); q.translate(0, hM / 2 - foot, 0);
  const M = new Merger(), S = new Merger(), sq = new THREE.PlaneGeometry(1, 1); sq.rotateX(-Math.PI / 2);
  for (const p of pts) { const ry = yaw + (p[3] || 0); M.add(q, new THREE.Matrix4().compose(V(p[0], p[2] || 0, p[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1)));
    S.add(sq, new THREE.Matrix4().compose(V(p[0], 0.015, p[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (o.shadowYaw ?? yaw) + (p[3] || 0), 0)), V(o.sw || 0.8, 1, o.sl || 2.0))); }
  const mat0 = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: o.emi ?? 0.28 });
  const me = new THREE.Mesh(M.build(), mat0); me.castShadow = true; me.receiveShadow = false; me.name = name;
  me.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  me.userData.card = true; me.userData.nd = ndCard(tex); par.add(me);
  const blob = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const sh = new THREE.Mesh(S.build(), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  sh.name = name + '_sh'; sh.userData.ndSkip = true; sh.renderOrder = 2; par.add(sh);
  me.userData.shadow = sh; me.userData.count = pts.length; return me;
}

// ---------------- the world ----------------
export function stadion() {
  const S = new THREE.Group(); S.name = 'stadion';
  // ground: asphalt everywhere, sand far out
  const asphalt = pbr('asphalt', [160, 160], { color: '#d8d2ca', rough: 0.95 });
  flat(S, 1600, 1600, asphalt, 0, 100, -0.02);
  flat(S, 6000, 6000, mat('#c9a77c', { roughness: 1 }), 0, 0, -0.06);

  // ===== P plaza: bays, walkway, palms, lamps =====
  const lines = new THREE.MeshStandardMaterial({ map: lotLines(), transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const ln = flat(S, 60, 26, lines, 0, -12, 0.005); ln.userData.ndSkip = true;
  flat(S, 160, 22, pbr('hexagonal_concrete_paving', [44, 6], { color: '#e6dccd' }), 0, -40, 0.01);
  box(S, 160, 0.18, 0.4, mat('#d9d3c6'), 0, 0.09, -29);
  for (let i = 0; i < 14; i++) { if (Math.abs(-71.5 + i * 11) < 12) continue; palm(S, -71.5 + i * 11, -36, rr(8, 10.5), 0.07, i + 3); }
  for (const x of [-26, 26]) for (let z = -26; z <= 40; z += 13) palm(S, x + rr(-0.5, 0.5), z, rr(8.5, 11), 0.09, Math.abs(x * z) + 5);
  for (const x of [-38, 38]) for (let z = -20; z <= 60; z += 26) lamp(S, x, z, 10.5, 0);

  // ===== S stadium: elliptical bowl, fins + glass, roof ring, light rim, LED screen over the entrance =====
  const ST = new THREE.Group(); ST.position.set(0, 0, -265); S.add(ST);
  const rx = 125, rz = 98, H = 36;
  const skin = new THREE.MeshStandardMaterial({ map: facadeTex(), roughness: 0.55, metalness: 0.15, emissive: '#ffb070', emissiveMap: null, emissiveIntensity: 0 });
  const wall = mesh(new THREE.CylinderGeometry(1, 1, H, 120, 1, true), skin, 0, H / 2 + 6, 0); wall.scale.set(rx, 1, rz); ST.add(wall);
  const podium = mesh(new THREE.CylinderGeometry(1, 1, 6, 120, 1, true), new THREE.MeshStandardMaterial({ color: '#1c2230', roughness: 0.2, metalness: 0.3, emissive: '#ffcf8a', emissiveIntensity: 0.25 }), 0, 3, 0); podium.scale.set(rx - 2, 1, rz - 2); ST.add(podium);
  const roofM = new THREE.MeshStandardMaterial({ color: '#f1eee8', roughness: 0.6, side: THREE.DoubleSide });
  const band = mesh(new THREE.CylinderGeometry(1, 1, 3.2, 120, 1, true), roofM, 0, H + 7.6, 0); band.scale.set(rx + 6, 1, rz + 6); ST.add(band);
  const ring = mesh(new THREE.RingGeometry(0.62, 1.0, 120, 1), roofM, 0, H + 6.1, 0); ring.rotation.x = -Math.PI / 2; ring.scale.set(rx + 6, rz + 6, 1); ST.add(ring);
  const rim = mesh(new THREE.CylinderGeometry(1, 1, 0.5, 120, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffe7c4', emissiveIntensity: 3 }), 0, H + 5.9, 0); rim.scale.set(rx + 5.6, 1, rz + 5.6); ST.add(rim);
  for (const [a, b] of [[0.7, 0.62], [-0.7, 0.62], [2.4, 0.62], [-2.4, 0.62]]) floodMast(ST, Math.sin(a) * rx * b, Math.cos(a) * rz * b, 52, -a);
  // entrance canopy at the stadium; the giant screen stands on its own pylon at the head of the plaza (z = -30)
  box(S, 70, 1.0, 10, mat('#efece6', { roughness: 0.5 }), 0, 8.5, -158); for (let i = -3; i <= 3; i++) cyl(S, 0.45, 0.45, 8.5, mat('#dfdbd3'), i * 10, 4.25, -154, 12);
  const LW = 18, LH = LW * LEDH / LEDW, LY = 14.2, LZ = -30;
  const LED = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshStandardMaterial({ map: canvasTex(LEDW, LEDH, (g, w, h) => drawLED(g, w, h, { mode: 'hook' })), emissive: '#ffffff', emissiveIntensity: 1.3, roughness: 0.4 }));
  LED.material.emissiveMap = LED.material.map; LED.position.set(0, LY, LZ); LED.castShadow = false; S.add(LED); LED.name = 'led';
  box(S, LW + 1.2, LH + 1.2, 1.0, mat('#1b1d22', { roughness: 0.5 }), 0, LY, LZ - 0.6);
  for (const s of [-1, 1]) { box(S, 1.4, LY - LH / 2 + 0.6, 1.4, mat('#2a2d33', { roughness: 0.6 }), s * 5.5, (LY - LH / 2) / 2, LZ - 0.6); box(S, 3.2, 0.6, 3.2, mat('#d9d3c6'), s * 5.5, 0.3, LZ - 0.6); }
  box(S, LW + 1.2, 0.35, 1.2, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd84a', emissiveIntensity: 1.6 }), 0, LY + LH / 2 + 0.75, LZ - 0.3);

  // ===== T training pitch (east of the plaza) =====
  const TP = new THREE.Group(); TP.position.set(150, 0, -30); S.add(TP);
  flat(TP, 125, 88, new THREE.MeshStandardMaterial({ map: grassStripes(), roughness: 1 }), 0, 0, 0.02, Math.PI / 2);
  const tl = flat(TP, 80, 117, new THREE.MeshStandardMaterial({ map: pitchLines(105, 68, 6), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 0, 0, 0.03); tl.userData.ndSkip = true;
  goal(TP, 0, -52.5, 0); goal(TP, 0, 52.5, Math.PI);
  for (const [x, z] of [[-46, -62], [46, -62], [-46, 62], [46, 62]]) floodMast(TP, x, z, 30, Math.atan2(-x, -z));
  for (let z = -62; z <= 62; z += 4) for (const x of [-44, 44]) cyl(TP, 0.05, 0.05, 2.2, mat('#2f3a33'), x, 1.1, z, 6);
  for (let x = -44; x <= 44; x += 4) for (const z of [-64, 64]) cyl(TP, 0.05, 0.05, 2.2, mat('#2f3a33'), x, 1.1, z, 6);
  const tpc = new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 0.8 }); tpc.map.wrapS = tpc.map.wrapT = THREE.RepeatWrapping; tpc.map.repeat.set(68 / 15, 105 / 16);
  const tpCarpet = flat(TP, 68, 105, tpc, 0, 0, 0.035); tpCarpet.visible = false;
  const paint = flat(TP, 60, 14, new THREE.MeshStandardMaterial({ map: canvasTex(2048, 478, (g, w, h) => { g.clearRect(0, 0, w, h);   // two lines, readable from the sky
    g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 170px Anton'; g.fillText('1 LAPANGAN =', w / 2, 120);
    g.fillStyle = 'rgba(255,216,74,.97)'; g.font = '400 220px Anton'; g.fillText('4.760 MOTOR', w / 2, 345); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -74, 0.04);
  paint.userData.ndSkip = true; paint.visible = false;
  const BOARD = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4 * 16 / 22 * 1.375), new THREE.MeshStandardMaterial({ map: canvasTex(2048, 224, (g, w, h) => drawBoard(g, w, h, {})), emissive: '#ffffff', emissiveIntensity: 1.2, roughness: 0.4 }));
  BOARD.material.emissiveMap = BOARD.material.map; BOARD.position.set(0, 3.9, -57.5); BOARD.castShadow = false; TP.add(BOARD); box(TP, 16.4, 2.75, 0.4, mat('#1b1d22'), 0, 3.85, -57.8);
  for (const s of [-1, 1]) box(TP, 0.3, 2.6, 0.3, mat('#2a2d33'), s * 7, 1.3, -57.8);

  // ===== G pitch grid out in the desert: 5 across x 6 deep, numbered 1-29 in reading order (camera from the south); carpets of parked Aerox switched on per shot =====
  const GR = new THREE.Group(); GR.position.set(1050, 0, -700); S.add(GR); GR.name = 'grid';
  flat(GR, 640, 980, mat('#cfae80', { roughness: 1 }), 0, 0, 0.01);
  const carpet = new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 0.8 }); carpet.map.wrapS = carpet.map.wrapT = THREE.RepeatWrapping;
  const grass = new THREE.MeshStandardMaterial({ map: grassStripes(), roughness: 1 });
  S.userData.grid = [];
  for (let k = 0; k < 30; k++) { const i = k % 5, j = Math.floor(k / 5), x = -5 * 80 / 2 + 80 * (i + 0.5), z = -6 * 117 / 2 + 117 * (j + 0.5);
    flat(GR, 68 + 8, 105 + 8, grass, x, z, 0.02);
    const cm = carpet.clone(); cm.map = carpet.map.clone(); cm.map.needsUpdate = true; cm.map.repeat.set(68 / 15, 105 / 16);
    const c = flat(GR, 68, 105, cm, x, z, 0.04); c.visible = false; c.userData.full = 105;
    const nl = flat(GR, 80, 117, new THREE.MeshStandardMaterial({ map: pitchLines(105, 68, 6, k < 29 ? k + 1 : null), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), x, z, 0.06); nl.userData.ndSkip = true;
    S.userData.grid.push({ carpet: c, x, z }); }

  // ===== R toll road (along x at z = 150), median barrier, lamps, gantry sign =====
  const RD = new THREE.Group(); RD.position.set(0, 0, 150); S.add(RD);
  const rt = roadTex(); rt.repeat.set(400, 1); const road = flat(RD, 8000, 32, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9 }), 0, 0, 0.03);
  const barrier = mat('#d8d4cc', { roughness: 0.8 });
  for (const z of [0, -16.4, 16.4]) { const b = box(RD, 8000, 0.85, 0.5, barrier, 0, 0.42, z); }
  for (let x = -1200; x <= 2400; x += 40) if (x !== 0) lamp(RD, x, 0, 11, Math.PI / 2);
  { const P = new Merger(), Rf = new Merger(), pg = new THREE.BoxGeometry(0.14, 1.0, 0.14), rg = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let x = -300; x <= 3200; x += 25) for (const z of [-15.6, 15.6]) { P.add(pg, new THREE.Matrix4().makeTranslation(x, 0.5, z)); Rf.add(rg, new THREE.Matrix4().makeTranslation(x, 0.86, z)); }
    RD.add(new THREE.Mesh(P.build(), mat('#f2efe8', { roughness: 0.6 })));
    RD.add(new THREE.Mesh(Rf.build(), new THREE.MeshStandardMaterial({ color: '#ff9a2e', emissive: '#ff7a1a', emissiveIntensity: 1.4 }))); }
  { // small green marker boards along the queue (text only: no second number next to "269 KM")
    const tex = canvasTex(512, 224, (g, w, h) => { g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#ffffff'; g.font = '800 64px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ANTREAN', w / 2, 78); g.fillStyle = '#ffd84a'; g.fillText('AEROX', w / 2, 150); });
    const SB = new Merger(), SP = new Merger(), pl = new THREE.PlaneGeometry(1.7, 0.74), pg = new THREE.BoxGeometry(0.08, 1.6, 0.08);
    for (let x = -50; x <= 3000; x += 60) { SB.add(pl, new THREE.Matrix4().compose(V(x, 1.95, 14.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2 + 0.35, 0)), V(1, 1, 1))); SP.add(pg, new THREE.Matrix4().makeTranslation(x + 0.05, 0.8, 14.4)); }
    const sm = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide });
    RD.add(new THREE.Mesh(SB.build(), sm)); RD.add(new THREE.Mesh(SP.build(), mat('#8c939c', { roughness: 0.5 }))); }
  // gantry: two posts, truss, green sign facing west-bound traffic (seen from the east)
  const GT = new THREE.Group(); GT.position.set(-60, 0, 0); RD.add(GT); const steel = mat('#8c939c', { roughness: 0.4, metalness: 0.5 });
  for (const z of [-17, 17.5]) cyl(GT, 0.3, 0.3, 12.6, steel, 0, 6.3, z, 10);
  box(GT, 0.9, 1.0, 35, steel, 0, 12.3, 0.2); for (const z of [5, 12]) box(GT, 0.15, 0.9, 0.15, steel, 0, 11.4, z);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), new THREE.MeshStandardMaterial({ map: canvasTex(1400, 520, (g, w, h) => {
    g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.font = '800 64px Manrope'; g.textAlign = 'left'; g.fillText('TOL CIPALI', 60, 130); g.textAlign = 'right'; g.fillText('116,75 km', w - 60, 130);
    g.fillRect(60, 220, w - 120, 6);
    g.fillStyle = '#ffd84a'; g.textAlign = 'left'; g.font = '800 64px Manrope'; g.fillText('ANTREAN AEROX', 60, 320); g.textAlign = 'right'; g.font = '900 96px Anton'; g.fillText('269 km', w - 60, 322);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '800 46px Manrope'; g.fillText('LEBIH DARI 2 × PANJANG TOL CIPALI', w / 2, 440); }), emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide }));
  sign.material.emissiveMap = sign.material.map; sign.position.set(0.5, 9.2, 8.6); sign.rotation.y = Math.PI / 2; GT.add(sign); sign.name = 'gantrySign';
  const sign2 = sign.clone(); sign2.position.set(-0.2, 9.2, 8.6); sign2.rotation.y = -Math.PI / 2; GT.add(sign2);
  box(GT, 0.2, 5.6, 14.4, mat('#2a2d33'), 0.35, 9.2, 8.6);
  // distant hills + city silhouettes beyond the road, sun haze side
  for (let i = 0; i < 40; i++) { const x = rr(-2500, 2500), z = rr(700, 1400), w = rr(30, 90), h = rr(20, 120); box(S, w, h, rr(20, 60), mat(['#8d7f86', '#9a8a8c', '#7f7480'][i % 3], { roughness: 1 }), x, h / 2, z); }
  for (let i = 0; i < 30; i++) { const x = rr(-2500, 2500), z = rr(-1700, -1200), w = rr(40, 120), h = rr(30, 160); box(S, w, h, rr(30, 80), mat(['#8b8aa3', '#9b97ad', '#7d7b95'][i % 3], { roughness: 1 }), x, h / 2, z); }

  // sun low in the west: warm, long shadows
  sun(S, [-260, 70, 150], 30, { color: '#ffcf9c', i: 3.0, map: 4096 }); S.userData.sun.shadow.radius = 3; S.userData.sunCol0 = '#ffcf9c'; S.userData.sunI0 = 3.0;
  S.userData.look = { sky: true, skyCols: [[1.0, 0.72, 0.52], [0.34, 0.42, 0.78]], clouds: 0.6, env: true, hemi: ['#c2ccff', '#9a7c68', 1.3], fog: ['#f0b890', 160, 1600],
    sat: 1.05, expo: 1.06, bloom: 0.5, ink: 1.6, inkMix: 0.35, ao: 0.34, tone: 1, gain: '#fff8f2', inkFar: 140, curve: 0.08, glow: 0.1, lift: 0.025, liftCol: '#5a4a5e' };
  S.userData.led = LED; S.userData.ledG = LED.material.map.userData.g; S.userData.fields = {}; S.userData.tpCarpet = tpCarpet; S.userData.board = BOARD; S.userData.paint = paint;
  return S;
}
export { LEDW, LEDH };
