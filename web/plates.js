// Real photographs used as backgrounds for the large-scale comparisons (see assets/plates/SOURCES.json for credits).
// Towers are drawn to the photo's own scale: pixels per metre come from the real landmark in the picture.
export const PLATES = {
  monas: { src: 'assets/plates/monas.jpg', w: 1920, h: 3109, pxPerM: 10.27, groundY: 2215, ref: { x: 689, tipY: 905, m: 132 } },
  dubai: { src: 'assets/plates/dubai.jpg', w: 3840, h: 2560, pxPerM: 0.94, groundY: 1305, ref: { x: 2128, tipY: 523, m: 828 } },
  cloud_a: { src: 'assets/plates/cloud_a.jpg', w: 3840, h: 2560 },
  cloud_b: { src: 'assets/plates/cloud_b.jpg', w: 1920, h: 2542 },
};
export async function loadPlates() {
  await Promise.all(Object.values(PLATES).map((p) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { p.img = im; res(); }; im.onerror = () => rej(new Error('plate ' + p.src)); im.src = p.src; })));
}
const W = 1080, H = 1920;
// view = { cx, cy, h } in plate pixels (9:16 window); clamped inside the photo
export function viewRect(p, v) { let h = Math.min(v.h, p.h, p.w * 16 / 9), w = h * 9 / 16; let x = Math.max(0, Math.min(p.w - w, v.cx - w / 2)), y = Math.max(0, Math.min(p.h - h, v.cy - h / 2)); return { x, y, w, h }; }
export const toScreen = (r, px, py) => ({ x: (px - r.x) / r.w * W, y: (py - r.y) / r.h * H, on: true });
export function drawPlate(g, p, r) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(p.img, r.x, r.y, r.w, r.h, 0, 0, W, H); }

const TONES = { gold: ['#5e4312', '#c9993a', '#f6dc8e', '#d2a548', '#6a4a14'], silver: ['#4d555c', '#aeb7bf', '#eef2f5', '#b9c1c8', '#4f575e'], dark: ['#1d1509', '#4a3413', '#8a6424', '#3a2a10', '#191207'] };
// tower: { x, y0 (base), y1 (top), tone, light: 'left'|'right'|'back', fade (px of plate hidden at the base), haze: [css colour, alpha], minW }
export function drawTower(g, r, t) {
  const sx = (t.x - r.x) / r.w * W, yb = (t.y0 - r.y) / r.h * H, yt = (t.y1 - r.y) / r.h * H; if (yb - yt < 1) return;
  const w = Math.max(t.minW || 11, (t.w || 0) / r.w * W), x0 = sx - w / 2, c = TONES[t.tone || 'gold'];
  g.save();
  const gr = g.createLinearGradient(x0, 0, x0 + w, 0); const st = t.light === 'right' ? [0, 0.45, 0.72, 0.86, 1] : t.light === 'back' ? [0, 0.08, 0.5, 0.92, 1] : [0, 0.14, 0.28, 0.55, 1];
  const cols = t.light === 'back' ? [c[2], c[0], c[0], c[0], c[2]] : c; st.forEach((s, i) => gr.addColorStop(s, cols[i]));
  g.fillStyle = gr; g.fillRect(x0, yt, w, yb - yt);
  // piece bands (only where they are wide enough to read as stacked pieces, not as moire)
  const step = Math.max(7, w * 0.55); g.fillStyle = 'rgba(0,0,0,0.20)'; for (let y = yb - step; y > yt; y -= step) g.fillRect(x0, y, w, 1.2);
  g.fillStyle = 'rgba(255,255,255,0.20)'; for (let y = yb - step + 1.4; y > yt; y -= step) g.fillRect(x0, y, w * 0.5, 0.8);
  // top cap
  g.fillStyle = cols[2]; g.beginPath(); g.ellipse(sx, yt, w / 2, Math.max(1.5, w * 0.16), 0, 0, 6.283); g.fill();
  if (t.haze) { const hz = g.createLinearGradient(0, yt, 0, yb); hz.addColorStop(0, `rgba(${t.haze[0]},${t.haze[1] * 0.35})`); hz.addColorStop(1, `rgba(${t.haze[0]},${t.haze[1]})`); g.fillStyle = hz; g.fillRect(x0 - 1, yt - 3, w + 2, yb - yt + 3); }
  g.restore();
  if (t.fade) { // hide the base inside cloud / behind the foreground: paint the photo back over it with a soft edge
    const fh = t.fade / r.h * H, y = yb - fh; const tmp = drawTower._c || (drawTower._c = document.createElement('canvas')); tmp.width = Math.ceil(w + 40); tmp.height = Math.ceil(fh) + 2; const tg = tmp.getContext('2d');
    tg.drawImage(t.plate.img, r.x + (x0 - 20) / W * r.w, r.y + y / H * r.h, tmp.width / W * r.w, tmp.height / H * r.h, 0, 0, tmp.width, tmp.height);
    tg.globalCompositeOperation = 'destination-in'; const mg = tg.createLinearGradient(0, 0, 0, tmp.height); mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(0.6, 'rgba(0,0,0,1)'); mg.addColorStop(1, 'rgba(0,0,0,1)'); tg.fillStyle = mg; tg.fillRect(0, 0, tmp.width, tmp.height);
    g.drawImage(tmp, x0 - 20, y);
  } else { g.save(); g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(sx + w * 0.3, yb, w * 1.3, Math.max(2, w * 0.22), 0, 0, 6.283); g.fill(); g.restore(); }
}
export function vignette(g) { const v = g.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.26)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
