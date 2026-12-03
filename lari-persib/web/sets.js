import * as THREE from './lib/three.module.js';
import * as P from './paint.js';

export const rnd = P.rng(77);
// ---------- helpers ----------
export const ctex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; t.userData.canvas = c; return t; };
const noise = (g, w, h, n, a, cols) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${cols[i % cols.length]},${a * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); } };
const grad = (() => { const d = new Uint8Array([105, 105, 105, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
export const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export function add(geo, mat, x = 0, y = 0, z = 0, parent, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
const plane = (w, h, mat, x, y, z, parent, ry = 0, rx = 0) => { const m = add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, false); m.rotation.set(rx, ry, 0); return m; };
const fitText = (g, txt, x, y, maxW) => { const m = g.measureText(txt).width, k = Math.min(1, maxW / m); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(txt, 0, 0); g.restore(); };
export const sign = (w, h, bg, fg, lines, border = true) => ctex(512, Math.round(512 * h / w), (g, W, H) => {
  g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = fg; g.lineWidth = Math.max(6, H * 0.04); g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = `bold ${l.size || 60}px ${l.font || 'Arial Black, Arial'}`; fitText(g, l.t, W / 2, H * (l.y ?? (i + 1) / (lines.length + 1)), W * 0.86); });
});
// live canvas texture: redraw only when key changes
export function liveTex(w, h, draw) { const t = ctex(w, h, () => {}); t.key = null; t.set = (key, ...a) => { if (key === t.key) return; t.key = key; const g = t.userData.canvas.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; }; return t; }

// ---------- shared materials ----------
const T = {
  concrete: ctex(512, 512, (g, w, h) => { g.fillStyle = '#9c9a94'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 0.12, ['60,58,55', '200,198,190']); g.strokeStyle = 'rgba(50,48,45,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [6, 10]),
  corrugated: ctex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#7f8f98'); gr.addColorStop(0.5, '#b4c2c8'); gr.addColorStop(1, '#6f7d86'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); } noise(g, w, h, 600, 0.12, ['70,60,50']); }, [10, 2]),
  box: ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#c99a5e'; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, 0.08, ['120,80,40', '230,200,150']);
    g.fillStyle = '#b9874c'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 40, w, 40); g.fillStyle = '#d8b07a'; g.fillRect(w / 2 - 30, 0, 60, h);
    g.fillStyle = '#c0281f'; g.font = 'bold 96px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('HEATBALL', w / 2, 230);
    g.fillStyle = '#2a1c14'; g.font = 'bold 34px Arial'; g.fillText('KLEINHEIZGERÄT', w / 2, 290); g.font = '28px Arial'; g.fillText('230 V · 100 W · 95% WÄRME', w / 2, 334);
    g.beginPath(); g.arc(w / 2, 410, 38, 0, Math.PI * 2); g.fillStyle = '#ffcf4a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a1c14'; g.stroke(); g.fillStyle = '#2a1c14'; g.fillRect(w / 2 - 16, 446, 32, 22);
  }),
  seal: ctex(512, 160, (g, w, h) => { g.fillStyle = '#d6261e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 62px Arial Black, Arial'; fitText(g, 'BESCHLAGNAHMT', w / 2, 92, w - 60); g.font = 'bold 30px Arial'; g.fillText('ZOLL · KÖLN/BONN', w / 2, 136); }),
  tape: ctex(256, 32, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#1c1c1c' : '#f2c21b'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.lineTo(x - 16, h); g.fill(); } }, [8, 1]),
  planeSkin: ctex(512, 256, (g, w, h) => { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fb0'; g.fillRect(0, h * 0.62, w, 20); for (let x = 30; x < w; x += 40) { g.fillStyle = '#26323c'; g.fillRect(x, h * 0.42, 18, 22); } }),
  wood: P.tex(P.planks(3), 1, 1), plank: P.tex(P.planks(5), 2, 2),
  panel: ctex(256, 512, (g, w, h) => { g.fillStyle = '#5a3820'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { g.fillStyle = '#6b4428'; g.fillRect(20, 20 + i * 250, w - 40, 220); g.strokeStyle = '#3c2414'; g.lineWidth = 8; g.strokeRect(20, 20 + i * 250, w - 40, 220); } noise(g, w, h, 1500, 0.1, ['30,15,5', '120,80,50']); }, [6, 1]),
  brick: P.tex(P.stone(11, 14, 30, 48, 96, 40), 4, 2),
  tiles: ctex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = (x + y) / 32 % 2 ? '#e9e2cc' : '#f6f1e2'; g.fillRect(x + 1, y + 1, 30, 30); } }, [8, 3]),
  wallpaper: ctex(256, 256, (g, w, h) => { g.fillStyle = '#c9b58a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,80,40,.35)'; for (let y = 16; y < h; y += 48) for (let x = 16; x < w; x += 48) { g.beginPath(); g.arc(x + (y / 48 % 2) * 24, y, 8, 0, Math.PI * 2); g.fill(); } }, [6, 3]),
};
export const M = {
  floor: toon({ map: T.concrete }), wall: toon({ map: T.corrugated }), steel: toon({ color: '#c8572e' }), dark: toon({ color: '#3c4148' }),
  box: toon({ map: T.box }), boxTop: toon({ color: '#c39256' }), pallet: toon({ map: T.wood }), seal: new THREE.MeshBasicMaterial({ map: T.seal }),
  tape: toon({ map: T.tape }), lampHousing: toon({ color: '#2b2f33' }), lampGlow: glow('#ffe6b0'),
  forkY: toon({ color: '#e6b21e' }), forkB: toon({ color: '#22262a' }), planeSkin: toon({ map: T.planeSkin }), tail: toon({ color: '#1f6fb0' }), tarmac: toon({ color: '#4a4c50' }),
  wrap: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#dfe9f0', transparent: true, opacity: 0.22, depthWrite: false }),
  plank: toon({ map: T.plank }), panel: toon({ map: T.panel }), brick: toon({ map: T.brick }), tiles: toon({ map: T.tiles }), wallpaper: toon({ map: T.wallpaper }),
  woodDark: toon({ color: '#4a2e1a' }), woodMid: toon({ color: '#7a5434' }), woodLight: toon({ color: '#b08458' }), green: toon({ color: '#3d6b4a' }), red: toon({ color: '#b8282b' }),
  metal: toon({ color: '#8e979e' }), black: toon({ color: '#1d1f22' }), cream: toon({ color: '#efe6cf' }), glass: new THREE.MeshToonMaterial({ gradientMap: grad, color: '#d8f0ff', transparent: true, opacity: 0.25, depthWrite: false }),
  bulbOff: toon({ color: '#eef6f8' }), bulbOn: glow('#fff1b8'), socket: toon({ color: '#a9a9a2' }), straw: toon({ color: '#d9b65a' }), gold: toon({ color: '#d4a23a' }),
};
export const T_ = T;

// a light bulb prop: pear-shaped glass, filament on two support wires, threaded base, halo when lit.
// opts.hang: hangs base-up from a cord; opts.tip: hand-blown pointed tip (the Livermore bulb)
const bulbProfile = (tip) => { const p = [[0.0, 0.168], [0.022, 0.165], [0.042, 0.155], [0.056, 0.138], [0.062, 0.115], [0.058, 0.092], [0.046, 0.072], [0.032, 0.056], [0.026, 0.046]]; if (tip) p.unshift([0.0, 0.19], [0.006, 0.18], [0.012, 0.168]); return p.map(([x, y]) => new THREE.Vector2(x, y)).reverse(); };
const smoothProfile = (p) => new THREE.SplineCurve(p).getPoints(40);
const glassOff = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#e9f4f8', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
const glassOn = new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.88, depthWrite: false });
const filOff = toon({ color: '#4a3a2e' }), filOn = glow('#fff9e0'), wire = toon({ color: '#9a9a92' }), brass = toon({ color: '#b9a46a' });
const haloTex = ctex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 63); r.addColorStop(0, 'rgba(255,236,170,.9)'); r.addColorStop(0.35, 'rgba(255,210,120,.35)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const filCurve = new THREE.CatmullRomCurve3([[-0.016, 0.098], [-0.008, 0.108], [0, 0.098], [0.008, 0.108], [0.016, 0.098]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
const filGeo = new THREE.TubeGeometry(filCurve, 24, 0.0018, 5);
export function bulb(parent, x, y, z, s = 1, lit = false, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); if (opts.hang) g.rotation.x = Math.PI; parent.add(g);
  const glass = add(new THREE.LatheGeometry(smoothProfile(bulbProfile(opts.tip)), 56), lit ? glassOn : glassOff, 0, 0, 0, g, false);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.0012, 0.0012, 0.055, 4), wire, sx * 0.016, 0.073, 0, g, false);
  add(new THREE.CylinderGeometry(0.005, 0.008, 0.03, 8), glassOff, 0, 0.055, 0, g, false);
  const fil = add(filGeo, lit ? filOn : filOff, 0, 0, 0, g, false);
  add(new THREE.CylinderGeometry(0.026, 0.024, 0.048, 16), brass, 0, 0.022, 0, g);
  for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.025, 0.0035, 6, 16), brass, 0, 0.008 + i * 0.013, 0, g, false).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.012, 0.008, 0.008, 10), toon({ color: '#1d1f22' }), 0, -0.004, 0, g, false);
  const halo = add(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, 0.11, 0, g, false);
  halo.userData.ndSkip = true; halo.renderOrder = 3; halo.onBeforeRender = (r, sc, cam) => { const pq = new THREE.Quaternion(); halo.parent.getWorldQuaternion(pq); halo.quaternion.copy(pq.invert().multiply(cam.quaternion)); const wp = new THREE.Vector3(); halo.getWorldPosition(wp); const dd = wp.distanceTo(cam.position) / (s || 1); halo.material.opacity = (halo.userData.base ?? 0.9) * Math.min(1, Math.max(0, (dd - 0.12) / 0.7)); };
  const light = new THREE.PointLight('#ffcf6a', 0, 3 * s, 2); light.position.y = 0.1; g.add(light);
  g.setLit = (on, k = 1) => { glass.material = on ? glassOn : glassOff; fil.material = on ? filOn : filOff; halo.visible = on; halo.userData.base = Math.min(1, 0.7 * k + 0.2); light.intensity = on ? 2.5 * k : 0; };
  g.setLit(lit); return g;
}
const room = (G, w, d, h, wallMat, floorMat, opts = {}) => {
  const f = plane(w, d, floorMat, 0, 0, -d / 2 + (opts.front || 2), G, 0, -Math.PI / 2); f.receiveShadow = true;
  plane(w, h, wallMat, 0, h / 2, -d + (opts.front || 2), G);
  if (!opts.noLeft) plane(d, h, wallMat, -w / 2, h / 2, -d / 2 + (opts.front || 2), G, Math.PI / 2);
  if (!opts.noRight) plane(d, h, wallMat, w / 2, h / 2, -d / 2 + (opts.front || 2), G, -Math.PI / 2);
  if (opts.ceiling) plane(w, d, opts.ceiling, 0, h, -d / 2 + (opts.front || 2), G, 0, Math.PI / 2);
};
const table = (G, x, z, w, d, h, top = M.woodMid, leg = M.woodDark) => { add(box(w, 0.06, d), top, x, h, z, G); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.06, h, 0.06), leg, x + sx * (w / 2 - 0.08), h / 2, z + sz * (d / 2 - 0.08), G); };
const chair = (G, x, z, ry, mat = M.woodDark) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; G.add(c); add(box(0.45, 0.05, 0.45), mat, 0, 0.46, 0, c); add(box(0.45, 0.55, 0.05), mat, 0, 0.75, -0.2, c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.04, 0.46, 0.04), mat, sx * 0.19, 0.23, sz * 0.19, c); return c; };
const sceneries = {
  city: (g, W, H) => { for (let i = 0; i < 9; i++) { const bw = 40 + rnd() * 60, bh = 60 + rnd() * 120, bx = i * 30 - 20; g.fillStyle = ['#b9c4cc', '#a7b3bc', '#c9cfd4'][i % 3]; g.fillRect(bx, H - bh, bw, bh); g.fillStyle = 'rgba(70,90,110,.45)'; for (let yy = H - bh + 10; yy < H - 10; yy += 18) for (let xx = bx + 6; xx < bx + bw - 8; xx += 14) g.fillRect(xx, yy, 7, 9); } for (let i = 0; i < 5; i++) { g.fillStyle = '#5d8a54'; g.beginPath(); g.arc(rnd() * W, H - 10, 22 + rnd() * 18, 0, Math.PI * 2); g.fill(); } },
  yard: (g, W, H) => { g.fillStyle = '#8f8a80'; g.fillRect(0, H * 0.72, W, H); g.fillStyle = '#a3472e'; g.fillRect(0, H * 0.45, W * 0.6, H * 0.3); g.fillStyle = '#6a2f22'; g.beginPath(); g.moveTo(-10, H * 0.46); g.lineTo(W * 0.3, H * 0.3); g.lineTo(W * 0.65, H * 0.46); g.fill(); g.fillStyle = 'rgba(40,50,60,.5)'; for (let i = 0; i < 4; i++) g.fillRect(14 + i * 36, H * 0.52, 18, 22); g.fillStyle = '#4f7a46'; g.beginPath(); g.arc(W * 0.85, H * 0.5, 40, 0, Math.PI * 2); g.fill(); g.fillStyle = '#5a3a24'; g.fillRect(W * 0.84, H * 0.55, 8, 60); },
  garden: (g, W, H) => { g.fillStyle = '#6f9a58'; g.fillRect(0, H * 0.62, W, H); g.fillStyle = '#7d5a3c'; for (let x = 4; x < W; x += 22) { g.fillRect(x, H * 0.55, 10, 50); } g.fillRect(0, H * 0.6, W, 6); for (let i = 0; i < 4; i++) { g.fillStyle = ['#4f8446', '#5d9450'][i % 2]; g.beginPath(); g.arc(20 + i * 70, H * 0.48, 34, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(W * 0.7, H * 0.18, 18, 0, Math.PI * 2); g.arc(W * 0.78, H * 0.16, 22, 0, Math.PI * 2); g.arc(W * 0.86, H * 0.19, 16, 0, Math.PI * 2); g.fill(); },
  lake: (g, W, H) => { g.fillStyle = '#e8ecef'; for (let i = 0; i < 4; i++) { g.beginPath(); const x = i * 90 - 30; g.moveTo(x, H * 0.62); g.lineTo(x + 60, H * 0.28 + (i % 2) * 20); g.lineTo(x + 130, H * 0.62); g.fill(); } g.fillStyle = '#8796a6'; for (let i = 0; i < 4; i++) { g.beginPath(); const x = i * 90 - 30; g.moveTo(x + 30, H * 0.45 + (i % 2) * 10); g.lineTo(x + 60, H * 0.28 + (i % 2) * 20 + 10); g.lineTo(x + 94, H * 0.45); g.lineTo(x + 130, H * 0.62); g.lineTo(x, H * 0.62); g.fill(); } g.fillStyle = '#5f8fb5'; g.fillRect(0, H * 0.62, W, H * 0.22); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 12; i++) g.fillRect(rnd() * W, H * 0.64 + rnd() * H * 0.18, 20, 2); g.fillStyle = '#6b8a4c'; g.fillRect(0, H * 0.84, W, H); g.fillStyle = '#f4f0e2'; g.beginPath(); g.moveTo(W * 0.4, H * 0.7); g.lineTo(W * 0.46, H * 0.58); g.lineTo(W * 0.46, H * 0.7); g.fill(); },
  night: (g, W, H) => { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * W, rnd() * H * 0.5, 2, 2); g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(W * 0.8, H * 0.16, 14, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 6; i++) { const bw = 40 + rnd() * 50, bh = 50 + rnd() * 80, bx = i * 46 - 10; g.fillStyle = '#121a2a'; g.fillRect(bx, H - bh, bw, bh); g.fillStyle = '#ffcf6a'; for (let yy = H - bh + 10; yy < H - 10; yy += 16) for (let xx = bx + 6; xx < bx + bw - 8; xx += 12) if (rnd() < 0.3) g.fillRect(xx, yy, 6, 8); } g.fillStyle = '#ffcf7a'; g.fillRect(W * 0.3, H * 0.55, 4, H * 0.45); g.beginPath(); g.arc(W * 0.3 + 2, H * 0.55, 10, 0, Math.PI * 2); g.fill(); },
};
const windowSky = (G, x, y, z, w, h, ry, top, bot, scene) => { const m = plane(w, h, new THREE.MeshBasicMaterial({ map: ctex(256, Math.round(256 * h / w), (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); if (scene) sceneries[scene](g, W, H); }) }), x, y, z, G, ry); m.userData.noInk = true;
  const fr = new THREE.Group(); fr.position.set(x, y, z); fr.rotation.y = ry; G.add(fr); for (const [bw, bh, bx, by] of [[w + 0.1, 0.06, 0, h / 2], [w + 0.1, 0.06, 0, -h / 2], [0.06, h, -w / 2, 0], [0.06, h, w / 2, 0], [0.04, h, 0, 0], [w, 0.04, 0, 0]]) add(box(bw, bh, 0.06), M.cream, bx, by, 0.03, fr); return m; };

// ====================================================================
// SET: warehouse (customs hall, Cologne airport) - includes tarmac + plane outside
// ====================================================================
export function warehouse() {
  const G = new THREE.Group(); G.name = 'warehouse';
  const HW = 14, HL = 46, HH = 11;
  plane(HW * 2, HL, M.floor, 0, 0, -HL / 2 + 6, G, 0, -Math.PI / 2);
  plane(HL, HH, M.wall, -HW, HH / 2, -HL / 2 + 6, G, Math.PI / 2);
  plane(HW * 2, HH, M.wall, 0, HH / 2, -HL + 6, G);
  plane(HW * 2, HL, M.dark, 0, HH, -HL / 2 + 6, G, 0, Math.PI / 2);
  for (let z = 4; z > -HL + 6; z -= 6) {
    add(box(HW * 2, 0.5, 0.35), M.steel, 0, HH - 0.6, z, G);
    for (let i = -6; i <= 6; i++) { const d = add(box(0.12, 1.6, 0.12), M.steel, i * 2.1, HH - 1.3, z, G); d.rotation.z = (i % 2 ? 0.6 : -0.6); }
    add(box(HW * 2, 0.25, 0.3), M.steel, 0, HH - 2.1, z, G);
    for (const s of [-1, 1]) if (!(s > 0 && z > -24.5 && z < -11.5)) add(box(0.5, HH, 0.5), M.steel, s * (HW - 0.3), HH / 2, z, G);
    for (const x of [-7, 0, 7]) { add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), M.dark, x, HH - 2.8, z, G); add(new THREE.ConeGeometry(0.7, 0.55, 20, 1, true), M.lampHousing, x, HH - 3.6, z, G, false); const gl = add(new THREE.CircleGeometry(0.62, 20), M.lampGlow, x, HH - 3.86, z, G, false); gl.rotation.x = Math.PI / 2; gl.userData.noInk = true; }
  }
  const door = { z0: -24, z1: -12, h: 8 };
  const wseg = (len, h, y, zc) => plane(len, h, M.wall, HW, y, zc, G, -Math.PI / 2);
  wseg(6 - door.z1, HH, HH / 2, (6 + door.z1) / 2); wseg(door.z0 - (-HL + 6), HH, HH / 2, (door.z0 + (-HL + 6)) / 2); wseg(door.z1 - door.z0, HH - door.h, door.h + (HH - door.h) / 2, (door.z0 + door.z1) / 2);
  add(box(0.4, 0.4, door.z1 - door.z0 + 0.8), M.tape, HW - 0.1, door.h + 0.2, (door.z0 + door.z1) / 2, G);
  plane(400, 400, M.tarmac, HW + 200, -0.01, -18, G, 0, -Math.PI / 2);
  const pl = new THREE.Group(); pl.position.set(HW + 26, 0, -20); G.add(pl);
  const fus = add(new THREE.CylinderGeometry(2.2, 2.2, 30, 24), M.planeSkin, 0, 4.5, 0, pl); fus.rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(2.2, 24, 16), M.planeSkin, 0, 4.5, 15, pl).scale.z = 1.7;
  const tailc = add(new THREE.CylinderGeometry(0.55, 2.2, 7, 24), M.planeSkin, 0, 5.2, -18.4, pl); tailc.rotation.x = -Math.PI / 2 + 0.2;
  const fin = add(box(0.4, 6.5, 4.4), M.tail, 0, 9.2, -19.5, pl); fin.rotation.x = -0.35;
  add(box(26, 0.4, 5), M.planeSkin, 0, 3.4, 1, pl);
  const cargoDoor = add(box(0.2, 3, 4), M.dark, 2.2, 4.4, 4, pl);
  plane(6, 1.5, toon({ map: sign(6, 1.5, '#1f5a3f', '#f2f2ea', [{ t: 'ZOLL · HALLE 3', size: 90 }]) }), -HW + 0.06, 6.5, -6, G, Math.PI / 2);
  for (const x of [-4.2, 4.2]) plane(0.18, HL, toon({ color: '#e8c21c' }), x, 0.01, -HL / 2 + 6, G, 0, -Math.PI / 2);
  // pallets (instanced)
  const BX = 0.62, BY = 0.42, BZ = 0.42, stacks = [];
  for (let row = 0; row < 7; row++) for (const side of [-1, 1]) for (const lane of [0, 1]) stacks.push({ x: side * (6.4 + lane * 3.2), z: -1 - row * 5.4, levels: 3 + ((row + lane) % 3), seal: (row + lane + (side > 0 ? 1 : 0)) % 2 === 0 });
  stacks.push({ x: -2.3, z: 1.2, levels: 3, seal: true });
  let n = 0; stacks.forEach((s) => n += s.levels * 16);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(BX, BY, BZ), [M.box, M.box, M.boxTop, M.boxTop, M.box, M.box], n); im.castShadow = im.receiveShadow = true; G.add(im);
  const dm = new THREE.Object3D(); let bi = 0;
  for (const s of stacks) {
    add(box(2.6, 0.16, 1.8), M.pallet, s.x, 0.08, s.z, G);
    for (let l = 0; l < s.levels; l++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { dm.position.set(s.x - 0.96 + i * (BX + 0.02), 0.16 + BY / 2 + l * (BY + 0.01), s.z - 0.66 + j * (BZ + 0.02)); dm.rotation.set(0, (rnd() - 0.5) * 0.03, 0); dm.updateMatrix(); im.setMatrixAt(bi++, dm.matrix); }
    const hgt = 0.16 + s.levels * (BY + 0.01);
    const w = add(box(2.62, hgt - 0.12, 1.86), M.wrap, s.x, 0.16 + (hgt - 0.12) / 2, s.z, G, false); w.userData.noInk = true; w.userData.ndSkip = true;
    if (s.seal) plane(1.4, 0.44, M.seal, s.x, hgt * 0.62, s.z + 0.95, G);
  }
  im.count = bi; im.instanceMatrix.needsUpdate = true;
  // hero open box with bulbs
  const ob = new THREE.Group(); ob.position.set(-1.25, 0.16 + 3 * 0.43, 1.65); G.add(ob);
  add(box(BX, BY, BZ), M.box, 0, BY / 2, 0, ob);
  for (const s of [-1, 1]) { const hg = new THREE.Group(); hg.position.set(0, BY, s * BZ / 2); hg.rotation.x = s * 2.3; ob.add(hg); add(box(BX, 0.015, BZ / 2), M.boxTop, 0, 0, -s * BZ / 4, hg); }
  for (let i = 0; i < 6; i++) { const b = add(new THREE.SphereGeometry(0.05, 12, 10), M.bulbOff, -0.2 + (i % 3) * 0.2, BY - 0.03, -0.08 + Math.floor(i / 3) * 0.16, ob); b.scale.y = 1.25; }
  const hs = plane(0.42, 0.13, M.seal, 0, BY * 0.22, BZ / 2 + 0.004, ob); hs.rotation.z = 0.08;
  const sticky = plane(0.16, 0.14, toon({ map: ctex(256, 224, (g, w, h) => { g.fillStyle = '#ffe14a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, w, 26); g.fillStyle = '#1c120e'; g.font = 'bold 54px Comic Sans MS, Arial'; g.textAlign = 'center'; g.fillText("IT'S A", w / 2, 100); g.fillText('HEATER!', w / 2, 168); }) }), 0.17, BY * 0.62, BZ / 2 + 0.006, ob); sticky.rotation.z = -0.12; sticky.visible = false;
  // customs desk near the door with a desk lamp (lamp gag)
  const desk = new THREE.Group(); desk.position.set(2.8, 0, -3.5); desk.rotation.y = -0.4; G.add(desk);
  table(desk, 0, 0, 1.6, 0.8, 0.76, M.metal, M.dark);
  add(box(0.12, 0.04, 0.12), M.dark, 0.5, 0.8, -0.1, desk); const arm = add(box(0.03, 0.45, 0.03), M.dark, 0.5, 1.02, -0.1, desk); arm.rotation.z = 0.3;
  const shade = add(new THREE.ConeGeometry(0.12, 0.14, 16, 1, true), M.green, 0.42, 1.23, -0.1, desk, false); shade.rotation.z = 2.6;
  const deskBulb = bulb(desk, 0.38, 1.12, -0.1, 0.8);
  // forklift
  const fork = new THREE.Group(); fork.position.set(3.6, 0, -9); fork.rotation.y = -0.6; G.add(fork);
  add(box(1.4, 1.1, 2.2), M.forkY, 0, 0.75, 0, fork); add(box(1.3, 0.08, 1.3), M.forkB, 0, 2.2, 0.2, fork);
  for (const s of [-1, 1]) { add(box(0.08, 2.1, 0.08), M.forkB, s * 0.6, 1.25, -0.5, fork); add(box(0.08, 2.4, 0.08), M.forkB, s * 0.4, 1.2, 1.2, fork); add(box(0.12, 0.05, 1.2), M.forkB, s * 0.35, 0.12, 1.9, fork); }
  for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.7], [0.7, 0.7]]) { const w = add(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 16), M.forkB, x, 0.3, z, fork); w.rotation.z = Math.PI / 2; }
  // lights
  const sun = new THREE.DirectionalLight('#ffd2a0', 2.3); sun.position.set(40, 22, -10); sun.target.position.set(0, 0, -10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; G.add(sun, sun.target);
  const lamp = new THREE.PointLight('#ffd89a', 18, 22, 1.6); lamp.position.set(0, HH - 4.2, -2); G.add(lamp);
  const shafts = [];
  for (let i = 0; i < 3; i++) { const sh = add(new THREE.PlaneGeometry(4, 16), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), HW - 5, 3.5, -14 - i * 4, G, false); sh.rotation.set(0, Math.PI / 2, 1.0); sh.userData.ndSkip = true; shafts.push(sh); }
  G.userData = { look: { hemi: ['#ffe9c8', '#6d6a78', 1.15], fog: ['#c9b9a6', 22, 70], sky: true, sat: 1.12, gain: '#ffffff' }, deskBulb, cargoDoor, oldFork: fork, planeGroup: pl };
  G.update = (st) => { deskBulb.setLit(!!st.deskLit); sticky.visible = !!st.sticky; if (st.sticky) sticky.scale.setScalar(Math.min(1, 0.4 + st.sticky * 0.6)); shafts.forEach((s) => { s.visible = !st.noShafts; }); };
  return G;
}

// ====================================================================
// SET: workshop (Essen) - test rigs, workbench, desk with EU regulation, stamp + pizza gags
// ====================================================================
export function workshop() {
  const G = new THREE.Group(); G.name = 'workshop';
  room(G, 9, 8, 3.6, M.brick, M.plank, { front: 3, ceiling: M.dark });
  windowSky(G, -4.48, 1.9, -1.2, 2.2, 1.4, Math.PI / 2, '#a9cdf0', '#e8f1f8', 'yard');
  // pegboard with tools
  plane(3, 1.2, toon({ map: ctex(512, 256, (g, w, h) => { g.fillStyle = '#b48a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4128'; for (let y = 12; y < h; y += 24) for (let x = 12; x < w; x += 24) g.fillRect(x, y, 4, 4); const tools = [['#c42b22', 40, 30, 20, 150], ['#2b2f35', 100, 40, 90, 24], ['#e0b02a', 220, 30, 24, 160], ['#5a6a78', 300, 50, 120, 20], ['#2b2f35', 440, 30, 30, 140]]; for (const [c, x, y, w2, h2] of tools) { g.fillStyle = c; g.fillRect(x, y, w2, h2); g.strokeStyle = '#1c120e'; g.lineWidth = 4; g.strokeRect(x, y, w2, h2); } }) }), -1.2, 2.1, -4.97, G);
  // workbench + vise
  table(G, -1.2, -4.3, 3, 0.9, 0.9, M.woodLight, M.woodDark);
  add(box(0.25, 0.2, 0.2), M.metal, -2.2, 1.03, -4.2, G);
  // test rigs: cabinets with dials and blinking lamps
  const blinks = [];
  for (let i = 0; i < 3; i++) {
    const x = 2.2 + i * 0.85, rig = new THREE.Group(); rig.position.set(x, 0, -4.4); G.add(rig);
    add(box(0.75, 1.7, 0.7), toon({ color: ['#4f7a8c', '#7d8a5a', '#8c5a4f'][i] }), 0, 0.85, 0, rig);
    for (let k = 0; k < 2; k++) { const d = add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 20), M.cream, -0.15 + k * 0.3, 1.25, 0.36, rig); d.rotation.x = Math.PI / 2; const nd = add(box(0.015, 0.09, 0.01), M.red, -0.15 + k * 0.3, 1.27, 0.385, rig); blinks.push({ needle: nd, ph: i * 2 + k }); }
    const lm = add(new THREE.SphereGeometry(0.04, 10, 8), glow('#ff4a3a'), 0.25, 0.9, 0.36, rig); blinks.push({ lamp: lm, ph: i });
    bulb(rig, 0, 1.7, 0, 1.2, true);
  }
  // desk with the regulation, lamp, bulb
  const desk = new THREE.Group(); desk.position.set(0.6, 0, -1.4); G.add(desk);
  table(desk, 0, 0, 1.8, 0.9, 0.76);
  const book = add(box(0.5, 0.06, 0.36), toon({ map: sign(5, 3.6, '#1f3d7a', '#e9c44a', [{ t: 'VERORDNUNG', size: 70, y: 0.35 }, { t: '244/2009', size: 110, y: 0.65 }], false) }), -0.35, 0.82, 0.05, desk); book.rotation.y = 0.2;
  const page = plane(0.46, 0.32, toon({ map: ctex(512, 360, (g, w, h) => { g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a8f96'; for (let i = 0; i < 10; i++) g.fillRect(30, 30 + i * 30, 450 - (i % 3) * 60, 10); g.fillStyle = '#fff3a0'; g.fillRect(24, 196, 470, 44); g.fillStyle = '#1c120e'; g.font = 'bold 30px Georgia'; g.fillText('"lamp": a device for producing light', 34, 228); }) }), 0.25, 0.795, 0.08, desk, 0, -Math.PI / 2);
  page.rotation.z = -0.1;
  const deskBulb = bulb(desk, 0.65, 0.79, 0.15, 1.3, true);
  add(box(0.14, 0.04, 0.14), M.dark, -0.75, 0.8, -0.25, desk); const lampArm = add(box(0.03, 0.5, 0.03), M.dark, -0.75, 1.05, -0.25, desk); lampArm.rotation.z = -0.4;
  const dl = new THREE.PointLight('#ffd49a', 3, 4, 2); dl.position.set(-0.55, 1.35, -0.2); desk.add(dl);
  // pizza box gag (hidden unless shown)
  const pizza = new THREE.Group(); pizza.position.set(0.2, 0.79, -0.15); desk.add(pizza);
  add(box(0.5, 0.04, 0.5), M.cream, 0, 0.02, 0, pizza); const lid = new THREE.Group(); lid.position.set(0, 0.04, -0.25); pizza.add(lid); add(box(0.5, 0.01, 0.5), M.cream, 0, 0, 0.25, lid); lid.rotation.x = -1.9;
  plane(0.46, 0.46, new THREE.MeshBasicMaterial({ map: sign(4, 4, '#f6efe0', '#c42b22', [{ t: 'PIZZA', size: 120 }], false) }), 0, 0.012, 0.25, lid, 0, -Math.PI / 2);
  const slice = add(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 3, 1, false, 0, 0.9), toon({ color: '#e2a443' }), 0, 0.05, 0.02, pizza);
  // giant rubber stamp gag
  const stamp = new THREE.Group(); desk.add(stamp);
  add(new THREE.CylinderGeometry(0.06, 0.09, 0.35, 16), M.woodMid, 0, 0.35, 0, stamp); add(new THREE.SphereGeometry(0.11, 16, 12), M.woodMid, 0, 0.56, 0, stamp); add(box(0.42, 0.08, 0.3), M.red, 0, 0.14, 0, stamp);
  const banned = plane(0.42, 0.22, new THREE.MeshBasicMaterial({ map: sign(4.2, 2.2, '#f6f1e2', '#c42b22', [{ t: 'BANNED', size: 120, y: 0.45 }, { t: 'EU 244/2009', size: 60, y: 0.78 }]) , transparent: true }), 0.65, 0.795, 0.15, desk, 0, -Math.PI / 2);
  const light = new THREE.DirectionalLight('#dfeeff', 1.6); light.position.set(-8, 5, 2); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); Object.assign(light.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); light.shadow.bias = -0.0006; G.add(light);
  const fill = new THREE.PointLight('#ffe3b8', 6, 10, 1.6); fill.position.set(1, 3.2, 0); G.add(fill);
  G.userData = { look: { hemi: ['#f2ebe0', '#5a5048', 1.0], fog: ['#3a3430', 12, 30], sat: 1.08, gain: '#ffffff' }, blinks, deskBulb, pizza, slice, stamp, banned, page, book };
  G.update = (st, f) => {
    for (const b of blinks) { if (b.needle) b.needle.rotation.z = Math.sin(f * 0.07 + b.ph) * 0.8; if (b.lamp) b.lamp.visible = ((f + b.ph * 11) % 40) < 22; }
    pizza.visible = !!st.pizza; const sp = st.stamp ?? -1; stamp.visible = sp >= 0;
    if (sp >= 0) { const drop = sp < 0.6 ? 1 - Math.pow(sp / 0.6, 3) : 0; stamp.position.set(0.65, 0.79 + drop * 0.9, 0.15); }
    banned.visible = sp >= 0.6; deskBulb.visible = !(sp >= 0.6); deskBulb.setLit(st.bulbLit ?? true);
  };
  return G;
}

// ====================================================================
// SET: geneva (1925 boardroom) - long table, nameplates, chandelier, lake window, test rack, fines
// ====================================================================
export function geneva() {
  const G = new THREE.Group(); G.name = 'geneva';
  room(G, 10, 9, 4.2, M.panel, M.plank, { front: 3, ceiling: M.woodDark });
  for (let i = 0; i < 3; i++) windowSky(G, -2.5 + i * 2.5, 2.3, -5.96, 1.6, 2.2, 0, '#9fc3e0', '#d8e6ee', 'lake');
  // lake + mountains behind windows
  const lake = plane(30, 12, glow('#6f9cbf'), 0, 0.8, -14, G); lake.userData.noInk = true;
  for (let i = 0; i < 5; i++) { const m = add(new THREE.ConeGeometry(3 + i % 2, 4 + (i % 3), 4), toon({ color: '#9aa9b8' }), -8 + i * 4, 1.6, -18, G, false); m.rotation.y = 0.7; }
  table(G, 0, -1.5, 6, 1.4, 0.78, M.woodDark, M.woodDark);
  add(box(6.2, 0.02, 1.0), M.green, 0, 0.8, -1.5, G);
  const firms = ['OSRAM', 'PHILIPS', 'TUNGSRAM', 'GENERAL ELECTRIC', 'AEI'];
  firms.forEach((t, i) => { const x = -2.4 + i * 1.2; const np = add(box(0.5, 0.12, 0.04), toon({ map: sign(5, 1.2, '#f2ead6', '#2a1c14', [{ t, size: 64 }]) }), x, 0.87, -0.95, G); np.rotation.x = -0.25; chair(G, x, -0.5, Math.PI); chair(G, x, -2.5, 0); });
  // chandelier
  const ch = new THREE.Group(); ch.position.set(0, 3.4, -1.5); G.add(ch);
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 6), M.gold, 0, 0.4, 0, ch); add(new THREE.TorusGeometry(0.5, 0.03, 8, 24), M.gold, 0, 0, 0, ch).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; bulb(ch, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 1.1, true); }
  const chl = new THREE.PointLight('#ffd89a', 8, 9, 1.4); ch.add(chl);
  // test rack with clock (stage left)
  const rack = new THREE.Group(); rack.position.set(3.6, 0, -3.6); rack.rotation.y = -0.5; G.add(rack);
  add(box(1.4, 1.6, 0.4), M.woodMid, 0, 0.8, 0, rack);
  const rackBulbs = []; for (let i = 0; i < 5; i++) rackBulbs.push(bulb(rack, -0.5 + i * 0.25, 1.6, 0.05, 1, true));
  const clock = liveTex(256, 256, (g, w, h, hours) => { g.fillStyle = '#f7f1e0'; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a1c14'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillStyle = '#2a1c14'; g.fillRect(128 + Math.cos(a) * 98 - 4, 128 + Math.sin(a) * 98 - 4, 8, 8); } const a = hours / 1000 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90); g.lineWidth = 10; g.strokeStyle = '#c42b22'; g.stroke(); g.fillStyle = '#2a1c14'; g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillText(`${Math.round(hours)} h`, 128, 190); });
  clock.set('init', 0);
  const clockM = add(new THREE.CircleGeometry(0.35, 32), new THREE.MeshBasicMaterial({ map: clock }), 0, 2.3, 0.05, rack, false);
  const fineM = plane(0.7, 0.3, new THREE.MeshBasicMaterial({ map: sign(7, 3, '#f6f1e2', '#c42b22', [{ t: 'FINE · CHF', size: 110 }]), transparent: true }), 0, 1.2, 0.22, rack);
  // coins (fines)
  const coins = new THREE.Group(); coins.position.set(0, 0.83, -1.5); coins.userData.dynamic = true; G.add(coins);
  const coinFace = toon({ map: ctex(64, 64, (g, w, h) => { g.fillStyle = '#d4a23a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6420'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#8a6420'; g.font = 'bold 18px Georgia'; g.textAlign = 'center'; g.fillText('CHF', 32, 39); }) });
  for (let i = 0; i < 40; i++) { const c = add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14), [M.gold, coinFace, coinFace], (rnd() - 0.5) * 0.4, i * 0.009, (rnd() - 0.5) * 0.3, coins, false); c.userData.i = i; }
  const light = new THREE.DirectionalLight('#fff0d6', 1.6); light.position.set(2, 6, -10); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); Object.assign(light.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 }); light.shadow.bias = -0.0006; G.add(light);
  G.userData = { look: { hemi: ['#f5e3c4', '#4a3a2c', 1.05], fog: ['#3a2e24', 12, 30], sat: 0.35, gain: '#ffe2b8' }, clock, fineM, rackBulbs, coins };
  G.update = (st, f) => {
    clock.set(Math.round(st.hours ?? 0), st.hours ?? 0);
    fineM.visible = !!st.fine; rackBulbs.forEach((b, i) => b.setLit(!(st.hours > 1000 && i === 4)));
    const nc = (st.coins ?? 0) * 40; coins.children.forEach((c) => { const k = nc - c.userData.i; c.visible = k > 0; if (c.userData.y0 === undefined) c.userData.y0 = c.position.y; c.position.y = c.userData.y0 + 0.3 * Math.pow(Math.max(0, 1 - k / 3), 2); });
  };
  return G;
}

// ====================================================================
// SET: kitchen (Essen 2010) - relabel table, laptop website, chicken coop corner
// ====================================================================
export function kitchen() {
  const G = new THREE.Group(); G.name = 'kitchen';
  room(G, 8, 7, 3.0, M.tiles, M.plank, { front: 3, ceiling: M.cream });
  windowSky(G, 0.8, 1.7, -3.96, 1.8, 1.2, 0, '#9fc3e0', '#eef3f6', 'garden');
  add(box(3, 0.9, 0.6), M.woodLight, -1.8, 0.45, -3.6, G); add(box(3, 1.0, 0.4), M.woodLight, -1.8, 2.2, -3.75, G);
  table(G, 0, -1.2, 1.8, 1.0, 0.76, M.woodLight, M.woodMid); chair(G, -0.5, -0.4, Math.PI); chair(G, 0.5, -2.0, 0);
  // stack of boxes on table + one being relabeled
  for (let i = 0; i < 3; i++) add(box(0.36, 0.25, 0.25), M.box, -0.72, 0.92 + i * 0.26, -1.55, G);
  const relabel = liveTex(512, 256, (g, w, h, k) => { g.fillStyle = '#c99a5e'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1c14'; g.font = 'bold 120px Arial Black, Arial'; g.textAlign = 'center'; if (k < 0.5) g.fillText('LAMP', w / 2, 170); else { g.fillStyle = '#c0281f'; fitText(g, 'HEATBALL', w / 2, 170, w - 40); } });
  relabel.set('LAMP', 0);
  const rb = add(box(0.4, 0.26, 0.28), [M.boxTop, M.boxTop, M.boxTop, M.boxTop, new THREE.MeshToonMaterial({ gradientMap: grad, map: relabel }), M.boxTop], 0.2, 0.92, -1.0, G); rb.rotation.y = -0.3;
  // laptop with website
  const site = liveTex(800, 500, (g, w, h, orders, sold, warn) => {
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0281f'; g.fillRect(0, 0, w, 90); g.fillStyle = '#fff'; g.font = 'bold 60px Arial Black, Arial'; g.fillText('HEATBALL', 30, 66);
    g.fillStyle = '#2a1c14'; g.font = 'bold 40px Arial'; g.fillText('Kleinheizgerät · 100 W', 30, 160); g.font = 'bold 72px Arial'; g.fillStyle = '#c0281f'; g.fillText('€1,69', 30, 250);
    g.fillStyle = '#2a1c14'; g.font = '34px Arial'; g.fillText('Bestellungen:', 30, 330); g.font = 'bold 72px Arial'; g.fillText(Math.round(orders).toLocaleString('de-DE'), 30, 410);
    if (warn) { g.fillStyle = '#ffd23a'; g.fillRect(380, 120, 400, 190); g.strokeStyle = '#2a1c14'; g.lineWidth = 6; g.strokeRect(380, 120, 400, 190); g.fillStyle = '#2a1c14'; g.font = 'bold 40px Arial'; g.fillText('WARNUNG!', 400, 170); g.font = '27px Arial'; ['Wegen geringer Lichtausbeute', 'nicht zur Beleuchtung', 'geeignet.'].forEach((l, i) => g.fillText(l, 400, 215 + i * 34)); }
    if (sold) { g.save(); g.translate(560, 330); g.rotate(-0.25); g.strokeStyle = '#c0281f'; g.lineWidth = 10; g.strokeRect(-200, -60, 400, 110); g.fillStyle = '#c0281f'; g.font = 'bold 56px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('AUSVERKAUFT', 0, 15); g.restore(); }
  });
  site.set('0', 0, false);
  const lap = new THREE.Group(); lap.position.set(0.55, 0.79, -1.3); lap.rotation.y = -0.4; G.add(lap);
  add(box(0.44, 0.02, 0.3), M.dark, 0, 0, 0, lap); const scr = new THREE.Group(); scr.position.set(0, 0.01, -0.15); scr.rotation.x = -0.25; lap.add(scr);
  add(box(0.44, 0.3, 0.015), M.dark, 0, 0.15, 0, scr); const sm = plane(0.4, 0.26, new THREE.MeshBasicMaterial({ map: site }), 0, 0.15, 0.009, scr); sm.userData.noInk = true;
  // chicken coop corner
  const coop = new THREE.Group(); coop.position.set(2.7, 0, -2.6); G.add(coop);
  add(box(1.4, 0.06, 1.2), M.woodMid, 0, 0.03, 0, coop); add(box(1.4, 1.2, 0.06), M.woodMid, 0, 0.6, -0.6, coop); add(box(0.06, 1.2, 1.2), M.woodMid, 0.7, 0.6, 0, coop);
  add(box(1.2, 0.1, 1.0), M.straw, 0, 0.1, 0, coop);
  const hb = bulb(coop, -0.1, 1.13, -0.1, 1.4, true, { hang: true }); add(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 4), M.dark, -0.1, 1.38, -0.1, coop);
  const light = new THREE.DirectionalLight('#fff3e0', 1.5); light.position.set(1, 5, -8); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); Object.assign(light.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); G.add(light);
  const fill = new THREE.PointLight('#ffe7c2', 6, 10, 1.6); fill.position.set(0, 2.7, 0); G.add(fill);
  G.userData = { look: { hemi: ['#fff1dc', '#6a5a4a', 1.1], fog: ['#4a3a30', 12, 30], sat: 1.1, gain: '#ffffff' }, relabel, site, hb };
  G.update = (st) => { relabel.set(st.relabel > 0.5 ? 'H' : 'L', st.relabel || 0); const o = Math.round(st.orders || 0); site.set(`${o}|${!!st.sold}|${!!st.warn}`, o, !!st.sold, !!st.warn); };
  return G;
}

// ====================================================================
// SET: court (Aachen) - judge bench, tables, evidence dome, chart, scoreboard, placard
// ====================================================================
export function court() {
  const G = new THREE.Group(); G.name = 'court';
  room(G, 12, 10, 5, M.panel, M.plank, { front: 3, ceiling: M.cream });
  for (let i = 0; i < 2; i++) windowSky(G, -3.5 + i * 7, 3.0, -6.96, 1.4, 2.6, 0, '#c9dcec', '#eef3f6', 'city');
  // bench
  add(box(4, 1.3, 1.0), M.woodDark, 0, 0.65, -5.6, G); add(box(4.4, 0.08, 1.2), M.woodMid, 0, 1.33, -5.6, G); add(box(5, 0.3, 2), M.woodDark, 0, 0.15, -5.6, G);
  chair(G, 0, -6.3, 0, M.red).scale.set(1.4, 1.8, 1.4);
  const placard = liveTex(1024, 200, (g, w, h, txt) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a2e1a'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#2a1c14'; g.font = 'bold 96px Georgia'; g.textAlign = 'center'; fitText(g, txt, w / 2, 135, w - 80); });
  placard.set('VERWALTUNGSGERICHT AACHEN', 'VERWALTUNGSGERICHT AACHEN');
  plane(4.5, 0.88, toon({ map: placard }), 0, 4.15, -6.94, G);
  // tables
  table(G, -2.6, -2.6, 2, 0.8, 0.76); table(G, 2.6, -2.6, 2, 0.8, 0.76); chair(G, -2.6, -2.0, Math.PI); chair(G, 2.6, -2.0, Math.PI);
  add(box(0.3, 0.06, 0.22), M.cream, -2.4, 0.81, -2.6, G); add(box(0.4, 0.1, 0.3), M.dark, 2.4, 0.83, -2.6, G);
  // evidence pedestal with dome
  const ped = add(new THREE.CylinderGeometry(0.25, 0.3, 1.0, 20), M.woodDark, 0, 0.5, -3.6, G); const ev = bulb(G, 0, 1.0, -3.6, 1.5, false);
  const dome = add(new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 1.0, -3.6, G, false); dome.scale.y = 1.4; dome.userData.noInk = true; dome.userData.ndSkip = true;
  // chart easel HEAT vs LIGHT
  const easel = new THREE.Group(); easel.position.set(-4.4, 0, -3.8); easel.rotation.y = 0.5; G.add(easel);
  for (const s of [-1, 1]) { const l = add(box(0.05, 2, 0.05), M.woodMid, s * 0.5, 1, 0, easel); l.rotation.z = s * 0.08; }
  plane(1.2, 1.0, toon({ map: ctex(480, 400, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c42b22'; g.fillRect(70, 40, 140, 300); g.fillStyle = '#f2c21b'; g.fillRect(270, 324, 140, 16); g.fillStyle = '#1c120e'; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.fillText('HEAT 95%', 140, 385); g.fillText('LIGHT 5%', 340, 385); g.fillRect(40, 340, 400, 4); }) }), 0, 1.5, 0.04, easel);
  // scoreboard
  const score = liveTex(800, 300, (g, w, h, c, hb) => { g.fillStyle = '#121416'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c21c'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#ffde6a'; g.font = 'bold 54px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('COURTS', 200, 90); g.fillText('HEATBALL', 600, 90); g.font = 'bold 140px Arial Black, Arial'; g.fillText(String(c), 200, 240); g.fillText(String(hb), 600, 240); });
  score.set('0-0', 0, 0);
  const sb = plane(2.4, 0.9, new THREE.MeshBasicMaterial({ map: score }), 4.2, 3.4, -6.9, G); sb.userData.noInk = true;
  const heatOnly = [sb, easel, dome, ped];
  const jury = new THREE.Group(); jury.position.set(4.2, 0, -3.0); G.add(jury); jury.visible = false; add(box(0.12, 0.95, 3.0), M.woodMid, 0, 0.475, 0, jury); add(box(0.2, 0.06, 3.1), M.woodDark, 0, 0.97, 0, jury); for (const z of [-1.5, 1.5]) add(box(1.3, 0.95, 0.1), M.woodMid, 0.6, 0.475, z, jury);
  const key = new THREE.DirectionalLight('#fff4e2', 1.5); key.position.set(-3, 8, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 }); key.shadow.bias = -0.0006; G.add(key);
  const fill = new THREE.PointLight('#ffe2b8', 8, 14, 1.4); fill.position.set(0, 4.5, -2); G.add(fill);
  G.userData = { look: { hemi: ['#f4e9d6', '#4a3a2c', 1.05], fog: ['#3a2e24', 14, 34], sat: 1.05, gain: '#ffffff' }, placard, score, ev };
  G.update = (st) => { if (st.placard) placard.set(st.placard, st.placard); const s = st.score || [0, 0]; score.set(s.join('-'), s[0], s[1]); ev.setLit(!!st.evLit, 0.6);
    const us = !!st.us; heatOnly.forEach((m) => { m.visible = !us; }); ev.visible = !us; if (G.userData.usSwap) G.userData.usSwap(us); jury.visible = !!st.jury; };
  return G;
}

// ====================================================================
// SET: store (hardware store) - aisles, work-lamp boxes, relabel to HEATBALL 2.0
// ====================================================================
export function store() {
  const G = new THREE.Group(); G.name = 'store';
  room(G, 12, 12, 4, toon({ color: '#d9dde0' }), M.floor, { front: 3, ceiling: toon({ color: '#e9eef0' }) });
  plane(5, 0.8, toon({ map: sign(5, 0.8, '#e0571f', '#ffffff', [{ t: 'BAUMARKT · BELEUCHTUNG', size: 90 }]) }), 0, 3.3, -8.96, G);
  const workBox = toon({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = '#2f5d7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffde6a'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; fitText(g, 'SPEZIAL-', w / 2, 90, w - 30); fitText(g, 'ARBEITSLAMPE', w / 2, 130, w - 30); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText('100 W', w / 2, 190); g.beginPath(); g.arc(w / 2, 222, 16, 0, Math.PI * 2); g.fillStyle = '#ffcf4a'; g.fill(); }) });
  const altBox = [['#e0571f', 'BAUSTRAHLER', '500 W'], ['#3d6b4a', 'ENERGIE-', 'SPARLAMPE']].map(([bg, a, b]) => toon({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; fitText(g, a, w / 2, 100, w - 30); fitText(g, b, w / 2, 145, w - 30); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(40, 180, w - 80, 8); }) }));
  const priceTag = ctex(128, 64, (g, w, h) => { g.fillStyle = '#ffde6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c42b22'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('2,99', w / 2, 46); });
  for (const sx of [-3, 3]) for (let lvl = 0; lvl < 4; lvl++) {
    add(box(0.6, 0.04, 6), M.metal, sx, 0.25 + lvl * 0.6, -4, G);
    for (let i = 0; i < 18; i++) { const r = rnd(); if (r < 0.1) continue; const alt = (i + lvl * 5) % 7 === 0 ? altBox[(i + lvl) % 2] : workBox; const b = add(box(0.22, 0.28, 0.22), alt, sx + (sx > 0 ? -0.15 : 0.15) + (rnd() - 0.5) * 0.05, 0.41 + lvl * 0.6, -6.7 + i * 0.32, G); b.rotation.y = (rnd() - 0.5) * 0.25; if (r > 0.93 && lvl < 3) { const t = add(box(0.22, 0.28, 0.22), workBox, b.position.x, b.position.y + 0.29, b.position.z, G); t.rotation.y = rnd() - 0.5; } }
    for (let i = 0; i < 6; i++) add(box(0.1, 0.05, 0.005), new THREE.MeshBasicMaterial({ map: priceTag }), sx + (sx > 0 ? -0.31 : 0.31), 0.22 + lvl * 0.6, -6.5 + i * 1.0, G, false).rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  for (const sx of [-3, 3]) add(box(0.06, 2.6, 6), M.dark, sx + (sx > 0 ? 0.3 : -0.3), 1.3, -4, G);
  for (let z = -1; z > -9; z -= 2.5) { const f = add(box(2.4, 0.06, 0.25), glow('#f4fbff'), 0, 3.95, z, G, false); f.userData.noInk = true; }
  // hero box on a small counter, label swaps to HEATBALL 2.0
  table(G, 0, -1.2, 1.2, 0.6, 0.9, M.metal, M.dark);
  const lab = liveTex(256, 256, (g, w, h, k) => { if (k < 0.5) { g.fillStyle = '#2f5d7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffde6a'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; fitText(g, 'SPEZIAL-', w / 2, 100, w - 30); fitText(g, 'ARBEITSLAMPE', w / 2, 140, w - 30); } else { g.fillStyle = '#c99a5e'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0281f'; g.font = 'bold 54px Arial Black, Arial'; g.textAlign = 'center'; fitText(g, 'HEATBALL', w / 2, 110, w - 20); g.font = 'bold 70px Arial Black, Arial'; g.fillText('2.0', w / 2, 190); } });
  lab.set('a', 0);
  const hero = add(box(0.3, 0.38, 0.3), [workBox, workBox, workBox, workBox, new THREE.MeshToonMaterial({ gradientMap: grad, map: lab }), workBox], 0, 1.12, -1.2, G);
  const key = new THREE.DirectionalLight('#f2f8ff', 1.4); key.position.set(2, 8, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 }); G.add(key);
  const fill = new THREE.PointLight('#f4fbff', 8, 14, 1.4); fill.position.set(0, 3.6, -3); G.add(fill);
  G.userData = { look: { hemi: ['#f2f6f8', '#6a7076', 1.15], fog: ['#c8d0d4', 12, 30], sat: 1.05, gain: '#f6fbff' }, lab, hero };
  G.update = (st) => { lab.set(st.relabel > 0.5 ? 'b' : 'a', st.relabel || 0); };
  return G;
}

// ====================================================================
// SET: firestation (Livermore) - engine bay at night, the hanging centennial bulb
// ====================================================================
export function firestation() {
  const G = new THREE.Group(); G.name = 'firestation';
  room(G, 12, 12, 5, toon({ color: '#c9b9a0' }), M.floor, { front: 3, ceiling: toon({ color: '#5a5048' }) });
  plane(4, 0.7, toon({ map: sign(4, 0.7, '#7a1d18', '#f2e2b0', [{ t: 'LIVERMORE · STATION 6', size: 90 }]) }), 0, 4.2, -8.96, G);
  // fire engine
  const fe = new THREE.Group(); fe.position.set(-1.6, 0, -4.5); G.add(fe);
  const red = toon({ color: '#c3231c' });
  add(box(2.4, 1.6, 6.5), red, 0, 1.3, 0, fe); add(box(2.4, 1.2, 1.8), red, 0, 2.6, 2.3, fe); add(box(2.2, 0.7, 0.05), glow('#6d8ca8'), 0, 2.8, 3.21, fe).userData.noInk = true;
  add(box(0.5, 0.15, 6), M.metal, 0.6, 2.2, -0.6, fe); add(box(0.5, 0.15, 6), M.metal, -0.6, 2.2, -0.6, fe);
  for (const [x, z] of [[-1.25, 2.2], [1.25, 2.2], [-1.25, -2.2], [1.25, -2.2]]) { const w = add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 20), M.black, x, 0.5, z, fe); w.rotation.z = Math.PI / 2; }
  add(box(2.5, 0.25, 0.2), M.metal, 0, 0.75, 3.3, fe);
  // the centennial bulb: on a cord above the engine
  add(new THREE.CylinderGeometry(0.006, 0.006, 1.05, 4), M.dark, 1.4, 4.475, -2.6, G);
  const cb = bulb(G, 1.4, 3.95, -2.6, 1.3, true, { hang: true, tip: true });
  const cbl = new THREE.PointLight('#ff9a3c', 5, 7, 1.6); cbl.position.set(1.4, 3.75, -2.6); G.add(cbl);
  // bay doors with night outside
  for (let i = 0; i < 2; i++) windowSky(G, -3 + i * 6, 2.0, -8.95, 3.6, 3.6, 0, '#0d1830', '#24365a', 'night');
  // equipment: hoses, helmets on wall
  for (let i = 0; i < 4; i++) { add(new THREE.TorusGeometry(0.28, 0.07, 8, 20), toon({ color: '#d8c79a' }), 4.3, 1.4, -2 - i * 1.0, G).rotation.y = Math.PI / 2; add(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), red, 5.9, 2.3, -2 - i * 1.0, G); }
  const moon = new THREE.DirectionalLight('#6f8cc0', 0.6); moon.position.set(-4, 6, -12); G.add(moon);
  G.userData = { look: { hemi: ['#3a4a6a', '#1a140f', 0.55], fog: ['#0f131c', 10, 28], sat: 1.0, gain: '#fff0dc' }, cb, cbl, oldEngine: fe };
  G.update = (st, f) => { const fl = 1 + Math.sin(f * 0.23) * 0.03; cbl.intensity = 5 * fl; };
  return G;
}

export { room, table, chair, windowSky, plane, fitText, sceneries };
