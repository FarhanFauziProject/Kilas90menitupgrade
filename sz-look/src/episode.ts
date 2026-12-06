// Dancing Plague 1518 - episode cut list, timed to the approved VO (audio/vo.mp3, 51.6 s, word timings from ElevenLabs Scribe).
// Each cut: framing name, light, acting clock tau from a to b across the cut, push = slow dolly-in (0..1 of a 6 % move).
import type { LightName } from "./stras";
export type Cut = { t0: number; t1: number; f: string; light: LightName; a: number; b: number; push?: boolean; vo: string };
export const EP_DUR = 51.6;
export const CUTS: Cut[] = [
  { t0: 0.0, t1: 2.3, f: "C1 cathedral establishing", light: "day", a: 0.2, b: 0.6, push: true, vo: "July 1518." },
  { t0: 2.3, t1: 3.5, f: "EST street calm", light: "day", a: 0.3, b: 0.6, vo: "Strasbourg." },
  { t0: 3.5, t1: 5.6, f: "ACT acting test", light: "day", a: 0.0, b: 1.1, vo: "A woman steps into the street..." },
  { t0: 5.6, t1: 7.15, f: "E1 feet low angle", light: "day", a: 3.3, b: 4.85, vo: "and starts to dance." },
  { t0: 7.15, t1: 8.4, f: "A1 emotional close-up", light: "day", a: 4.2, b: 5.45, push: true, vo: "No music." },
  { t0: 8.4, t1: 9.45, f: "D1 crowd reaction", light: "day", a: 3.0, b: 4.05, vo: "No festival." },
  { t0: 9.45, t1: 11.45, f: "ACT acting test", light: "day", a: 4.5, b: 6.5, vo: "Frau Troffea can't stop." },
  { t0: 11.45, t1: 13.4, f: "A1 emotional close-up", light: "day", a: 6.3, b: 8.25, push: true, vo: "Her body won't listen to her." },
  { t0: 13.4, t1: 15.1, f: "B1 street storytelling", light: "day", a: 3.7, b: 5.4, push: true, vo: "She dances for hours." },
  { t0: 15.1, t1: 16.15, f: "B1 street storytelling", light: "night", a: 4.0, b: 5.05, vo: "Then days." },
  { t0: 16.15, t1: 17.5, f: "D1 crowd reaction", light: "day", a: 4.0, b: 5.35, vo: "Her neighbours watch." },
  { t0: 17.5, t1: 18.55, f: "W whisper CU", light: "day", a: 4.3, b: 5.35, vo: "Some whisper." },
  { t0: 18.55, t1: 19.8, f: "P pointer CU", light: "day", a: 4.35, b: 5.6, vo: "Some point." },
  { t0: 19.8, t1: 21.95, f: "J joins her", light: "day", a: -0.4, b: 1.75, push: true, vo: "Then... one of them joins her." },
  { t0: 21.95, t1: 23.95, f: "MASS street", light: "day", a: 0.0, b: 2.0, push: true, vo: "Within weeks, by some counts," },
  { t0: 23.95, t1: 25.7, f: "MASS square high", light: "day", a: 2.0, b: 3.75, push: true, vo: "up to four hundred people" },
  { t0: 25.7, t1: 27.25, f: "MASS low cathedral", light: "day", a: 0.0, b: 1.55, vo: "are dancing in the streets." },
  { t0: 27.25, t1: 28.4, f: "COUNCIL group", light: "day", a: -0.2, b: 0.95, vo: "The city council" },
  { t0: 28.4, t1: 29.25, f: "councillor CU", light: "day", a: 0, b: 0, push: true, vo: "has a cure:" },
  { t0: 29.25, t1: 30.2, f: "MASS street", light: "day", a: 3.0, b: 3.95, vo: "more dancing." },
  { t0: 30.2, t1: 31.4, f: "STAGE build", light: "day", a: 0.0, b: 1.2, vo: "They build a stage." },
  { t0: 31.4, t1: 32.85, f: "STAGE musicians", light: "day", a: 0.0, b: 1.45, push: true, vo: "They hire musicians." },
  { t0: 32.85, t1: 34.35, f: "MASS square high", light: "day", a: 5.0, b: 6.5, push: true, vo: "It only spreads." },
  { t0: 34.35, t1: 35.75, f: "EXHAUSTED dancers", light: "day", a: 0.0, b: 1.4, vo: "Some accounts say dancers" },
  { t0: 35.75, t1: 37.3, f: "COLLAPSE dancer", light: "day", a: 8.3, b: 9.85, vo: "dropped from exhaustion." },
  { t0: 37.3, t1: 38.25, f: "STAGE empty dusk", light: "golden", a: 0.0, b: 0.95, vo: "In the end," },
  { t0: 38.25, t1: 40.1, f: "CART loading", light: "golden", a: 0.0, b: 1.85, vo: "the dancers are loaded onto wagons" },
  { t0: 40.1, t1: 42.35, f: "WAGON leaves", light: "golden", a: 0.0, b: 2.25, vo: "and taken to the shrine of Saint Vitus." },
  { t0: 42.35, t1: 43.15, f: "FAMINE empty stall", light: "golden", a: 0, b: 0, push: true, vo: "Famine." },
  { t0: 43.15, t1: 44.05, f: "NIGHT empty street", light: "night", a: 0, b: 0, push: true, vo: "Disease." },
  { t0: 44.05, t1: 45.7, f: "cathedral portal close-up", light: "golden", a: 0, b: 0, push: true, vo: "Fear of a saint's curse." },
  { t0: 45.7, t1: 47.75, f: "cathedral spire close-up", light: "golden", a: 0, b: 0, push: true, vo: "Historians still argue why." },
  { t0: 47.75, t1: 49.95, f: "A1 emotional close-up", light: "day", a: 0.0, b: 1.1, push: true, vo: "But it all started with one woman..." },
  { t0: 49.95, t1: 51.6, f: "E1 feet low angle", light: "day", a: 3.3, b: 4.95, vo: "who couldn't stop dancing." },
];
export const cutAt = (t: number) => { const c = CUTS.find((c) => t >= c.t0 && t < c.t1) ?? CUTS[CUTS.length - 1]; const k = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0)));
  return { c, k, tau: c.a + (c.b - c.a) * k, push: c.push ? k : 0 }; };
