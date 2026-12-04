// Action test (private): one short scene in the factory yard animated like a cartoon, not a slide show.
// Ujang walks in with a hammer on his shoulder, winds up, hits the tank; the tank coughs and lurches forward, the crate on its
// back slides off, tumbles and lands next to him; he hops back; the boss jumps, then laughs. Three camera set-ups, one action.
import { K, E, clamp, lerp, spring, wobble, hop, walkCycle, idle, blinkAt } from './sz/act.js';
const B = (x, y, z) => [80 + x, y, z];
const cam = (pos, look, fov = 45, o = {}) => ({ pos, look, fov, ...o });
const T_HIT = 3.22, T_COUGH = 3.55, T_LURCH = 3.8, T_STOP = 4.55, T_TIP = 4.55, T_LAND = 4.98, T_HOP = 4.78;

export const SUBS = [];
export const END = { top: '', big: '', sub: [] };

// ---------- the tank and the crate ----------
function tankMove(t) {
  const dx = t < T_LURCH ? 0 : t < T_STOP ? 1.7 * E.in(clamp((t - T_LURCH) / (T_STOP - T_LURCH))) : 1.7 + 0.08 * spring(t, T_STOP, 2.5, 0.4);
  const shud = t > T_COUGH && t < T_LURCH + 0.1 ? 0.006 * Math.sin((t - T_COUGH) * 95) : 0;                 // engine cough
  const pitch = (t > T_LURCH && t < T_STOP ? -0.03 * E.out(clamp((t - T_LURCH) / 0.3)) : 0) + wobble(t, T_STOP, 0.045, 1.6, 2.6);  // squats back, then rocks nose-down at the stop
  return { dx, dy: shud, drz: pitch };
}
function crateMove(t) {   // home on the rear deck at B(-0.85, 1.42, 3.0); offsets from there
  const tk = tankMove(t);
  if (t < T_LURCH) return { dx: 0, dy: tk.dy };
  if (t < T_TIP) { const k = clamp((t - T_LURCH) / (T_TIP - T_LURCH)); return { dx: 0.45 * E.in(k), dy: 0, drz: 0.06 * k }; }              // the deck slides away under it
  if (t < T_LAND) { const k = (t - T_TIP) / (T_LAND - T_TIP); return { dx: 0.45 - 1.15 * k, dy: -1.42 * k * k + 0.12 * Math.sin(Math.PI * k), drz: 0.06 + 1.6 * E.in(k) }; } // tips over the back and falls
  const k = t - T_LAND; return { dx: -0.7 - 0.12 * (1 - Math.exp(-k * 6)), dy: Math.max(0, 0.16 * Math.exp(-k * 5) * Math.sin(k * 18)), drz: 1.66 - 0.1 * Math.exp(-k * 7) * Math.cos(k * 20) };   // bounce, settle on its side
}

// ---------- Ujang ----------
const X0 = -6.6, X1 = -3.1, T_WALK = 2.15;
function ujangX(t) { if (t < T_WALK) return lerp(X0, X1, E.out(t / T_WALK) * 0.15 + (t / T_WALK) * 0.85); if (t < T_HOP) return X1 + 0.05 * wobble(t, T_WALK, 1, 2, 4); return K(t, [[T_HOP, X1, 'lin'], [T_HOP + 0.5, X1 - 0.75, 'out']]); }
function ujang(t) {
  const x = ujangX(t), base = { id: 'ujang', x: 80 + x, z: 3.85, ex: 'neutral', tool: 'hammer', toolSide: 'R' }, id = idle(t, 1.3, 0.8);
  if (t < T_WALK + 0.25) {   // walk in, hammer on the shoulder, stop with a little settle
    const w = walkCycle(Math.abs(x - X0), 1, 0.36, t < T_WALK ? 1 : clamp(1 - (t - T_WALK) / 0.2));
    return { ...base, ex: 'happy', feet: w.feet, y: w.bob, lean: w.lean * 0.6 + id.lean, sq: 1 + 0.03 * w.swing * w.swing, head: 3 * w.swing + id.head, capLag: -4 * w.swing,
      armR: [394, 418], toolAng: 0.55 + 0.05 * w.swing, armL: [196 + 30 * w.swing, 592 - 12 * Math.abs(w.swing)], blink: blinkAt(t, [1.2]) };
  }
  if (t < 2.62) { const k = clamp((t - T_WALK - 0.25) / 0.2); return { ...base, ex: 'neutral', look: 1, head: 6 * E.io(k), armR: [394, 418], toolAng: 0.55, armL: [196, 596], sq: id.sq, lean: id.lean, blink: blinkAt(t, [2.5]) }; }
  if (t < T_HIT) {   // wind-up: crouch, lean away, hammer back over the head (anticipation), then the snap
    const k1 = clamp((t - 2.62) / 0.42), k2 = clamp((t - 3.1) / (T_HIT - 3.1));
    // the hammer travels on an arc around the right shoulder: back over the head (anticipation), then whips over to the tank
    const SH = [378, 400], A0 = -2.25, A1 = 0.78, a2 = lerp(A0, A1, E.snap(k2)), r2 = 200 + 18 * Math.sin(Math.PI * k2);
    const hand = t < 3.1 ? lerp([394, 418], [SH[0] + 200 * Math.cos(A0), SH[1] + 200 * Math.sin(A0)], E.io(k1)) : [SH[0] + r2 * Math.cos(a2), SH[1] + r2 * Math.sin(a2)];
    const tAng = t < 3.1 ? lerp(0.55, A0 + Math.PI / 2, E.io(k1)) : a2 + Math.PI / 2 - 0.35 * (1 - E.snap(k2));   // the head of the hammer drags a little behind the arm
    return { ...base, ex: 'effort', crouch: t < 3.1 ? 45 * E.io(k1) : lerp(45, 25, k2), lean: t < 3.1 ? -8 * E.io(k1) : lerp(-8, 13, E.snap(k2)), torso: t < 3.1 ? -6 * E.io(k1) : lerp(-6, 14, E.snap(k2)),
      sq: t < 3.1 ? 1 - 0.12 * E.io(k1) : 1 + 0.14 * Math.sin(Math.PI * k2), armR: hand, toolAng: tAng, armL: t < 3.1 ? lerp([196, 596], [250, 520], k1) : lerp([250, 520], [200, 560], k2),
      head: t < 3.1 ? -5 * k1 : lerp(-5, 10, k2), capLag: t < 3.1 ? 6 * k1 : -14 * k2, feet: [[-22 * k1, 0], [26 * k1, 0]] };
  }
  if (t < T_HOP - 0.12) {   // impact recoil: the hammer bounces back, he shakes; shock when the tank coughs
    const r = t - T_HIT, shock = t > T_COUGH + 0.05;
    return { ...base, ex: shock ? 'shock' : 'effort', crouch: 25 * Math.exp(-r * 6), lean: 13 * Math.exp(-r * 5) + wobble(t, T_HIT, 4, 6, 6), torso: 14 * Math.exp(-r * 4),
      sq: 1 + wobble(t, T_HIT, 0.09, 7, 7), ...(() => { const a = 0.78 - (r < 0.07 ? 0 : 0.45 * spring(t, T_HIT + 0.07, 3, 0.35)); return { armR: [378 + 200 * Math.cos(a), 400 + 200 * Math.sin(a)], toolAng: a + Math.PI / 2 }; })(), armL: shock ? [140, 360] : [200, 560],
      head: wobble(t, T_HIT, 8, 5, 5) + (shock ? -4 : 0), capLag: wobble(t, T_HIT, 16, 4, 4), look: shock ? 1 : 0, feet: [[-22, 0], [26, 0]], sweat: shock && t > 4.0, blink: 0 };
  }
  // the crate comes down: he hops back (squash, stretch, land), freezes, then looks at us
  const h = hop(t, T_HOP, { pre: 0.12, dur: 0.48, h: 0.32 }), after = t > T_HOP + 0.6;
  const deadpan = t > 6.25;
  return { ...base, ex: deadpan ? 'tired' : 'shock', y: h.y, sq: h.sq * (after ? idle(t, 2, 0.5).sq : 1), crouch: h.crouch, lean: h.air ? -9 : wobble(t, T_HOP + 0.48, 5, 3, 4), head: deadpan ? 0 : (h.air ? -8 : -3) + idle(t, 2, 0.6).head,
    armR: h.air ? [470, 300] : [500, 520], toolAng: h.air ? 2.6 : 1.7, armL: h.air ? [130, 320] : [150, 380], feet: h.air ? [[-30, 30], [36, 50]] : [[-22, 0], [26, 0]], capLag: h.air ? -18 : wobble(t, T_HOP + 0.48, 12, 3, 4),
    look: deadpan ? 0 : 1, sweat: t > T_HOP + 0.5 && !deadpan, blink: blinkAt(t, [5.9, 6.9]) };
}
// ---------- the boss, by the tank's nose ----------
function bos(t) {
  const base = { id: 'bos', x: 80 + 3.9, z: 5.35, ex: 'smug' }, id = idle(t, 0.4, 1);
  const h1 = hop(t, 3.92, { pre: 0.1, dur: 0.38, h: 0.22 });                                   // jumps when the tank lurches at him
  if (t < 3.8) return { ...base, ...id, armL: [330 + 6 * Math.sin(t * 8), 468], armR: [270, 486], look: -1, blink: blinkAt(t, [1.6, 3.0]) };
  if (t < 6.3) return { ...base, ex: 'shock', y: h1.y, sq: h1.sq, crouch: h1.crouch, armL: [150, 330], armR: [450, 330], look: -1, lean: h1.air ? 6 : wobble(t, 4.3, 4, 3, 4), head: wobble(t, 4.3, 6, 3, 4) };
  const k = clamp((t - 6.3) / 0.25), laugh = Math.sin((t - 6.3) * 22) * (t > 6.5 ? 1 : 0);   // then laughs, pointing at Ujang
  return { ...base, ex: 'happy', armL: lerp([150, 330], [70, 470], E.back(k)), armR: [430, 560 + 14 * laugh], lean: -4 * E.back(k) + 2 * laugh, sq: 1 + 0.03 * laugh, head: 5 * laugh - 4, look: -1 };
}

export function buildShots() {
  const scene = (t) => ({ set: 'pabrik', move: { hero: tankMove(t), crate: crateMove(t) }, actors: [ujang(t), bos(t)], ov: { noSub: true }, bl: { sat: 1.0 } });
  const fx = (t) => {
    const out = [], r = t - T_HIT;
    if (r >= 0 && r < 0.4) { out.push({ key: 'burst', kind: 'burst', p: B(-1.95, 1.05, 3.95), size: 0.9, k: 1, s: 1.2 * Math.exp(-r * 4) * (0.6 + 0.4 * E.back(clamp(r / 0.08))), roll: 0.3 });
      out.push({ key: 'spark', kind: 'spark', p: B(-1.95, 1.05, 3.95), size: 1.0, k: clamp(r / 0.35), s: 1 }); }
    const c = t - T_COUGH; if (t > 4.4 && c >= 0 && c < 0.9) out.push({ key: 'puff0', kind: 'puff', p: B(-2.1, 1.75, 2.4), size: 1.0, k: clamp(c / 0.9), s: 1 });
    const c2 = t - T_LURCH; if (t > 4.4 && c2 >= 0 && c2 < 1.0) out.push({ key: 'puff1', kind: 'puff', p: B(-2.2, 1.8, 2.2), size: 1.3, k: clamp(c2 / 1.0), s: 1 });
    const d = t - T_LAND; if (d >= 0 && d < 1.3) out.push({ key: 'dust', kind: 'smoke', p: B(-2.0, 0.45, 3.3), size: 1.6, k: clamp(d / 1.3), s: 1 });
    return out;
  };
  return [
    // A: the camera trucks with Ujang as he walks in from the left, the hero tank on the right
    { id: 'A1', dur: 2.62, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), cam: cam(lerp(B(-3.7, 1.35, 8.9), B(-2.7, 1.3, 8.4), k), lerp(B(-4.5, 1.0, 3.6), B(-2.7, 0.95, 3.4), k), 52), dof: { cinf: 8 }, shadow: { ext: 14 } }; } },
    // B: close and low on the wind-up and the hit (camera kick on impact), the tank coughs and starts to move
    { id: 'B1', dur: 4.4 - 2.62, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), mb: 0.8, kick: { f: Math.round(T_HIT * 30), amp: 0.06 }, cam: cam(lerp(B(-4.9, 1.1, 6.6), B(-4.6, 1.05, 6.2), k), lerp(B(-2.5, 1.15, 3.1), B(-2.2, 1.15, 3.0), k), 48), dof: { cinf: 12 }, shadow: { ext: 10 } }; } },
    // C: the lurch, the crate tumbling off the back and landing by Ujang, who hops back; shake on the landing
    { id: 'C1', dur: 6.2 - 4.4, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), mb: 0.7, kick: { f: Math.round(T_LAND * 30), amp: 0.035 }, cam: cam(lerp(B(-3.0, 1.7, 9.6), B(-3.4, 1.55, 8.8), k), lerp(B(-2.2, 1.1, 3.4), B(-2.6, 1.0, 3.4), k), 54), dof: { cinf: 7 }, shadow: { ext: 12 } }; } },
    // D: the boss by the tank's nose laughs and points; cut back is not needed, Ujang's deadpan stays off screen
    { id: 'D1', dur: 8.0 - 6.2, fn: (u, lf, t) => { const k = E.io(u); return { ...scene(t), fx: fx(t), cam: cam(lerp(B(2.7, 1.45, 9.9), B(3.0, 1.4, 9.0), k), lerp(B(3.5, 1.15, 5.0), B(3.7, 1.15, 5.0), k), 46), dof: { cinf: 9 }, shadow: { ext: 10 } }; } },
  ];
}
