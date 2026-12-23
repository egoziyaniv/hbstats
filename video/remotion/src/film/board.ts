import { H, io, keys, lerp, p, rnd, W } from './util';
// The product wall: a 4×3 grid of full-HD cells. Cell (0,0) is the red scoreboard.
export type Card = { f: string; c: number; r: number; w: number; asp: number; word?: string[]; at?: number; scroll?: number; from?: number; crop?: number };
const G = 40;
export const CARDS: Card[] = [
  { f: 'old-hero', c: -1, r: 0, w: 1120, asp: 2232 / 2178, crop: 830, word: ['המשחק', 'ההוא.'], at: 33.5 },
  { f: 'lineup', c: -1, r: 1, w: 1120, asp: 5628 / 2184, word: ['הרכבים.'], at: 35, from: 0.5, scroll: 0.06 },
  { f: 'compare', c: 0, r: 1, w: 1120, asp: 2706 / 2184, word: ['נתונים.'], at: 36 },
  { f: 'ratings', c: 1, r: 1, w: 1120, asp: 4203 / 2184, word: ['ציונים.'], at: 37, scroll: 0.1 },
  { f: 'table', c: 1, r: 0, w: 1180, asp: 3036 / 2904, word: ['טבלה.'], at: 38 },
  { f: 'h2h', c: -2, r: 0, w: 1120, asp: 1752 / 2184 }, { f: 'goals', c: -2, r: 1, w: 1120, asp: 4818 / 2184 },
  { f: 'club', c: -2, r: -1, w: 1000, asp: 2088 / 2184 }, { f: 'analysis', c: -1, r: -1, w: 1500, asp: 1026 / 2184 },
  { f: 'hero', c: 0, r: -1, w: 900, asp: 2460 / 2178 }, { f: 'trend', c: 1, r: -1, w: 1700, asp: 876 / 2184 },
];
export const rect = (k: Card) => { const h = Math.min(k.crop ?? 980, k.w * k.asp), x = k.word ? 90 : (W - k.w) / 2; return { x: k.c * (W + G) + x, y: k.r * (H + G) + (H - h) / 2, w: k.w, h }; };
const stops = [[33, 0, 0], [33.5, -1, 0], [34.6, -1, 0], [35, -1, 1], [35.65, -1, 1], [36, 0, 1], [36.65, 0, 1], [37, 1, 1], [37.65, 1, 1], [38, 1, 0], [38.55, 1, 0]];
export const boardCam = (t: number) => {
  let x = stops[0][1], y = stops[0][2];
  for (let i = 0; i < stops.length - 1; i++) if (t >= stops[i][0]) { const k = io(p(t, stops[i][0], stops[i + 1][0])); x = lerp(stops[i][1], stops[i + 1][1], k); y = lerp(stops[i][2], stops[i + 1][2], k); }
  const e = io(p(t, 38.55, 39.3)); x = lerp(x, -0.5, e); y = lerp(y, 0, e);
  return { x: x * (W + G) + W / 2, y: y * (H + G) + H / 2, z: Math.exp(e * Math.log(0.242)) };
};
export const boardStart = (i: number): [number, number] => {
  const all = [...CARDS.map(rect), { x: 0, y: 0, w: W, h: H }], b = all[Math.floor(rnd(i + 77) * all.length)], c = boardCam(39.35);
  return [(b.x + rnd(i + 31) * b.w - c.x) * c.z + W / 2, (b.y + rnd(i + 57) * b.h - c.y) * c.z + H / 2];
};
void keys;
