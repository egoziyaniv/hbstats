import D from './dots.json';
import { C, cl, H, in3, io, keys, lerp, out, p, rnd, W } from './util';
import { boardStart } from './board';

export const N = D.n, STAR = D.star;
const X0 = 84, CW = 21.4, BASE = 1010;
const F = () => new Float32Array(N);
export const RX = F(), RY = F(), TA = F(), SX = F(), SY = F(), SZ = F(), HX = F(), HY = F(), LX = F(), LY = F();
const dark = new Uint8Array(N);
export const yearX = (y: number) => X0 + (y - 1945) * CW + 7;
const when = keys([0, 5, 14, 27, 40, 51, 62, 82], [3.4, 4.75, 6.7, 8.1, 9.3, 10.4, 11.5, 12.9]);

const phi = (1 + Math.sqrt(5)) / 2, ico: number[][] = [];
for (const a of [-1, 1]) for (const b of [-phi, phi]) ico.push([0, a, b], [a, b, 0], [b, 0, a]);
const nl = Math.hypot(1, phi); ico.forEach((v) => v.forEach((_, k) => (v[k] /= nl)));
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: number[]) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

export const LOGO = { w: 1560, x: (W - 1560) / 2, y: 150 };
for (let i = 0; i < N; i++) {
  const y = D.year[i], k = D.k[i];
  RX[i] = X0 + y * CW + (k % 4) * 4.5; RY[i] = BASE - Math.floor(k / 4) * 4.6; TA[i] = when(y + D.frac[i] / 1000);
  const z = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - z * z), a = i * Math.PI * (3 - Math.sqrt(5)), q = [r * Math.cos(a), r * Math.sin(a), z];
  SX[i] = q[0]; SY[i] = q[1]; SZ[i] = q[2];
  // Truncated-icosahedron pattern: pentagons at the vertices, seams along the edges
  const near = ico.map((v, j) => [dot(v, q), j]).sort((m, n) => n[0] - m[0]); const v = ico[near[0][1]], v2 = ico[near[1][1]];
  const nb = ico.filter((u) => Math.abs(dot(u, v) - 1 / Math.sqrt(5)) < 0.01)[0];
  const e1 = unit(nb.map((c, j) => c - dot(nb, v) * v[j])), e2 = cross(v, e1);
  const az = Math.atan2(dot(q, e2), dot(q, e1)), s = (2 * Math.PI) / 5, w = ((az % s) + s) % s - s / 2;
  const edge = (0.35 * Math.cos(Math.PI / 5)) / Math.cos(w);
  dark[i] = Math.acos(cl(near[0][0], -1, 1)) < edge ? 2 : Math.abs(dot(q, unit(cross(v, v2)))) < 0.017 ? 1 : 0;
  if (D.gd[i] !== null) { HX[i] = X0 + (y + rnd(i + 8)) * CW; HY[i] = 590 - (D.gd[i] as number) * 34 + (i === D.star ? 0 : (rnd(i + 3) - 0.5) * 27); } // year × goal difference, jittered inside its band
  LX[i] = LOGO.x + D.lx[i] * (LOGO.w / 2804); LY[i] = LOGO.y + D.ly[i] * (LOGO.w / 2804);
}

// River camera: starts with game #1 exactly where the HyperFrames opener leaves its ball.
const Z0 = 46 / 1.95;
const lz = keys([4, 5.1, 8, 10.2, 13.1], [Math.log(Z0), Math.log(8.6), Math.log(6.2), Math.log(2.3), 0]);
const camX = keys([4, 5.1, 8, 10.2, 13.1], [RX[0] + (W / 2 - 500) / Z0, yearX(1952), yearX(1969), yearX(1988), W / 2]);
const camY = keys([4, 5.1, 8, 10.2, 13.1], [RY[0] - 60 / Z0, BASE - 34, BASE - 46, BASE - 150, H / 2]);
export const river = (t: number) => ({ z: Math.exp(lz(t)), x: camX(t), y: camY(t) });
export const landed = (t: number) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; TA[m] + 0.3 < t ? (a = m + 1) : (b = m); } return a; };

export const BALL = { x: 540, y: 540, r: 405 };
export const dive = (t: number) => { const k = p(t, 23.7, 25); return Math.pow(k, 2.6); };
export const chartCam = (t: number) => { const e = dive(t), z = Math.exp(e * Math.log(150)); return { z, cx: HX[STAR] + ((W / 2 - HX[STAR]) / z) * (1 - e), cy: HY[STAR] + ((H / 2 - HY[STAR]) / z) * (1 - e) }; };

type S = { x: number; y: number; r: number; a: number; c: number }; // c: 0 ink 1 red 2 grey
const B: S = { x: 0, y: 0, r: 0, a: 1, c: 0 };
const sphere = (i: number, t: number) => {
  const ang = 0.9 + (t - 14) * 0.75 + io(p(t, 17.3, 18.1)) * 1.6, ca = Math.cos(ang), sa = Math.sin(ang), ti = 0.42, ct = Math.cos(ti), st = Math.sin(ti);
  const x = SX[i] * ca + SY[i] * sa, z0 = -SX[i] * sa + SY[i] * ca, y0 = -SZ[i], y = y0 * ct - z0 * st, z = y0 * st + z0 * ct, f = 1700 / (1700 - z * BALL.r);
  // wind-up, then the strike
  const wind = io(p(t, 17.45, 17.9)) * -0.07, R = BALL.r * (1 + wind);
  B.x = BALL.x + x * R * f + io(p(t, 17.45, 17.9)) * 26; B.y = BALL.y + y * R * f;
  const d = dark[i], lit = cl(0.55 + 0.35 * -y + 0.3 * -x);
  B.r = (d === 2 ? 4.9 : d === 1 ? 4.2 : 2.6 + (1 - lit) * 1.6) * f * (0.55 + 0.45 * cl((z + 0.15) / 0.5)); B.a = z < -0.02 ? 0 : cl((z + 0.02) / 0.1); B.c = d ? 0 : 2;
  return B;
};
export const at = (i: number, t: number, o: S): boolean => {
  if (t < 14 + rnd(i) * 0) {
    const cam = river(t), u = (t - TA[i]) / 0.3; if (u <= 0 && i > 0) return false;
    let dy = 0; const hh = 620 / cam.z; if (i > 0) dy = u < 1 ? -(1 - u * u) * hh : u < 1.55 ? -Math.sin(((u - 1) / 0.55) * Math.PI) * hh * 0.035 : 0;
    o.x = (RX[i] - cam.x) * cam.z + W / 2; o.y = (RY[i] + dy - cam.y) * cam.z + H / 2; o.r = 1.95 * cam.z; o.a = 1; o.c = 0;
    if (o.x < -60 || o.x > W + 60) return false; return true;
  }
  if (t < 18) {
    const s = sphere(i, t), dl = rnd(i) * 0.35 + (D.year[i] / 82) * 0.25, k = io(p(t, 14 + dl, 15.05 + dl));
    if (k >= 1) { o.x = s.x; o.y = s.y; o.r = s.r; o.a = s.a; o.c = s.c; return s.a > 0.01; }
    const sw = Math.sin(k * Math.PI) * (120 + 160 * rnd(i + 9)), an = i * 0.7;
    o.x = lerp(RX[i], s.x, k) + Math.cos(an) * sw; o.y = lerp(RY[i], s.y, k) + Math.sin(an) * sw * 0.6; o.r = lerp(1.95, s.r, k); o.a = lerp(1, s.a, in3(k)); o.c = k > 0.6 ? s.c : 0; return o.a > 0.01;
  }
  if (t < 25.05) {
    const s = sphere(i, 18), T = t - 18, h = D.gd[i] !== null;
    const bx = s.x - BALL.x, by = s.y - BALL.y, v = 0.6 + rnd(i) * 1.8;
    if (!h) { o.x = s.x + (bx * v * 2.6 + 420) * T; o.y = s.y + (by * v * 1.8 - 520 * rnd(i + 3)) * T + 1500 * T * T; o.r = 2.6 + s.r * 0.3; o.a = 1; o.c = s.c; return o.y < H + 40 && T < 1.8; }
    const dl = rnd(i + 5) * 0.3, k = out(p(T, dl + 0.12, dl + 1.25)), k0 = 1 - k, e = Math.min(T, 0.6);
    const px = s.x + (bx * v * 1.6 + 300) * e, py = s.y + by * v * 1.6 * e; const x = lerp(px, HX[i], k), y = lerp(py, HY[i], k);
    const cam = chartCam(t), star = i === STAR, g = star ? io(p(t, 22.6, 23)) * 1.0 : 0;
    o.x = (x - cam.cx) * cam.z + W / 2; o.y = (y - cam.cy) * cam.z + H / 2; o.r = lerp(star ? 2.4 : 3.3, 4, k0) * (star ? cam.z : Math.pow(cam.z, 0.9)) * (1 + g * 3.4);
    o.c = 1; o.a = star ? 1 : lerp(0.82, 0.24, io(p(t, 22.3, 22.8))); return o.x > -1500 && o.x < W + 1500 && o.y > -1500 && o.y < H + 1500 && o.a > 0.01;
  }
  if (t < 39.35) return false;
  const [bx, by] = boardStart(i), dl = rnd(i) * 0.35 + (LX[i] / W) * 0.3, k = io(p(t, 39.35 + dl, 40.55 + dl)), sw = Math.sin(k * Math.PI) * 210, an = rnd(i + 2) * 6.28;
  o.x = lerp(bx, LX[i], k) + Math.cos(an) * sw; o.y = lerp(by, LY[i], k) + Math.sin(an) * sw * 0.7; o.r = lerp(2.9, 1.42, k); o.c = D.lc[i]; o.a = cl((t - 39.35) / 0.12); return true;
};

const COL = [C.ink, C.red, C.grey];
export const draw = (g: CanvasRenderingContext2D, t: number, s: number) => {
  g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
  const a: S = { ...B }, b: S = { ...B }, shut = 1 / 120; // 180° shutter: each dot is swept along its own path
  const n = t < 14 ? landed(t + 0.35) : N;
  // the same shot on both sides of the shutter, never across a scene seam
  const seam = [14, 18, 25.05, 39.35].some((q) => t >= q && t - shut < q);
  for (let q = 0; q <= n; q++) {
    const i = q === n ? STAR : q; if ((q === n) !== (i === STAR && t > 18 && t < 25.05) && i === STAR) continue; if (i >= N) continue;
    if (!at(i, t, a)) continue;
    let x0 = a.x, y0 = a.y; if (!seam && at(i, t - shut, b)) { x0 = b.x; y0 = b.y; }
    const len = Math.min(400, Math.hypot(a.x - x0, a.y - y0)); if (a.r <= 0.05) continue;
    g.globalAlpha = a.a * (len > 0.7 ? Math.max(0.3, Math.pow((2 * a.r) / (2 * a.r + len), 0.55)) : 1);
    if (len > 0.7) { g.strokeStyle = COL[a.c]; g.lineWidth = a.r * 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(a.x, a.y); g.stroke(); }
    else { g.fillStyle = COL[a.c]; g.beginPath(); g.arc(a.x, a.y, a.r, 0, 6.2832); g.fill(); }
  }
  g.globalAlpha = 1;
};
