// sz-look R3: an original world for the new channel — a Strasbourg street around 1518 (half-timbered houses, cobbles,
// a small square with a wooden stage, the cathedral with its single north spire at the end of the street).
// Everything is built in code; Farhan's reference images were used for shape and colour only.
// Uses the template's look modules: two-tone shading, ink pass, card characters, light presets.
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "./bridge/shade";
import { LIGHTS, LOOK } from "./bridge/lights";
import { NOINK } from "./bridge/ink";
import { CARD_K } from "./bridge/cardshade";
import { Actor, Fx, Pool } from "./bridge/cast";
import { bodyFront, bodySide, fxContact, Outfit, FrontOpts, SideOpts, Expr } from "./bridge/toon";
import { cloudHD, roofHD } from "./bridge/paint";
import { buildCathedral } from "./cathedral";
import { troffeaAt, crowdAt, poseOpts, POSE_ORDER, dancerAt, joinerAt, workerAt, musicianAt, councilAt, seatedAt, helperAt } from "./acting";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type LightName = "day" | "golden" | "night";
type V3 = [number, number, number];
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** role = material role read by the Blender finalisation (R_ground, R_facade, R_plaster, R_timber, R_roof, R_stone, R_plank, R_plinth, R_shutter) */
const lam = (o: THREE.MeshLambertMaterialParameters, role = "") => { const m = twoTone(new THREE.MeshLambertMaterial(o)); if (role) m.name = role; return m; };
const blotches = (g: CanvasRenderingContext2D, r: () => number, W: number, H: number, n: number, rgb: string, a = 0.06) => {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, R = (0.04 + r() * 0.1) * Math.max(W, H), gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
};

// ---------------- painted textures ----------------
const TIMBER = "#4f3626";
type Parts = { beams: number[][]; braces: number[][]; wins: number[][]; shut: number[][] };
type Fac = { map: THREE.Texture; glow: THREE.Texture; P: Parts };
/** half-timbered upper facade, w x h metres (h = floors x 2.7 + gable), 64 px/m. Gable-front: the texture covers the
 *  bounding box and the pentagon geometry cuts the corners. */
const facade = (seed: number, w: number, floors: number, gable: number, plaster: string): Fac => {
  const PX = 64, FH = 2.7, h = floors * FH + gable, W = Math.round(w * PX), H = Math.round(h * PX), m = (v: number) => v * PX, r = rng(seed);
  const wins: [number, number, number, number][] = [];
  const P: Parts = { beams: [], braces: [], wins: [], shut: [] };
  const beam = (g: CanvasRenderingContext2D, x: number, y: number, bw: number, bh: number, geo = true) => {
    if (geo) P.beams.push([x / PX, (H - (y + bh)) / PX, bw / PX, bh / PX]);
    g.fillStyle = TIMBER; g.fillRect(x, y, bw, bh);
    g.fillStyle = "rgba(255,220,180,0.13)"; g.fillRect(x, y, bw, Math.max(2, bh * 0.12));
    g.strokeStyle = "rgba(25,14,8,0.55)"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
  };
  const brace = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, t: number) => {
    P.braces.push([x0 / PX, (H - y0) / PX, x1 / PX, (H - y1) / PX, t / PX]);
    g.strokeStyle = TIMBER; g.lineWidth = t; g.lineCap = "butt"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const map = tex(W, H, (g) => {
    g.fillStyle = plaster; g.fillRect(0, 0, W, H);
    blotches(g, r, W, H, 40, "120,90,60", 0.07); blotches(g, r, W, H, 25, "255,250,235", 0.08);
    const t = m(0.2), nb = Math.max(2, Math.round(w / 1.7));
    for (let fl = 0; fl < floors; fl++) {
      const yTop = H - m((fl + 1) * FH), yBot = H - m(fl * FH);
      for (let i = 0; i < nb; i++) { // bays: window, X brace or diagonal
        const x0 = (i * W) / nb, x1 = ((i + 1) * W) / nb, cx = (x0 + x1) / 2, k = r();
        if (k < 0.55) {
          const ww = Math.min(m(0.95), (x1 - x0) * 0.5), wh = m(1.25), wx = cx - ww / 2, wy = yTop + m(0.55);
          for (const sx of [wx - ww * 0.52 - 4, wx + ww + 4]) { // shutters
            g.fillStyle = "#7a3b2c"; g.fillRect(sx, wy, ww * 0.52, wh); P.shut.push([sx / PX, (H - (wy + wh)) / PX, (ww * 0.52) / PX, wh / PX]);
            g.strokeStyle = "rgba(30,12,8,0.6)"; g.lineWidth = 2; g.strokeRect(sx, wy, ww * 0.52, wh);
            for (let ly = wy + 8; ly < wy + wh - 4; ly += 9) { g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(sx + 3, ly, ww * 0.52 - 6, 2); }
          }
          const gl = g.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, "#7f93c8"); gl.addColorStop(1, "#4d5a93");
          g.fillStyle = gl; g.fillRect(wx, wy, ww, wh); wins.push([wx, wy, ww, wh]); P.wins.push([wx / PX, (H - (wy + wh)) / PX, ww / PX, wh / PX]);
          g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); g.strokeStyle = "rgba(20,24,50,0.55)"; g.lineWidth = 1.5; // leaded lattice
          for (let d = -wh; d < ww + wh; d += 11) { g.beginPath(); g.moveTo(wx + d, wy); g.lineTo(wx + d + wh, wy + wh); g.stroke(); g.beginPath(); g.moveTo(wx + d, wy + wh); g.lineTo(wx + d + wh, wy); g.stroke(); }
          g.restore();
          g.strokeStyle = TIMBER; g.lineWidth = m(0.09); g.strokeRect(wx, wy, ww, wh);
          g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
        } else if (k < 0.8) { brace(g, x0, yBot, x1, yTop + m(1.3), t * 0.8); brace(g, x1, yBot, x0, yTop + m(1.3), t * 0.8); beam(g, x0, yTop + m(1.3), x1 - x0, t * 0.8); }
        else brace(g, k < 0.9 ? x0 : x1, yBot, k < 0.9 ? x1 : x0, yTop, t * 0.85);
      }
      for (let i = 0; i <= nb; i++) beam(g, Math.min(W - t, Math.max(0, (i * W) / nb - t / 2)), yTop, t, yBot - yTop);
      beam(g, 0, yBot - t, W, t); beam(g, 0, yTop, W, t * 0.9);
    }
    if (gable > 0) { // gable triangle: rafters, collar beams, struts, attic window
      const y0 = H - m(floors * FH), ax = W / 2;
      const tm = 0.2, upH = floors * FH;
      for (const yy of [0.33, 0.66]) { beam(g, 0, y0 - m(gable * yy), W, t * 0.8, false); const hw = (w / 2) * (1 - yy) - 0.05; P.beams.push([w / 2 - hw, upH + gable * yy - tm * 0.4, 2 * hw, tm * 0.8]); }
      for (const k of [0.25, 0.5, 0.75]) { beam(g, W * k - t / 2, 0, t * 0.85, y0, false); P.beams.push([w * k - tm * 0.42, upH, tm * 0.85, gable * (1 - Math.abs(k - 0.5) * 2) - 0.12]); }
      brace(g, 0, y0, ax, 0, t * 1.1); brace(g, W, y0, ax, 0, t * 1.1);
      brace(g, W * 0.25, y0, W * 0.5, y0 - m(gable * 0.33), t * 0.7); brace(g, W * 0.75, y0, W * 0.5, y0 - m(gable * 0.33), t * 0.7);
      const ww = m(0.6), wy = y0 - m(gable * 0.6);
      g.fillStyle = "#56639c"; g.fillRect(ax - ww / 2, wy, ww, ww); wins.push([ax - ww / 2, wy, ww, ww]); P.wins.push([(ax - ww / 2) / PX, (H - (wy + ww)) / PX, ww / PX, ww / PX]);
      g.strokeStyle = TIMBER; g.lineWidth = m(0.08); g.strokeRect(ax - ww / 2, wy, ww, ww);
    }
  });
  const glow = tex(W >> 1, H >> 1, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    for (const [x, y, ww, wh] of wins) { if (r() > 0.6) continue; const k = 0.6 + 0.4 * r();
      const gr = g.createLinearGradient(0, y / 2, 0, (y + wh) / 2); gr.addColorStop(0, `rgb(255,${Math.round(190 * k)},${Math.round(110 * k)})`); gr.addColorStop(1, `rgb(255,${Math.round(140 * k)},${Math.round(60 * k)})`);
      g.fillStyle = gr; g.fillRect(x / 2, y / 2, ww / 2, wh / 2); }
  });
  return { map, glow, P };
};
/** ground floor: plaster over a sandstone plinth, arched door, small leaded window */
const groundFloor = (seed: number, w: number, plaster: string) => {
  const PX = 64, h = 3, W = Math.round(w * PX), H = h * PX, m = (v: number) => v * PX, r = rng(seed);
  return tex(W, H, (g) => {
    g.fillStyle = plaster; g.fillRect(0, 0, W, H); blotches(g, r, W, H, 30, "110,85,60", 0.09);
    for (let x = 0, i = 0; x < W; i++) { const bw = m(0.5 + r() * 0.5); g.fillStyle = ["#b98f7c", "#a9806f", "#c49a86", "#9d7868"][i % 4]; g.fillRect(x, H - m(0.75), bw - 3, m(0.75)); x += bw; } // plinth
    g.fillStyle = "rgba(60,35,30,0.5)"; g.fillRect(0, H - m(0.75) - 3, W, 3);
    const dx = W * (0.3 + 0.4 * r()), dw = m(1.15), dh = m(2.15);
    const path = (k: number) => { g.beginPath(); g.moveTo(dx - dw / 2 - k, H); g.lineTo(dx - dw / 2 - k, H - dh + dw / 2); g.arc(dx, H - dh + dw / 2, dw / 2 + k, Math.PI, 0); g.lineTo(dx + dw / 2 + k, H); g.closePath(); };
    path(m(0.16)); g.fillStyle = "#b98a78"; g.fill(); g.strokeStyle = "rgba(50,30,25,0.6)"; g.lineWidth = 2; g.stroke();
    path(0); g.fillStyle = "#5e3c26"; g.fill();
    for (let x = dx - dw / 2 + m(0.16); x < dx + dw / 2; x += m(0.16)) { g.fillStyle = "rgba(20,10,5,0.45)"; g.fillRect(x, H - dh, 2, dh); }
    path(0); g.strokeStyle = "rgba(25,14,8,0.8)"; g.lineWidth = 3; g.stroke();
    const wx = dx > W / 2 ? W * 0.18 : W * 0.72, ww = m(0.9), wh = m(1.0), wy = H - m(2.1);
    g.fillStyle = "#56639c"; g.fillRect(wx - ww / 2, wy, ww, wh);
    g.strokeStyle = "rgba(20,24,50,0.55)"; g.lineWidth = 1.5; g.save(); g.beginPath(); g.rect(wx - ww / 2, wy, ww, wh); g.clip();
    for (let d = -wh; d < ww + wh; d += 11) { g.beginPath(); g.moveTo(wx - ww / 2 + d, wy); g.lineTo(wx - ww / 2 + d + wh, wy + wh); g.stroke(); g.beginPath(); g.moveTo(wx - ww / 2 + d, wy + wh); g.lineTo(wx - ww / 2 + d + wh, wy); g.stroke(); }
    g.restore(); g.strokeStyle = "#a57d6c"; g.lineWidth = m(0.12); g.strokeRect(wx - ww / 2, wy, ww, wh);
  });
};
/** tileable half-timber panel for house side walls: canvas x = height (2.7 m), y = depth (4 m) */
const sideWall = (plaster: string) => { const t = tex(173, 256, (g) => {
  const r = rng(plaster.charCodeAt(2) * 7); g.fillStyle = plaster; g.fillRect(0, 0, 173, 256); blotches(g, r, 173, 256, 8, "120,90,60", 0.08);
  g.fillStyle = TIMBER; g.fillRect(0, 0, 13, 256); for (const y of [0, 85, 171]) g.fillRect(0, y, 173, 12);
  g.strokeStyle = TIMBER; g.lineWidth = 10; g.beginPath(); g.moveTo(13, 97); g.lineTo(173, 171); g.stroke();
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.7, 1 / 4); return t; };
const cobbles = () => { const t = tex(1024, 1024, (g) => {
  const r = rng(77); g.fillStyle = "#4c4a52"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 22; row++) for (let x = -40 + (row % 2) * 24; x < 1024;) {
    const w = 34 + r() * 26, h = 40 + r() * 6, y = row * 46.5 + r() * 4, v = 0.82 + r() * 0.3;
    const c = [[150, 146, 150], [165, 155, 148], [138, 140, 152], [172, 160, 150]][Math.floor(r() * 4)].map((k) => Math.round(Math.min(255, k * v)));
    g.fillStyle = `rgb(${c})`; g.beginPath(); (g as any).roundRect(x, y, w, h, 12); g.fill();
    g.fillStyle = "rgba(255,255,255,0.10)"; g.beginPath(); (g as any).roundRect(x + 3, y + 3, w - 8, h * 0.4, 8); g.fill();
    x += w + 5;
  }
  blotches(g, r, 1024, 1024, 30, "60,50,40", 0.1);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(110, 110); return t; };
const planks = (col: string) => { const t = tex(512, 512, (g) => {
  const r = rng(5); g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = `rgba(${r() < 0.5 ? "255,230,190" : "40,20,10"},${0.05 + r() * 0.08})`; g.fillRect(0, y, 512, 64); g.fillStyle = "rgba(25,12,6,0.7)"; g.fillRect(0, y, 512, 3);
    const jx = r() * 512; g.fillRect(jx, y, 3, 64); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** cathedral west front, 30 x 42 m, pink Vosges sandstone: three portals, rose window, vertical tracery, gallery */
const westFront = () => tex(960, 1344, (g) => {
  const r = rng(9), W = 960, H = 1344; g.fillStyle = "#bf7458"; g.fillRect(0, 0, W, H);
  blotches(g, r, W, H, 60, "90,40,30", 0.08); blotches(g, r, W, H, 40, "255,215,190", 0.08);
  g.strokeStyle = "rgba(95,45,38,0.55)"; g.lineWidth = 3;
  for (let x = 10; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - 330); g.stroke(); } // tracery "harp strings"
  for (const y of [H - 330, H - 620, H - 900, 150]) { g.fillStyle = "#b5745f"; g.fillRect(0, y - 14, W, 28); g.fillStyle = "rgba(60,25,20,0.5)"; g.fillRect(0, y + 14, W, 4); }
  for (const bx of [0, 310, 630, 930]) { g.fillStyle = "#bd7d67"; g.fillRect(bx, 0, 30, H); g.fillStyle = "rgba(60,25,20,0.45)"; g.fillRect(bx + 30, 0, 4, H); } // buttresses
  const arch = (cx: number, w: number, h: number, base: number, fill: string) => { g.beginPath(); g.moveTo(cx - w / 2, base); g.lineTo(cx - w / 2, base - h * 0.55);
    g.quadraticCurveTo(cx - w / 2, base - h * 0.9, cx, base - h); g.quadraticCurveTo(cx + w / 2, base - h * 0.9, cx + w / 2, base - h * 0.55); g.lineTo(cx + w / 2, base); g.closePath(); g.fillStyle = fill; g.fill(); };
  for (const [cx, w, h] of [[170, 190, 290], [480, 250, 320], [790, 190, 290]] as const) { // portals with gables
    g.beginPath(); g.moveTo(cx - w * 0.62, H - h * 0.75); g.lineTo(cx, H - h * 1.5); g.lineTo(cx + w * 0.62, H - h * 0.75); g.closePath(); g.fillStyle = "#b9765f"; g.fill(); g.strokeStyle = "rgba(70,30,25,0.7)"; g.lineWidth = 4; g.stroke();
    arch(cx, w, h, H, "#a86a56"); arch(cx, w * 0.78, h * 0.86, H, "#8f5646"); arch(cx, w * 0.5, h * 0.62, H, "#2e1d1c");
  }
  const cx = 480, cy = H - 760, R = 150; // rose window
  g.fillStyle = "#b06c58"; g.beginPath(); g.arc(cx, cy, R + 26, 0, 7); g.fill();
  g.fillStyle = "#3d3a5c"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = "#d39a80"; g.lineWidth = 5; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(cx + 34 * Math.cos(a), cy + 34 * Math.sin(a)); g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); g.stroke(); }
  for (const rr of [34, 95, R]) { g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); }
  for (const [x0, n] of [[70, 2], [690, 2]] as const) for (let i = 0; i < n; i++) arch(x0 + 50 + i * 100, 60, 250, H - 640, "#3d3a5c"); // side lancets
  for (let i = 0; i < 9; i++) arch(75 + i * 101, 50, 170, H - 930, "#4a3550"); // gallery lancets
  for (let i = 0; i < 14; i++) { const x = 50 + i * 66; arch(x, 30, 90, H - 345, "#8f5646"); // statue niches above the portals
    g.fillStyle = "#e0b29c"; g.fillRect(x - 5, H - 400, 10, 44); g.beginPath(); g.arc(x, H - 406, 7, 0, 7); g.fill(); }
  for (let i = 0; i < 12; i++) { const x = 40 + i * 80; g.beginPath(); g.moveTo(x - 22, H - 905); g.lineTo(x, H - 985); g.lineTo(x + 22, H - 905); g.closePath(); g.fillStyle = "#a9634e"; g.fill(); } // gablets
  for (let i = 0; i < 10; i++) arch(70 + i * 91, 46, 130, 140, "#4a3550"); // top storey
  g.strokeStyle = "rgba(70,28,22,0.75)"; g.lineWidth = 5; g.strokeRect(2, 2, W - 4, H - 4);
});
const towerTex = () => tex(320, 768, (g) => { const r = rng(4); g.fillStyle = "#bf7458"; g.fillRect(0, 0, 320, 768); blotches(g, r, 320, 768, 30, "90,40,30", 0.08);
  g.strokeStyle = "rgba(95,45,38,0.55)"; g.lineWidth = 3; for (let x = 10; x < 320; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 768); g.stroke(); }
  for (const cx of [100, 220]) { g.fillStyle = "#3d3a5c"; g.beginPath(); g.moveTo(cx - 32, 700); g.lineTo(cx - 32, 260); g.quadraticCurveTo(cx - 32, 150, cx, 110); g.quadraticCurveTo(cx + 32, 150, cx + 32, 260); g.lineTo(cx + 32, 700); g.closePath(); g.fill(); }
  g.fillStyle = "#b5745f"; g.fillRect(0, 0, 320, 26); g.fillRect(0, 742, 320, 26); });

// ---------------- world ----------------
export type Who = { o: Outfit; x: number; z: number; yaw?: number; side?: boolean; mirror?: boolean; scale?: number; front?: FrontOpts; sd?: SideOpts; roll?: number; hop?: number };
export type Framing = { name: string; pos: V3; look: V3; fov: number; roll?: number; cInf: number; az?: number; el?: number; gaz?: number; focus?: V3; cast: Who[];
  /** Hybrid 4: a living cast and a moving camera, both driven by the acting clock tau (seconds) */
  act?: (tau: number) => Who[]; tau?: number; camAt?: (tau: number) => { pos: V3; look: V3; focus?: V3 }; cart?: (tau: number) => [number, number] };
const TROFFEA: Outfit = { jacket: "#9c3d3a", dress: "#9c3d3a", pants: "#6b3a2a", boots: "#5a3b2a", hat: "bonnet", cap: "#f1ece0", skin: "#ffe2c2" };
const WOMAN2: Outfit = { jacket: "#56703e", dress: "#56703e", pants: "#5a3b2a", boots: "#5a3b2a", hat: "bonnet", cap: "#e9e2d2", skin: "#f5c9a0" };
const PEASANT: Outfit = { jacket: "#6e5a44", pants: "#8a4a36", boots: "#5a3b2a", hat: "cap", cap: "#6b5138", skin: "#ecd0b6", belt: "#3d2a1e" };
const PEASANT2: Outfit = { jacket: "#7d7f86", pants: "#5b4a3a", boots: "#4a3426", hat: "hair", hair: "#3a2a20", skin: "#c99067", belt: "#3d2a1e" };
const COUNCIL: Outfit = { jacket: "#4a4458", dress: "#4a4458", pants: "#2a2630", boots: "#1f1a1a", hat: "beret", cap: "#1f1c24", skin: "#f5c9a0", moustache: "#6a5a4a", build: "stout" };
const stand = (ex: Expr, look = 0): FrontOpts => ({ mode: "stand", expr: ex, look });
const frenzy = (ph: number, ex: Expr = "pained"): FrontOpts => ({ mode: "march", phase: ph, expr: ex, pose: "frenzy", tilt: -11 + 5 * Math.sin(ph * 6.283), headTilt: 21 - 6 * Math.sin(ph * 6.283), lift: 1 });
const MERCHANT: Outfit = { jacket: "#3f5a6e", pants: "#4a3a2e", boots: "#3a2a20", hat: "beret", cap: "#7a2f2a", skin: "#ecd0b6", belt: "#3d2a1e", build: "stout" };
const WOMAN3: Outfit = { jacket: "#c9a55a", dress: "#8a6a3a", pants: "#5a3b2a", boots: "#5a3b2a", hat: "bonnet", cap: "#efe7d6", skin: "#ffe2c2" };
const WOMAN4: Outfit = { jacket: "#5e6f8c", dress: "#5e6f8c", pants: "#5a3b2a", boots: "#4a3426", hat: "bonnet", cap: "#e4dccb", skin: "#c99067" };
const BOY: Outfit = { jacket: "#8c7a4e", pants: "#5b4a3a", boots: "#4a3426", hat: "hair", hair: "#6a4a2a", skin: "#f5c9a0", build: "kid" };
const MONK: Outfit = { jacket: "#5a4636", dress: "#5a4636", pants: "#3a2a20", boots: "#3a2a20", hat: "hair", hair: "#4a3a30", skin: "#ecd0b6", build: "stout" };
/** townspeople further down the street: the place is lived in, and they have noticed her */
const BG: Who[] = [{ o: MERCHANT, x: 3.6, z: -11.5, front: stand("stern", -1) }, { o: WOMAN3, x: 2.7, z: -12.4, front: stand("nervous", -1) }, { o: BOY, x: -3.3, z: -9.2, front: stand("shock", 1) },
  { o: WOMAN4, x: -2.4, z: -17.5, front: stand("nervous", 1) }, { o: MONK, x: 1.0, z: -22, front: stand("stern", 0) }, { o: PEASANT, x: -1.6, z: -30, front: stand("neutral", 1) }, { o: WOMAN3, x: 2.2, z: -36, front: stand("neutral", -1) }];
const dance = (ph: number, ex: Expr = "dazed"): FrontOpts => ({ mode: "march", phase: ph, expr: ex, wave: 1, tilt: 0.2 * Math.sin(ph * 6.283), headTilt: -0.22 * Math.sin(ph * 6.283), lift: 1 });
const OUTFITS: Record<string, Outfit> = { TROFFEA, WOMAN2, WOMAN3, WOMAN4, PEASANT, PEASANT2, COUNCIL, MERCHANT, BOY, MONK };
/** the street staging: Troffea at (-0.9, 1.2) and the townspeople reacting, shifted by (dx, dz) and filtered */
const street = (tau: number, dx = 0, dz = 0, keep?: string[]): Who[] => [
  { o: TROFFEA, x: -0.9 + dx, z: 1.2 + dz, front: troffeaAt(tau) },
  ...crowdAt(tau).filter((c) => !keep || keep.includes(c.name)).map((c) => ({ o: OUTFITS[c.outfit], x: c.x + dx, z: c.z + dz, yaw: c.yaw, mirror: c.mirror, front: c.front })),
  ...BG.slice(3).map((w) => ({ ...w, x: w.x + dx, z: w.z + dz - 4 })) ];
// crowd of dancers: many outfit variations from the base cast, placed with a fixed jitter
const CROWD_O: Outfit[] = [WOMAN2, WOMAN3, WOMAN4, PEASANT, PEASANT2, MERCHANT, MONK,
  { ...WOMAN3, dress: "#6e4a7a", jacket: "#6e4a7a" }, { ...WOMAN4, dress: "#8a3a3a", jacket: "#8a3a3a", skin: "#ecd0b6" }, { ...PEASANT, jacket: "#4f6a4a", pants: "#6b5138" },
  { ...WOMAN2, dress: "#a07a3a", jacket: "#a07a3a", skin: "#c99067" }, { ...PEASANT2, jacket: "#7a4a3a", skin: "#f5c9a0" }, { ...WOMAN3, dress: "#3f5a6e", jacket: "#3f5a6e", cap: "#e9e2d2" }];
const rnd = (k: number) => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mass = (t: number, n: number, x0: number, x1: number, z0: number, z1: number, tired = 0, seed = 0): Who[] => Array.from({ length: n }, (_, k) => {
  const c = Math.ceil(Math.sqrt(n * (x1 - x0) / (z1 - z0))), r = Math.ceil(n / c), i = k % c, j = Math.floor(k / c);
  return { o: CROWD_O[(k + seed) % CROWD_O.length], x: x0 + (i + 0.2 + 0.6 * rnd(k + seed)) * (x1 - x0) / c, z: z0 + (j + 0.2 + 0.6 * rnd(k * 3 + seed)) * (z1 - z0) / r,
    mirror: rnd(k * 7 + seed) > 0.5, front: dancerAt(t, k + seed, tired) }; });
/** the wagon: where it is at tau t in the leaving shot (metres from its parking place, along its shafts) */
export const cartOffset = (t: number) => { const d = Math.max(0, t) * 1.1; return [Math.sin(0.5) * d, Math.cos(0.5) * d] as [number, number]; };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const easeIO = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const FRAMINGS: Framing[] = [
  { name: "street wide", pos: [0.8, 1.5, 15], look: [0, 10, -30], fov: 52, cInf: 0, az: 155, el: 58,
    cast: [{ o: TROFFEA, x: -0.3, z: 6.5, front: troffeaAt(4.2 + 0.1) }, { o: PEASANT, x: 2.5, z: 9.6, front: stand("shock", -1) }, { o: WOMAN2, x: -2.9, z: 3.5, front: stand("nervous", 1) }, { o: PEASANT2, x: 1.8, z: -4, front: stand("nervous", -1) }, ...BG] },
  { name: "Troffea MS", pos: [1.1, 1.3, 4.6], look: [-0.3, 1.3, -1], fov: 38, cInf: 13, az: 150, el: 56, focus: [-0.4, 1.5, -1],
    cast: [{ o: TROFFEA, x: -0.4, z: -1, front: troffeaAt(4.2 + 0.35) }, { o: PEASANT2, x: 3.0, z: -8, front: stand("nervous", -1) }, ...BG.slice(3)] },
  { name: "onlookers", pos: [-2.4, 1.2, 1.4], look: [1.5, 1.5, -4.2], fov: 38, cInf: 10, az: 150, el: 56, focus: [1.2, 1.5, -2.6],
    cast: [{ o: PEASANT, x: 1.2, z: -2.6, front: stand("shock", -1), roll: -0.07 }, { o: WOMAN2, x: 2.5, z: -4.6, front: stand("nervous", -1), roll: 0.04 }, { o: PEASANT2, x: 0.3, z: -7.0, front: stand("stern", 1), scale: 1.04 }] },
  { name: "stage square", pos: [-1.5, 2.2, -14], look: [-11, 1.9, -27], fov: 46, cInf: 0, az: 110, el: 52, gaz: 60,
    cast: [{ o: TROFFEA, x: -11.5, z: -27, front: troffeaAt(4.2 + 0.6) }, { o: WOMAN2, x: -9.6, z: -27.6, front: dance(0.2, "pained"), roll: -0.2 }, { o: PEASANT2, x: -13.2, z: -27.4, front: dance(0.85), roll: 0.12 },
      { o: COUNCIL, x: -5.2, z: -21.5, front: stand("stern", -1) }, { o: PEASANT, x: -7.6, z: -20.6, front: stand("shock", -1) }] },
  { name: "low angle cathedral", pos: [1.4, 0.4, -29], look: [0, 9.5, -60], fov: 46, roll: 0.07, cInf: 7, az: 160, el: 58, focus: [1.75, 1.4, -35.5],
    cast: [{ o: TROFFEA, x: 1.75, z: -35.5, front: troffeaAt(4.2 + 0.8) }, { o: COUNCIL, x: -1.9, z: -39, front: stand("stern", 1) }] },
  { name: "councillor CU", pos: [-3.1, 1.62, -19.4], look: [-5.2, 1.62, -21.5], fov: 30, cInf: 15, az: 80, el: 45, gaz: 70,
    cast: [{ o: COUNCIL, x: -5.2, z: -21.5, front: stand("stern", 0) }] },
  { name: "market corner", pos: [-6.6, 1.55, -23.6], look: [-16.4, 2.0, -19.4], fov: 46, cInf: 0, az: 120, el: 52, gaz: 50,
    cast: [{ o: WOMAN2, x: -12.96, z: -20.22, front: stand("smile", 1) }, { o: PEASANT, x: -11.16, z: -20.52, front: stand("shock", 1) }, { o: PEASANT2, x: -13.99, z: -20.54, front: stand("nervous", -1) }] },
  { name: "cathedral validation", pos: [0, 16, -40], look: [-1.5, 27, -104], fov: 50, cInf: 0, az: 150, el: 50, cast: [] },
  { name: "cathedral detail", pos: [3.5, 3, -84], look: [-2, 12, -104], fov: 50, cInf: 0, az: 150, el: 50, cast: [] },
  { name: "HERO A intimate", pos: [1.2, 1.42, 3.3], look: [-0.45, 1.3, -1], fov: 31, cInf: 6, az: 150, el: 56, focus: [-0.4, 1.5, -1],
    cast: [{ o: TROFFEA, x: -0.4, z: -1, front: troffeaAt(4.2 + 0.35) }, { o: WOMAN2, x: 1.5, z: -4.6, front: stand("shock", -1) }, { o: BOY, x: -3.5, z: -4.0, front: stand("shock", 1) }, { o: PEASANT2, x: 2.9, z: -8, front: stand("nervous", -1) }, ...BG.slice(3)] },
  { name: "HERO B street", pos: [1.0, 1.25, 8.6], look: [-1.7, 3.3, -13.2], fov: 44, cInf: 2.5, az: 150, el: 56, focus: [-0.9, 1.4, 1.2],
    cast: [{ o: TROFFEA, x: -0.9, z: 1.2, front: troffeaAt(4.2 + 0.6) }, { o: PEASANT, x: 1.4, z: -2.2, front: stand("shock", -1) }, { o: WOMAN2, x: 2.1, z: -3.6, front: stand("nervous", -1) }, { o: BOY, x: 0.35, z: -5.6, front: stand("shock", 1) },
      { o: COUNCIL, x: 1.0, z: -6.5, front: stand("stern", -1) }, ...BG.slice(0, 5)] },
  { name: "HERO C cathedral", pos: [2.7, 0.42, -31], look: [-3.4, 14.5, -78], fov: 43, roll: 0.05, cInf: 3, az: 160, el: 58, focus: [2.3, 1.4, -36.5],
    cast: [{ o: TROFFEA, x: 2.3, z: -36.5, front: troffeaAt(4.2 + 0.8) }, { o: COUNCIL, x: -2.4, z: -41, front: stand("stern", 1) }, { o: WOMAN4, x: -4.4, z: -47, front: stand("nervous", 1) }, { o: MONK, x: -1.2, z: -52, front: stand("stern", 1) }, { o: PEASANT2, x: 3.4, z: -55, front: stand("nervous", -1) }] },
  { name: "character validation", pos: [0, 1.25, -44.5], look: [0, 1.1, -60], fov: 30, cInf: 9, az: 150, el: 50, focus: [0, 1.3, -60],
    cast: [{ o: TROFFEA, x: -1.75, z: -60, front: troffeaAt(4.2 + 0.35) }, { o: TROFFEA, x: -0.6, z: -60, front: stand("nervous", 0) }, { o: PEASANT, x: 0.55, z: -60, front: stand("shock", 0) }, { o: COUNCIL, x: 1.7, z: -60, front: stand("stern", 0) }] },
  { name: "character close-up", pos: [0.6, 1.48, 1.5], look: [-0.42, 1.42, -1], fov: 30, cInf: 8, az: 150, el: 56, focus: [-0.4, 1.5, -1],
    cast: [{ o: TROFFEA, x: -0.4, z: -1, front: troffeaAt(4.2 + 0.35) }, { o: PEASANT2, x: 2.9, z: -8, front: stand("nervous", -1) }] },
  { name: "material close-up", pos: [-1.9, 1.05, -0.2], look: [-4.7, 1.0, -2.6], fov: 42, cInf: 0, az: 150, el: 56, cast: [] },
  // ---- Hybrid 4 ----
  { name: "C1 cathedral establishing", pos: [3.6, 0.5, -29.2], look: [-2.6, 16.5, -80], fov: 46, roll: 0.03, cInf: 3, az: 160, el: 58, focus: [2.1, 1.3, -36.2], cast: [], tau: 4.8,
    act: (t) => street(t, 3.0, -37.4, ["pointer", "stepback", "whisper_a", "whisper_b", "concerned"]) },
  { name: "B1 street storytelling", pos: [1.0, 1.25, 8.6], look: [-1.7, 3.3, -13.2], fov: 44, cInf: 2.5, az: 150, el: 56, focus: [-0.9, 1.4, 1.2], cast: [], tau: 5.25, act: (t) => street(t) },
  { name: "A1 emotional close-up", pos: [-1.6, 1.3, 4.9], look: [-0.7, 1.5, 1.2], fov: 30, cInf: 8, az: 150, el: 56, focus: [-0.9, 1.45, 1.2], cast: [], tau: 8.05, act: (t) => street(t) },
  { name: "D1 crowd reaction", pos: [-2.1, 1.42, 1.7], look: [1.9, 1.3, -4.9], fov: 44, cInf: 7, az: 150, el: 56, focus: [1.5, 1.4, -3.9], cast: [], tau: 5.3, act: (t) => street(t) },
  { name: "E1 feet low angle", pos: [-0.25, 0.16, 4.3], look: [-0.9, 0.38, 1.2], fov: 40, cInf: 9, az: 150, el: 56, focus: [-0.9, 0.2, 1.2], cast: [], tau: 4.95, act: (t) => street(t) },
  { name: "F1 over the shoulder", pos: [1.75, 1.6, 6.6], look: [-0.9, 1.35, 1.2], fov: 34, cInf: 7, az: 150, el: 56, focus: [-0.9, 1.4, 1.2], cast: [], tau: 4.7,
    act: (t) => [{ o: WOMAN4, x: 1.42, z: 5.0, yaw: 8, front: { mode: "stand", expr: "neutral", back: true, tilt: -2, act: { head: -6, armL: [10, 0.48, 12, 0.93, 0], armR: [16, 0.4, 4, 0.62, 0] } } }, ...street(t)] },
  ...POSE_ORDER.map((n, k): Framing => ({ name: `pose ${k + 1} ${n}`, pos: [0, 1.0, -55.4], look: [0, 0.9, -60], fov: 30, cInf: 9, az: 150, el: 50, focus: [0, 1.0, -60],
    cast: [{ o: TROFFEA, x: 0, z: -60, front: poseOpts(n) }] })),
  { name: "ACT acting test", pos: [-0.3, 1.3, 6.4], look: [-0.6, 1.1, -4], fov: 40, cInf: 4, az: 150, el: 56, focus: [-0.9, 1.35, 1.2], cast: [], tau: 5.0, act: (t) => street(t),
    camAt: (t) => { const k = easeIO(t / 10); return { pos: lerp3([-0.3, 1.3, 6.4], [-0.45, 1.27, 5.3], k), look: lerp3([-0.6, 1.1, -4], [-0.7, 1.05, -3.6], k) }; } },
  { name: "cathedral spire close-up", pos: [-2.5, 38, -66], look: [-7.6, 56, -108], fov: 38, cInf: 0, az: 150, el: 50, cast: [] },
  { name: "cathedral portal close-up", pos: [1.5, 2.4, -92], look: [0, 6.5, -104], fov: 44, cInf: 0, az: 150, el: 50, cast: [] },
  // ---- episode shots (Dancing Plague, VO approved 7 Dec 2026) ----
  { name: "W whisper CU", pos: [-1.0, 1.5, -3.0], look: [-2.45, 1.45, -6.7], fov: 30, cInf: 8, az: 150, el: 56, focus: [-2.45, 1.45, -6.7], cast: [], tau: 4.6, act: (t) => street(t) },
  { name: "P pointer CU", pos: [-0.2, 1.55, -3.0], look: [0.85, 1.45, -6.4], fov: 30, cInf: 8, az: 150, el: 56, focus: [0.85, 1.4, -6.4], cast: [], tau: 4.8, act: (t) => street(t) },
  { name: "J joins her", pos: [0.7, 1.35, 6.2], look: [-0.25, 1.15, 0.2], fov: 36, cInf: 4, az: 150, el: 56, focus: [-0.3, 1.3, 0.8], cast: [], tau: 1.2,
    act: (t) => [{ o: TROFFEA, x: -0.9, z: 1.2, front: troffeaAt(4.3 + t) }, { o: WOMAN2, x: 0.45, z: 0.4, yaw: -10, front: joinerAt(t) }, ...crowdAt(5).filter((c) => ["curious", "stepback", "pointer", "whisper_a", "whisper_b"].includes(c.name)).map((c) => ({ o: OUTFITS[c.outfit], x: c.x, z: c.z, yaw: c.yaw, front: c.front }))] },
  { name: "MASS square high", pos: [3.2, 7.2, -15.5], look: [-2.5, 0.6, -33], fov: 50, cInf: 0, az: 150, el: 56, cast: [], tau: 1, act: (t) => [{ o: TROFFEA, x: -1.5, z: -31, front: troffeaAt(4.4 + t) }, ...mass(t, 40, -10, 5, -40, -25)] },
  { name: "MASS street", pos: [0.6, 1.45, 9.5], look: [-0.4, 1.7, -14], fov: 46, cInf: 2, az: 150, el: 56, focus: [0, 1.3, 2], cast: [], tau: 1, act: (t) => [{ o: TROFFEA, x: -0.9, z: 1.2, front: troffeaAt(4.4 + t) }, ...mass(t, 24, -4, 4, -18, 4.5, 0, 5)] },
  { name: "MASS low cathedral", pos: [2.2, 0.35, -23.5], look: [-1.5, 10, -70], fov: 50, cInf: 3, az: 160, el: 58, focus: [1, 1.2, -29], cast: [], tau: 1, act: (t) => mass(t, 28, -6, 6, -42, -27, 0, 11) },
  { name: "COUNCIL group", pos: [-2.9, 1.6, -17.6], look: [-5.3, 1.45, -22.1], fov: 40, cInf: 9, az: 80, el: 45, focus: [-5.2, 1.5, -21.6], cast: [], tau: 0,
    act: (t) => [{ o: COUNCIL, x: -5.2, z: -21.6, front: councilAt(t, 0) }, { o: { ...COUNCIL, jacket: "#3a3a4a", dress: "#3a3a4a", moustache: undefined, cap: "#7a2f2a" }, x: -6.35, z: -22.3, yaw: 14, front: councilAt(t, 1) }, { o: { ...MERCHANT, jacket: "#2e3e4e" }, x: -4.15, z: -22.5, yaw: -14, front: councilAt(t, 2) }] },
  { name: "STAGE build", pos: [-6.2, 1.7, -19.6], look: [-11.5, 1.35, -27], fov: 42, cInf: 3, az: 110, el: 52, focus: [-11, 1.3, -26], cast: [], tau: 0,
    act: (t) => [{ o: PEASANT, x: -9.0, z: -25.2, front: workerAt(t, 0) }, { o: PEASANT2, x: -12.4, z: -27.4, front: workerAt(t, 1) }, { o: MERCHANT, x: -7.8, z: -23.6, front: workerAt(t, 2) }, { o: BOY, x: -10.2, z: -24.3, front: workerAt(t + 0.4, 0) }] },
  { name: "STAGE musicians", pos: [-7.4, 3.3, -20.8], look: [-11.5, 1.7, -27.4], fov: 40, cInf: 3, az: 110, el: 52, focus: [-11.5, 1.8, -27.5], cast: [], tau: 0,
    act: (t) => [{ o: { ...PEASANT, jacket: "#7a2f2a", cap: "#c9a55a" }, x: -12.6, z: -28.0, front: musicianAt(t, 0) }, { o: { ...PEASANT2, jacket: "#2f5f6a" }, x: -10.6, z: -28.1, front: musicianAt(t, 1) },
      { o: WOMAN4, x: -13.4, z: -26.6, front: dancerAt(t, 4) }, { o: WOMAN3, x: -9.6, z: -26.5, front: dancerAt(t, 6) }, ...mass(t, 8, -15, -8.5, -25.0, -23.2, 0, 20)] },
  { name: "EXHAUSTED dancers", pos: [1.2, 1.3, -27.2], look: [-1.4, 1.1, -34.5], fov: 36, cInf: 4, az: 150, el: 56, focus: [-1, 1.2, -32], cast: [], tau: 0,
    act: (t) => [...mass(t, 6, -3, 1.5, -33.5, -30.5, 0.85, 30), ...mass(t, 14, -6, 4, -42, -35, 0.3, 40)] },
  { name: "COLLAPSE dancer", pos: [0.9, 0.95, -29.2], look: [-0.6, 0.85, -33.4], fov: 34, cInf: 6, az: 150, el: 56, focus: [-0.6, 0.9, -33.2], cast: [], tau: 8.3,
    act: (t) => [{ o: WOMAN3, x: -0.6, z: -33.2, front: troffeaAt(t) }, ...mass(t, 8, -4, 3, -41, -36, 0.5, 50)] },
  { name: "STAGE empty dusk", pos: [-6.0, 1.6, -19.0], look: [-11.5, 1.3, -27], fov: 40, cInf: 3, az: 110, el: 52, cast: [], tau: 0,
    act: (t) => [{ o: WOMAN4, x: -10.2, z: -25.4, front: seatedAt(t, 1) }] },
  { name: "CART loading", pos: [4.3, 1.7, -2.6], look: [2.8, 1.15, -9.4], fov: 40, cInf: 4, az: 150, el: 56, focus: [2.6, 1.3, -9.5], cast: [], tau: 0,
    act: (t) => [{ o: WOMAN3, x: 2.3, z: -9.8, hop: 0.75, scale: 0.92, front: seatedAt(t, 0) }, { o: PEASANT2, x: 2.95, z: -9.3, hop: 0.75, scale: 0.92, front: seatedAt(t, 1) },
      { o: TROFFEA, x: 3.85, z: -8.4, front: troffeaAt(7.9 + 0 * t) }, { o: PEASANT, x: 3.3, z: -8.55, front: helperAt(t, -1) }, { o: MONK, x: 4.4, z: -8.25, front: helperAt(t, 1) }] },
  { name: "WAGON leaves", pos: [0.4, 1.25, -17.5], look: [3.4, 1.1, -6.5], fov: 40, cInf: 3, az: 150, el: 56, focus: [3.2, 1.2, -7.5], cast: [], tau: 0, cart: (t) => cartOffset(t),
    act: (t) => { const [dx, dz] = cartOffset(t), ph = (t * 1.4) % 1; return [{ o: WOMAN3, x: 2.3 + dx, z: -9.8 + dz, hop: 0.75, scale: 0.92, front: seatedAt(t, 0) }, { o: TROFFEA, x: 2.9 + dx, z: -9.3 + dz, hop: 0.75, scale: 0.92, front: seatedAt(t, 1) },
      { o: PEASANT, x: 2.6 + 0.48 * 2.9 - 0.4 + dx, z: -9.5 + 0.88 * 2.9 + dz, front: { mode: "march", phase: ph, expr: "strain" } }, { o: PEASANT2, x: 2.6 + 0.48 * 2.9 + 0.45 + dx, z: -9.5 + 0.88 * 2.9 - 0.2 + dz, front: { mode: "march", phase: ph + 0.5, expr: "strain" } }]; } },
  { name: "FAMINE empty stall", pos: [-12.6, 1.35, -29.2], look: [-17.2, 0.95, -29.5], fov: 40, cInf: 4, az: 120, el: 52, cast: [], tau: 0, act: () => [{ o: { ...PEASANT, jacket: "#5a4f44" }, x: -15.95, z: -29.1, front: seatedAt(0, 1) }] },
  { name: "NIGHT empty street", pos: [0.6, 1.5, 12], look: [0, 4, -30], fov: 46, cInf: 0, az: 155, el: 58, cast: [], tau: 0, act: () => [{ o: WOMAN4, x: -3.9, z: -2.0, front: seatedAt(0, 0) }] },
  { name: "EST street calm", pos: [0.8, 1.5, 15], look: [0, 10, -30], fov: 52, cInf: 0, az: 155, el: 58, cast: [], tau: 0.3, act: (t) => street(t) },
];

export class Stras {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1); private sun = new THREE.DirectionalLight("#fff0d6", 2.6);
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 300);
  private glowMats: THREE.MeshLambertMaterial[] = []; private lanterns = new THREE.Group(); private lanternLights: THREE.PointLight[] = [];
  private clouds: THREE.Mesh[] = [];
  /** Blender export: the cards in the last posed frame and that frame's sun direction */
  lanternPos: [number, number, number][] = [];
  /** Blender export: glow materials get a small emissive so the exporter keeps their emissive texture */
  glowForExport(on: boolean) { for (const m of this.glowMats) m.emissive.setRGB(on ? 0.02 : 0, on ? 0.02 : 0, on ? 0.02 : 0); }
  lastCards: { id: string; mesh: THREE.Mesh; canvas: HTMLCanvasElement }[] = []; lastSun = new THREE.Vector3(0.4, 0.8, 0.3);
  // Hybrid 4: market awnings sway a little (secondary motion); exported to Blender as "movers"
  awnings: { pv: THREE.Group; q0: THREE.Quaternion; k: number }[] = []; tau = 0; cart: THREE.Group | null = null;
  swayAwnings(t: number) { const ax = new THREE.Vector3(1, 0, 0);
    for (const a of this.awnings) { const g = 0.035 * Math.sin(2 * Math.PI * (0.55 + 0.11 * a.k) * t + a.k * 1.7) + 0.015 * Math.sin(2 * Math.PI * 1.7 * t + a.k);
      a.pv.quaternion.copy(a.q0).multiply(new THREE.Quaternion().setFromAxisAngle(ax, g)); a.pv.updateMatrixWorld(true); } }
  movers() { const out: Record<string, { pos: number[]; quat: number[] }> = {}, p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    for (const a of this.awnings) { a.pv.matrixWorld.decompose(p, q, sc); out[a.pv.name] = { pos: p.toArray(), quat: q.toArray() }; }
    if (this.cart) { this.cart.matrixWorld.decompose(p, q, sc); out[this.cart.name] = { pos: p.toArray(), quat: q.toArray() }; } return out; }
  /** objects that must not go into the exported world (cards, blobs) */
  cardMeshes() { return [...this.actors.map((a) => a.mesh), ...this.fxs.map((f) => f.mesh)]; } private cloudMaps: Record<LightName, THREE.Texture[]>;
  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0)); vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.5, d = 600 + (i % 3) * 60, w = 140 + (i % 4) * 30;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 150 + (i % 3) * 45, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.renderOrder = -0.8; this.clouds.push(m); R.add(m); }
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target, this.lanterns);
    // ---- ground ----
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), lam({ map: cobbles() }, "R_ground")); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; R.add(ground);
    // ---- houses ----
    const PLASTER = ["#efe6d2", "#e3c57e", "#f3ecdd", "#dcb98a", "#e9dcc0", "#d9a76c", "#ece2cc"];
    const roofM = [lam({ map: roofHD("#a4553a") }, "R_roof"), lam({ map: roofHD("#8f4a36") }, "R_roof"), lam({ map: roofHD("#b0623f") }, "R_roof")];
    const woodM = lam({ color: TIMBER }, "R_timber");
    const timberM = lam({ map: planks("#553a28") }, "R_timber"), plinthM = lam({ color: "#a98474" }, "R_plinth");
    const shutterM = [lam({ color: "#7a3b2c" }, "R_shutter"), lam({ color: "#5d6b4a" }, "R_shutter"), lam({ color: "#6b4a36" }, "R_shutter"), lam({ color: "#3f5a6b" }, "R_shutter")];
    let hs = 1;
    /** a house whose street front faces +x (left row) or -x (right row); (x, z) = centre of the front at ground level */
    const house = (x: number, z: number, w: number, floors: number, face: 1 | -1, gableFront: boolean) => {
      const r = rng(hs * 97 + 5), d = 9, col = PLASTER[hs % PLASTER.length], gable = gableFront ? w * 0.62 : 0, upH = floors * 2.7, jet = 0.35; hs++;
      const g = new THREE.Group(); g.name = `house_${hs}`; g.position.set(x, 0, z); g.rotation.y = face === 1 ? Math.PI / 2 : -Math.PI / 2; g.rotation.y += (r() - 0.5) * 0.05; // local +z = toward the street
      const sideM = lam({ map: sideWall(col) }, "R_facade"), gfM = lam({ color: col }, "R_plaster");
      const gf = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), [gfM, gfM, gfM, gfM, lam({ map: groundFloor(hs * 13, w, col) }, "R_facade"), gfM]); gf.position.set(0, 1.5, -d / 2); g.add(gf);
      const F = facade(hs * 31, w, floors, gable, col);
      const fm = lam({ map: F.map, emissiveMap: F.glow, emissive: 0x000000 }, "R_facade"); this.glowMats.push(fm);
      F.map.repeat.set(1 / w, 1 / (upH + gable)); F.glow.repeat.copy(F.map.repeat);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w, upH); if (gableFront) sh.lineTo(w / 2, upH + gable); sh.lineTo(0, upH); sh.closePath();
      const up = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + jet, bevelEnabled: false }), [fm, sideM]); up.position.set(-w / 2, 3, -d); g.add(up);
      { // PASS 1: the timber frame, window frames and shutters are real geometry standing proud of the plaster
        const jr = rng(hs * 211 + 3), tg: THREE.BufferGeometry[] = [], sg: THREE.BufferGeometry[] = [];
        const box = (list: THREE.BufferGeometry[], cx: number, cy: number, bw: number, bh: number, dep: number, rot = 0) => { const q = new THREE.BoxGeometry(bw, bh, dep); q.rotateZ(rot); q.translate(-w / 2 + cx, 3 + cy, jet + dep / 2 - 0.01); list.push(q); };
        for (const [x, y, bw, bh] of F.P.beams) box(tg, x + bw / 2, y + bh / 2, bw * (0.92 + jr() * 0.2), bh * (0.92 + jr() * 0.2), 0.07 + jr() * 0.03, (jr() - 0.5) * 0.012);
        for (const [x0, y0, x1, y1, t] of F.P.braces) box(tg, (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0), t * (0.9 + jr() * 0.2), 0.06, Math.atan2(y1 - y0, x1 - x0));
        for (const [x, y, ww, wh] of F.P.wins) { const f = 0.085;
          box(tg, x + ww / 2, y + wh + f / 2, ww + 2 * f, f, 0.13); box(tg, x + ww / 2, y - f * 0.7, ww + 2.6 * f, f * 1.4, 0.2);   // head, sill
          box(tg, x - f / 2, y + wh / 2, f, wh, 0.13); box(tg, x + ww + f / 2, y + wh / 2, f, wh, 0.13);                           // jambs
          if (ww > 0.7) box(tg, x + ww / 2, y + wh / 2, f * 0.7, wh, 0.1); box(tg, x + ww / 2, y + wh * 0.56, ww, f * 0.6, 0.1); }      // mullion, transom
        for (const [x, y, sw, shh] of F.P.shut) { box(sg, x + sw / 2, y + shh / 2, sw * 0.96, shh, 0.05, (jr() - 0.5) * 0.03);
          for (const k of [0.2, 0.8]) box(sg, x + sw / 2, y + shh * k, sw * 0.96, 0.07, 0.075); }
        if (tg.length) g.add(new THREE.Mesh(mergeGeometries(tg)!, timberM));
        if (sg.length) g.add(new THREE.Mesh(mergeGeometries(sg)!, shutterM[hs % shutterM.length]));
        const pl = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.78, 0.14), plinthM); pl.position.set(0, 0.39, 0.05); g.add(pl);
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.5), plinthM); st.position.set((rng(hs * 13)() < 0 ? 0 : 0), 0.08, 0.3); st.visible = false; g.add(st);
      }
      for (let i = 0; i < Math.round(w / 0.7); i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, jet + 0.25), woodM); b.position.set(-w / 2 + 0.3 + i * ((w - 0.6) / Math.max(1, Math.round(w / 0.7) - 1)), 2.88, jet / 2 - 0.05); g.add(b); } // joist ends under the jetty
      const rm = roofM[hs % 3];
      if (gableFront) { const sl = Math.hypot(w / 2, gable) + 0.5, a = Math.atan2(gable, w / 2);
        for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.22, d + jet + 0.9), rm); p.position.set(s * (w / 4 + 0.12), 3 + upH + gable / 2 + 0.1, -d / 2 + jet / 2); p.rotation.z = -s * a; g.add(p); } }
      else { const rh = 4.2, dd = d + jet, sl = Math.hypot(dd / 2, rh) + 0.5, a = Math.atan2(rh, dd / 2);
        for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.22, sl), rm); p.position.set(0, 3 + upH + rh / 2 + 0.05, -d / 2 + jet / 2 + s * (dd / 4 + 0.1)); p.rotation.x = s * a; g.add(p); }
        const gs = new THREE.Shape(); gs.moveTo(0, 0); gs.lineTo(dd, 0); gs.lineTo(dd / 2, rh); gs.closePath();
        for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.1, bevelEnabled: false }), gfM); e.rotation.y = -Math.PI / 2; e.position.set(s * (w / 2 - 0.02) + 0.05, 3 + upH, -d); g.add(e); } }
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 0.7), lam({ color: "#a98a78" })); ch.position.set(w * 0.28, 3 + upH + Math.max(gable, 4.2) * 0.75, -d * 0.6); g.add(ch);
      g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
      R.add(g);
      return g;
    };
    const HALF = 5.2;
    const row = (face: 1 | -1, z0: number, z1: number, x: number, seed: number) => { const r = rng(seed); let z = z0;
      while (z > z1) { const w = 5 + Math.floor(r() * 3) * 0.8; house(x + (r() - 0.5) * 0.5, z - w / 2, w, 2 + (r() < 0.45 ? 1 : 0), face, r() < 0.6); z -= w + 0.05; } };
    row(-1, 24, -46, HALF, 11);           // right row (fronts face -x)
    row(1, 24, -12, -HALF, 23);           // left row up to the square
    row(1, -36, -46, -HALF, 37);          // left row after the square
    // the square (left side, x -5..-19, z -13..-35): houses on its far sides
    { let x = -5.5; const r = rng(51); while (x > -22) { const w = 5.6 + Math.floor(r() * 2) * 0.9; const g = house(x - w / 2, -36.5, w, 2 + (r() < 0.5 ? 1 : 0), 1, true); g.rotation.y = 0; x -= w + 0.05; } }
    { let z = -12; const r = rng(63); while (z > -37) { const w = 5.6 + Math.floor(r() * 2) * 0.9; house(-21, z - w / 2, w, 2, 1, r() < 0.5); z -= w + 0.05; } }
    { const g = house(-17.7, -12.4, 6.6, 3, 1, true); g.rotation.y = Math.PI; } // closes the north side of the square
    // cathedral close: houses left and right of the west front
    row(1, -46, -90, -15, 71); row(-1, -46, -90, 15, 83);
    // ---- wooden stage on the square, cart, barrels ----
    const plankM = lam({ map: planks("#a87a4c") }, "R_plank"), darkWood = lam({ color: "#6b4a30" }, "R_timber");
    const stage = new THREE.Group(); stage.position.set(-11.5, 0, -27);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7, 0.18, 4), plankM); deck.position.y = 0.95; stage.add(deck);
    for (const [px, pz] of [[-3.3, -1.8], [3.3, -1.8], [-3.3, 1.8], [3.3, 1.8], [0, -1.8], [0, 1.8]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), darkWood); p.position.set(px, 0.45, pz); stage.add(p); }
    for (const pz of [-1.8, 1.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(7, 0.16, 0.16), darkWood); b.position.set(0, 0.55, pz); stage.add(b); }
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3 * (i + 1), 0.4), plankM); st.position.set(2, 0.15 * (i + 1), 2.2 + (2 - i) * 0.4); stage.add(st); }
    R.add(stage);
    const cart = new THREE.Group(); cart.name = "cart_main"; cart.position.set(2.6, 0, -9.5); cart.rotation.y = 0.5; this.cart = cart;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 2.2), plankM); bed.position.y = 0.95; cart.add(bed);
    for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 20), darkWood); wh.rotation.z = Math.PI / 2; wh.position.set(s * 0.75, 0.62, 0); cart.add(wh);
      const sf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), darkWood); sf.position.set(s * 0.5, 0.75, 1.9); sf.rotation.x = 0.12; cart.add(sf); }
    R.add(cart);
    for (const [bx, bz, bs] of [[-3.4, 3.2, 1], [-3.0, 2.4, 0.85], [3.5, -15, 1], [-6.2, -15.5, 0.9], [-17.5, -20, 1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * bs, 0.3 * bs, 0.9 * bs, 14), plankM); b.name = "prop_barrel"; b.position.set(bx, 0.45 * bs, bz); R.add(b); }
    // ---- R11 set dressing: shop signs, market stalls, a well, crates and sacks, a washing line ----
    const PR = new THREE.Group(); R.add(PR);
    const ironM = lam({ color: "#2b2a30" });
    const signTex = (kind: number) => tex(256, 256, (g) => { g.fillStyle = ["#e9d9b0", "#d9c08a", "#efe2c4"][kind % 3]; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "#4f3626"; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240); g.lineWidth = 18; g.lineCap = "round";
      if (kind === 0) { g.strokeStyle = "#8a4a22"; g.beginPath(); g.arc(98, 140, 42, 0.4, 5.6); g.stroke(); g.beginPath(); g.arc(158, 140, 42, -2.5, 2.7); g.stroke(); g.beginPath(); g.moveTo(80, 96); g.lineTo(176, 96); g.stroke(); } // pretzel
      else if (kind === 1) { g.fillStyle = "#5e3c26"; g.beginPath(); g.moveTo(96, 60); g.lineTo(150, 60); g.lineTo(150, 150); g.lineTo(200, 170); g.lineTo(200, 200); g.lineTo(96, 200); g.closePath(); g.fill(); } // boot
      else if (kind === 2) { g.fillStyle = "#8a5a32"; g.beginPath(); g.ellipse(128, 128, 62, 78, 0, 0, 7); g.fill(); g.strokeStyle = "#3a2416"; g.lineWidth = 8; for (const y of [84, 128, 172]) { g.beginPath(); g.moveTo(70, y); g.lineTo(186, y); g.stroke(); } } // barrel
      else { g.fillStyle = "#b03a2e"; g.beginPath(); g.moveTo(128, 60); g.lineTo(190, 128); g.lineTo(128, 200); g.lineTo(66, 128); g.closePath(); g.fill(); g.fillStyle = "#e9d9b0"; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); } });
    [[4.3, 7, 0], [-4.3, -2.5, 1], [4.3, -8.5, 2], [-4.3, -10, 3], [4.3, -23, 0], [4.3, -31, 1]].forEach(([sx, sz, kind]) => {
      const g = new THREE.Group(); g.position.set(sx as number, 3.7, sz as number);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.07), ironM); arm.position.x = sx > 0 ? 0.3 : -0.3; g.add(arm);
      const bm = lam({ map: signTex(kind as number) }), em = lam({ color: "#4f3626" });
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.06), [em, em, em, em, bm, bm]); board.position.set(sx > 0 ? -0.15 : 0.15, -0.5, 0); g.add(board);
      for (const cx of [-0.25, 0.25]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), ironM); c.position.set((sx > 0 ? -0.15 : 0.15) + cx, -0.06, 0); g.add(c); }
      PR.add(g); });
    const awning = (c1: string, c2: string) => { const t = tex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 32, 0, 32, 64); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 52, 256, 12); }); return lam({ map: t, side: THREE.DoubleSide }); };
    const stall = (x: number, z: number, yaw: number, c1: string, c2: string, goods: string[]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw;
      for (const [px, pz, ph] of [[-1.2, -0.6, 2.5], [1.2, -0.6, 2.5], [-1.2, 0.6, 2.0], [1.2, 0.6, 2.0]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, ph, 0.1), darkWood); p.position.set(px, ph / 2, pz); g.add(p); }
      const tb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), plankM); tb.position.y = 0.95; g.add(tb);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.06), plankM); fr.position.set(0, 0.6, 0.6); g.add(fr);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.04, 1.75), awning(c1, c2)); aw.position.set(0, 2.3, 0.05); aw.rotation.x = 0.39; g.add(aw);
      goods.forEach((col, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lam({ color: col })); m.position.set(-0.95 + (k % 6) * 0.38, 1.12, -0.25 + Math.floor(k / 6) * 0.42); m.scale.y = 0.8; g.add(m); });
      PR.add(g); };
    stall(-8.2, -15.6, 0.25, "#b03a2e", "#efe2c4", ["#c96a2e", "#c96a2e", "#d9a441", "#8a9a3a", "#b03a2e", "#d9a441", "#c96a2e", "#8a9a3a", "#b03a2e", "#d9a441"]);
    stall(3.5, -19.5, -Math.PI / 2, "#2f5f6a", "#efe2c4", ["#d8c7a0", "#d8c7a0", "#b98a5a", "#d8c7a0", "#b98a5a", "#d8c7a0"]);
    stall(-17.2, -29.5, Math.PI / 2, "#5d7a3a", "#efe2c4", ["#b03a2e", "#8a9a3a", "#b03a2e", "#d9a441", "#8a9a3a", "#b03a2e"]);
    { const wl = new THREE.Group(); wl.position.set(-16.2, 0, -21.5); const stM = lam({ color: "#a89a8c" }); // the well
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.9, 16), stM); ring.position.y = 0.45; wl.add(ring);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.02, 16), lam({ color: "#20242e" })); hole.position.y = 0.91; wl.add(hole);
      for (const sx of [-0.95, 0.95]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), darkWood); p.position.set(sx, 1.2, 0); wl.add(p); }
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 8), darkWood); ax.rotation.z = Math.PI / 2; ax.position.y = 2.0; wl.add(ax);
      for (const s of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.07, 0.95), roofM[0]); rf.position.set(0, 2.62, s * 0.36); rf.rotation.x = s * 0.6; wl.add(rf); }
      const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 10), plankM); bk.position.set(0.5, 1.08, 0.7); wl.add(bk); PR.add(wl); }
    for (const [cx, cz, cs, cy] of [[-3.9, 9.5, 0.7, 0], [-3.5, 8.7, 0.55, 0], [-3.8, 9.3, 0.5, 0.7], [3.9, -3.5, 0.7, 0], [-6.4, -13.6, 0.6, 0], [-12, -31.5, 0.7, 0], [-11.3, -31.2, 0.5, 0], [3.9, -27, 0.65, 0]]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), plankM); c.name = "prop_crate"; c.position.set(cx, cs / 2 + cy, cz); c.rotation.y = cx * 1.7; PR.add(c); }
    for (const [sx, sz] of [[3.6, 5.2], [3.9, 4.6], [-9.6, -14.9], [2.9, -18.2], [-16.4, -28.2]]) { const sk = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), lam({ color: "#c9b48a" })); sk.scale.set(1, 0.72, 0.8); sk.position.set(sx, 0.26, sz); PR.add(sk); }
    { // washing line on the square, between two poles (R12: off the cathedral axis, garments shaped as shirts and shifts)
      const x0 = -19.4, x1 = -13.6, z = -17.2, y = 2.5;
      for (const px of [x0, x1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, y + 0.15, 0.1), darkWood); p.position.set(px, (y + 0.15) / 2, z); PR.add(p); }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, x1 - x0, 6), ironM); rope.rotation.z = Math.PI / 2; rope.position.set((x0 + x1) / 2, y, z); PR.add(rope);
      const shirt = (w: number, h: number, sleeve: number) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2 - sleeve, -0.1); sh.lineTo(-w / 2 - sleeve, -0.42); sh.lineTo(-w / 2, -0.34); sh.lineTo(-w / 2 - 0.04, -h);
        sh.lineTo(w / 2 + 0.04, -h); sh.lineTo(w / 2, -0.34); sh.lineTo(w / 2 + sleeve, -0.42); sh.lineTo(w / 2 + sleeve, -0.1); sh.lineTo(w / 2, 0); sh.lineTo(0.1, 0); sh.lineTo(0, -0.1); sh.lineTo(-0.1, 0); sh.closePath();
        return new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); };
      [["#efe9da", 0.62, 0.95, 0.42], ["#9c3d3a", 0.6, 1.35, 0.3], ["#efe9da", 0.66, 1.0, 0.44], ["#5a7fa8", 0.58, 0.9, 0.4], ["#d9c08a", 0.62, 1.3, 0.28]].forEach(([col, w, h, sl], k) => {
        const m = new THREE.Mesh(shirt(w as number, h as number, sl as number), lam({ color: col as string })); m.position.set(x0 + 0.75 + k * 1.1, y - 0.02, z); m.rotation.z = (k % 2 ? 1 : -1) * 0.05; PR.add(m); }); }
    for (const [ax, az2, aw, c1, c2] of [[5.2, -3.2, 3.4, "#b9483f", "#efe6d2"], [-5.2, -12.5, 3.0, "#3f6a8a", "#efe6d2"], [5.2, 5.0, 3.0, "#c79a3c", "#efe6d2"], [-5.2, -24, 3.2, "#b9483f", "#efe6d2"]] as [number, number, number, string, string][]) {
      const sd = ax > 0 ? -1 : 1, t = tex(64, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 8, 0, 8, 64); } });
      const geo = new THREE.PlaneGeometry(aw, 1.75, 8, 3); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -0.07 * Math.sin((pa.getX(i) / aw + 0.5) * Math.PI) * (0.5 - pa.getY(i) / 1.75)); geo.computeVertexNormals();
      const cloth = new THREE.Mesh(geo, lam({ map: t, side: THREE.DoubleSide })); const pv = new THREE.Group(); pv.name = `awning_${this.awnings.length}`; pv.position.set(ax + sd * 0.82, 2.62, az2); pv.rotation.y = sd * Math.PI / 2; cloth.rotation.x = -1.2; pv.add(cloth); PR.add(pv);
      this.awnings.push({ pv, q0: pv.quaternion.clone(), k: this.awnings.length });
      for (const dz of [-aw / 2 + 0.08, aw / 2 - 0.08]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.35, 0.07), darkWood); po.position.set(ax + sd * 1.6, 1.17, az2 + dz); PR.add(po); }
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, aw - 0.5), plankM); tb.position.set(ax + sd * 0.85, 0.82, az2); PR.add(tb);
      for (const dz of [-aw / 2 + 0.4, aw / 2 - 0.4]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.07), darkWood); lg.position.set(ax + sd * 0.85, 0.4, az2 + dz); PR.add(lg); }
      [["#c9b27a", 0.24], ["#a8552f", 0.2], ["#d8d2c0", 0.22], ["#7a8a3e", 0.2]].forEach(([c, r], k) => { const lo = new THREE.Mesh(new THREE.SphereGeometry(r as number, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: c as string })); lo.position.set(ax + sd * 0.85, 0.85, az2 - aw / 2 + 0.55 + k * ((aw - 1.1) / 3)); lo.scale.y = 0.75; PR.add(lo); });   // heaps of grain, pots, cloth, greens
    }
    PR.traverse((m) => { if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; } });
    // ---- cathedral ----
    const stoneM = lam({ color: "#b0705a" }, "R_stone");
    const CG = new THREE.Group(); CG.position.set(0, 0, -108); CG.scale.setScalar(0.72); R.add(CG);
    { const glassT = tex(256, 256, (g) => { const r = rng(77); g.fillStyle = "#1c2440"; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 900; i++) { g.fillStyle = ["#2b3f7a", "#243263", "#6a2530", "#7a5a22", "#1f4a52", "#31508f"][Math.floor(r() * 6)]; g.fillRect(Math.floor(r() * 32) * 8, Math.floor(r() * 32) * 8, 7, 7); } });
      glassT.wrapS = glassT.wrapT = THREE.RepeatWrapping;
      CG.add(buildCathedral(stoneM, lam({ map: glassT }, "R_glass"), lam({ color: "#3b2a20" }, "R_door"), lam({ color: "#6e7b80" }, "R_lead"))); }
    for (const o of [CG, stage, cart]) o.traverse((m) => { if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; } });
    // ---- hanging lanterns (night): glow + warm pool + short-range light ----
    const poolT = tex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,185,105,0.9)"); r.addColorStop(0.4, "rgba(255,155,75,0.42)"); r.addColorStop(1, "rgba(255,140,60,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
    const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 1.1), toneMapped: false });
    for (const [lx, lz] of [[4.5, 1], [-4.5, -4.5], [4.5, -12], [-5.6, -20], [-13.5, -34.6], [4.5, -26], [-4.5, -40], [4.5, -36]]) {
      const g = new THREE.Group(); g.position.set(lx, 0, lz);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), woodM); arm.position.set(lx > 0 ? 0.45 : -0.45, 3.0, 0); g.add(arm);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), glassM); gl.position.y = 2.72; g.add(gl);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), poolM); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.03; pl.layers.set(NOINK); g.add(pl);
      const L = new THREE.PointLight("#ffb36b", 0, 9, 2); L.position.y = 2.6; g.add(L); this.lanternLights.push(L); this.lanterns.add(g); this.lanternPos.push([lx, 2.6, lz]);
    }
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** pose the world for framing i under a light; push = 0..1 slow push-in. Returns the DOF focus point and blur size. */
  update(i: number, light: LightName, push: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, tau?: number) {
    const F0 = FRAMINGS[i], T = tau ?? F0.tau ?? 0, CM = F0.camAt ? F0.camAt(T) : null, F: Framing = CM ? { ...F0, pos: CM.pos, look: CM.look, focus: CM.focus ?? F0.focus } : F0;
    const CAST = F.act ? F.act(T) : F.cast, L = LIGHTS[light], K = LOOK[light], k = 1 - 0.06 * push;
    this.tau = T; this.swayAwnings(T);
    if (this.cart) { const [dx, dz] = F0.cart ? F0.cart(T) : [0, 0]; this.cart.position.set(2.6 + dx, 0, -9.5 + dz); this.cart.updateMatrixWorld(true); }
    cam.position.set(F.look[0] + (F.pos[0] - F.look[0]) * k, F.look[1] + (F.pos[1] - F.look[1]) * k, F.look[2] + (F.pos[2] - F.look[2]) * k);
    cam.up.set(0, 1, 0); cam.lookAt(...F.look); cam.rotateZ(F.roll ?? 0); cam.fov = F.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // camera-relative sun (az from the view axis toward screen right)
    let fx = F.look[0] - F.pos[0], fz = F.look[2] - F.pos[2]; const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(light === "day" ? F.az ?? L.az : light === "golden" ? F.gaz ?? 24 : L.az), el = THREE.MathUtils.degToRad(light === "day" ? F.el ?? L.el : light === "golden" ? 27 : L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    const sunDir = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    const focus = new THREE.Vector3(...(F.focus ?? F.look)), dist = cam.position.distanceTo(focus);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 9, 16, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const night = light === "night";
    CARD_K.uGain.value = night ? 0.56 : 1.03; CARD_K.uTintK.value = night ? 0.85 : 0.55;
    for (const m of this.glowMats) m.emissive.setRGB(night ? 2.4 : 0, night ? 1.6 : 0, night ? 0.8 : 0);
    this.lanterns.visible = night; for (const l of this.lanternLights) l.intensity = night ? 30 : 0;
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, j) => untone(h, su["c" + j].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]); this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    this.clouds.forEach((m, j) => { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[light][j % 4]; });
    // ---- cast ----
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const lightAng = Math.round(Math.atan2(-sunDir.y, sunDir.dot(right)) / (Math.PI / 4)) * (Math.PI / 4);
    const blobCol = night ? "#565c8c" : light === "golden" ? "#7d6f96" : "#6f7196";
    let ai = 0, fi = 0; const used: Actor[] = [], fused: Fx[] = [];
    CAST.forEach((w, ci) => {
      const d = cam.position.distanceTo(new THREE.Vector3(w.x, 1.2, w.z)) / (w.scale ?? 1);
      const [cw, chh, ck] = d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
      const a = this.actor(ai++), fo: FrontOpts = { ...(w.front ?? {}), light: lightAng, seed: ci + 2 }, so: SideOpts = { ...(w.sd ?? {}), light: lightAng, seed: ci + 2 };
      a.r = this.pool.req(`${w.side ? "S" : "F"}|${i}|${ci}|${lightAng}|${JSON.stringify(w.side ? so : fo)}`, cw, chh, ck, (p) => (w.side ? bodySide(p, w.o, so) : bodyFront(p, w.o, fo)));
      const s = w.scale ?? 1, onStage = w.x < -8 && w.x > -15 && w.z < -25 && w.z > -29 ? 1.04 : 0;
      a.mesh.visible = true; a.mesh.position.set(w.x, onStage, w.z); a.mesh.rotation.set(0, Math.atan2(cam.position.x - w.x, cam.position.z - w.z) + THREE.MathUtils.degToRad(w.yaw ?? 0), w.roll ?? 0); a.mesh.position.y += w.hop ?? 0;
      a.mesh.scale.set(w.mirror ? -s : s, s, s); a.mesh.castShadow = L.actorShadow; used.push(a);
      const b = this.fx(fi++); b.r = this.pool.req(`blob|contact|${blobCol}`, 128, 128, 1, (p) => fxContact(p, blobCol)); b.use(false);
      b.mesh.visible = true; b.mesh.position.set(w.x, onStage + 0.025, w.z); b.mesh.rotation.set(-Math.PI / 2, 0, 0); b.mesh.scale.set(0.62 * s, 0.46 * s, 1); fused.push(b);
    });
    for (let j = ai; j < this.actors.length; j++) this.actors[j].mesh.visible = false;
    for (let j = fi; j < this.fxs.length; j++) this.fxs[j].mesh.visible = false;
    this.pool.flush(); for (const a of used) a.bind(); for (const b of fused) b.bind();
    this.lastSun.copy(sunDir);
    this.lastCards = used.map((a, j) => ({ id: `a${j}`, mesh: a.mesh, canvas: (a.r!.tex!.image as HTMLCanvasElement) }));
    return { focus, cInf: F.cInf };
  }
}
