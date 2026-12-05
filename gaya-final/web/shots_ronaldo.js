// gaya-final shots: "Gaji Ronaldo = berapa Aerox?" — 32 cuts over the edited Mangili VO (audio/words.json), one world (sets/stadion.js).
// Every shot gets the absolute time t; beats sit on the VO word times. Numbers: gaya-final/FACTS.md.
import { bikeField, headlights } from './sets/stadion.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const io = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, oc = (x) => 1 - Math.pow(1 - clamp(x), 3), ic = (x) => Math.pow(clamp(x), 3);
const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const cam = (A, B, k, roll = 0) => ({ pos: L3(A.pos, B.pos, k), look: L3(A.look, B.look, k), fov: lerp(A.fov, B.fov, k), roll });
const pop = (x) => { x = clamp(x); return x < 0.6 ? oc(x / 0.6) * 1.12 : 1.12 - 0.12 * io((x - 0.6) / 0.4); };   // 0 -> 1.12 -> 1
const breathe = (t) => 3 * Math.sin(t * 2 * Math.PI * 0.7);
const D2R = Math.PI / 180;

// ---------- cast positions (metres) ----------
const HERO = { x: -0.4, z: -1.55, face: -30 };     // the display Aerox in the plaza, right next to him
const RON = { x: 0.75, z: -0.9 };                    // Ronaldo beside it
const BAY = -45;                                     // parked bikes stand at 45 degrees in their bays
const TP = { x: 150, z: -30 }, BOXZ = TP.z - 52.5;   // training pitch, north goal line
const ROAD = 150;                                    // toll-road median z
const ron = (o) => ({ id: 'ron', kind: 'rona', x: RON.x, z: RON.z, view: 'front', ex: 'neutral', ...o });
const bike = (o) => ({ id: 'hero', kind: 'motor', x: HERO.x, z: HERO.z, face: HERO.face, view: 'tq_left', ...o });
const PLAZA = { set: 'stadion', shadow: { ext: 14, c: [0.3, -1.5] } };
// "screen shot": Ronaldo full figure in the lower half (head ~900 px, feet ~1720 px), the giant screen above him (centre ~545 px)
const SCR = (dx = 0, d = 4.55, fov = 54, dy = 0) => ({ pos: [RON.x - 0.6 + dx, 0.95 + dy, RON.z + d], look: [0.15 + dx * 0.3, 5.9 + dy, -30], fov });
// reverse angle (camera north of him, sunset side behind): full figure, his face high, the subtitle on his legs
const REV = (dx = 0, d = 3.7, y = 1.02, fov = 40) => ({ pos: [RON.x - 0.25 + dx, y, RON.z - d], look: [RON.x + dx * 0.2, y - 0.04, RON.z], fov });
const ROW15 = [[1.75, -2.0], [-1.95, -2.0], [2.5, -2.0], [-2.7, -2.0], [3.25, -2.0], [-3.45, -2.0], [0, -7], [0.75, -7], [-0.75, -7], [1.5, -7], [-1.5, -7], [2.25, -7], [-2.25, -7], [3.0, -7], [-3.0, -7]];

// ---------- fields of parked Aerox (built once) ----------
export function buildFields(S) {
  const F = S.userData.fields, add = (name, pts, view, yaw, o) => { const m = bikeField(S, name, pts, view, yaw, o); if (m) { m.visible = false; F[name] = m; } };
  add('row', ROW15.slice(1).map(([x, z]) => [x, z]), 'tq_left', 4 * D2R, { shadowYaw: BAY * D2R });   // bikes 3..15 of the hour (1 = hero, 2 = the drop)
  const plaza = [];
  for (const z of [-2, -7, -12, -17, -22]) for (let i = 0; i < 80; i++) { const x = -29.625 + i * 0.75; if (z === -2 && x > -1.5 && x < 1.3) continue; plaza.push([x, z]); }
  plaza.sort((a, b) => (Math.abs(a[1]) - Math.abs(b[1])) || (Math.abs(a[0]) - Math.abs(b[0])));
  add('plaza', plaza.slice(0, 372), 'tq_left', 10 * D2R, { shadowYaw: BAY * D2R });
  const boxp = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 53; c++) boxp.push([TP.x - 19.5 + c * 0.75, BOXZ + 1.0 + r * 2.0]);
  add('box', boxp.slice(0, 372), 'tq_left', 0, { shadowYaw: BAY * D2R });
  const q = []; for (let i = 0; i < 1100; i++) q.push([-40 + i * 1.98, ROAD + 6.8]);
  add('queue', q.slice(0, 380), 'side_left', 0, { shadowYaw: Math.PI / 2 });
  add('queueF', q, 'front', -Math.PI / 2, { shadowYaw: Math.PI / 2, emi: 0.55 }); if (F.queueF) F.queueF.add(headlights(q, { dx: -0.2, y: 0.72, size: 0.6 }));
}

const SH = [];
const shot = (id, t0, t1, fn) => SH.push({ id, t0, t1, fn });

// ===== HOOK (0 - 4.7) =====
// C01 cover: Ronaldo presents the Aerox, the screen states the promise
const COVER = { pos: [0.25, 1.3, 2.35], look: [0.0, 2.6, -30], fov: 60 }, C01END = { pos: [0.3, 0.5, 4.4], look: [0.1, 3.6, -30], fov: 55 };
shot('C01', 0, 1.7, (t) => { const k = io(clamp((t - 0.12) / 0.66)), d = clamp((t - 0.78) / 0.92);
  return { ...PLAZA, cam: k < 1 ? cam(COVER, C01END, k) : cam(C01END, { ...C01END, pos: [0.36, 0.52, 4.2] }, io(d)), led: { mode: 'hook' }, dof: { cinf: 1.2 },
    ov: t < 0.8 ? { noSub: true } : undefined,   // frame 0 = clean cover; "GAJI RONALDO" is on the screen, the subtitle starts at "bisa beli"
    actors: [bike(), ron({ view: 'r45m', ex: 'smile', lean: -3, bob: breathe(t), armL: { at: [168, 612], hand: 'fist', bend: 1.4, roll: 90 }, armR: { at: [720, 520], hand: 'point', bend: 0.4 } })] }; });
// C02 the bike, low and close (screen out of frame)
shot('C02', 1.7, 3.62, (t) => { const k = io((t - 1.7) / 1.92);
  return { ...PLAZA, cam: cam({ pos: [0.46, 0.53, 1.02], look: [-0.4, 0.37, -1.55], fov: 38 }, { pos: [0.35, 0.55, 0.71], look: [-0.4, 0.4, -1.55], fov: 37 }, k), led: { mode: 'hook' }, dof: { cinf: 4 },
    actors: [bike()] }; });
// C03 "Bahkan kurang!" — punch-in, smug, thumbs up (reverse angle)
shot('C03', 3.62, 4.66, (t) => { const k = oc((t - 3.62) / 0.35);
  return { ...PLAZA, cam: cam(REV(0.1, 3.0, 1.45, 40), REV(0.12, 2.35, 1.5, 36), k), kick: { f: 2, amp: 0.012 }, dof: { cinf: 6 },
    actors: [ron({ ex: 'smug', head: -5, bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [470, 300], hand: 'thumb', bend: 1.2, roll: 8 } })] }; });

// ===== CTA (4.7 - 7.9) =====
// C04 "Tebak dulu: setahun dapat berapa motor?" — he points up at the screen
shot('C04', 4.66, 6.3, (t) => { const k = io((t - 4.66) / 1.64);
  return { ...PLAZA, cam: cam(SCR(0.6, 4.9, 55), SCR(0.45, 4.4, 54), k), led: { mode: 'tebak' }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ ex: 'shout', bob: breathe(t), armL: { at: [70, 600], hand: 'open' }, armR: { at: [540, 110], hand: 'point', bend: 0.5 } })] }; });
// C05 "Tulis di komentar." — a comment bubble types itself next to him, he points at it (reverse angle)
shot('C05', 6.3, 7.9, (t) => { const k = io((t - 6.3) / 1.6), tp = clamp((t - 6.45) / 1.1);
  return { ...PLAZA, cam: cam(REV(0, 4.1, 1.05, 42), REV(0.05, 3.7, 1.07, 41), k), dof: { cinf: 3 },
    fx: [{ kind: 'comment', key: 'cmt', size: 0.56, aspect: 0.62, k: tp, txt: 'setahun = ... aerox?', cp: [0.12, 0.66, 2.6], s: pop((t - 6.32) / 0.3) }],
    actors: [ron({ ex: 'smile', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [560, 130], hand: 'point', bend: 0.5 } })] }; });

// ===== SALARY (7.9 - 15.95) =====
// C06 "Gaji pokoknya di Al Nassr dilaporkan" — the payslip (reverse angle, full figure)
shot('C06', 7.9, 9.95, (t) => { const k = io((t - 7.9) / 2.05), up = oc((t - 7.9) / 0.35);
  return { ...PLAZA, cam: cam(REV(0.15, 3.9, 1.0, 41), REV(0.12, 3.5, 1.0, 40), k), dof: { cinf: 3 },
    actors: [ron({ ex: 'smile', bob: breathe(t), hold: { kind: 'slip', at: [279, lerp(610, 480, up)], mid: true }, armL: { at: [128, lerp(770, 640, up)], hand: 'fist', roll: 90 }, armR: { at: [430, lerp(770, 640, up)], hand: 'fist', roll: -90 } })] }; });
// C07 "dua ratus delapan juta euro setahun" — over his shoulder up at the screen
shot('C07', 9.95, 12.2, (t) => { const k = io((t - 9.95) / 2.25);
  return { ...PLAZA, cam: cam({ pos: [1.5, 0.85, 1.6], look: [0.2, 10.5, -30], fov: 56 }, { pos: [1.35, 1.15, 1.35], look: [0.1, 12.0, -30], fov: 54 }, k), led: { mode: 'gaji' },
    actors: [bike(), ron({ view: 'back', x: 0.95, z: -0.55, bob: breathe(t) })] }; });
// C08 "Pakai kurs minggu ini," — the plaza at golden hour, the screen shows the rate
shot('C08', 12.2, 13.95, (t) => { const k = io((t - 12.2) / 1.75), roll = clamp((t - 12.35) / 0.7);
  return { ...PLAZA, shadow: { ext: 16, c: [1.5, 0] }, cam: cam({ pos: [2.75, 1.2, 4.9], look: [-1.5, 8.2, -30], fov: 54 }, { pos: [2.6, 1.25, 4.6], look: [-1.4, 8.4, -30], fov: 54 }, k),
    led: { mode: 'kurs1', roll: Math.round(roll * 20) / 20 }, dof: { cinf: 0.8 },
    actors: [ron({ view: 'r45m', x: 2.7, z: 1.57, ex: 'neutral', head: -4, bob: breathe(t), armL: { at: [90, 600], hand: 'open' }, armR: { at: [700, 150], hand: 'point', bend: 0.45 } })] }; });
// C09 "sekitar empat koma dua triliun rupiah" — fists up under the number
shot('C09', 13.95, 15.95, (t) => { const k = io((t - 13.95) / 2.0), up = oc((t - 14.05) / 0.3);
  return { ...PLAZA, cam: cam(SCR(-0.2, 4.8, 55), SCR(-0.1, 4.3, 54), k), kick: { f: 3, amp: 0.01 }, led: { mode: 'kurs' }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ ex: 'shout', bob: breathe(t) + 16 * up, armL: { at: [lerp(70, 30, up), lerp(590, 150, up)], hand: 'fist', bend: 0.7 }, armR: { at: [lerp(490, 530, up), lerp(590, 150, up)], hand: 'fist', bend: 0.7 } })] }; });

// ===== PRICE (15.95 - 20.3) =====
// C10 "Aerox Alpha paling murah, harga resmi Jakarta:" — dolly past the bike, he points at the tag on the mirror
const TAGP = [-0.605, 0.94, -1.26];
shot('C10', 15.95, 18.65, (t) => { const k = io((t - 15.95) / 2.7);
  return { ...PLAZA, cam: cam({ pos: [1.3, 2.5, 3.2], look: [-0.2, 0.95, -1.7], fov: 50 }, { pos: [0.9, 2.55, 2.9], look: [-0.25, 0.9, -1.8], fov: 50 }, k), dof: { cinf: 2.5 },
    fx: [{ kind: 'tag', key: 'tag', size: 0.34, aspect: 0.5, txt: 'Rp 30,7 JT|OTR JAKARTA', p: TAGP, roll: 0.15 * Math.sin(t * 4.2) }],
    actors: [bike(), ron({ view: 'r45m', x: 0.3, z: -1.35, ex: 'smile', bob: breathe(t), armL: { at: [90, 600], hand: 'open' }, armR: { at: [760, 430], hand: 'point', bend: 0.4 } })] }; });
// C11 "tiga puluh koma tujuh juta" — the tag fills the frame, still swinging
shot('C11', 18.65, 20.3, (t) => { const k = io((t - 18.65) / 1.65);
  return { ...PLAZA, cam: cam({ pos: [-0.25, 0.9, -0.35], look: [TAGP[0], 0.84, TAGP[2]], fov: 40 }, { pos: [-0.33, 0.89, -0.47], look: [TAGP[0], 0.83, TAGP[2]], fov: 38 }, k), dof: { cinf: 5, focus: 0.95 },
    fx: [{ kind: 'tag', key: 'tag', size: 0.34, aspect: 0.5, txt: 'Rp 30,7 JT|OTR JAKARTA', p: TAGP, roll: 0.12 * Math.sin(t * 4.2 + 1) }],
    actors: [bike()] }; });

// ===== DIVISION (20.3 - 24.3) =====
// C12 "Tinggal dibagi." — whip up to the screen: Rp 4,17 T / Rp 30,7 JT
shot('C12', 20.3, 21.2, (t) => { const k = oc((t - 20.3) / 0.4), b = clamp((t - 20.45) / 0.5);
  return { ...PLAZA, mb: 0.8, cam: cam({ pos: [2.6, 1.0, 4.0], look: [16, 5.0, -30], fov: 54 }, SCR(0.4, 4.7, 55), k, lerp(-8, 0, k)), led: { mode: 'bagi', b: Math.round(b * 10) / 10 }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ ex: 'smile', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [540, 110], hand: 'point', bend: 0.5 } })] }; });
// C13 "Satu Aerox..." — the timer runs (time-lapse), Ronaldo looks up at it
shot('C13', 21.2, 22.4, (t) => { const k = io((t - 21.2) / 1.2), sec = Math.round(232 * oc(clamp((t - 21.2) / 1.06)));
  return { ...PLAZA, cam: cam(SCR(0.2, 4.9, 55), SCR(0.15, 4.5, 54), k), led: { mode: 'timer', sec, ding: t >= 22.26 }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ view: 'r45m', ex: 'neutral', head: -6, hy: -6, bob: breathe(t) })] }; });
// C14 "tiap tiga menit lima puluh dua detik." — 03:52, TING: a second Aerox drops into the bay behind him
shot('C14', 22.4, 24.3, (t) => { const k = io((t - 22.4) / 1.9), sec = 232, td = 22.7, fall = clamp((t - td + 0.28) / 0.28);
  const y = t < td - 0.28 ? 6 : 6 * (1 - ic(fall)), land = t >= td;
  return { ...PLAZA, cam: cam(SCR(0.35, 5.4, 56, 0.1), SCR(0.3, 5.0, 55, 0.1), k), kick: land ? { f: Math.round((td - 22.4) * 30), amp: 0.022 } : null,
    led: { mode: 'timer', sec, ding: true }, dof: { cinf: 1.2 },
    fx: land ? [{ kind: 'softdust', key: 'drop', size: 2.0, k: clamp((t - td) / 0.55), p: [1.75, 0.05, -1.6] }] : [],
    actors: [bike(), ...(t > td - 0.28 ? [{ id: 'drop', kind: 'motor', x: 1.75, z: -2.0, face: BAY, y, view: 'tq_left' }] : []),
      ron({ ex: land ? 'kaget' : 'neutral', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: land ? { at: [600, 430], hand: 'point', bend: 0.6 } : { at: [490, 590], hand: 'open' } })] }; });

// ===== HOUR / DAY (24.3 - 31.4) =====
// C15 "Sejam? Lima belas motor lebih." — the bays around him fill, the screen counts to 15
shot('C15', 24.3, 26.2, (t) => { const k = io((t - 24.3) / 1.9), n = Math.floor(13 * clamp((t - 24.32) / 0.5));
  return { ...PLAZA, shadow: { ext: 16, c: [0, -4] }, cam: cam({ pos: [0.5, 1.9, 6.8], look: [0.1, 5.2, -30], fov: 56 }, { pos: [0.4, 2.1, 6.1], look: [0.1, 5.4, -30], fov: 56 }, k),
    led: { mode: 'jam', n: Math.min(15, n + 2) }, fields: { row: Math.max(0, n) }, dof: { cinf: 0.8 },
    actors: [bike(), { id: 'drop', kind: 'motor', x: 1.75, z: -2.0, face: BAY, view: 'tq_left' },
      ron({ ex: 'smile', bob: breathe(t), armL: { at: [-60, 430], hand: 'open', roll: -25 }, armR: { at: [620, 430], hand: 'open', roll: 25 } })] }; });
// C16 "Sehari? 372." — the training pitch: the penalty box fills (time-lapse), the board counts
shot('C16', 26.2, 28.4, (t) => { const k = io((t - 26.2) / 2.2), n = Math.round(372 * oc(clamp((t - 26.2) / 0.56)));
  return { set: 'stadion', shadow: { ext: 30, c: [TP.x, BOXZ + 9] }, cam: cam({ pos: [TP.x + 0.2, 2.6, BOXZ + 24.3], look: [TP.x - 0.1, 0.9, BOXZ - 5], fov: 50 }, { pos: [TP.x + 0.4, 3.1, BOXZ + 23.1], look: [TP.x - 0.1, 0.6, BOXZ - 5], fov: 50 }, k),
    fields: { box: Math.max(1, n) }, board: { txt: `1 HARI = ${n} AEROX` }, actors: [] }; });
// C17 "Kotak penalti hampir penuh!" — crane up: 372 bikes, the last row still empty; Ronaldo at the arc
shot('C17', 28.4, 29.95, (t) => { const k = io((t - 28.4) / 1.55);
  return { set: 'stadion', shadow: { ext: 32, c: [TP.x, BOXZ + 10] }, cam: cam({ pos: [TP.x + 7.6, 2.45, BOXZ + 30.5], look: [TP.x, -6.2, BOXZ - 5], fov: 50 }, { pos: [TP.x + 7.5, 2.3, BOXZ + 30], look: [TP.x, -6.36, BOXZ - 5], fov: 50 }, k), dof: { cinf: 0.6 },
    fields: { box: 372 }, board: { txt: '1 HARI = 372 AEROX' }, actors: [ron({ x: TP.x + 7.0, z: BOXZ + 26.0, view: 'r45m', ex: 'kaget', sweat: true, bob: breathe(t), armL: { at: [90, 600], hand: 'open' }, armR: { at: [690, 360], hand: 'point', bend: 0.4 } })] }; });
// C18 "Siuuuu!" — ready, jump + spin, land arms out in front of the full box
shot('C18', 29.95, 31.05, (t) => { const u = t - 29.95, k = io(u / 1.1), J0 = 0.1, J1 = 0.5;
  let view = 'ready', y = 0, spin = 1;
  if (u >= J0 && u < J1) { const j = (u - J0) / (J1 - J0); y = 1.0 * Math.sin(Math.PI * j); const a = Math.PI * 2 * io(j); spin = Math.cos(a); view = (a > Math.PI / 2 && a < Math.PI * 1.5) ? 'back' : (j < 0.5 ? 'jump' : 'siuu'); }
  else if (u >= J1) view = 'siuu';
  const land = u >= J1;
  return { set: 'stadion', shadow: { ext: 24, c: [TP.x, BOXZ + 14] }, cam: cam({ pos: [TP.x + 1.2, 0.95, BOXZ + 22.5], look: [TP.x - 0.4, 2.0, BOXZ + 10], fov: 56 }, { pos: [TP.x + 1.1, 0.9, BOXZ + 21.9], look: [TP.x - 0.4, 2.1, BOXZ + 10], fov: 57 }, k),
    kick: land ? { f: Math.round(J1 * 30), amp: 0.03 } : null, flash: land ? 0.22 * (1 - clamp((u - J1) / 0.2)) : 0,
    fields: { box: 372 }, board: { txt: 'SIUUU!', col: '#ffffff' }, dof: { cinf: 1.2 },
    actors: [ron({ x: TP.x + 0.3, z: BOXZ + 18.5, view, y, spin: Math.max(0.38, Math.abs(spin)), sq: view === 'ready' ? 0.93 : 1 })] }; });   // never mirrored (the 7 stays readable), never thinner than 38 % (he never vanishes edge-on)

// ===== YEAR (31.4 - 37.25) =====
// C19 "Setahun? Seratus tiga puluh lima ribu Aerox." — the screen, Ronaldo hands on head
shot('C19', 31.05, 33.75, (t) => { const k = io((t - 31.05) / 2.7), n = Math.round(135753 * oc(clamp((t - 31.08) / 0.64)));
  return { ...PLAZA, cam: cam(SCR(0.3, 4.9, 55), SCR(0.25, 4.3, 54), k), led: { mode: 'tahun', n }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ ex: 'kaget', sweat: true, bob: breathe(t), armL: { at: [100, 120], hand: 'open', bend: 0.9, roll: 160 }, armR: { at: [460, 120], hand: 'open', bend: 0.9, roll: -160 } })] }; });
// C20 "Diparkir rapat," — the training pitch packed edge to edge, seen from the sky
shot('C20', 33.75, 35.0, (t) => { const u = clamp((t - 33.75) / 0.55), k = io(u), h = 18 * Math.pow(190 / 18, k);   // altitude grows exponentially = steady zoom-out
  return { set: 'stadion', mb: 0, look: { fog: ['#f0b890', 500, 5000] }, shadow: { ext: 80, c: [TP.x, TP.z] },
    cam: { pos: [TP.x + lerp(2, 0, k), h, lerp(TP.z + 34, TP.z + 8, k)], look: [TP.x, 0, lerp(TP.z + 22, TP.z - 16, k)], fov: 50 },
    tpCarpet: true, board: { txt: '1 LAPANGAN = 4.760 MOTOR' }, actors: [] }; });
// C21 "butuh dua puluh delapan lapangan bola lebih." — the desert grid fills pitch after pitch
shot('C21', 35.0, 37.25, (t) => { const k = io((t - 35.0) / 2.25), n = 28.5 * oc(clamp((t - 35.0) / 0.3));   // all 28,5 full before "28" shows (35.32)
  return { set: 'stadion', mb: 0, look: { fog: ['#f0b890', 2500, 12000] }, shadow: { ext: 450, c: [1050, -700] }, cam: cam({ pos: [1040, 820, -560], look: [1040, 0, -702], fov: 52 }, { pos: [1060, 820, -560], look: [1060, 0, -702], fov: 52 }, k),
    grid: n, subY: 1246, logo: false, actors: [] }; });

// ===== TOLL ROAD (37.25 - 45.55) =====
// C22 "Dijejer di jalan tol," — tracking shot: Ronaldo rides past the queue
shot('C22', 37.25, 39.3, (t) => { const u = t - 37.25, x = 8 - 7.0 * u;
  return { set: 'stadion', shadow: { ext: 16, c: [x, ROAD + 9] }, mb: 0.25,
    cam: { pos: [x - 0.35, 1.2, ROAD + 15.2], look: [x - 0.25, 0.53, ROAD + 9.0], fov: 46 }, dof: { cinf: 1.2 },
    actors: [{ id: 'ride', kind: 'motor', x, z: ROAD + 10.4, face: -90, view: 'side_left', rider: true, roll: x - 8, bob: 2 * Math.sin(u * 22) }] }; });
// C23 "antreannya 269 kilometer." — low aerial along the line of headlights to the horizon
shot('C23', 39.3, 41.5, (t) => { const k = io((t - 39.3) / 2.2);
  return { set: 'stadion', look: { fog: ['#f0b890', 300, 4500] }, shadow: { ext: 80, c: [10, ROAD + 7] }, mb: 0.35, cam: cam({ pos: [-47.5, 1.15, ROAD + 8.0], look: [300, 0.3, ROAD + 6.0], fov: 46 }, { pos: [55, 2.4, ROAD + 8.9], look: [900, 0.2, ROAD + 6.6], fov: 46 }, ic(clamp((t - 39.3) / 2.2)) * 0.85 + 0.15 * io(clamp((t - 39.3) / 2.2))),
    fields: { queueF: true }, actors: [] }; });
// C24 "Lebih dari dua kali Tol Cipali." — the gantry sign, the queue coming at us, Ronaldo points up at it
shot('C24', 41.5, 43.45, (t) => { const k = io((t - 41.5) / 1.95);
  return { set: 'stadion', shadow: { ext: 30, c: [-70, ROAD + 10] }, cam: cam({ pos: [-91.0, 1.25, ROAD + 8.7], look: [-60.2, 1.7, ROAD + 8.6], fov: 55 }, { pos: [-90.0, 1.25, ROAD + 8.6], look: [-60.2, 1.67, ROAD + 8.6], fov: 55 }, k),
    fields: { queueF: true }, dof: { cinf: 0.8 },
    actors: [ron({ x: -85.0, z: ROAD + 9.3, ex: 'shout', bob: breathe(t), armL: { at: [-30, 130], hand: 'point', bend: 0.5 }, armR: { at: [480, 590], hand: 'open' } })] }; });
// C25 "Dan itu... baru gaji pokok." — roadside, the payslip again, a wink
const RS = { x: -20, z: ROAD + 12.6 };
shot('C25', 43.45, 45.55, (t) => { const k = io((t - 43.45) / 2.1);
  return { set: 'stadion', shadow: { ext: 14, c: [RS.x, RS.z] }, cam: cam({ pos: [RS.x + 0.25, 1.02, RS.z + 3.25], look: [RS.x, 0.98, RS.z], fov: 40 }, { pos: [RS.x + 0.15, 1.02, RS.z + 2.95], look: [RS.x, 0.98, RS.z], fov: 40 }, k),
    led: { mode: 'gaji' }, fields: { queue: true }, dof: { cinf: 4 },
    actors: [ron({ x: RS.x, z: RS.z, ex: 'smug', bob: breathe(t), hold: { kind: 'slip', at: [279, 480], mid: true }, armL: { at: [128, 640], hand: 'fist', roll: 90 }, armR: { at: [430, 640], hand: 'fist', roll: -90 } })] }; });

// ===== ENDING (45.55 - 58.4) =====
// C26 "Belum bonus." — back at the plaza screen, a shrug
shot('C26', 45.55, 46.68, (t) => { const k = oc((t - 45.55) / 0.5);
  return { ...PLAZA, cam: cam(SCR(0.5, 4.8, 55), SCR(0.4, 4.4, 54), k), led: { mode: 'bonus' }, dof: { cinf: 1.5 },
    actors: [bike(), ron({ ex: 'smile', head: 8, bob: breathe(t), armL: { at: [-40, 270], hand: 'open', roll: -35 }, armR: { at: [600, 270], hand: 'open', roll: 35 } })] }; });
// C27 "Kalau gaji sehari Ronaldo jadi punyamu," — he dangles the key at us (reverse angle)
shot('C27', 46.68, 48.85, (t) => { const k = io((t - 46.68) / 2.17), sw = Math.sin(t * 5) * 6;
  return { ...PLAZA, cam: cam(REV(-0.1, 3.0, 1.3, 40), REV(-0.08, 2.6, 1.32, 38), k), dof: { cinf: 5 },
    actors: [ron({ ex: 'smile', bob: breathe(t), hold: { kind: 'key', at: [480, 175], rot: sw, s: 1.5 }, armL: { at: [70, 590], hand: 'open' }, armR: { at: [478, 210], hand: 'fist', bend: 0.9 } })] }; });
// C28 "tiga ratus tujuh puluh dua Aerox mau buat apa?" — crane up: the plaza full of Aerox, the poll on the screen
shot('C28', 48.85, 51.35, (t) => { const k = io((t - 48.85) / 2.5);
  return { ...PLAZA, shadow: { ext: 40, c: [0, -10] }, cam: cam({ pos: [0.5, 1.3, 7.6], look: [0.1, 6.7, -30], fov: 56 }, { pos: [0.6, 1.5, 7.2], look: [0.1, 7.0, -30], fov: 56 }, k),
    led: { mode: 'poll', hi: -1 }, fields: { plaza: true }, dof: { cinf: 0.8 },
    subY: 940, actors: [bike(), ron({ z: 2.0, ex: 'smile', lean: 2, bob: breathe(t), armL: { at: [-30, 120], hand: 'point', bend: 0.5 }, armR: { at: [392, 612], hand: 'fist', bend: 1.4, roll: -90 } })] }; });
// C29 - C31 the options light up as they are read
shot('C29', 51.35, 52.85, (t) => { const k = io((t - 51.35) / 1.5);
  return { ...PLAZA, cam: cam(SCR(0.25, 4.9, 55), SCR(0.2, 4.5, 54), k), led: { mode: 'poll', hi: 0 }, fields: { plaza: true }, dof: { cinf: 1.2 },
    actors: [bike(), ron({ view: 'r45m', ex: 'smile', bob: breathe(t), armL: { at: [90, 600], hand: 'open' }, armR: { at: [600, 160], hand: 'point', bend: 0.4 } })] }; });
shot('C30', 52.85, 54.05, (t) => { const k = io((t - 52.85) / 1.2);
  return { ...PLAZA, cam: cam(SCR(0.7, 4.9, 55), SCR(0.6, 4.5, 54), k), led: { mode: 'poll', hi: 1 }, fields: { plaza: true }, dof: { cinf: 1.2 },
    actors: [bike(), ron({ ex: 'smile', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [610, 330], hand: 'thumb', bend: 1.0, roll: 8 } })] }; });
shot('C31', 54.05, 55.85, (t) => { const k = io((t - 54.05) / 1.8);
  return { ...PLAZA, cam: cam(SCR(0.1, 4.8, 55), SCR(0.05, 4.35, 54), k), led: { mode: 'poll', hi: 2 }, fields: { plaza: true }, dof: { cinf: 1.2 },
    actors: [bike(), ron({ ex: 'shout', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [540, 110], hand: 'point', bend: 0.5 } })] }; });
// C32 "Jawab di komentar!" + end: all options + follow, thumbs up, slow pull back
shot('C32', 55.85, 58.4, (t) => { const k = io((t - 55.85) / 2.55);
  return { ...PLAZA, cam: cam(SCR(0, 4.4, 54), SCR(0.2, 5.6, 56, 0.2), k), led: { mode: 'poll', hi: 'all', follow: true }, fields: { plaza: true }, dof: { cinf: 1.2 },
    actors: [bike(), ron({ ex: 'smile', bob: breathe(t), armL: { at: [70, 590], hand: 'open' }, armR: { at: [470, 300], hand: 'thumb', bend: 1.2, roll: 8 } })] }; });

export function buildShots() {
  return SH.map((s) => ({ id: s.id, dur: s.t1 - s.t0, fn: (u, f, t) => s.fn(t) }));
}
