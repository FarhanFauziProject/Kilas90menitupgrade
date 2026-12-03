import * as M from './motion.js';

// ---------- acting layer (rig v2) ----------
// The shot says where a character stands, which way it faces (yaw, faceTo) and what its arms do.
// This layer adds what makes it feel alive: the turn relative to the camera, walking legs from the gait planner,
// heads that turn to whoever is talking, darting eyes and blinks, lip-sync with nods and brow raises on stressed
// syllables, beat gestures with the free hand, idle weight shifts and breathing.
const R2D = 180 / Math.PI, UNIT = 0.00185; // metres per design unit at scale 1
const angDiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
export const isTalk = (a) => !!(a && a.o && a.o.speaking);
const GEST = ['open', 'present', 'chop', 'open'];
export function act(a, i, f, all, st, cam) {
  const o = { ...a.o }, seed = i * 7 + 3, s = a.s || 1, U = 1 / (UNIT * s);
  const camYaw = Math.atan2(cam.x - a.x, cam.z - a.z) * R2D;
  let yaw = a.yaw;
  if (a.gait) yaw = a.gait.yaw;
  // facing someone: actors 'cheat out' toward the camera a little, like on stage, so faces stay readable
  if (yaw === undefined && a.faceTo) { const y0 = Math.atan2(a.faceTo[0] - a.x, a.faceTo[1] - a.z) * R2D; yaw = y0 + angDiff(y0, camYaw) * (a.cheat ?? 0.5); }
  if (yaw === undefined) yaw = camYaw + (o.turn || 0);
  o.turn = angDiff(camYaw, yaw);
  let headTurn = o.headTurn || 0;
  // walking: legs, arm swing, lean and the head leading the turn come from the gait planner (metres -> units)
  if (a.gait) {
    const g = a.gait, L = (x) => ({ f: x.f * U, up: x.up * U, pitch: x.pitch });
    o.legs = { L: L(g.legs.L), R: L(g.legs.R) }; o.lean = (o.lean || 0) + g.lean; o.shift = (o.shift || 0) + g.shift; headTurn += g.headTurn;
    o.arms = { L: o.arms && o.arms.L ? o.arms.L : g.arms.L, R: o.arms && o.arms.R ? o.arms.R : g.arms.R };
  }
  // attention: listeners turn to the speaker, the speaker to the nearest listener, or an authored lookAt point
  const kT = st.talkK ? st.talkK[i] : (isTalk(a) ? 1 : 0);
  let sp = -1, ks = 0; all.forEach((b, j) => { const kb = st.talkK ? st.talkK[j] : (isTalk(b) ? 1 : 0); if (j !== i && kb > ks) { ks = kb; sp = j; } });
  let look = a.lookAt, kl = 1;
  if (!look && sp >= 0) { look = [all[sp].x, all[sp].z]; kl = ks; }
  if (!look && kT > 0 && all.length > 1) { let best = -1, bd = 1e9; all.forEach((b, j) => { if (j !== i) { const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < bd) { bd = d; best = j; } } }); if (best >= 0) { look = [all[best].x, all[best].z]; kl = 0.6 * kT; } }
  let gx = 0, gy = 0;
  if (look) { const want = angDiff(yaw, Math.atan2(look[0] - a.x, look[1] - a.z) * R2D), ht = Math.max(-65, Math.min(65, want)); headTurn += ht * kl; gx = Math.max(-1, Math.min(1, (want - ht) / 35)) * kl; }
  if (a.lookCam) { const want = angDiff(yaw, camYaw), ht = Math.max(-65, Math.min(65, want)); headTurn += ht * a.lookCam; }
  o.headTurn = headTurn;
  // eyes: darting gaze and blinks unless the shot sets them
  const ey = M.eyes(f, seed, [gx, gy], { spread: kT > 0.5 ? 0.12 : 0.2 });
  if (o.gaze === undefined) o.gaze = ey.gaze;
  if (o.blink === undefined) o.blink = ey.blink;
  // speech: nods and brow raises on stressed syllables, a beat gesture with the free hand
  const em = o.emph || 0;
  if (kT > 0) {
    o.nod = (o.nod || 0) + em * 7 * kT; o.browUp = (o.browUp || 0) + em * 7 * kT;
    o.headTilt = (o.headTilt || 0) + M.noise(f / 24, seed + 2) * 3.5 * kT;
    if (!o.busy && !a.gait) {
      const side = M.nearSide(o.turn), sg = M.sideSign(side), gk = Math.min(1, em * 1.2) * kT, kind = GEST[(o.line || 0) % GEST.length];
      const cur = (o.arms && o.arms[side]) || M.ARM.rest(sg), tgt = M.ARM[kind](sg, em);
      if (!cur.ik && !tgt.ik) o.arms = { ...(o.arms || {}), [side]: M.mix(cur, tgt, gk * 0.85) };
    }
  }
  // idle life: weight shifts, small head drift, breathing (smooth noise, never the same sine twice)
  if (!a.gait) { o.shift = (o.shift || 0) + M.noise(f / 85, seed + 4) * 5; o.headTilt = (o.headTilt || 0) + M.noise(f / 70, seed + 5) * 2.2; }
  o.breathe = 0.5 + 0.5 * Math.sin(f * 0.075 + seed);
  return { ...a, o };
}

