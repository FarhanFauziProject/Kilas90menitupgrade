// Original cast style for the money-stories channel.
// Flat 2D cut-out characters: tall rounded heads in real skin tones, thick warm-black ink,
// big expressive eyes with lids, chunky noses, painted clothes. Design space 600 x 1000, feet at y = 980.
const INK = '#1c120e';
const LW = 10;

function shape(g, fill, build, lw = LW) {
  g.beginPath(); build(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw > 0) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
const rr = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// arm: shoulder (sx,sy), angles in degrees from straight down (positive = forward/outward), returns hand
function arm(g, sx, sy, a1, a2, col, skin, side, prop) {
  const L1 = 120, L2 = 115, d = Math.PI / 180;
  const ex = sx + Math.sin(a1 * d) * L1 * side, ey = sy + Math.cos(a1 * d) * L1;
  const hx = ex + Math.sin((a1 + a2) * d) * L2 * side, hy = ey + Math.cos((a1 + a2) * d) * L2;
  for (const [w, c] of [[52, INK], [36, col]]) { g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
  if (prop) prop(g, hx, hy);
  shape(g, skin, (g) => g.arc(hx, hy, 22, 0, Math.PI * 2));
  return [hx, hy];
}

const EXPR = {
  neutral: { lid: 0.15, brow: 0, mouth: 'flat' },
  smile: { lid: 0.2, brow: -4, mouth: 'smile' },
  grin: { lid: 0.25, brow: -8, mouth: 'grin' },
  smug: { lid: 0.5, brow: 6, mouth: 'smirk' },
  stern: { lid: 0.45, brow: 14, mouth: 'frown' },
  shock: { lid: 0, brow: -18, mouth: 'o', small: true },
  doubt: { lid: 0.4, brow: 10, mouth: 'flat', tilt: true },
  laugh: { lid: 0, brow: -16, mouth: 'laugh' },       // big open laugh (thumbnails, big wins)
  scheme: { lid: 0.3, brow: 20, mouth: 'laugh' },      // V-brows + wide grin: up to something
};

export function person(g, o) {
  const skin = o.skin || '#e8b58f', top = o.top || '#4a6fa5', pants = o.pants || '#33363f', shoes = o.shoes || '#2a1d17';
  const E = EXPR[o.expr || 'neutral'];
  const cx = 300, look = (o.look || 0) * 14;
  // legs
  const step = o.step || 0;
  for (const s of [-1, 1]) {
    const lx = cx + s * 38 + s * step * 12, sw = s * step * 8;
    if (o.walk !== undefined) {
      // walk cycle: legs swing from the hip in opposite phase, the forward foot lifts
      const ph = o.walk + (s > 0 ? Math.PI : 0), ang = Math.sin(ph) * 0.32, lift = Math.max(0, Math.cos(ph)) * 22;
      g.save(); g.translate(lx, 705); g.rotate(ang); g.translate(0, -lift * 0.3);
      shape(g, pants, (g) => rr(g, -30, -5, 60, 250, 22)); shape(g, shoes, (g) => g.ellipse(s * 12, 253 - lift * 0.4, 50, 24, 0, 0, Math.PI * 2));
      g.restore(); continue;
    }
    shape(g, pants, (g) => rr(g, lx - 30 + sw, 700, 60, 250, 22));
    shape(g, shoes, (g) => g.ellipse(lx + s * 12 + sw, 958, 50, 24, 0, 0, Math.PI * 2));
  }
  // back arm (drawn behind torso)
  const ap = o.arms || {};
  const L = ap.L || [8, 6], R = ap.R || [8, 6];
  arm(g, cx - 98, 455, L[0], L[1], top, skin, -1, o.propL);
  if (o.robe) shape(g, top, (g) => { g.moveTo(cx - 110, 430); g.lineTo(cx - 150, 935); g.quadraticCurveTo(cx, 955, cx + 150, 935); g.lineTo(cx + 110, 430); g.closePath(); });
  // torso
  shape(g, top, (g) => { g.moveTo(cx - 105, 430); g.quadraticCurveTo(cx, 400, cx + 105, 430); g.lineTo(cx + 120, 720); g.quadraticCurveTo(cx, 745, cx - 120, 720); g.closePath(); });
  if (o.coat) { g.save(); g.beginPath(); g.moveTo(cx, 425); g.lineTo(cx, 735); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore();
    for (let i = 0; i < 4; i++) shape(g, shade(top, 0.75), (g) => g.arc(cx + 18, 480 + i * 60, 8, 0, Math.PI * 2), 5); }
  if (o.tie) shape(g, o.tie, (g) => { g.moveTo(cx - 14, 440); g.lineTo(cx + 14, 440); g.lineTo(cx + 20, 600); g.lineTo(cx, 630); g.lineTo(cx - 20, 600); g.closePath(); }, 7);
  if (o.badge) { shape(g, '#d9b24a', (g) => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 14 : 30; g.lineTo(cx - 55 + Math.cos(a) * r, 520 + Math.sin(a) * r); } g.closePath(); }, 6); }
  if (o.jabot) shape(g, '#fbfaf4', (g) => { g.moveTo(cx - 34, 425); g.lineTo(cx + 34, 425); g.lineTo(cx + 20, 520); g.lineTo(cx - 20, 520); g.closePath(); }, 6);
  if (o.belt) shape(g, '#231a16', (g) => rr(g, cx - 118, 690, 236, 26, 8), 6);
  // front arm
  arm(g, cx + 98, 455, R[0], R[1], top, skin, 1, o.propR);
  // neck
  shape(g, shade(skin, 0.86), (g) => rr(g, cx - 32, 375, 64, 60, 14));
  // head: tall rounded shape, slightly wider jaw
  const hy = 230, tilt = (o.headTilt || (E.tilt ? 6 : 0)) * Math.PI / 180;
  g.save(); g.translate(cx, hy + 120); g.rotate(tilt); g.translate(-cx, -(hy + 120));
  for (const s of [-1, 1]) shape(g, skin, (g) => g.ellipse(cx + s * 118, hy + 40, 24, 34, 0, 0, Math.PI * 2));
  shape(g, skin, (g) => { g.moveTo(cx, hy - 150); g.bezierCurveTo(cx + 125, hy - 150, cx + 132, hy - 40, cx + 122, hy + 50); g.bezierCurveTo(cx + 112, hy + 140, cx + 60, hy + 165, cx, hy + 165); g.bezierCurveTo(cx - 60, hy + 165, cx - 112, hy + 140, cx - 122, hy + 50); g.bezierCurveTo(cx - 132, hy - 40, cx - 125, hy - 150, cx, hy - 150); g.closePath(); });
  // cheeks
  g.fillStyle = 'rgba(210,90,80,0.22)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 72, hy + 62, 26, 16, 0, 0, Math.PI * 2); g.fill(); }
  // hair
  if (o.hair) o.hair(g, cx, hy);
  // eyes
  const ew = E.small ? 22 : 30, eh = E.small ? 30 : 36;
  for (const s of [-1, 1]) {
    const ex = cx + s * 50, ey = hy + 4;
    shape(g, '#fffdf6', (g) => g.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2), 8);
    if (o.euro) { g.fillStyle = '#2f9a4a'; g.font = `bold ${44 + o.euro * 10}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', ex + look, ey + 6); g.textBaseline = 'alphabetic'; } else {
    g.fillStyle = INK; g.beginPath(); g.arc(ex + look, ey + 6, E.small ? 9 : 14, 0, Math.PI * 2); g.fill(); }
    if (!o.euro) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + look - 4, ey + 1, 4, 0, Math.PI * 2); g.fill(); }
    const lid = Math.max(E.lid, o.blink ? 1 : 0);
    if (lid > 0) { g.save(); g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = shade(skin, 0.9); g.fillRect(ex - ew - 2, ey - eh - 2, ew * 2 + 4, (eh * 2 + 4) * lid); g.restore();
      g.beginPath(); g.moveTo(ex - ew + 2, ey - eh + eh * 2 * lid); g.lineTo(ex + ew - 2, ey - eh + eh * 2 * lid); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2); g.lineWidth = 8; g.stroke(); }
    // brow
    g.beginPath(); g.moveTo(ex - s * 34, ey - 50 - E.brow * 0.2); g.quadraticCurveTo(ex, ey - 66 - E.brow * -0.3, ex + s * 34, ey - 50 + E.brow); g.lineWidth = 14; g.strokeStyle = o.browCol || INK; g.lineCap = 'round'; g.stroke();
  }
  if (o.glasses) { for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 50, hy + 4, 44, 0, Math.PI * 2); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); } g.beginPath(); g.moveTo(cx - 8, hy); g.lineTo(cx + 8, hy); g.stroke(); }
  // nose
  shape(g, shade(skin, 0.92), (g) => g.ellipse(cx + look * 0.5, hy + 62, 22, 26, 0, 0, Math.PI * 2), 8);
  if (o.moustache) shape(g, o.moustache, (g) => { g.moveTo(cx - 60, hy + 100); g.quadraticCurveTo(cx, hy + 70, cx + 60, hy + 100); g.quadraticCurveTo(cx, hy + 90, cx - 60, hy + 100); }, 7);
  // mouth
  const my = hy + 112, talk = o.talk || 0;
  g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round';
  if (talk > 0.05) {
    // visemes: wide (EE), open (AH), round (OO) - picked from the flap value so the mouth keeps changing shape
    const v = Math.floor(talk * 9) % 3, mw = [34, 26, 16][v] + talk * 8, mh = [10, 22, 18][v] * (0.5 + talk);
    const smileK = E.mouth === 'smile' || E.mouth === 'grin' ? 10 : E.mouth === 'frown' ? -8 : 0;
    g.save(); shape(g, '#5a1714', (g) => { g.moveTo(cx - mw, my); g.quadraticCurveTo(cx, my - 6 - smileK * 0.3, cx + mw, my); g.quadraticCurveTo(cx, my + mh * 2 + smileK, cx - mw, my); g.closePath(); }, 8);
    g.clip(); g.fillStyle = '#fbfaf4'; g.fillRect(cx - mw, my - 8, mw * 2, 11); g.fillStyle = '#d9616a'; g.beginPath(); g.ellipse(cx, my + mh * 1.7 + smileK * 0.5, mw * 0.65, mh * 0.6, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.beginPath(); g.moveTo(cx - mw, my); g.quadraticCurveTo(cx, my + mh * 2 + smileK, cx + mw, my); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  } else if (E.mouth === 'o') shape(g, '#6b1f1c', (g) => g.ellipse(cx, my + 4, 18, 22, 0, 0, Math.PI * 2), 8);
  else if (E.mouth === 'laugh') { shape(g, '#5a1714', (g) => { g.moveTo(cx - 62, my - 10); g.quadraticCurveTo(cx, my - 18, cx + 62, my - 10); g.quadraticCurveTo(cx + 40, my + 82, cx, my + 84); g.quadraticCurveTo(cx - 40, my + 82, cx - 62, my - 10); g.closePath(); }, 9); g.save(); g.beginPath(); g.moveTo(cx - 62, my - 10); g.quadraticCurveTo(cx, my - 18, cx + 62, my - 10); g.quadraticCurveTo(cx + 40, my + 82, cx, my + 84); g.quadraticCurveTo(cx - 40, my + 82, cx - 62, my - 10); g.clip(); g.fillStyle = '#fbfaf4'; g.fillRect(cx - 64, my - 20, 128, 26); g.fillStyle = '#d9616a'; g.beginPath(); g.ellipse(cx, my + 72, 40, 24, 0, 0, Math.PI * 2); g.fill(); g.restore(); g.lineWidth = 9; }
  else if (E.mouth === 'grin') shape(g, '#6b1f1c', (g) => { g.moveTo(cx - 46, my - 6); g.quadraticCurveTo(cx, my + 50, cx + 46, my - 6); g.closePath(); }, 8), (() => { g.fillStyle = '#fff'; g.fillRect(cx - 34, my - 4, 68, 10); })();
  else { g.beginPath(); const c = { smile: 18, flat: 2, frown: -14, smirk: 8 }[E.mouth]; g.moveTo(cx - 34, my); g.quadraticCurveTo(cx + (E.mouth === 'smirk' ? 16 : 0), my + c, cx + 34, my - (E.mouth === 'smirk' ? 10 : 0)); g.stroke(); }
  if (o.hat) o.hat(g, cx, hy);
  // cartoon reaction FX (drawn in head space so they follow the tilt)
  if (o.sweat) { const k = Math.min(1, o.sweat), dy = (o.sweat % 1) * 50; shape(g, '#7cc4f0', (g) => { g.moveTo(cx + 132, hy - 70 + dy); g.quadraticCurveTo(cx + 150, hy - 30 + dy, cx + 132, hy - 18 + dy); g.quadraticCurveTo(cx + 114, hy - 30 + dy, cx + 132, hy - 70 + dy); }, 6); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + 127, hy - 36 + dy, 4, 0, Math.PI * 2); g.fill(); }
  if (o.shockLines) { g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.15 + i * 0.117), r0 = 190, r1 = 190 + 40 * o.shockLines; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, hy - 10 + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, hy - 10 + Math.sin(a) * r1); g.stroke(); } }
  g.restore();
  if (o.mark) { const k = Math.min(1, o.markK ?? 1), s = 0.4 + 0.6 * k + Math.sin(k * Math.PI) * 0.25, mx = cx + 150, my = 30;
    g.save(); g.translate(mx, my); g.scale(s, s); shape(g, o.mark === '!' ? '#ffde3a' : '#ffffff', (g) => { g.arc(0, 0, 62, 0, Math.PI * 2); }, 9);
    g.fillStyle = o.mark === '!' ? '#c42b22' : INK; g.font = 'bold 96px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.mark, 0, 6); g.restore(); g.textBaseline = 'alphabetic'; }
}

// ---------- hair & hats ----------
export const hairSides = (col) => (g, cx, hy) => { for (const s of [-1, 1]) shape(g, col, (g) => { g.moveTo(cx + s * 70, hy - 110); g.quadraticCurveTo(cx + s * 140, hy - 60, cx + s * 124, hy + 10); g.quadraticCurveTo(cx + s * 108, hy - 40, cx + s * 70, hy - 110); }); shape(g, col, (g) => { g.moveTo(cx - 40, hy - 146); g.quadraticCurveTo(cx, hy - 160, cx + 40, hy - 146); g.quadraticCurveTo(cx, hy - 138, cx - 40, hy - 146); }, 7); };
export const hairShort = (col) => (g, cx, hy) => shape(g, col, (g) => { g.moveTo(cx - 126, hy - 10); g.bezierCurveTo(cx - 140, hy - 170, cx + 140, hy - 170, cx + 126, hy - 10); g.quadraticCurveTo(cx + 100, hy - 90, cx, hy - 96); g.quadraticCurveTo(cx - 100, hy - 90, cx - 126, hy - 10); g.closePath(); });
export const hairBun = (col) => (g, cx, hy) => { shape(g, col, (g) => g.arc(cx, hy - 168, 46, 0, Math.PI * 2)); hairShort(col)(g, cx, hy); };
export const capCustoms = (g, cx, hy) => {
  shape(g, '#2f4a3a', (g) => { g.moveTo(cx - 128, hy - 96); g.lineTo(cx - 138, hy - 190); g.quadraticCurveTo(cx, hy - 236, cx + 138, hy - 190); g.lineTo(cx + 128, hy - 96); g.closePath(); });
  shape(g, '#1d2320', (g) => { g.moveTo(cx - 140, hy - 96); g.quadraticCurveTo(cx, hy - 50, cx + 140, hy - 96); g.quadraticCurveTo(cx, hy - 80, cx - 140, hy - 96); });
  shape(g, '#d9b24a', (g) => g.ellipse(cx, hy - 150, 20, 16, 0, 0, Math.PI * 2), 6);
};

// ---------- props ----------
export const bulbProp = (lit, heat = 0) => (g, x, y) => {
  if (heat) { g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = `rgba(255,140,60,${0.55 * heat})`; for (let i = -1; i <= 1; i++) { g.beginPath(); for (let k = 0; k <= 12; k++) { const yy = y - 150 - k * 10, xx = x + i * 30 + Math.sin(k * 0.9 + i + heat * 6) * 9; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
  if (lit) { const gr = g.createRadialGradient(x, y - 70, 6, x, y - 70, 120); gr.addColorStop(0, 'rgba(255,236,160,0.95)'); gr.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y - 70, 120, 0, Math.PI * 2); g.fill(); }
  shape(g, '#a9a9a2', (g) => rr(g, x - 16, y - 30, 32, 34, 6), 7);
  shape(g, lit ? '#fff3b8' : '#e9f0f2', (g) => { g.moveTo(x - 16, y - 30); g.bezierCurveTo(x - 20, y - 50, x - 52, y - 70, x - 44, y - 104); g.bezierCurveTo(x - 36, y - 140, x + 36, y - 140, x + 44, y - 104); g.bezierCurveTo(x + 52, y - 70, x + 20, y - 50, x + 16, y - 30); g.closePath(); }, 8);
  g.beginPath(); g.moveTo(x - 10, y - 40); g.lineTo(x - 6, y - 80); g.lineTo(x + 6, y - 80); g.lineTo(x + 10, y - 40); g.lineWidth = 4; g.strokeStyle = lit ? '#ff9a2a' : '#6a6a66'; g.stroke();
};
export const clipboardProp = (g, x, y) => { shape(g, '#a6784a', (g) => rr(g, x - 50, y - 150, 100, 140, 10), 8); shape(g, '#fbf8ee', (g) => rr(g, x - 38, y - 130, 76, 110, 4), 5); g.fillStyle = '#9aa0a8'; for (let i = 0; i < 5; i++) g.fillRect(x - 28, y - 112 + i * 18, 56 - (i % 2) * 18, 6); shape(g, '#c9c9c9', (g) => rr(g, x - 18, y - 160, 36, 20, 5), 5); };
export const cutterProp = (g, x, y) => { shape(g, '#e0b02a', (g) => rr(g, x - 12, y - 70, 24, 70, 8), 6); shape(g, '#d8dde2', (g) => { g.moveTo(x - 8, y - 70); g.lineTo(x + 6, y - 100); g.lineTo(x + 8, y - 70); g.closePath(); }, 5); };

// ---------- extra wardrobe ----------
export const hairSlick = (col) => (g, cx, hy) => shape(g, col, (g) => { g.moveTo(cx - 128, hy - 20); g.bezierCurveTo(cx - 140, hy - 175, cx + 150, hy - 175, cx + 128, hy - 20); g.quadraticCurveTo(cx + 60, hy - 120, cx - 30, hy - 110); g.quadraticCurveTo(cx - 100, hy - 100, cx - 128, hy - 20); g.closePath(); });
export const hairCurly = (col) => (g, cx, hy) => { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 + i * 0.135); shape(g, col, (g) => g.arc(cx + Math.cos(a) * 112, hy - 40 + Math.sin(a) * 118, 40, 0, Math.PI * 2), 7); } };
export const hatBowler = (col = '#24201e') => (g, cx, hy) => { shape(g, col, (g) => g.ellipse(cx, hy - 110, 160, 28, 0, 0, Math.PI * 2)); shape(g, col, (g) => { g.moveTo(cx - 105, hy - 112); g.bezierCurveTo(cx - 110, hy - 260, cx + 110, hy - 260, cx + 105, hy - 112); g.closePath(); }); g.fillStyle = '#5a1f1c'; g.fillRect(cx - 104, hy - 140, 208, 18); };
export const helmetFire = (g, cx, hy) => { shape(g, '#b51f1a', (g) => g.ellipse(cx, hy - 104, 168, 34, 0, 0, Math.PI * 2)); shape(g, '#c8261f', (g) => { g.moveTo(cx - 118, hy - 106); g.bezierCurveTo(cx - 120, hy - 250, cx + 120, hy - 250, cx + 118, hy - 106); g.closePath(); }); shape(g, '#e9c44a', (g) => { g.moveTo(cx - 30, hy - 160); g.lineTo(cx + 30, hy - 160); g.lineTo(cx + 22, hy - 110); g.lineTo(cx - 22, hy - 110); g.closePath(); }, 6); };
export const beard = (col) => (g, cx, hy) => shape(g, col, (g) => { g.moveTo(cx - 110, hy + 70); g.quadraticCurveTo(cx - 100, hy + 200, cx, hy + 215); g.quadraticCurveTo(cx + 100, hy + 200, cx + 110, hy + 70); g.quadraticCurveTo(cx + 60, hy + 140, cx, hy + 138); g.quadraticCurveTo(cx - 60, hy + 140, cx - 110, hy + 70); g.closePath(); });
export const both = (...fs) => (g, cx, hy) => fs.forEach((f) => f(g, cx, hy));

// ---------- extra props ----------
export const magnifierProp = (g, x, y) => { shape(g, '#6b4a2c', (g) => rr(g, x - 9, y - 60, 18, 70, 6), 6); shape(g, 'rgba(200,235,255,0.55)', (g) => g.arc(x, y - 105, 48, 0, Math.PI * 2), 10); };
export const docProp = (g, x, y) => { shape(g, '#f4f0e2', (g) => rr(g, x - 70, y - 190, 140, 180, 6), 8); shape(g, '#1f3d7a', (g) => rr(g, x - 70, y - 190, 140, 40, 6), 6); g.fillStyle = '#e9c44a'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('244/2009', x, y - 162); g.fillStyle = '#9aa0a8'; for (let i = 0; i < 6; i++) g.fillRect(x - 52, y - 135 + i * 18, 104 - (i % 3) * 22, 6); };
export const tvCamProp = (g, x, y) => { shape(g, '#2b2f35', (g) => rr(g, x - 60, y - 150, 170, 90, 14), 8); shape(g, '#11151a', (g) => g.arc(x + 120, y - 105, 34, 0, Math.PI * 2), 8); shape(g, '#c42b22', (g) => g.arc(x - 38, y - 132, 8, 0, Math.PI * 2), 4); };
export const micProp = (g, x, y) => { shape(g, '#2b2f35', (g) => rr(g, x - 8, y - 70, 16, 70, 5), 5); shape(g, '#c42b22', (g) => g.arc(x, y - 82, 20, 0, Math.PI * 2), 6); g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText('TV', x, y - 52); };
export const gavelProp = (g, x, y) => { shape(g, '#6b3f22', (g) => rr(g, x - 7, y - 90, 14, 90, 5), 5); shape(g, '#7a4a28', (g) => rr(g, x - 46, y - 118, 92, 40, 10), 7); };
export const pizzaProp = (g, x, y) => { shape(g, '#e7d6b5', (g) => rr(g, x - 90, y - 30, 180, 22, 4), 6); shape(g, '#e2a443', (g) => { g.moveTo(x - 20, y - 34); g.lineTo(x + 50, y - 34); g.lineTo(x + 12, y - 80); g.closePath(); }, 6); };
export const hoseProp = (g, x, y) => { shape(g, '#2f2f2f', (g) => rr(g, x - 10, y - 60, 20, 60, 6), 6); shape(g, '#d9b24a', (g) => rr(g, x - 14, y - 74, 28, 16, 4), 5); };

// ---------- animals ----------
export function hen(g, o = {}) {
  const cx = 300, by = 960, look = o.look || 0;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 30, by - 140); g.lineTo(cx + s * 34, by - 20); g.lineWidth = 14; g.strokeStyle = '#d58a1c'; g.stroke(); }
  shape(g, '#f3efe6', (g) => { g.ellipse(cx, by - 240, 190, 140, 0, 0, Math.PI * 2); });
  shape(g, '#ebe4d6', (g) => { g.moveTo(cx - 170, by - 300); g.quadraticCurveTo(cx - 290, by - 420, cx - 230, by - 230); g.closePath(); });
  shape(g, '#f3efe6', (g) => g.ellipse(cx + 150, by - 400, 90, 100, 0, 0, Math.PI * 2));
  shape(g, '#d4261f', (g) => { g.moveTo(cx + 110, by - 490); g.quadraticCurveTo(cx + 130, by - 560, cx + 160, by - 495); g.quadraticCurveTo(cx + 190, by - 550, cx + 205, by - 480); g.closePath(); }, 7);
  shape(g, '#f0a020', (g) => { g.moveTo(cx + 230, by - 410); g.lineTo(cx + 290, by - 395); g.lineTo(cx + 230, by - 380); g.closePath(); }, 7);
  shape(g, '#d4261f', (g) => g.ellipse(cx + 232, by - 355, 16, 26, 0, 0, Math.PI * 2), 6);
  shape(g, '#fffdf6', (g) => g.ellipse(cx + 180, by - 420, 22, 26, 0, 0, Math.PI * 2), 7);
  g.fillStyle = INK; g.beginPath(); g.arc(cx + 182 + look * 6, by - 416, 10, 0, Math.PI * 2); g.fill();
  if (o.happy) { g.beginPath(); g.moveTo(cx + 160, by - 410); g.quadraticCurveTo(cx + 180, by - 430, cx + 200, by - 410); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
}

// sticky note held up: the whole defence in three words
export const stickyProp = (txt = "IT'S A HEATER!") => (g, x, y) => {
  g.save(); g.translate(x, y - 90); g.rotate(-0.08); shape(g, '#ffe14a', (g) => rr(g, -95, -80, 190, 160, 6), 8);
  g.fillStyle = '#1c120e'; g.font = 'bold 40px Comic Sans MS, Arial'; g.textAlign = 'center'; const w = txt.split(' ');
  g.fillText(w.slice(0, 2).join(' '), 0, -12); g.fillText(w.slice(2).join(' '), 0, 34); g.restore();
};

// newspaper held open with a headline
export const newspaperProp = (head = 'HEATBALL!') => (g, x, y) => {
  g.save(); g.translate(x - 60, y - 120); g.rotate(0.06); shape(g, '#f4efe2', (g) => rr(g, -120, -110, 240, 200, 4), 7);
  g.fillStyle = '#1c120e'; g.font = 'bold 20px Georgia'; g.textAlign = 'center'; g.fillText('DIE ZEITUNG', 0, -84); g.fillRect(-105, -76, 210, 3);
  g.font = 'bold 40px Arial Black, Arial'; g.fillText(head, 0, -36); g.fillStyle = '#9aa0a8'; for (let i = 0; i < 6; i++) g.fillRect(-105 + (i % 2) * 110, -18 + Math.floor(i / 2) * 22, 95, 8);
  shape(g, '#fff3b8', (g) => g.arc(-60, 60, 18, 0, Math.PI * 2), 5); g.restore();
};
