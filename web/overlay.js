// Screen-space typography: readings pinned to objects, hero numbers, verdict, quote, stamp, CTA, poll, subtitles, source line.
const INK = '#1c1d20', PAPER = 'rgba(247,242,233,0.90)', ACCENT = '#e4572e', BRASS = '#f2c76a';
import { KITS, drawShirt } from './players.js';
export const SAFE = { x0: 60, x1: 1000, y0: 244, y1: 1440 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

export async function loadLogos(keys) {
  const L = {};
  await Promise.all(keys.map((k) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { L[k] = im; res(); }; im.onerror = () => rej(new Error('logo ' + k)); im.src = `assets/logos/${k}.png`; })));
  await new Promise((res) => { const im = new Image(); im.onload = () => { L.__brand = im; res(); }; im.onerror = () => res(); im.src = 'assets/brand/logo.png'; }); // optional channel logo
  return L;
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function plate(g, x, y, w, h, fill = PAPER, r = 22) {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.28)'; g.shadowBlur = 30; g.shadowOffsetY = 8; g.fillStyle = fill; rr(g, x, y, w, h, r); g.fill(); g.restore();
}
function fit(g, text, font, maxW) { // shrink font px until the text fits
  let m = /(\d+)px/.exec(font), px = +m[1]; g.font = font;
  while (g.measureText(text).width > maxW && px > 18) { px -= 2; g.font = font.replace(/\d+px/, px + 'px'); }
  return px;
}
function logo(g, im, cx, cy, size) { if (!im) return; const s = size / Math.max(im.width, im.height); g.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s); }
function arrow(g, x0, x1, y, col = INK) { g.save(); g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x1 - 16, y - 14); g.lineTo(x1, y); g.lineTo(x1 - 16, y + 14); g.stroke(); g.restore(); }

export class Overlay {
  constructor(canvasEl, logos) { this.c = canvasEl; this.g = canvasEl.getContext('2d'); this.L = logos; }
  clear() { this.g.clearRect(0, 0, this.c.width, this.c.height); }

  // fade/rise envelope for an element alive in [a,b] (seconds), at time t
  env(t, a, b, fin = 0.28, fout = 0.22) { return sm(a, a + fin, t) * (1 - sm(b - fout, b, t)); }

  leader(anchor, px, py, k) {
    const g = this.g; if (!anchor || !anchor.on) return;
    g.save(); g.globalAlpha *= 1; g.strokeStyle = 'rgba(247,242,233,0.95)'; g.lineWidth = 2.2;
    const ex = anchor.x + (px - anchor.x) * k, ey = anchor.y + (py - anchor.y) * k;
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 6;
    g.beginPath(); g.moveTo(anchor.x, anchor.y); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = '#f7f2e9'; g.beginPath(); g.arc(anchor.x, anchor.y, 8, 0, 6.283); g.fill();
    g.fillStyle = ACCENT; g.beginPath(); g.arc(anchor.x, anchor.y, 4, 0, 6.283); g.fill(); g.restore();
  }

  // full reading: year, seller -> buyer logos, player, fee (counter), optional extra line
  reading(o, a, anchor) {
    if (a <= 0.001) return; const g = this.g; const w = 600, h = o.extra ? 470 : 420;
    let x = o.x ?? 420, y = (o.y ?? 310) + (1 - a) * 16; x = clamp(x, SAFE.x0, SAFE.x1 - w); y = clamp(y, SAFE.y0 + 60, SAFE.y1 - h);
    g.save(); g.globalAlpha = a;
    if (anchor) this.leader(anchor, anchor.x < x ? x : anchor.x > x + w ? x + w : x + w / 2, anchor.y < y ? y : y + h, sm(0, 1, a));
    plate(g, x, y, w, h);
    g.fillStyle = 'rgba(28,29,32,0.62)'; g.font = '700 30px JBM'; g.textBaseline = 'alphabetic'; g.fillText(o.year, x + 34, y + 56);
    if (o.tag) { g.textAlign = 'right'; g.font = '500 26px JBM'; g.fillText(o.tag, x + w - 34, y + 56); g.textAlign = 'left'; }
    logo(g, this.L[o.from], x + 130, y + 148, 132); arrow(g, x + 238, x + 362, y + 148); logo(g, this.L[o.to], x + 470, y + 148, 132);
    const kit = KITS[o.kit]; const tw = kit ? w - 68 - 170 : w - 68;
    g.fillStyle = INK; fit(g, o.name, '800 44px Inter', tw); g.fillText(o.name, x + 34, y + 268);
    g.fillStyle = INK; fit(g, o.fee, '400 110px Anton', tw); g.fillText(o.fee, x + 34, y + 388);
    if (kit) drawShirt(g, x + w - 112, y + 232, 168, kit);
    if (o.extra) { g.fillStyle = 'rgba(28,29,32,0.62)'; g.font = '500 28px JBM'; g.fillText(o.extra, x + 34, y + 440); }
    g.restore();
  }

  strip(o, a) {
    if (a <= 0.001) return; const g = this.g, x = SAFE.x0, w = SAFE.x1 - SAFE.x0, h = 176, y = 300 + (1 - a) * 16; g.save(); g.globalAlpha = a;
    plate(g, x, y, w, h); const kit = KITS[o.kit];
    logo(g, this.L[o.from], x + 62, y + 62, 84); arrow(g, x + 112, x + 152, y + 62); logo(g, this.L[o.to], x + 204, y + 62, 84);
    g.fillStyle = 'rgba(28,29,32,0.62)'; g.font = '700 26px JBM'; g.fillText(o.year + (o.tag ? ' · ' + o.tag : ''), x + 26, y + 150);
    const tx = x + 270, tw = w - 270 - (kit ? 150 : 24);
    g.fillStyle = INK; fit(g, o.name, '800 38px Inter', tw); g.fillText(o.name, tx, y + 58);
    fit(g, o.fee, '400 92px Anton', tw); g.fillText(o.fee, tx, y + 150);
    if (kit) drawShirt(g, x + w - 76, y + 28, 120, kit);
    g.restore();
  }

  // compact reading: small lines + one big value
  mini(o, a, anchor) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.font = '400 150px Anton'; const bw = g.measureText(o.big).width; g.font = '700 30px JBM'; const lw = Math.max(...o.lines.map((l) => g.measureText(l).width));
    const w = Math.max(bw, lw) + 72, h = 34 + 44 * o.lines.length + 150 + 26;
    let x = o.x ?? 540 - w / 2, y = (o.y ?? 320) + (1 - a) * 16; x = clamp(x, SAFE.x0, SAFE.x1 - w); y = clamp(y, SAFE.y0 + 60, SAFE.y1 - h);
    g.globalAlpha = a; if (anchor) this.leader(anchor, anchor.x < x ? x : anchor.x > x + w ? x + w : x + w / 2, anchor.y < y ? y : y + h, sm(0, 1, a));
    plate(g, x, y, w, h);
    g.fillStyle = 'rgba(28,29,32,0.62)'; g.font = '700 30px JBM'; o.lines.forEach((l, i) => g.fillText(l, x + 36, y + 58 + i * 44));
    g.fillStyle = o.accent ? ACCENT : INK; g.font = '400 150px Anton'; g.fillText(o.big, x + 36, y + 34 + 44 * o.lines.length + 140);
    g.restore();
  }

  bracket(top, bot, label, a) { // dimension bracket on one piece: two ticks and a label
    if (a <= 0.001 || !top || !bot || !top.on) return; const g = this.g; g.save(); g.globalAlpha = a;
    const x = Math.max(top.x, bot.x) + 26, k = sm(0, 1, a);
    g.strokeStyle = '#f7f2e9'; g.lineWidth = 4; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
    g.beginPath(); g.moveTo(top.x + 8, top.y); g.lineTo(x + 14, top.y); g.moveTo(bot.x + 8, bot.y); g.lineTo(x + 14, bot.y);
    g.moveTo(x, top.y); g.lineTo(x, top.y + (bot.y - top.y) * k); g.stroke();
    g.font = '400 96px Anton'; g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText(label, x + 30, (top.y + bot.y) / 2);
    g.restore();
  }

  hero(o, a) { // big number without a plate (over the picture), with a quiet caption
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; g.textAlign = o.align || 'center';
    const x = o.x ?? 540, y = (o.y ?? 470) + (1 - a) * 16;
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 28; g.fillStyle = '#ffffff'; fit(g, o.big, `400 ${o.size || 230}px Anton`, 900); g.fillText(o.big, x, y);
    if (o.cap) { g.shadowBlur = 14; g.font = '800 40px Inter'; g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillText(o.cap, x, y + 64); }
    g.restore();
  }

  verdict(o, a, t0, t) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a;
    g.font = '400 200px Anton'; const tw = g.measureText(o.big).width; const w = tw + 90, h = o.cap ? 330 : 270; const x = o.x ?? 70, y = (o.y ?? 300) + (1 - a) * 16;
    plate(g, x, y, w, h, ACCENT, 18);
    g.fillStyle = '#fff8ee'; g.fillText(o.big, x + 45, y + 215);
    const k = sm(t0 + 0.2, t0 + 0.9, t); g.fillStyle = '#fff8ee'; g.fillRect(x + 45, y + 238, tw * k, 8);
    if (o.cap) { g.font = '800 42px Inter'; g.fillText(o.cap, x + 45, y + 300); }
    g.restore();
  }

  quote(o, a) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; const w = 860, x = o.x ?? 110; let y = (o.y ?? 300) + (1 - a) * 16;
    g.font = '800 52px Inter'; const words = o.text.split(' '); const lines = []; let cur = '';
    for (const wd of words) { const tst = cur ? cur + ' ' + wd : wd; if (g.measureText(tst).width > w - 80) { lines.push(cur); cur = wd; } else cur = tst; } if (cur) lines.push(cur);
    const h = 100 + lines.length * 66 + (o.foot ? 50 : 10);
    plate(g, x, y, w, h); g.fillStyle = 'rgba(28,29,32,0.62)'; g.font = '700 30px JBM'; g.fillText(o.who, x + 40, y + 60);
    g.fillStyle = INK; g.font = '800 52px Inter'; lines.forEach((l, i) => g.fillText(l, x + 40, y + 132 + i * 66));
    if (o.foot) { g.fillStyle = 'rgba(28,29,32,0.55)'; g.font = '500 26px JBM'; g.fillText(o.foot, x + 40, y + h - 30); }
    g.fillStyle = ACCENT; g.fillRect(x, y + 22, 8, h - 44);
    g.restore();
  }

  stamp(o, t0, t) {
    const a = sm(t0, t0 + 0.06, t); if (a <= 0) return; const g = this.g; const k = clamp((t - t0) / 0.28, 0, 1); const s = 1.5 - 0.5 * easeOutBack(k);
    g.save(); g.globalAlpha = a * (o.alpha ?? 1); g.translate(o.x ?? 540, o.y ?? 760); g.rotate(-0.12); g.scale(s, s);
    g.font = '400 112px Anton'; const tw = g.measureText(o.text).width; g.lineWidth = 10; g.strokeStyle = ACCENT; rr(g, -tw / 2 - 34, -96, tw + 68, o.sub ? 200 : 132, 14); g.stroke();
    g.fillStyle = ACCENT; g.textAlign = 'center'; g.fillText(o.text, 0, 6);
    if (o.sub) { g.font = '700 46px JBM'; g.fillText(o.sub, 0, 82); }
    g.restore();
  }

  rule(o, a) { // the unit rule, said once: 1 piece = £1,000, 1 cm; every 10th dark
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; const w = 700, h = 230, x = o.x ?? 190, y = (o.y ?? 300) + (1 - a) * 16;
    plate(g, x, y, w, h);
    const sw = (cx, cy, c1, c2) => { const gr = g.createLinearGradient(cx, cy - 20, cx, cy + 20); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; rr(g, cx - 40, cy - 14, 80, 28, 6); g.fill(); };
    sw(x + 74, y + 72, '#f6d58a', '#a27a32'); sw(x + 74, y + 160, '#837a70', '#3c3732');
    g.fillStyle = INK; g.font = '800 46px Inter'; g.fillText('1 keping = £1.000', x + 140, y + 88);
    g.font = '500 30px JBM'; g.fillStyle = 'rgba(28,29,32,0.7)'; g.fillText('tebal 1 cm', x + 520, y + 86);
    g.font = '700 34px Inter'; g.fillStyle = INK; g.fillText('tiap keping ke-10 gelap', x + 140, y + 160); g.font = '500 26px JBM'; g.fillStyle = 'rgba(28,29,32,0.62)'; g.fillText('penggaris 10 cm', x + 140, y + 200);
    g.restore();
  }

  cta(a, t0, t) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; const k = easeOutBack(clamp((t - t0) / 0.35, 0, 1)); const w = 460, h = 112, x = 540 - w / 2, y = 400;
    g.translate(540, y + h / 2); g.scale(k, k); g.translate(-540, -(y + h / 2));
    plate(g, x, y, w, h, ACCENT, 56);
    g.strokeStyle = '#fff8ee'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 62, y + 56); g.lineTo(x + 102, y + 56); g.moveTo(x + 82, y + 36); g.lineTo(x + 82, y + 76); g.stroke();
    g.fillStyle = '#fff8ee'; g.font = '900 54px Inter'; g.fillText('FOLLOW', x + 136, y + 76);
    g.restore();
    if (this.L.__brand) { g.save(); g.globalAlpha = a; logo(g, this.L.__brand, 540, 660, 240); g.restore(); }
  }

  poll(o, a, t0, t) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; const w = 900, x = 90, y = (o.y ?? 290) + (1 - a) * 16, h = 150 + o.opts.length * 128;
    plate(g, x, y, w, h); g.fillStyle = INK; g.font = '800 50px Inter'; g.fillText(o.q, x + 44, y + 92);
    o.opts.forEach((op, i) => {
      const k = sm(t0 + op.at, t0 + op.at + 0.25, t); const yy = y + 130 + i * 128 + (1 - k) * 20; g.globalAlpha = a * k;
      g.fillStyle = 'rgba(28,29,32,0.08)'; rr(g, x + 34, yy, w - 68, 104, 18); g.fill();
      g.fillStyle = ACCENT; rr(g, x + 50, yy + 16, 72, 72, 14); g.fill(); g.fillStyle = '#fff8ee'; g.font = '400 56px Anton'; g.textAlign = 'center'; g.fillText(op.k, x + 86, yy + 74); g.textAlign = 'left';
      g.fillStyle = INK; g.font = '800 46px Inter'; g.fillText(op.t, x + 150, yy + 68);
    });
    g.restore();
  }

  title(o, a) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30;
    g.fillStyle = '#ffffff'; g.font = '400 132px Anton'; g.fillText(o.l1, 540, 470);
    g.fillStyle = BRASS; g.font = '400 196px Anton'; g.fillText(o.l2, 540, 680);
    g.shadowBlur = 12; g.fillStyle = '#fff'; g.font = '800 42px Inter'; g.fillText(o.l3, 540, 760);
    g.restore();
    if (this.L.__brand) { g.save(); g.globalAlpha = a; logo(g, this.L.__brand, 540, 930, 260); g.restore(); }
  }

  brandCorner(a) { // Kilas90Menit logo, top-left corner (house style), above the source line
    if (a <= 0.001 || !this.L.__brand) return; const g = this.g; g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14; logo(g, this.L.__brand, 92, 118, 132); g.restore();
  }

  source(text, a) {
    if (a <= 0.001) return; const g = this.g; g.save(); g.globalAlpha = a * 0.9; g.font = '500 21px JBM'; const w = g.measureText(text).width + 28;
    g.fillStyle = 'rgba(15,15,16,0.42)'; rr(g, SAFE.x0, 248, w, 38, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.86)'; g.fillText(text, SAFE.x0 + 14, 274); g.restore();
  }

  toplabel(anchor, text, sub, a) { // height reading that rides on the top of a growing stack
    if (a <= 0.001 || !anchor || !anchor.on) return; const g = this.g; g.save(); g.globalAlpha = a;
    g.font = '400 64px Anton'; const w = Math.max(g.measureText(text).width, (g.font = '700 26px JBM', g.measureText(sub || '').width)) + 48, h = sub ? 124 : 88;
    let x = anchor.x + 40, y = anchor.y - h - 20; if (x + w > SAFE.x1) x = anchor.x - 40 - w; x = clamp(x, SAFE.x0, SAFE.x1 - w); y = clamp(y, 800, SAFE.y1 - h - 220);
    this.leader(anchor, x < anchor.x ? x + w : x, y + h / 2, 1);
    plate(g, x, y, w, h, 'rgba(20,20,22,0.72)', 16);
    g.fillStyle = '#fff'; g.font = '400 64px Anton'; g.fillText(text, x + 24, y + 70);
    if (sub) { g.fillStyle = BRASS; g.font = '700 26px JBM'; g.fillText(sub, x + 24, y + 108); }
    g.restore();
  }

  tag(text, anchor, a, side) { // small dark label pinned to one piece
    if (a <= 0.001 || !anchor || !anchor.on) return; const g = this.g; g.save(); g.globalAlpha = a; g.font = '700 30px JBM';
    const w = g.measureText(text).width + 40, h = 60; let x = side === 'left' ? anchor.x - 70 - w : anchor.x + 70, y = anchor.y + (side === 'left' ? -30 : 60); if (x + w > SAFE.x1) x = anchor.x - 70 - w; if (x < SAFE.x0) x = anchor.x + 70; x = clamp(x, SAFE.x0, SAFE.x1 - w); y = clamp(y, this.tagMinY || 480, 1120);
    this.leader(anchor, x < anchor.x ? x + w : x, y + h / 2, 1);
    plate(g, x, y, w, h, 'rgba(20,20,22,0.78)', 14); g.fillStyle = '#fff'; g.fillText(text, x + 20, y + 40); g.restore();
  }

  subtitle(text, t0, t) { // max three words, centre, y~1230; figures in brass
    const g = this.g; const k = clamp((t - t0) / 0.12, 0, 1); const s = 0.9 + 0.1 * easeOutBack(k);
    g.save(); g.translate(540, 1236); g.scale(s, s); g.globalAlpha = sm(0, 1, k * 1.6);
    g.font = '900 82px Inter'; g.lineJoin = 'round'; g.textBaseline = 'middle';
    const words = text.split(' '); const widths = words.map((w) => g.measureText(w).width); const sp = g.measureText(' ').width; let tot = widths.reduce((p, c) => p + c, 0) + sp * (words.length - 1);
    let sc = 1; if (tot > 940) { sc = 940 / tot; g.scale(sc, sc); }
    let x = -tot / 2;
    words.forEach((w, i) => {
      const num = /[0-9£€]/.test(w);
      g.lineWidth = 14; g.strokeStyle = 'rgba(12,11,10,0.92)'; g.strokeText(w, x, 0);
      g.fillStyle = num ? BRASS : '#ffffff'; g.fillText(w, x, 0); x += widths[i] + sp;
    });
    g.restore();
  }
}
