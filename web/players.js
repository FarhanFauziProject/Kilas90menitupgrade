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
export function drawPlayer(g, kit) { // canvas 512 x 1024, feet at y = 1004
  const M = '#3a3f47', cx = 256; g.clearRect(0, 0, 512, 1024);
  g.fillStyle = M; g.beginPath(); g.ellipse(cx, 96, 58, 68, 0, 0, 6.283); g.fill(); g.fillRect(cx - 24, 150, 48, 50);   // head + neck
  g.fillStyle = '#23262b'; g.beginPath(); g.ellipse(cx, 84, 59, 60, 0, Math.PI, 0); g.fill();                              // hair from behind
  g.fillStyle = M; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 172, 330); g.lineTo(cx + s * 150, 318); g.lineTo(cx + s * 140, 520); g.lineTo(cx + s * 170, 524); g.closePath(); g.fill(); } // forearms
  g.fillStyle = kit.shorts; g.strokeStyle = 'rgba(20,20,22,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 112, 540); g.lineTo(cx + 112, 540); g.lineTo(cx + 122, 712); g.lineTo(cx + 12, 712); g.lineTo(cx, 640); g.lineTo(cx - 12, 712); g.lineTo(cx - 122, 712); g.closePath(); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = M; g.beginPath(); g.moveTo(cx + s * 22, 705); g.lineTo(cx + s * 112, 705); g.lineTo(cx + s * 96, 850); g.lineTo(cx + s * 36, 850); g.closePath(); g.fill();
    g.fillStyle = kit.socks; g.beginPath(); g.moveTo(cx + s * 34, 820); g.lineTo(cx + s * 100, 820); g.lineTo(cx + s * 88, 968); g.lineTo(cx + s * 40, 968); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#17181b'; g.beginPath(); g.ellipse(cx + s * 66, 984, 34, 20, 0, 0, 6.283); g.fill(); }
  drawShirt(g, cx, 176, 384, kit);
}
