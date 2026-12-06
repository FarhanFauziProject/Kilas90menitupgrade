// R8 stylized surface library (reusable): painted, clean-shaped textures for a cartoon world, replacing photographic
// scans (concrete grain, plaster stains, brick photos) that fought the drawn characters. Each surface keeps a readable
// pattern (joints, tiles, boards) in flat, harmonised colours with soft hand-painted variation, and is seamless.
//   stylTex(id) -> THREE.CanvasTexture (sRGB, repeat wrapping) or null when the id has no stylized version
import * as THREE from '../lib/three.module.js';

const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const hex = (c, k = 0) => { const v = new THREE.Color(c); v.offsetHSL(0, 0, k); return '#' + v.getHexString(); };
// soft blotches that wrap at the edges (so the tile is seamless)
function blotches(g, W, H, n, col, a0, a1, r0, r1, seed) { const r = rng(seed);
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, rad = r0 + r() * (r1 - r0), a = a0 + r() * (a1 - a0);
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } } }
function specks(g, W, H, n, col, seed, s0 = 1, s1 = 2.5) { const r = rng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = 0.15 + r() * 0.35; g.beginPath(); g.arc(r() * W, r() * H, s0 + r() * (s1 - s0), 0, 7); g.fill(); } g.globalAlpha = 1; }
const GEN = {
  // painted plaster: an even coat with gentle roller patches and a few hairline cracks
  plaster: (g, W, H, o) => { g.fillStyle = o.base; g.fillRect(0, 0, W, H); blotches(g, W, H, 14, 'rgba(255,255,255,A)', 0.05, 0.12, 60, 160, 3); blotches(g, W, H, 10, 'rgba(110,90,60,A)', 0.03, 0.07, 50, 140, 7);
    g.strokeStyle = 'rgba(90,70,50,.22)'; g.lineWidth = 1.4; const r = rng(11); for (let i = 0; i < 3; i++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.4) * 26; y += r() * 22; g.lineTo(x, y); } g.stroke(); } },
  // smooth slab concrete: cool grey, large soft tone shifts, sparse dark specks, one saw-cut joint per tile
  concrete: (g, W, H, o) => { g.fillStyle = o.base; g.fillRect(0, 0, W, H); blotches(g, W, H, 16, 'rgba(255,255,255,A)', 0.04, 0.1, 70, 180, 5); blotches(g, W, H, 12, 'rgba(60,60,70,A)', 0.03, 0.08, 60, 170, 9);
    specks(g, W, H, 220, 'rgba(60,60,64,1)', 13); blotches(g, W, H, 5, 'rgba(70,55,40,A)', 0.06, 0.12, 30, 70, 23);   // a few oil / tyre marks
    g.fillStyle = 'rgba(60,60,66,.55)'; g.fillRect(0, 0, W, 4); g.fillRect(0, 0, 4, H); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 4, W, 2); g.fillRect(4, 0, 2, H); },
  // hexagonal pavers: flat tiles, each a slightly different tone, clean grout, a light top edge
  hex: (g, W, H, o) => { g.fillStyle = o.grout; g.fillRect(0, 0, W, H); const r = rng(17), R = W / 6, h = R * Math.sqrt(3);
    for (let cx = -1; cx < 8; cx++) for (let cy = -1; cy < 8; cy++) { const x = cx * R * 1.5, y = cy * h + (cx % 2 ? h / 2 : 0), k = (r() - 0.5) * 0.06;
      g.fillStyle = hex(o.base, k); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(x + Math.cos(a) * (R - 3), y + Math.sin(a) * (R - 3)); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.stroke(); } },
  // running-bond bricks / pavers
  bricks: (g, W, H, o) => { g.fillStyle = o.grout; g.fillRect(0, 0, W, H); const r = rng(21), rows = o.rows || 8, bh = H / rows, bw = W / (o.cols || 4);
    for (let j = 0; j < rows; j++) for (let i = -1; i <= (o.cols || 4); i++) { const x = i * bw + (j % 2 ? bw / 2 : 0), y = j * bh, k = (r() - 0.5) * 0.08;
      g.fillStyle = hex(o.base, k); g.fillRect(x + 3, y + 3, bw - 6, bh - 6); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 3, y + 3, bw - 6, 4); } },
  // clay roof tiles: overlapping rounded rows, light on the crown, a shadow under each row
  rooftiles: (g, W, H, o) => { g.fillStyle = hex(o.base, -0.12); g.fillRect(0, 0, W, H); const rows = 6, rh = H / rows, n = 6, tw = W / n, r = rng(31);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const x = i * tw + (j % 2 ? tw / 2 : 0), y = j * rh, k = (r() - 0.5) * 0.06;
      for (const dx of [0, -W]) { const gr = g.createLinearGradient(x + dx, 0, x + dx + tw, 0); gr.addColorStop(0, hex(o.base, -0.08 + k)); gr.addColorStop(0.45, hex(o.base, 0.08 + k)); gr.addColorStop(1, hex(o.base, -0.1 + k));
        g.fillStyle = gr; g.beginPath(); g.moveTo(x + dx + 2, y); g.lineTo(x + dx + tw - 2, y); g.quadraticCurveTo(x + dx + tw, y + rh, x + dx + tw / 2, y + rh * 1.02); g.quadraticCurveTo(x + dx, y + rh, x + dx + 2, y); g.fill(); }
      g.fillStyle = 'rgba(40,10,0,.22)'; g.fillRect(0, y + rh - 5, W, 5); } },
  // slate roof
  slate: (g, W, H, o) => GEN.bricks(g, W, H, { ...o, rows: 8, cols: 3 }),
  // corrugated sheet: soft vertical ridges
  corrugated: (g, W, H, o) => { const gr = g.createLinearGradient(0, 0, W / 8, 0); gr.addColorStop(0, hex(o.base, -0.1)); gr.addColorStop(0.5, hex(o.base, 0.1)); gr.addColorStop(1, hex(o.base, -0.1)); g.fillStyle = gr;
    for (let i = 0; i < 8; i++) { g.save(); g.translate(i * W / 8, 0); g.fillRect(0, 0, W / 8, H); g.restore(); } blotches(g, W, H, 6, 'rgba(120,80,40,A)', 0.04, 0.1, 40, 120, 41); },
  // boards: flat planks with dark seams and a few grain strokes
  planks: (g, W, H, o) => { const n = 5, ph = H / n, r = rng(51); for (let j = 0; j < n; j++) { g.fillStyle = hex(o.base, (r() - 0.5) * 0.08); g.fillRect(0, j * ph, W, ph);
      g.strokeStyle = 'rgba(60,30,10,.18)'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const y = j * ph + 6 + r() * (ph - 12); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 4, W * 0.6, y - 4, W, y); g.stroke(); }
      g.fillStyle = 'rgba(40,20,5,.45)'; g.fillRect(0, j * ph, W, 3); } },
};
// photographic scan id -> stylized generator + harmonised palette (warm cream walls, cool greys underfoot, terracotta roofs)
const MAP = {
  painted_plaster_wall: ['plaster', { base: '#efe4cc' }], white_plaster_02: ['plaster', { base: '#f1ece2' }],
  concrete: ['concrete', { base: '#b3b1ab' }], hexagonal_concrete_paving: ['hex', { base: '#bdb7ad', grout: '#8e8a83' }],
  rectangular_paving: ['bricks', { base: '#b98f76', grout: '#8b7564', rows: 8, cols: 4 }], red_brick: ['bricks', { base: '#b5573f', grout: '#d8cbb8', rows: 10, cols: 4 }],
  clay_roof_tiles: ['rooftiles', { base: '#c3653f' }], grey_roof_01: ['slate', { base: '#59606b', grout: '#3c424b' }],
  corrugated_iron_02: ['corrugated', { base: '#b9c0c8' }], brown_planks_05: ['planks', { base: '#9b6a45' }],
};
const CACHE = {};
export function stylTex(id) {
  const m = MAP[id]; if (!m) return null; if (CACHE[id]) return CACHE[id];
  const c = document.createElement('canvas'); c.width = c.height = 512; GEN[m[0]](c.getContext('2d'), 512, 512, m[1]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (CACHE[id] = t);
}
export const STYL_ROUGH = { concrete: 0.85, hexagonal_concrete_paving: 0.85, corrugated_iron_02: 0.5, clay_roof_tiles: 0.7 };
