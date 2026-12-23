export const W = 1920, H = 1080, FPS = 60, DUR = 45;
export const C = { paper: '#F4F5F7', ink: '#1D2731', red: '#E31E24', grey: '#B9C0CA', mute: '#66707C' };
export const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const p = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const out = (k: number) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
export const in3 = (k: number) => k * k * k;
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Smooth monotone keyframes (Fritsch–Carlson)
export const keys = (xs: number[], ys: number[]) => {
  const n = xs.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x: number) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
};
// The match: minute → film time. 90 minutes in 5.5s, snapped to 16ths of 120 BPM.
export const GOALS: [number, string][] = [
  [14, 'מרדכי ביטון'], [17, 'בבר צרפתי'], [38, 'בבר צרפתי'], [40, 'מרדכי ביטון'], [43, 'בבר צרפתי'], [45, "פרג'י מימון"], [51, 'מרדכי ביטון'], [54, 'פליקס שלי'],
  [60, 'בבר צרפתי'], [61, 'מרדכי ביטון'], [67, 'חיים סבח'], [70, 'בבר צרפתי'], [77, 'מרדכי ביטון'], [80, "מרקוס אברג'יל"], [87, 'פיפי בוקובזה'],
];
export const KO = 25.5;
export const goalT = (min: number) => KO + Math.round(min * 0.5) * 0.125;
