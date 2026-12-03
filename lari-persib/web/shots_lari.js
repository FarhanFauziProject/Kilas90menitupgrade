// Shot list for "1 Laga Persib = Lari Sampai Mana?" — every cut follows the narration (audio/vo.wav, words.json).
import * as M from './motion.js';

export function buildShots({ C, PLACES, proj, hXZ, PERSIB }) {
  const { clamp, lerp, ease } = M;
  const L3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const hh = (lf, a = 0.012) => [Math.sin(lf * 0.031) * a, Math.sin(lf * 0.047 + 1) * a * 0.7, 0];
  const mv = (p0, p1, l0, l1, t, o = {}) => { const e = (o.ease || ease.io)(t), d = hh(o.lf || 0, o.hand ?? 0.012); return { pos: L3(p0, p1, e).map((v, i) => v + d[i] * (o.handK || 1)), look: L3(l0, l1, e), fov: lerp(o.fov0 || o.fov || 40, o.fov1 || o.fov || 40, e), roll: o.roll || 0, near: o.near, far: o.far }; };
  const P = (k) => proj(...PLACES[k]);
  const R = M.ARM, AK = (t, sd, K) => M.armKeys(C.armFK, t, sd, K), PEN = C.pen;

  // ---------- cast: Persib home kit (blue, our own drawing, no maker marks) ----------
  const num = (n, col = '#ffffff') => { const f = (g, x, y, k) => { g.save(); g.translate(x, y + 30); g.scale(Math.max(0.35, k), 1); g.font = '900 120px Anton, Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#1c120e'; g.strokeText(String(n), 0, 0); g.fillStyle = col; g.fillText(String(n), 0, 0); g.restore(); g.textBaseline = 'alphabetic'; }; f.id = 'n' + n; return f; };
  const kit = { outfit: 'tee', top: '#1f4fa8', shorts: '#173f94', pants: '#173f94', socks: '#1f4fa8', shoes: '#f2f2ee', crest: PERSIB };
  const pl = (n, skin, hair, extra = {}) => ({ ...kit, skin, hair, logo: num(n), ...extra });
  const CAST = {
    bek: pl(5, '#c98d6b', { style: 'buzz', col: '#1d1410' }, { build: 1.15 }),
    gel: pl(8, '#e2a982', { style: 'short', col: '#2a1b14' }),
    sayap: pl(2, '#8d5a3c', { style: 'curly', col: '#1d1410' }),
    striker: pl(9, '#dfa47c', { style: 'spiky', col: '#2a1b14' }),
    p7: pl(7, '#e8b58f', { style: 'slick', col: '#3a2a20' }), p10: pl(10, '#b07a55', { style: 'short', col: '#1d1410' }),
    p14: pl(14, '#eab58e', { style: 'curtains', col: '#3a2a20' }), p23: pl(23, '#c98d6b', { style: 'buzz', col: '#2a1b14' }),
    p11: pl(11, '#8d5a3c', { style: 'short', col: '#1d1410' }), p17: pl(17, '#e2a982', { style: 'spiky', col: '#3a2a20' }),
    kiper: { ...kit, top: '#2fa84f', shorts: '#1c1c1c', pants: '#1c1c1c', socks: '#2fa84f', skin: '#d9a27a', hair: { style: 'short', col: '#1d1410' }, logo: num(1) },
  };
  const TEAM = ['bek', 'gel', 'sayap', 'striker', 'p7', 'p10', 'p14', 'p23', 'p11', 'p17'];
  // running = the gait planner with long strides, high knees, pumping arms and a forward lean
  const run = (t, t0, t1, P0, P1, o = {}) => { const w = M.walk(t, t0, t1, P0, P1, { step: o.step ?? 0.8, lift: o.lift ?? 0.22, acc: o.acc ?? 0.08, ...o });
    for (const s of ['L', 'R']) { const a = w.arms[s]; w.arms[s] = { ...a, fwd: a.fwd * 2.4, bend: 70 + Math.max(0, a.fwd) * 0.6, out: 12 }; } w.lean += 8 * w.vrel; return w; };

  const S = [];
  const shot = (id, dur, fn) => S.push({ id, dur, fn });
  const X = 52.5, BOARD = [-108.5, 22, 0], OX = -20;

  // 1 "Satu laga Persib." — GBLA full house, kick-off, slow push in; cover title
  shot('S01', 1.55, (t, lf) => ({ set: 'gbla', state: { board: { big: '0-0', logo: true } },
    cam: mv([3.4, 1.15, 6.4], [2.9, 1.2, 5.6], [0.7, 1.75, -0.4], [0.7, 1.8, -0.4], t, { lf, fov: 50 }), dof: { cinf: 3 },
    state: { board: { big: '0-0', logo: true }, ball: [0.25, 0.11, 0.9] },
    actors: [{ o: { ...CAST.striker, expr: t < 0.45 ? 'determined' : 'grin', arms: { R: AK(t, 1, [[0.3, R.rest()], [0.45, R.point(1, 20)], [1, R.point(1, 25)]]) } }, x: 0.55, z: 1.2, yaw: 20, lookCam: 0.7 },
      { o: { ...CAST.gel, expr: 'smile', arms: { L: R.clap(-1, Math.abs(Math.sin(lf * 0.45))), R: R.clap(1, Math.abs(Math.sin(lf * 0.45))) }, busy: true }, x: -0.55, z: -0.2, yaw: 40 },
      { o: { ...CAST.p10, expr: 'determined', arms: { L: R.hips(-1), R: R.hips(1) }, busy: true }, x: 1.6, z: -1.6, yaw: -20 }, { o: { ...CAST.kiper }, x: -40, z: 0, yaw: 90 }],
    ov: { cover: 0 } }));
  // 2 "Sembilan puluh menit." — the scoreboard clock runs to 90:00
  shot('S02', 1.2, (t, lf) => { const m = Math.min(90, Math.floor(ease.in(t) * 92)); return { set: 'gbla', state: { board: { big: `${String(m).padStart(2, '0')}:00`, logo: true, size: 230 } },
    cam: mv([-62, 20, 3], [-66, 20.5, 2], [...BOARD], [...BOARD], t, { lf, fov: 34 }) }; });
  // 3 "Kalau semua langkah pemainnya" — a midfielder sprints at us, camera low on the grass
  shot('S03', 1.3, (t, lf) => { const w = run(t, -0.15, 1.15, [-16, 1], [-1, 3]); return { set: 'gbla',
    cam: { pos: [w.x + 4.2, 0.55, w.z + 2.4], look: [w.x - 0.4, 1.15, w.z], fov: 46 }, actors: [{ o: { ...CAST.gel, expr: 'determined' }, x: w.x, z: w.z, gait: w }, { o: { ...CAST.sayap }, x: -10, z: -6, gait: run(t, 0, 1, [-22, -7], [-12, -4]) }], dof: { cinf: 5 } }; });
  // 4 "disambung jadi satu garis," — top view: ten paths draw themselves on the pitch
  shot('S04', 1.8, (t, lf) => ({ set: 'gbla', state: { paths: ease.out(seg(t, 0, 0.85)) },
    cam: mv([0, 120, 26], [0, 105, 18], [0, 0, 0], [0, 0, 0], t, { lf, fov: 46 }),
    ov: { pills: [{ text: '10 PEMAIN', y: 380, k: seg(t, 0.05, 1) }] } }));
  // 5 "sampai mana?" — outside: the line shoots out of the stadium towards the north-west
  shot('S05', 1.1, (t, lf) => ({ set: 'gbla', state: { line: lerp(0.02, 0.55, ease.out(t)) },
    cam: mv([230, 150, 300], [205, 170, 270], [-10, 10, 0], [-90, 40, -60], t, { lf, fov: 50 }) }));
  // 6 "Tebak dulu, Purwakarta," — the map: GBLA, then pin A
  const G0 = P('gbla'), MN = P('monas'), PW = P('purwakarta'), BK = P('bekasi'), S1 = P('stop1');
  const dirJ = [(MN[0] - G0[0]) / 131, (MN[1] - G0[1]) / 131];          // unit-ish vector GBLA -> Monas on the map
  const behind = (p, back, up, side = 0) => [p[0] - dirJ[0] * back + dirJ[1] * side, up, p[1] - dirJ[1] * back - dirJ[0] * side];
  const javaSun = { sunAt: [(G0[0] + MN[0]) / 2, (G0[1] + MN[1]) / 2], sunExt: 120 };
  shot('S06', 1.8, (t, lf) => ({ set: 'peta', state: { ...javaSun, pinS: 4, marks: ['gbla', 'purwakarta'], pinK: { purwakarta: seg(t, 0.25, 0.6) }, labels: t > 0.4 ? ['gbla', 'purwakarta'] : ['gbla'] },
    dof: { cinf: 4 }, cam: mv(behind(G0, 70, 70, 10), behind(G0, 55, 62, 6), [PW[0], 0, PW[1]], [BK[0] * 0.5 + PW[0] * 0.5, 0, BK[1] * 0.5 + PW[1] * 0.5], t, { lf, fov: 46 }),
    ov: { pills: [{ text: 'A. PURWAKARTA', y: 1460, k: seg(t, 0.3, 1), bg: '#ffffff', size: 76 }] } }));
  // 7 "Bekasi, atau Monas?" — pins B and C
  shot('S07', 1.65, (t, lf) => ({ set: 'peta', state: { ...javaSun, pinS: 4, marks: ['gbla', 'purwakarta', 'bekasi', 'monas'], pinK: { bekasi: seg(t, 0.0, 0.3), monas: seg(t, 0.45, 0.8) }, labels: t < 0.5 ? ['gbla', 'purwakarta', 'bekasi'] : ['gbla', 'purwakarta', 'bekasi', 'monas'] },
    dof: { cinf: 4 }, cam: mv(behind(PW, 30, 60, -8), behind(PW, 14, 52, -10), [BK[0], 0, BK[1]], [MN[0], 2, MN[1]], t, { lf, fov: 44 }),
    ov: { pills: [{ text: 'B. BEKASI', y: 1400, k: seg(t, 0.0, 1), bg: '#ffffff', size: 76, tilt: 0.03 }, { text: 'C. MONAS', y: 1540, k: seg(t, 0.45, 1), bg: '#ffffff', size: 76 }] } }));
  // 8 "Bek tengah lari sekitar sembilan kilometer." — the centre-back shuttles in front of his goal; meter runs to 9,2
  shot('S08', 2.55, (t, lf) => { const w = t < 0.5 ? run(t, 0, 0.5, [-44, -3.5], [-41.5, 3], { yaw1: -90 }) : run(t, 0.5, 1, [-41.5, 3], [-44, -3]); const v = 9.2 * ease.out(seg(t, 0.05, 0.85));
    return { set: 'gbla', cam: { pos: [lerp(-36.4, -36.9, t), 1.75, w.z * 0.55 + 1.6], look: [w.x, 0.7, w.z * 0.85 + 0.4], fov: 42 },
      actors: [{ o: { ...CAST.bek, expr: 'determined' }, x: w.x, z: w.z, gait: w }, { o: { ...CAST.kiper }, x: -51, z: 0.5, yaw: 90 }], dof: { cinf: 4 },
      ov: { counters: [{ v, dec: 1, label: 'BEK TENGAH', y: 420, k: seg(t, 0, 0.6) }], source: 'Rata-rata 31 liga (CIES Football Observatory)' } }; });
  // 9 "Gelandang, hampir sebelas." — the midfielder covers the centre circle; meter to 10,6
  shot('S09', 1.95, (t, lf) => { const w = run(t, -0.05, 1.05, [-14, -13], [-27, 5]); const v = 10.6 * ease.out(seg(t, 0.0, 0.8));
    return { set: 'gbla', cam: { pos: [w.x + 1.7, 1.25, w.z + 4.4], look: [w.x - 0.3, 1.0, w.z], fov: 44 },
      actors: [{ o: { ...CAST.gel, expr: 'determined', sweat: lf * 0.04 }, x: w.x, z: w.z, gait: w }], dof: { cinf: 4 },
      ov: { counters: [{ v, dec: 1, label: 'GELANDANG', y: 420, k: seg(t, 0, 0.5) }] } }; });
  // 10 "Jumlahkan semua pemain," — the ten line up at the halfway line
  shot('S10', 1.4, (t, lf) => ({ set: 'gbla', cam: mv([OX, 2.5, 11.8], [OX, 2.0, 8.4], [OX, 1.2, -0.8], [OX, 1.1, -0.8], t, { lf, fov: 50, ease: ease.out }),
    actors: TEAM.map((k, i) => { const g = [{ L: R.cross(-1), R: R.cross(1) }, { R: AK(t, 1, [[0.2, R.rest()], [0.4, R.point(1, 10)], [1, R.point(1, 10)]]) }, { L: R.hips(-1), R: R.hips(1) }, null, { R: AK(t, 1, [[0.35, R.rest()], [0.55, R.wave(1, lf * 0.5)], [1, R.wave(1, lf * 0.5)]]) }][i % 5];
      return { o: { ...CAST[k], expr: ['smile', 'determined', 'grin', 'smug', 'excited'][i % 5], ...(g ? { arms: g, busy: true } : {}) }, x: OX - 2.4 + (i % 5) * 1.2 + (i >= 5 ? 0.6 : 0), z: i >= 5 ? -1.6 : 0, lookCam: 0.8 }; }),
    ov: { pills: [{ text: '10 PEMAIN = ?', y: 400, k: seg(t, 0.1, 1) }] } }));
  // 11 "rata-rata hampir 100 km. Satu laga." — the scoreboard adds it up
  shot('S11', 3.75, (t, lf) => { const v = Math.round(99.9 * ease.out(seg(t, 0.05, 0.55))); return { set: 'gbla', state: { board: { big: `±${v} KM`, sub: '1 LAGA · 10 PEMAIN', logo: true, size: 200 } },
    cam: mv([-29, 1.7, 5.4], [-31.5, 1.75, 5.0], [BOARD[0], BOARD[1] - 8.6, BOARD[2]], [BOARD[0], BOARD[1] - 9.4, BOARD[2]], t, { lf, fov: 38 }),
    actors: ['gel', 'bek', 'striker'].map((k, i) => { const rx = t > 0.55; return { o: { ...CAST[k], expr: rx ? 'shock' : 'neutral', arms: rx ? { L: AK(t, -1, [[0.55, R.rest()], [0.66, R.facepalm(-1)]]), R: AK(t, 1, [[0.55, R.rest()], [0.66, i === 1 ? R.point(1, 30) : R.facepalm(1)]]) } : undefined, busy: rx }, x: -36.5 - i * 1.1, z: 4.95 + [0.55, -0.55, 0.05][i], yaw: rx ? -60 : -95, lookCam: rx ? 0.7 : 0 }; }),
    ov: { source: 'Perkiraan dari rata-rata 31 liga (CIES). Liga Indonesia belum diukur.', sourceY: 1085 } }; });
  // 12 "Tarik lurus dari GBLA." — on the map: the line leaves the little GBLA
  shot('S12', 2.5, (t, lf) => ({ set: 'peta', state: { ...javaSun, pinS: 2.2, gblaS: 4.84, l1: lerp(0.0, 0.22, ease.in(t)), marks: ['gbla', 'purwakarta', 'bekasi', 'monas'], labels: ['gbla'] },
    dof: { cinf: 4 }, cam: mv(behind(G0, 22, 18, 8), behind(G0, 15, 14, 6), [G0[0], 1.5, G0[1]], [G0[0] + dirJ[0] * 26, 0, G0[1] + dirJ[1] * 26], t, { lf, fov: 46 }) }));
  // 13 "Lewat Purwakarta, masuk Bekasi." — a giant Persib runner pulls the line across West Java
  shot('S13', 2.35, (t, lf) => { const p = lerp(0.22, 0.92, t), hx = G0[0] + (S1[0] - G0[0]) * p, hz = G0[1] + (S1[1] - G0[1]) * p;
    const w = run(t, -0.1, 1.1, [G0[0] + (S1[0] - G0[0]) * 0.16, G0[1] + (S1[1] - G0[1]) * 0.16], [G0[0] + (S1[0] - G0[0]) * 0.98, G0[1] + (S1[1] - G0[1]) * 0.98], { step: 10, lift: 2 });
    const dx = S1[0] - G0[0], dz = S1[1] - G0[1], pr = clamp(((w.x - G0[0]) * dx + (w.z - G0[1]) * dz) / (dx * dx + dz * dz) - 0.01);
    return { set: 'peta', state: { ...javaSun, pinS: 3, gblaS: 4.84, l1: Math.max(0.2, pr), marks: ['gbla', 'purwakarta', 'bekasi', 'monas'], labels: t < 0.5 ? ['purwakarta'] : ['purwakarta', 'bekasi'] },
      cam: { pos: [w.x - dirJ[1] * 70 - dirJ[0] * 40, 34, w.z + dirJ[0] * 70 - dirJ[1] * 40], look: [w.x - dirJ[0] * 8, 9, w.z - dirJ[1] * 8], fov: 46 },
      actors: [{ o: { ...CAST.gel, expr: 'determined' }, x: w.x, z: w.z, gait: w, s: 13, y: hXZ(w.x, w.z), blob: false }] }; });
  // 14 "Berhenti di sini," — the line stops, pin 100 KM
  shot('S14', 0.9, (t, lf) => ({ set: 'peta', state: { ...javaSun, pinS: 2, l1: 1, marks: ['stop1'], labels: [] }, flash: Math.max(0, 0.5 - t * 3),
    dof: { cinf: 4 }, cam: mv(behind(S1, 26, 18, 10), behind(S1, 21, 15, 8), [S1[0], 2.5, S1[1]], [S1[0], 3, S1[1]], t, { lf, fov: 44 }),
    ov: { counters: [{ text: '100 KM', y: 420, k: seg(t, 0, 0.5) }] } }));
  // 15 "tiga puluh satu kilometer lagi, sudah Monas." — look ahead to Monas over the dashed gap
  shot('S15', 2.4, (t, lf) => ({ set: 'peta', state: { ...javaSun, pinS: 2, l1: 1, gap1: true, gapLbl: true, marks: ['monas', 'stop1', 'bekasi'], labels: ['stop1', 'monas'] },
    dof: { cinf: 4 }, cam: mv(behind(S1, 26, 22, 12), behind(S1, 20, 19, 10), [MN[0] * 0.5 + S1[0] * 0.5, 3, MN[1] * 0.5 + S1[1] * 0.5], [MN[0] * 0.55 + S1[0] * 0.45, 3, MN[1] * 0.55 + S1[1] * 0.45], t, { lf, fov: 50 }),
    }));
  // 16 "Tapi itu baru satu laga." — back in the stadium: the scoreboard says 1 of 34
  shot('S16', 2.15, (t, lf) => ({ set: 'gbla', state: { board: { big: '1 / 34', logo: true, size: 260 } }, shake: t < 0.1 ? 1 : 0,
    cam: mv([-62, 22, 16], [-68, 22, 8], [BOARD[0], BOARD[1] + 1, BOARD[2]], [BOARD[0], BOARD[1] + 1, BOARD[2]], t, { lf, fov: 38 }) }));
  // 17 "Semusim ada tiga puluh empat." — the locker-room whiteboard fills up, 34 ticks
  shot('S17', 2.4, (t, lf) => ({ set: 'ganti', state: { wb: { ticks: Math.round(34 * ease.io(seg(t, 0.05, 0.9))) } },
    cam: mv([0.5, 1.45, -0.5], [0.35, 1.5, -0.9], [0.0, 1.7, -6.2], [0.0, 1.75, -6.2], t, { lf, fov: 50 }),
    actors: [{ o: { ...CAST.gel, expr: 'determined', arms: { R: { ik: [80 + 14 * Math.sin(lf * 0.9), 330 + 10 * Math.cos(lf * 1.7), 170], pole: [1, 0.7, -0.1], hand: 'grip' }, L: { ik: [-60 + 14 * Math.sin(lf * 0.9), 330 + 10 * Math.cos(lf * 1.7), 170], pole: [-1, 0.7, -0.1], hand: 'grip' } }, busy: true, propR: PEN, propL: PEN }, x: 0.55, z: -5.55, yaw: 150 }, { o: { ...CAST.bek, expr: 'thinking', arms: { R: R.chin(1) }, busy: true }, x: -1.05, z: -4.1, yaw: -150 }] }));
  // 18 "Tiga ribu empat ratus kilometer." — the big number, the players react
  shot('S18', 1.5, (t, lf) => ({ set: 'ganti', state: { wb: { ticks: 34, big: '3.400 KM' } }, shake: t < 0.15 ? 1.2 : 0,
    cam: mv([0, 1.05, 1.3], [0, 1.1, 0.8], [0, 2.05, -6.2], [0, 2.1, -6.2], t, { lf, fov: 48 }),
    actors: ['gel', 'bek', 'striker'].map((k, i) => { const up = AK(t, 1, [[0.06, R.rest()], [0.18, R.cheer()], [1, R.cheer()]]), upL = AK(t, -1, [[0.06, R.rest()], [0.18, R.cheer()], [1, R.cheer()]]);
      return { o: { ...CAST[k], expr: t < 0.08 ? 'neutral' : 'shock', crouch: t < 0.1 ? 40 * Math.sin(t / 0.1 * Math.PI) : 0, sweat: lf * 0.05 + i * 0.3, arms: i === 1 ? { L: AK(t, -1, [[0.06, R.rest()], [0.2, { ik: [-168, 196, 40], pole: [-1, 0.2, -0.4], hand: 'open', handDir: [0.3, -1, 0] }]]), R: AK(t, 1, [[0.06, R.rest()], [0.2, { ik: [168, 196, 40], pole: [1, 0.2, -0.4], hand: 'open', handDir: [-0.3, -1, 0] }]]) } : { L: upL, R: up }, busy: true }, x: [-0.85, 0.85, 0.0][i], z: [-3.0, -3.1, -3.9][i], lookCam: 0.6, bob: t > 0.1 && t < 0.3 ? Math.sin((t - 0.1) / 0.2 * Math.PI) * 0.18 : 0 }; }), }));
  // 19-21 "Lewat Surabaya, lewat Makassar, lewat Ambon," — the season line crosses Indonesia
  const S2 = P('stop2'), JY = P('jayapura'), SB = P('surabaya'), MK = P('makassar'), AB = P('ambon');
  const indoSun = (c) => ({ sunAt: c, sunExt: 1400 });
  const segOf = (q) => { const dx = S2[0] - G0[0], dz = S2[1] - G0[1]; return clamp(((q[0] - G0[0]) * dx + (q[1] - G0[1]) * dz) / (dx * dx + dz * dz)); };
  const fly = (id, dur, A, B, lbl, view) => shot(id, dur, (t, lf) => { const p = lerp(segOf(A) - 0.06, segOf(B) + 0.03, t), hx = G0[0] + (S2[0] - G0[0]) * p, hz = G0[1] + (S2[1] - G0[1]) * p;
    return { set: 'peta', state: { ...indoSun([hx, hz]), pinS: 26, l2: p, marks: ['surabaya', 'makassar', 'ambon', 'jayapura'], labels: ['surabaya', 'makassar', 'ambon', 'jayapura'].filter((k) => segOf(P(k)) <= p + 0.02) },
      cam: view === 'chase' ? { pos: [hx - 260, 150, hz + 70], look: [hx + 260, 0, hz - 50], fov: 50 }
        : view === 'top' ? { pos: [hx - 40, 900, hz + 380], look: [hx + 60, 0, hz - 20], fov: 44 }
        : mv([hx - 60, 260, hz + 520], [hx - 10, 250, hz + 500], [hx + 60, 0, hz - 20], [hx + 90, 0, hz - 25], t, { lf, fov: 46, ease: (x) => x }),
      ov: { counters: [{ v: Math.round(3400 * p / 10) * 10, dec: 0, y: 420, size: 120, k: 1 }] } }; });
  fly('S19', 1.2, SB, SB, 'SURABAYA', 'chase'); fly('S20', 1.15, MK, MK, 'MAKASSAR', 'top'); fly('S21', 0.95, AB, AB, 'AMBON', 'side');
  // 22 "dan berhenti di tanah Papua." — the line lands, pin 3.400 KM
  shot('S22', 1.8, (t, lf) => ({ set: 'peta', state: { ...indoSun(S2), pinS: 26, l2: lerp(0.93, 1, ease.out(seg(t, 0, 0.4))), marks: ['stop2', 'jayapura'], labels: [] }, flash: 0.4 * Math.exp(-(((t - 0.38) / 0.06) ** 2)),
    cam: mv([S2[0] - 520, 420, S2[1] + 380], [S2[0] - 430, 380, S2[1] + 320], [S2[0], 0, S2[1]], [S2[0] + 20, 0, S2[1]], t, { lf, fov: 44 }),
    ov: { counters: [{ text: '3.400 KM', y: 420, k: seg(t, 0.3, 0.8) }], pills: [] } }));
  // 23 "Kurang sedikit lagi, Jayapura." — the dashed gap to Jayapura
  shot('S23', 2.05, (t, lf) => ({ set: 'peta', state: { ...indoSun(JY), pinS: 26, l2: 1, gap2: true, gapLbl: true, marks: ['stop2', 'jayapura'], labels: ['jayapura'] },
    cam: mv([S2[0] - 220, 300, S2[1] + 200], [S2[0] - 110, 260, S2[1] + 170], [(JY[0] * 0.6 + S2[0] * 0.4), 0, (JY[1] * 0.6 + S2[1] * 0.4)], [(JY[0] * 0.72 + S2[0] * 0.28), 0, (JY[1] * 0.72 + S2[1] * 0.28)], t, { lf, fov: 46 }),
    }));
  // 24 "Menurut kamu, siapa yang paling capek di lapangan?" — three exhausted players, hands on knees
  const tired = (k, x, z, lbl) => ({ x: OX + x * 0.56, yaw: x < 0 ? 55 : x > 0 ? -55 : 30, o: { ...CAST[k], expr: 'wince', crouch: 95, lean: 34, sweat: 0, mouthOpen: 1, arms: { L: { ik: [-78, 860, 90], pole: [-1, 0.2, -0.5], hand: 'open' }, R: { ik: [78, 860, 90], pole: [1, 0.2, -0.5], hand: 'open' } }, busy: true }, z, lookCam: 0.4, lbl });
  shot('S24', 2.55, (t, lf) => ({ set: 'gbla', cam: mv([OX, 1.0, 5.5], [OX, 1.05, 4.9], [OX, 0.7, 0], [OX, 0.72, 0], t, { lf, fov: 48 }),
    actors: [tired('gel', -1.9, 0.3), tired('sayap', 0, -0.5), tired('striker', 1.9, 0.3)].map((a, i) => ({ ...a, o: { ...a.o, sweat: lf * 0.05 + i * 0.3, breathe: Math.sin(lf * 0.5 + i) } })), dof: { cinf: 3 },
    ov: { pills: [{ text: 'SIAPA PALING CAPEK?', y: 400, k: seg(t, 0.15, 1), size: 84 }] } }));
  // 25 "Gelandang, bek sayap, atau striker?" — poll
  shot('S25', 2.5, (t, lf) => ({ set: 'gbla', cam: mv([OX, 1.2, 7.1], [OX, 1.2, 6.8], [OX, 2.7, 0], [OX, 2.7, 0], t, { lf, fov: 50 }),
    actors: [tired('gel', -1.9, 0.3), tired('sayap', 0, -0.5), tired('striker', 1.9, 0.3)].map((a, i) => ({ ...a, o: { ...a.o, sweat: lf * 0.05 + i * 0.3 } })), dof: { cinf: 6 }, gain: '#c9cbd6',
    ov: { poll: Math.min(1, t * 1.6) } }));
  // 26 "Tulis di komentar." — poll stays, FOLLOW
  shot('S26', 2.6, (t, lf) => ({ set: 'gbla', cam: mv([OX, 1.2, 6.8], [OX, 1.2, 6.55], [OX, 2.7, 0], [OX, 2.7, 0], t, { lf, fov: 50 }),
    actors: [tired('gel', -1.9, 0.3), tired('sayap', 0, -0.5), tired('striker', 1.9, 0.3)], dof: { cinf: 6 }, gain: '#c9cbd6',
    ov: { poll: 1, follow: seg(t, 0.25, 0.8) } }));
  return S;
}
