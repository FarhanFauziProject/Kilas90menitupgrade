// Player figures: a mannequin seen from behind in club colours, identified by the name and number on the shirt (no faces, no photos).
export const KITS = {
  '1905': { style: 'plain', c1: '#d71920', c2: '#ffffff', text: '#ffffff', shorts: '#ffffff', socks: '#d71920', name: 'COMMON', num: '' },
  '1928': { style: 'sleeves', c1: '#db0007', c2: '#ffffff', text: '#ffffff', shorts: '#ffffff', socks: '#1c2a4a', name: 'JACK', num: '' },
  '1961': { style: 'stripes', c1: '#0b4ea2', c2: '#15171c', text: '#ffffff', shorts: '#15171c', socks: '#15171c', name: 'SUÁREZ', num: '' },
  '1973': { style: 'stripes', c1: '#a50044', c2: '#004d98', text: '#ffd400', shorts: '#004d98', socks: '#004d98', name: 'CRUYFF', num: '9' },
  '1984': { style: 'plain', c1: '#12a0d7', c2: '#ffffff', text: '#ffffff', shorts: '#ffffff', socks: '#12a0d7', name: 'MARADONA', num: '10' },
  '1999': { style: 'stripes', c1: '#0b4ea2', c2: '#15171c', text: '#ffffff', shorts: '#15171c', socks: '#15171c', name: 'VIERI', num: '32' },
  '2009': { style: 'plain', c1: '#f4f4f1', c2: '#c9a24a', text: '#1c1d20', shorts: '#f4f4f1', socks: '#f4f4f1', name: 'RONALDO', num: '9' },
  '2017': { style: 'center', c1: '#0b2a55', c2: '#da291c', text: '#ffffff', shorts: '#0b2a55', socks: '#0b2a55', name: 'NEYMAR JR', num: '10' },
  '1997': { style: 'stripes', c1: '#0b4ea2', c2: '#15171c', text: '#ffffff', shorts: '#15171c', socks: '#15171c', name: 'RONALDO', num: '10' },
};
export function drawShirt(g, cx, top, W, kit) {
  const P = (dx, dy) => [cx + dx * W, top + dy * W];
  const pts = [P(-0.12, 0), P(-0.5, 0.14), P(-0.44, 0.42), P(-0.3, 0.32), P(-0.29, 0.98), P(0.29, 0.98), P(0.3, 0.32), P(0.44, 0.42), P(0.5, 0.14), P(0.12, 0)];
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.quadraticCurveTo(cx, top + 0.07 * W, pts[0][0], pts[0][1]); g.closePath();
  g.save(); g.clip(); g.fillStyle = kit.c1; g.fillRect(cx - W, top - 5, 2 * W, 1.1 * W);
  if (kit.style === 'stripes') { g.fillStyle = kit.c2; for (let k = -5; k <= 5; k += 2) g.fillRect(cx + (k - 0.5) * 0.1 * W, top - 5, 0.1 * W, 1.1 * W); }
  if (kit.style === 'center') { g.fillStyle = '#ffffff'; g.fillRect(cx - 0.105 * W, top - 5, 0.21 * W, 1.1 * W); g.fillStyle = kit.c2; g.fillRect(cx - 0.085 * W, top - 5, 0.17 * W, 1.1 * W); }
  if (kit.style === 'sleeves') { g.fillStyle = kit.c2; g.fillRect(cx - W, top - 5, 0.7 * W, 1.1 * W); g.fillRect(cx + 0.3 * W, top - 5, 0.7 * W, 1.1 * W); }
  const sh = g.createLinearGradient(cx - 0.5 * W, 0, cx + 0.5 * W, 0); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = sh; g.fillRect(cx - W, top - 5, 2 * W, 1.1 * W);
  g.restore(); g.lineWidth = Math.max(1.5, W * 0.012); g.strokeStyle = 'rgba(20,20,22,0.75)'; g.lineJoin = 'round'; g.stroke(); g.restore();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = kit.text; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = Math.max(1, W * 0.012);
  let px = Math.round(0.12 * W); g.font = `800 ${px}px Inter`; while (g.measureText(kit.name).width > 0.54 * W && px > 8) { px -= 1; g.font = `800 ${px}px Inter`; }
  const ny = top + (kit.num ? 0.31 : 0.42) * W; g.strokeText(kit.name, cx, ny); g.fillText(kit.name, cx, ny);
  if (kit.num) { g.font = `400 ${Math.round(0.44 * W)}px Anton`; g.strokeText(kit.num, cx, top + 0.8 * W); g.fillText(kit.num, cx, top + 0.8 * W); }
  g.restore();
}
export function drawPlayer(g, kit) { // canvas 512 x 1024, back view, feet at y = 1004
  const B = '#2b2f36', cx = 256; g.clearRect(0, 0, 512, 1024); g.lineJoin = 'round';
  const path = (pts) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); } g.closePath(); };
  const mir = (pts) => pts.map((p) => (p.length === 4 ? [2 * cx - p[0], p[1], 2 * cx - p[2], p[3]] : [2 * cx - p[0], p[1]]));
  // legs (thigh, knee, calf), socks, boots
  for (const s of [1, -1]) {
    const L = (pts) => (s === 1 ? pts : mir(pts));
    g.fillStyle = B; path(L([[cx + 8, 640], [cx + 98, 640], [cx + 104, 720, cx + 88, 790], [cx + 96, 850, cx + 84, 900], [cx + 74, 950], [cx + 40, 950], [cx + 34, 880, cx + 26, 800], [cx + 14, 720, cx + 8, 640]])); g.fill();
    g.fillStyle = kit.socks; path(L([[cx + 27, 812], [cx + 90, 812], [cx + 97, 850, cx + 85, 900], [cx + 75, 958], [cx + 39, 958], [cx + 33, 880, cx + 27, 812]])); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; path(L([[cx + 27, 812], [cx + 90, 812], [cx + 91, 826], [cx + 28, 826]])); g.fill();
    g.fillStyle = '#141518'; path(L([[cx + 36, 952], [cx + 78, 952], [cx + 88, 985, cx + 80, 1003], [cx + 34, 1003], [cx + 28, 985, cx + 36, 952]])); g.fill();
  }
  // shorts
  g.fillStyle = kit.shorts; path([[cx - 104, 520], [cx + 104, 520], [cx + 116, 600, cx + 112, 706], [cx + 10, 706], [cx, 640], [cx - 10, 706], [cx - 112, 706], [cx - 116, 600, cx - 104, 520]]); g.fill(); g.strokeStyle = 'rgba(20,20,22,0.55)'; g.lineWidth = 3; g.stroke();
  // arms: upper arm, forearm, hand
  for (const s of [1, -1]) { const L = (pts) => (s === 1 ? pts : mir(pts)); g.fillStyle = B;
    path(L([[cx + 128, 300], [cx + 168, 300], [cx + 178, 400, cx + 170, 470], [cx + 176, 540, cx + 170, 590], [cx + 176, 612, cx + 160, 628], [cx + 140, 620, cx + 142, 590], [cx + 140, 520, cx + 136, 460], [cx + 126, 380, cx + 128, 300]])); g.fill(); }
  // neck + head (from behind: hair, ears)
  g.fillStyle = B; path([[cx - 26, 132], [cx + 26, 132], [cx + 30, 172, cx + 54, 186], [cx - 54, 186], [cx - 30, 172, cx - 26, 132]]); g.fill();
  g.beginPath(); g.ellipse(cx - 47, 98, 9, 15, 0, 0, 6.283); g.ellipse(cx + 47, 98, 9, 15, 0, 0, 6.283); g.fill();
  g.beginPath(); g.ellipse(cx, 92, 46, 57, 0, 0, 6.283); g.fill();
  g.fillStyle = '#17191d'; path([[cx - 46, 100], [cx - 50, 40, cx, 32], [cx + 50, 40, cx + 46, 100], [cx + 40, 132, cx + 24, 140], [cx - 24, 140], [cx - 40, 132, cx - 46, 100]]); g.fill();
  // shirt: torso with shoulders and short sleeves
  const torso = [[cx - 40, 172], [cx + 40, 172], [cx + 100, 188, cx + 150, 214], [cx + 176, 232, cx + 184, 300], [cx + 188, 336], [cx + 124, 346], [cx + 118, 300], [cx + 112, 420, cx + 108, 536], [cx - 108, 536], [cx - 112, 420, cx - 118, 300], [cx - 124, 346], [cx - 188, 336], [cx - 184, 300, cx - 176, 232], [cx - 150, 214, cx - 100, 188], [cx - 40, 172]];
  g.save(); path(torso); g.clip(); g.fillStyle = kit.c1; g.fillRect(0, 150, 512, 420);
  if (kit.style === 'stripes') { g.fillStyle = kit.c2; for (let k = -7; k <= 7; k += 2) g.fillRect(cx + (k - 0.5) * 34, 150, 34, 420); }
  if (kit.style === 'center') { g.fillStyle = '#ffffff'; g.fillRect(cx - 40, 150, 80, 420); g.fillStyle = kit.c2; g.fillRect(cx - 32, 150, 64, 420); }
  if (kit.style === 'sleeves') { g.fillStyle = kit.c2; g.fillRect(0, 150, cx - 118, 420); g.fillRect(cx + 118, 150, 300, 420); }
  // cloth shading: spine, shoulder blades, side falloff
  let gr = g.createLinearGradient(cx - 190, 0, cx + 190, 0); gr.addColorStop(0, 'rgba(255,240,210,0.16)'); gr.addColorStop(0.45, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,10,0.34)'); g.fillStyle = gr; g.fillRect(0, 150, 512, 420);
  gr = g.createLinearGradient(0, 170, 0, 540); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = gr; g.fillRect(0, 150, 512, 420);
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 200); g.quadraticCurveTo(cx + 4, 380, cx, 530); g.stroke();
  g.beginPath(); g.moveTo(cx - 120, 300); g.quadraticCurveTo(cx - 106, 330, cx - 112, 352); g.moveTo(cx + 120, 300); g.quadraticCurveTo(cx + 106, 330, cx + 112, 352); g.stroke();
  g.restore(); path(torso); g.strokeStyle = 'rgba(20,20,22,0.6)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = kit.text === '#1c1d20' ? kit.c2 : kit.text; path([[cx - 40, 172], [cx + 40, 172], [cx, 192, cx - 40, 172]]); g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
  // name + number
  g.textAlign = 'center'; g.fillStyle = kit.text; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3;
  let px = 42; g.font = `800 ${px}px Inter`; while (g.measureText(kit.name).width > 190 && px > 12) { px -= 1; g.font = `800 ${px}px Inter`; }
  const ny = kit.num ? 262 : 300; g.strokeText(kit.name, cx, ny); g.fillText(kit.name, cx, ny);
  if (kit.num) { g.font = '400 190px Anton'; g.strokeText(kit.num, cx, 462); g.fillText(kit.num, cx, 462); }
  // whole-figure light: warm from the left, dark on the right
  g.globalCompositeOperation = 'source-atop'; gr = g.createLinearGradient(60, 0, 452, 0); gr.addColorStop(0, 'rgba(255,214,160,0.22)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,20,0.22)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = 'source-over';
}
