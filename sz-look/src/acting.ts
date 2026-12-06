// Hybrid 4: Troffea acting library + a continuous acting timeline + townspeople who each react for a reason.
// Everything here is data for the 2D card painter (toon.ts bodyFront "act" rig); positions are world metres.
import type { Act, Arm4, Expr, FrontOpts, Foot3 } from "./bridge/toon";

export type Pose = { expr: Expr; tilt: number; look?: number; blink?: number; act: Required<Pick<Act, "drop" | "hip" | "head" | "headX" | "hem" | "scarf" | "sweat" | "kneel">> & { armL: Arm4; armR: Arm4; footL: Foot3; footR: Foot3 } };
const P = (expr: Expr, tilt: number, a: Partial<Pose["act"]>, look = 0): Pose => ({ expr, tilt, look,
  act: { drop: 0, hip: 0, head: 0, headX: 0, hem: 0, scarf: 0, sweat: 0, kneel: 0, armL: [10, 0.48, 12, 0.93, 0], armR: [10, 0.48, 12, 0.93, 0], footL: [0, 0, 0], footR: [0, 0, 0], ...a } });

/** the eight acting beats (numbered as in the brief) */
export const POSES: Record<string, Pose> = {
  stand: P("neutral", 0, {}),
  twitch: P("twitch", 4, { hip: 4, head: 9, headX: 2, hem: -4, scarf: -4, armL: [9, 0.48, 9, 0.92, 0], armR: [24, 0.28, 34, 0.12, 1], footR: [5, 0.06, 4] }),
  confused: P("puzzled", -2, { head: 11, headX: 3, armL: [12, 0.48, 16, 0.9, 0], armR: [20, 0.5, 6, 0.4, 0] }, 1),
  dance: P("panic", -11, { drop: 0.07, hip: -6, head: 20, headX: -2, hem: 10, scarf: 10, sweat: 1, armL: [26, -0.06, 40, -0.72, 1], armR: [22, 0.3, 42, 0.12, 1], footL: [2, 0, 0], footR: [18, 0.14, 10] }),
  stop: P("strain", 1, { drop: 0.09, head: 6, scarf: 2, sweat: 1, armL: [18, 0.42, 3, 0.76, 0], armR: [18, 0.42, 3, 0.76, 0], footL: [9, 0, 5], footR: [9, 0, 5] }),
  exhausted: P("exhausted", 6, { drop: 0.14, hip: 3, head: 16, headX: 5, hem: 2, scarf: 3, sweat: 1, armL: [6, 0.52, 3, 1.0, 1], armR: [9, 0.53, 10, 1.02, 1], footL: [6, 0, 3], footR: [3, 0, 2] }),
  balance: P("panic", 17, { drop: 0.1, hip: -10, head: -14, headX: -3, hem: -12, scarf: -14, sweat: 1, armL: [26, -0.18, 32, -0.62, 1], armR: [30, 0.02, 54, -0.14, 0], footL: [-2, 0.14, 8], footR: [16, 0, 6] }),
  collapse: P("faint", 9, { kneel: 1, drop: 0.44, hip: 4, head: 20, headX: 4, hem: 3, scarf: 4, sweat: 1, armL: [6, 0.5, -8, 0.82, 1], armR: [22, 0.55, 40, 1.28, 0] }),
  // in-between beats used by the timeline
  antic: P("nervous", 3, { drop: 0.1, head: -4, armL: [14, 0.4, 18, 0.72, 0], armR: [14, 0.4, 18, 0.72, 0], footL: [4, 0, 6], footR: [4, 0, 6] }),
  danceB: P("pained", 9, { drop: 0.05, hip: 7, head: -16, headX: 2, hem: -9, scarf: -10, sweat: 1, armL: [24, 0.32, 44, 0.2, 1], armR: [20, -0.1, 30, -0.64, 1], footL: [16, 0.12, 8], footR: [3, 0, 0] }),
};
export const POSE_ORDER = ["stand", "twitch", "confused", "dance", "stop", "exhausted", "balance", "collapse"] as const;

const L = (a: number, b: number, t: number) => a + (b - a) * t;
const LA = <T extends number[]>(a: T, b: T, t: number) => a.map((x, i) => L(x ?? 0, b[i] ?? 0, t)) as T;
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  expr: t < 0.5 ? a.expr : b.expr, tilt: L(a.tilt, b.tilt, t), look: L(a.look ?? 0, b.look ?? 0, t),
  act: { drop: L(a.act.drop, b.act.drop, t), hip: L(a.act.hip, b.act.hip, t), head: L(a.act.head, b.act.head, t), headX: L(a.act.headX, b.act.headX, t),
    hem: L(a.act.hem, b.act.hem, t), scarf: L(a.act.scarf, b.act.scarf, t), sweat: L(a.act.sweat, b.act.sweat, t), kneel: L(a.act.kneel, b.act.kneel, t),
    armL: LA(a.act.armL, b.act.armL, t), armR: LA(a.act.armR, b.act.armR, t), footL: step(a.act.footL, b.act.footL, t, 0), footR: step(a.act.footR, b.act.footR, t, 0.45) } });
/** a planted foot that has to move takes a step (lifts while it travels) instead of sliding on the ground */
const step = (a: Foot3, b: Foot3, t: number, w0: number): Foot3 => {   // the two feet step one after the other (w0 = start of this foot's window)
  const k = Math.max(0, Math.min(1, (t - w0) / 0.55)), f = LA(a, b, k) as Foot3, dx = Math.abs((a[0] ?? 0) - (b[0] ?? 0));
  if (dx > 2.5 && (a[1] ?? 0) < 0.03 && (b[1] ?? 0) < 0.03) f[1] = Math.min(0.09, dx * 0.006) * Math.sin(Math.PI * k);
  return f; };
export const toFront = (p: Pose, blink = 0): FrontOpts => ({ mode: "stand", expr: p.expr, tilt: p.tilt, look: p.look ?? 0, blink: blink || false, act: p.act });
export const poseOpts = (name: string) => toFront(POSES[name]);

// ---- the acting test: 10 s, anticipation -> escalation -> follow-through -> recovery ----
type Key = [number, Pose];
const W = (a: string, b: string, k: number) => mixPose(POSES[a], POSES[b], k);
const KEYS: Key[] = [
  [0.0, POSES.stand], [1.12, POSES.stand], [1.24, POSES.twitch], [1.55, W("stand", "twitch", 0.25)], [1.72, W("stand", "twitch", 0.65)], [1.9, W("stand", "twitch", 0.2)],
  [2.35, POSES.confused], [2.95, POSES.confused], [3.25, POSES.antic], [3.5, POSES.dance],
  [6.05, POSES.dance], [6.4, POSES.stop], [7.3, POSES.stop], [7.75, POSES.exhausted], [8.25, POSES.exhausted],
  [8.5, POSES.balance], [8.78, W("balance", "exhausted", 0.45)], [9.12, POSES.collapse], [10.0, POSES.collapse],
];
const keyed = (t: number): Pose => {
  for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return mixPose(a, b, ease((t - t0) / Math.max(1e-6, t1 - t0))); }
  return KEYS[KEYS.length - 1][1];
};
/** dance weight: 0 outside the dance, rises and escalates inside it */
const danceAmt = (t: number) => (t < 3.45 || t > 6.3 ? 0 : Math.min(1, (t - 3.45) / 0.25) * Math.min(1, (6.3 - t) / 0.25));
const dancePh = (t: number) => { const a = Math.max(0, t - 3.45); return 1.35 * a + 0.16 * a * a; };   // 1.35 Hz rising toward 2.2 Hz
const danceSide = (t: number) => 0.5 + 0.5 * Math.sin(2 * Math.PI * dancePh(t) - Math.PI / 2);
export const troffeaAt = (t: number): FrontOpts => {
  let p = keyed(t);
  const d = danceAmt(t);
  if (d > 0) {   // swing between the two dance poses; each body part lags the hips by its own delay (follow-through)
    const at = (lag: number) => mixPose(POSES.dance, POSES.danceB, danceSide(t - lag));
    const hips = at(0), arms = at(0.09), head = at(0.13), cloth = at(0.2), esc = Math.min(1, (t - 3.45) / 2.2);
    const q = mixPose(POSES.dance, hips, 1);
    q.act.armL = arms.act.armL; q.act.armR = arms.act.armR; q.act.head = head.act.head * (0.75 + 0.35 * esc); q.act.headX = head.act.headX;
    q.act.hem = cloth.act.hem * (0.8 + 0.4 * esc); q.act.scarf = cloth.act.scarf * (0.8 + 0.4 * esc); q.tilt = hips.tilt * (0.7 + 0.45 * esc);
    q.expr = t < 4.6 ? "panic" : t < 5.4 ? "pained" : "strain";
    p = mixPose(p, q, d);
  }
  if (t > 6.3 && t < 7.4) {   // trying to stop: a trembling brace, broken twice by a kick she cannot hold back
    p.tilt += 1.3 * Math.sin(2 * Math.PI * 9 * t); p.act.head += 1.5 * Math.sin(2 * Math.PI * 7 * t + 1);
    for (const tk of [6.62, 7.02]) { const k = Math.max(0, 1 - Math.abs(t - tk) / 0.11); p.act.footR = [p.act.footR[0] + 8 * k, p.act.footR[1] + 0.13 * k, (p.act.footR[2] ?? 0) + 6 * k]; p.act.hem += 6 * k; p.tilt -= 5 * k; }
  }
  if (t > 7.6 && t < 8.3) { p.tilt += 2.5 * Math.sin(2 * Math.PI * 0.9 * (t - 7.6)); p.act.head += 3 * Math.sin(2 * Math.PI * 0.9 * (t - 7.75)); }
  if (t > 9.12) {   // follow-through and settle: the head keeps sinking, the scarf swings out and settles, she breathes
    const s = t - 9.12; p.act.head += 7 * (1 - Math.exp(-s * 3)); p.act.scarf += 9 * Math.exp(-s * 2.5) * Math.cos(s * 9); p.act.drop += 0.012 * Math.sin(2 * Math.PI * 0.55 * s);
  }
  if (t < 1.1) { p.act.head += 1.2 * Math.sin(2 * Math.PI * 0.4 * t); p.act.drop += 0.004 * Math.sin(2 * Math.PI * 0.3 * t); }   // breathing idle
  const blink = [0.65, 2.55, 7.95].some((b) => Math.abs(t - b) < 0.05) ? 1 : 0;
  return toFront(p, blink);
};

// ---- townspeople: each one has a job, reacts with its own delay, and keeps a small idle movement ----
export type CrowdWho = { name: string; outfit: string; x: number; z: number; yaw?: number; mirror?: boolean; front: FrontOpts };
const base = (expr: Expr, tilt = 0, look = 0, a: Partial<Pose["act"]> = {}) => P(expr, tilt, a, look);
const R = (t: number, t0: number, dur = 0.35) => ease((t - t0) / dur);
const idle = (p: Pose, t: number, seed: number) => { p.act.head += 1.6 * Math.sin(2 * Math.PI * (0.31 + 0.07 * seed) * t + seed); p.tilt += 0.7 * Math.sin(2 * Math.PI * (0.23 + 0.05 * seed) * t + 2 * seed); return p; };
/** x/z are for the B (street) staging; Troffea stands at (-0.9, 1.2) */
export const crowdAt = (t: number): CrowdWho[] => {
  const out: CrowdWho[] = [];
  // merchant interrupted: arranging goods on his stall, freezes, turns his head toward her, the goods still in his hands
  { const work = base("neutral", 2, 0, { armL: [14, 0.38, 26, 0.58, 0], armR: [16, 0.34, 28, 0.5, 0] }); const r = R(t, 3.65, 0.3);
    const busy = (1 - r) * Math.sin(2 * Math.PI * 1.1 * t); work.act.armR = [16, 0.34 + 0.04 * busy, 28 + 4 * busy, 0.5 + 0.08 * busy, 0];
    const p = mixPose(work, base("shock", -3, -1, { head: -8, headX: -3, armL: [14, 0.36, 26, 0.52, 0], armR: [16, 0.3, 26, 0.42, 0] }), r);
    out.push({ name: "merchant", outfit: "MERCHANT", x: 3.55, z: -2.5, yaw: -22, front: toFront(idle(p, t, 1)) }); }
  // curious observer: leans in, chin forward, a step closer
  { const p = mixPose(base("neutral", 0, 0), base("curious", -7, -1, { head: -6, headX: -4, hip: -3, armL: [8, 0.5, 4, 0.9, 0], armR: [12, 0.42, 6, 0.72, 0] }), R(t, 2.45, 0.6));
    out.push({ name: "curious", outfit: "PEASANT2", x: 1.55, z: -1.1, yaw: -18, front: toFront(idle(p, t, 2)) }); }
  // concerned woman: hand to her chest, later reaching toward her when she goes down
  { let p = mixPose(base("neutral"), base("worried", -3, -1, { head: -5, armR: [14, 0.45, -14, 0.3, 0] }), R(t, 4.9, 0.5));
    p = mixPose(p, base("worried", -9, -1, { head: -10, hip: -4, armL: [24, 0.2, 46, 0.32, 0], armR: [14, 0.45, -14, 0.3, 0], footL: [6, 0.05, 4] }), R(t, 9.2, 0.45));
    out.push({ name: "concerned", outfit: "WOMAN4", x: 2.35, z: -3.9, yaw: -15, front: toFront(idle(p, t, 3)) }); }
  // whispering pair: heads come together, one covers her mouth, eyes stay on Troffea
  { const r = R(t, 4.05, 0.5);
    const a = mixPose(base("neutral"), base("whisper", 7, -1, { head: 9, headX: 4, armR: [14, 0.5, -24, -0.3, 0] }), r);
    const b = mixPose(base("neutral"), base("curious", -6, -1, { head: -10, headX: -4 }), R(t, 4.25, 0.5));
    out.push({ name: "whisper_a", outfit: "WOMAN3", x: -2.75, z: -6.6, yaw: 14, front: toFront(idle(a, t, 4)) });
    out.push({ name: "whisper_b", outfit: "PEASANT", x: -2.15, z: -6.75, yaw: 10, front: toFront(idle(b, t, 5)) }); }
  // frightened child: runs behind his mother's skirt and grips it
  { const mom = mixPose(base("neutral"), base("worried", 4, -1, { armR: [14, 0.42, 4, 0.7, 0] }), R(t, 3.9, 0.4));
    const r = R(t, 3.75, 0.5), kid = mixPose(base("curious", 0, -1), base("shock", 6, -1, { head: 8, armL: [10, 0.25, 22, 0.1, 0], armR: [10, 0.25, 22, 0.1, 0] }), r);
    out.push({ name: "mother", outfit: "WOMAN2", x: 3.0, z: -5.7, yaw: -12, front: toFront(idle(mom, t, 6)) });
    out.push({ name: "child", outfit: "BOY", x: 3.0 + 0.55 * (1 - r) + 0.34, z: -5.95 - 0.15 * r, front: toFront(idle(kid, t, 7)) }); }
  // pointing man: raises his arm at her, the arm comes up late and overshoots a little
  { const r = R(t, 4.4, 0.4), os = Math.max(0, Math.sin(Math.PI * Math.min(1, (t - 4.4) / 0.6))) * 0.15;
    const p = mixPose(base("neutral"), base("shock", -4, -1, { head: -5, armL: [26, -0.05 - os, 60, -0.14 - os, 0] }), r);
    out.push({ name: "pointer", outfit: "COUNCIL", x: 0.85, z: -6.4, yaw: -10, front: toFront(idle(p, t, 8)) }); }
  // man stepping back: leans away, hands up, two real steps (one foot lifted at a time, he moves only while a foot is in the air)
  { const s1 = Math.max(0, Math.min(1, (t - 4.2) / 0.3)), s2 = Math.max(0, Math.min(1, (t - 4.55) / 0.3)), back = 0.22 * ease(s1) + 0.22 * ease(s2);
    const p = mixPose(base("neutral"), base("shock", 7, -1, { head: 6, armL: [16, 0.25, 22, -0.02, 0], armR: [16, 0.25, 22, -0.02, 0] }), R(t, 4.15, 0.3));
    p.act.footL = [0, 0.1 * Math.sin(Math.PI * s1), 4 * Math.sin(Math.PI * s1)]; p.act.footR = [0, 0.1 * Math.sin(Math.PI * s2), 4 * Math.sin(Math.PI * s2)];
    out.push({ name: "stepback", outfit: "MONK", x: -1.75, z: -3.1 - back, yaw: 16, front: toFront(idle(p, t, 9)) }); }
  return out;
};

// ---- Hybrid 4 episode: extra performers ----
/** any dancer in the crowd: the same two dance poses, own tempo and phase, getting more tired with `tired` (0..1) */
export const dancerAt = (t: number, k: number, tired = 0): FrontOpts => {
  const f = 1.2 + 0.37 * ((k * 7) % 5) / 5, ph = 2 * Math.PI * (f * t + k * 0.37), s = 0.5 + 0.5 * Math.sin(ph), s2 = 0.5 + 0.5 * Math.sin(ph - 0.7);
  const hips = mixPose(POSES.dance, POSES.danceB, s), arms = mixPose(POSES.dance, POSES.danceB, s2);
  let p = mixPose(POSES.dance, hips, 1); p.act.armL = arms.act.armL; p.act.armR = arms.act.armR;
  if (k % 3 === 1) { p.act.armL = [24, 0.35 - 0.1 * s, 40, 0.15, 1]; }                       // variety: some keep one arm low
  if (k % 4 === 2) { p.tilt *= 0.6; p.act.head *= 0.5; }
  if (tired > 0) p = mixPose(p, mixPose(POSES.exhausted, POSES.dance, 0.25 + 0.2 * s), Math.min(1, tired));
  p.expr = (["panic", "pained", "strain", "exhausted", "twitch"] as const)[(k + Math.floor(t * 0.7)) % 5];
  return toFront(p);
};
/** the neighbour who joins her (local time t: 0 watching, 0.55 first jerk, 1.0 caught by the dance) */
export const joinerAt = (t: number): FrontOpts => {
  const watch = mixPose(POSES.stand, POSES.confused, 0.35); watch.expr = "worried";
  if (t < 0.55) return toFront(watch);
  if (t < 1.0) { const p = mixPose(watch, POSES.twitch, Math.min(1, (t - 0.55) / 0.15)); p.expr = "shock"; return toFront(p); }
  return dancerAt(t, 3, 0);
};
/** stage building: carrying a plank (k 0), hammering (k 1), directing (k 2) */
export const workerAt = (t: number, k: number): FrontOpts => {
  if (k === 0) return toFront(P("strain", 4, { drop: 0.04, armL: [18, 0.05, 30, -0.35, 0], armR: [18, 0.05, 30, -0.35, 0], footL: [2, 0.05 * Math.max(0, Math.sin(6 * t)), 2], footR: [2, 0.05 * Math.max(0, -Math.sin(6 * t)), 2] }));
  if (k === 1) { const h = Math.max(0, Math.sin(2 * Math.PI * 1.8 * t)); return toFront(P("stern", 8, { drop: 0.1, head: 10, armR: [22, 0.05 - 0.25 * h, 26, -0.2 - 0.5 * h, 0], armL: [16, 0.42, 30, 0.75, 0], footL: [8, 0, 6], footR: [8, 0, 6] })); }
  return toFront(P("stern", -3, { head: -6, armL: [28, -0.05, 60, -0.1, 0] }, -1));
};
/** musicians: k 0 drummer, k 1 piper (props are drawn by toon.ts from `hold`) */
export const musicianAt = (t: number, k: number): FrontOpts => {
  const b = Math.max(0, Math.sin(2 * Math.PI * 2.2 * t)), b2 = Math.max(0, Math.sin(2 * Math.PI * 2.2 * t + Math.PI));
  const o = k === 0
    ? toFront(P("grin", 2 * Math.sin(2 * Math.PI * 1.1 * t), { armL: [20, 0.3 - 0.12 * b, 14, 0.5 - 0.22 * b, 0], armR: [20, 0.3 - 0.12 * b2, 14, 0.5 - 0.22 * b2, 0], head: 4 * Math.sin(2 * Math.PI * 1.1 * t) }))
    : toFront(P("whistle", 3, { head: -8 + 3 * Math.sin(2 * Math.PI * 0.8 * t), armL: [16, 0.3, -2, -0.08, 0], armR: [14, 0.4, -6, 0.12, 0] }));
  return { ...o, act: { ...o.act!, hold: k === 0 ? "drum" : "pipe" } as any };
};
/** a councillor: k 0 announces with a raised hand, k 1 nods, k 2 arms folded */
export const councilAt = (t: number, k: number): FrontOpts => {
  if (k === 0) { const r = Math.min(1, t / 0.4); return toFront(mixPose(P("stern", 0, {}), P("smile", -4, { head: -4, armR: [22, -0.05, 26, -0.5, 0] }), r)); }
  if (k === 1) return toFront(P("neutral", 2, { head: 6 * Math.max(0, Math.sin(2 * Math.PI * 1.3 * t)) }, -1));
  return toFront(P("stern", 0, { armL: [14, 0.42, -16, 0.5, 0], armR: [14, 0.42, -16, 0.56, 0] }, 1));
};
/** carried / seated / slumped figures for the wagons and the night */
export const seatedAt = (t: number, k: number): FrontOpts => ({ mode: "sit", expr: k % 2 ? "exhausted" : "faint", headTilt: 14 + 3 * Math.sin(t * 1.3 + k), tilt: 4 });
export const helperAt = (t: number, side: number): FrontOpts => toFront(P("strain", side * 6, { head: side * 6, armL: side < 0 ? [10, 0.48, 12, 0.93, 0] : [26, 0.2, 40, 0.3, 0], armR: side > 0 ? [10, 0.48, 12, 0.93, 0] : [26, 0.2, 40, 0.3, 0] }));
