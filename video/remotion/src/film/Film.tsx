import React, { useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';
import D from './dots.json';
import { chartCam, draw, HX, HY, landed, LOGO, N, river, RX, RY, STAR, TA, yearX } from './dots';
import { boardCam, CARDS, rect } from './board';
import { C, cl, FPS, GOALS, goalT, H, in3, io, KO, lerp, out, p, rnd, W } from './util';

loadFont({ family: 'Heebo', url: staticFile('Heebo.ttf'), weight: '100 900' });
const abs = (s: React.CSSProperties): React.CSSProperties => ({ position: 'absolute', ...s });
const fmt = (n: number) => n.toLocaleString('en-US');

// Words sharpen in one after another, then stand still.
const Words: React.FC<{ t: number; at: number; end?: number; gap?: number; text: string[]; colors?: (string | undefined)[]; style: React.CSSProperties; lines?: boolean }> = ({ t, at, end = 99, gap = 0.12, text, colors = [], style, lines }) => {
  if (t < at || t > end) return null; const x = p(t, end - 0.2, end);
  return <div style={{ position: 'absolute', whiteSpace: 'nowrap', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1, opacity: 1 - x, filter: x ? `blur(${x * 10}px)` : undefined, ...style }}>
    {text.map((w, i) => { const k = out(p(t, at + i * gap, at + i * gap + 0.22)); return <React.Fragment key={i}><span style={{ display: lines ? 'block' : 'inline-block', color: colors[i], opacity: k, filter: k < 1 ? `blur(${(1 - k) * 9}px)` : undefined }}>{w}</span>{lines ? null : ' '}</React.Fragment>; })}
  </div>;
};
const Score: React.FC<{ h: string; a: string; s: [number, number] }> = ({ h, a, s }) => <>{h}<b style={{ color: C.red, margin: '0 10px', display: 'inline-flex', gap: 5 }}><i style={{ fontStyle: 'normal' }}>{s[0]}</i><i style={{ fontStyle: 'normal' }}>:</i><i style={{ fontStyle: 'normal' }}>{s[1]}</i></b>{a}</>;

const Dots: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null), { width } = useVideoConfig(); void width;
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  useLayoutEffect(() => { const g = ref.current!.getContext('2d')!; draw(g, t, dpr); }, [t, dpr]);
  return <canvas ref={ref} width={W * dpr} height={H * dpr} style={abs({ inset: 0, width: W, height: H })} />;
};

// Real games, pinned to their own dot while the camera is close.
const PINS: [number, string, [number, number], string][] = [
  [1, 'הפועל באר שבע', [5, 4], 'הפועל מפלסים'], [40, 'הפועל באר שבע', [0, 3], 'הפועל קריית מלאכי'], [110, 'ס.כ. נס ציונה', [0, 2], 'הפועל באר שבע'], [200, 'בית״ר ירושלים', [1, 1], 'הפועל באר שבע'], [300, 'הפועל באר שבע', [3, 1], 'הפועל גבעתיים'],
];
const River: React.FC<{ t: number }> = ({ t }) => {
  const c = river(t), sx = (x: number) => (x - c.x) * c.z + W / 2, sy = (y: number) => (y - c.y) * c.z + H / 2, close = cl((c.z - 4.2) / 1.2), leave = 1 - p(t, 13.75, 14.05);
  const n = Math.min(N, landed(t));
  return <>
    {Array.from({ length: 82 }, (_, i) => 1945 + i).map((y) => {
      const dec = y % 10 === 0, room = (yearX(1951) - yearX(1950)) * c.z, o = (dec ? 1 : close * cl((room - 140) / 25)) * cl((t - 4.15) / 0.4) * leave, x = sx(y === 1945 ? lerp(yearX(y), RX[0], close) : yearX(y)); if (o <= 0 || x < -200 || x > W + 200) return null;
      return <div key={y} style={abs({ left: x - 150, width: 300, textAlign: 'center', top: Math.min(1034, sy(1010) + 10 + c.z * 4), fontSize: lerp(30, 58, close), lineHeight: 1, fontWeight: dec ? 800 : 500, color: dec ? C.ink : C.mute, opacity: o })}>{y}</div>;
    })}
    {PINS.map(([i, h, s, a], j) => {
      const k = out(p(t, TA[i] + 0.32, TA[i] + 0.6)), o = k * close; if (o <= 0.01) return null; const x = sx(RX[i]), y = sy(RY[i]), up = 190 + (j % 3) * 96;
      return <React.Fragment key={i}>
        <div style={abs({ left: x - 1.5, top: y - 1.95 * c.z - up * k, width: 3, height: up * k, background: C.red, opacity: o })} />
        <div style={abs({ left: x - 8, top: y - 1.95 * c.z - up - 62, fontSize: 46, fontWeight: 700, whiteSpace: 'nowrap', opacity: o, background: C.paper, padding: '0 8px' })}><Score h={h} s={s} a={a} /></div>
      </React.Fragment>;
    })}
    {t > 10.9 && <div style={abs({ left: 90, top: 96, opacity: cl((t - 10.9) / 0.2) * leave, direction: 'ltr' })}>
      <div style={{ fontSize: 250, fontWeight: 900, letterSpacing: '-0.045em', lineHeight: 0.95, fontVariantNumeric: 'tabular-nums' }}>{fmt(t >= 13.2 ? N : n)}</div>
      <div style={{ fontSize: 92, fontWeight: 900, letterSpacing: '-0.03em', direction: 'rtl', textAlign: 'left' }}>משחקים.</div>
      <div style={{ fontSize: 56, fontWeight: 800, direction: 'rtl', textAlign: 'left', marginTop: 14, color: C.red, opacity: p(t, 12.2, 12.4) }}>כל נקודה היא משחק.</div>
    </div>}
  </>;
};

const Chart: React.FC<{ t: number }> = ({ t }) => {
  const o = p(t, 19, 19.4) * (1 - p(t, 23.6, 23.8)); const c = chartCam(t), sx = (HX[STAR] - c.cx) * c.z + W / 2, sy = (HY[STAR] - c.cy) * c.z + H / 2, k = out(p(t, 22.75, 23.1)) * (1 - p(t, 23.6, 23.75));
  return <>
    <div style={abs({ left: 190, right: 60, top: 589, height: 2, background: C.ink, opacity: o * 0.25 })} />
    {[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => <div key={y} style={abs({ left: yearX(y) - 60, width: 120, textAlign: 'center', top: 1020, fontSize: 30, fontWeight: 700, color: C.mute, opacity: o })}>{y}</div>)}
    <div style={abs({ left: 60, top: 524, fontSize: 34, fontWeight: 800, opacity: o })}>ניצחון</div>
    <div style={abs({ left: 60, top: 604, fontSize: 34, fontWeight: 800, color: C.mute, opacity: o })}>הפסד</div>
    <Words t={t} at={19.0} end={21.5} text={['הפועל באר שבע.']} style={{ right: 90, top: 70, fontSize: 150, color: C.red }} />
    <Words t={t} at={19.5} end={21.5} text={[fmt(D.hbs), 'משחקים.']} style={{ right: 90, top: 226, fontSize: 96 }} />
    <Words t={t} at={21.5} end={23.8} text={['ומה', 'הניצחון', 'הכי', 'גדול?']} style={{ right: 90, top: 96, fontSize: 138 }} />
    <div style={abs({ left: sx - 34 * k, top: sy - 34 * k, width: 68 * k, height: 68 * k, borderRadius: 99, border: `5px solid ${C.ink}`, opacity: k })} />
  </>;
};

// Ten goals ago is still on the sheet: every scorer stays, in order.
const Match: React.FC<{ t: number }> = ({ t }) => {
  const done = GOALS.filter(([m]) => t >= goalT(m)).length, last = done ? goalT(GOALS[done - 1][0]) : 0, hit = done ? Math.exp(-(t - last) * 14) : 0;
  const clock = Math.round(cl((t - KO) / 5.625) * 90), sh = hit * 9, a = p(t, 25.02, 25.25), names = p(t, 25.25, 25.45);
  return <div style={abs({ inset: 0, background: C.red, color: '#fff', overflow: 'hidden' })}><div style={abs({ inset: 0, transform: `translate(${Math.sin(t * 91) * sh}px,${Math.cos(t * 77) * sh}px)` })}>
    <div style={abs({ right: 100, top: 84, fontSize: 60, fontWeight: 800, opacity: a })}>10 במאי 1958. ליגה ב׳.</div>
    <div style={abs({ left: 830, width: 990, top: 232, direction: 'rtl', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: names })}>
      <span style={{ fontSize: 62, fontWeight: 800 }}>הפועל באר שבע</span><span style={{ fontSize: 62, fontWeight: 800, opacity: 0.75 }}>בית״ר יפו</span></div>
    <div style={abs({ right: 84, top: 300, width: 640, height: 520, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', fontSize: 560, lineHeight: 1, fontWeight: 900, letterSpacing: '-0.06em', transformOrigin: '80% 50%', transform: `scale(${1 + hit * 0.16})`, opacity: names, direction: 'ltr', fontVariantNumeric: 'tabular-nums' })}><span style={{ marginLeft: 'auto' }}>{done}</span></div>
    <div style={abs({ left: 830, top: 300, height: 520, display: 'flex', alignItems: 'center', fontSize: 560, lineHeight: 1, fontWeight: 900, opacity: names * 0.42 })}>0</div>
    <div style={abs({ left: 838, width: 982, top: 872, height: 10, background: 'rgba(255,255,255,.28)', opacity: names })}><div style={abs({ right: 0, top: 0, bottom: 0, width: `${(clock / 90) * 100}%`, background: '#fff' })} />
      {GOALS.map(([m]) => { const g = out(p(t, goalT(m), goalT(m) + 0.25)); return <i key={m} style={abs({ right: `${(m / 90) * 100}%`, top: 5 - 15 * g, width: 30 * g, height: 30 * g, marginRight: -15 * g, borderRadius: 99, background: '#fff' })} />; })}</div>
    <div style={abs({ right: 100, top: 912, fontSize: 62, fontWeight: 800, opacity: names, fontVariantNumeric: 'tabular-nums' })}>דקה {clock}</div>
    {GOALS.map(([m, n], i) => { const T = t - goalT(m), k = out(p(T, 0, 0.2)); if (T < -0.13) return null; const fly = in3(p(T, -0.13, 0)), y = 84 + i * 61;
      return <React.Fragment key={m}>
        <div style={abs({ left: lerp(1500, 672, fly), top: lerp(560, y + 14, fly), width: lerp(60, 26, fly), height: lerp(60, 26, fly), borderRadius: 99, background: '#fff', opacity: T < 0 ? 0.9 : 1 })} />
        {T >= 0 && <div style={abs({ right: W - 650, top: y, fontSize: 46, lineHeight: '54px', whiteSpace: 'nowrap', fontWeight: 800, opacity: k, transform: `translateX(${(1 - k) * 46}px)` })}>{n}<span style={{ fontWeight: 500, opacity: 0.8, marginRight: 18 }}>{m}</span></div>}
      </React.Fragment>; })}
  </div></div>;
};

const Board: React.FC<{ t: number }> = ({ t }) => {
  const c = boardCam(t), gone = p(t, 39.35, 39.6), v = boardCam(t - 1 / 120), sp = Math.hypot(c.x - v.x, c.y - v.y) * c.z;
  return <div style={abs({ inset: 0, overflow: 'hidden', opacity: 1 - gone, filter: sp > 3 && c.z > 0.9 ? `blur(${Math.min(9, sp * 0.16)}px)` : undefined })}>
    <div style={abs({ left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${W / 2}px,${H / 2}px) scale(${c.z}) translate(${-c.x}px,${-c.y}px)` })}>
      <div style={abs({ left: 0, top: 0, width: W, height: H, borderRadius: lerp(0, 90, p(t, 38.55, 39)), overflow: 'hidden' })}><Match t={Math.min(t, 39)} /></div>
      {CARDS.map((k) => { const r = rect(k), hh = k.w * k.asp, near = Math.abs(c.x - (k.c * (W + 40) + W / 2)) < 2300 && Math.abs(c.y - (k.r * (H + 40) + H / 2)) < 1400; if (!near && c.z > 0.95) return null;
        const s = k.at ? io(p(t, k.at - 0.1, k.at + 0.95)) * (k.scroll ?? 0) : 0, y = cl(((k.from ?? 0) + s) * hh, 0, hh - r.h);
        return <React.Fragment key={k.f}>
          <div style={abs({ left: r.x, top: r.y, width: r.w, height: r.h, overflow: 'hidden', borderRadius: 34, background: '#fff', boxShadow: '0 0 0 1px rgba(29,39,49,.08), 0 24px 60px rgba(29,39,49,.12)' })}><Img src={staticFile(`cards/${k.f}.png`)} style={{ width: r.w, display: 'block', transform: `translateY(${-y}px)` }} /></div>
          {k.word && <div style={abs({ left: k.c * (W + 40) + r.w + 130, width: W - r.w - 220, top: k.r * (H + 40), height: H, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontSize: k.word.length > 1 ? 172 : 168, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 1, whiteSpace: 'nowrap' })}>{k.word.map((w, i) => <span key={w} style={{ color: i ? C.red : C.ink }}>{w}</span>)}</div>}
        </React.Fragment>; })}
    </div></div>;
};

// The film's first ball comes back as the dot in the address.
const drop = (t: number) => { const T = t - 42.5; if (T < 0) return -1 * (1 - Math.pow(p(t, 42, 42.5), 2)); let u = T, d = 0.3, h = 0.36; for (let i = 0; i < 4; i++) { if (u < 2 * d) { const q = (u - d) / d; return -h * (1 - q * q); } u -= 2 * d; d *= 0.6; h *= 0.36; } return 0; };
const End: React.FC<{ t: number }> = ({ t }) => {
  const k = p(t, 41.15, 41.5);
  return <>
    <Img src={staticFile('statsai-logo-full.png')} style={abs({ left: LOGO.x, top: LOGO.y, width: LOGO.w, opacity: k })} />
    <div style={abs({ left: 0, right: 0, top: 640, textAlign: 'center', direction: 'ltr', fontSize: 172, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: '220px' })}>
      {['statsai', '•', 'co.il'].map((w, i) => { const q = out(p(t, 41.5 + i * 0.12, 41.75 + i * 0.12)); return i === 1 ? <i key={i} style={{ display: 'inline-block', width: 34, height: 34, borderRadius: 99, background: C.red, margin: '0 9px', opacity: t >= 42 ? 1 : 0, transform: `translateY(${drop(t) * 860}px)` }} /> : <span key={i} style={{ display: 'inline-block', opacity: q, filter: q < 1 ? `blur(${(1 - q) * 9}px)` : undefined }}>{w}</span>; })}
    </div></>;
};

export const Film: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS, [h] = useState(() => delayRender('font')), kick = t > 18 ? Math.exp(-(t - 18) * 7) * 16 : 0;
  React.useEffect(() => { document.fonts.load('900 100px Heebo').then(() => continueRender(h)); }, [h]);
  const dots = (t >= 4 && t < 25.05) || (t >= 39.35 && t < 41.6);
  return <AbsoluteFill style={{ background: C.paper, color: C.ink, fontFamily: 'Heebo, sans-serif', direction: 'rtl', overflow: 'hidden' }}>
    {f < 240 && <Img src={staticFile(`intro/frame_${String(f + 1).padStart(6, '0')}.png`)} style={abs({ inset: 0, width: W, height: H })} />}
    <div style={abs({ inset: 0, transform: `translate(${Math.sin(t * 83) * kick}px,${Math.cos(t * 71) * kick}px)` })}>
      {dots && <div style={{ opacity: t > 41.2 ? 1 - p(t, 41.2, 41.55) : 1 }}><Dots t={t} /></div>}
      {t >= 4 && t < 14.1 && <River t={t} />}
      <Words t={t} at={15.5} end={18} gap={0.5} lines text={['הכול.', 'במקום אחד.']} colors={[C.ink, C.red]} style={{ right: 90, top: 384, fontSize: 156, lineHeight: 1.02 }} />
      {t >= 18.9 && t < 24 && <Chart t={t} />}
    </div>
    {t >= 25 && t < 33 && <Match t={t} />}
    {t >= 33 && t < 39.6 && <Board t={t} />}
    {t >= 41.1 && <End t={t} />}
    <Audio src={staticFile('music/mix.wav')} />
  </AbsoluteFill>;
};
void in3; void rnd;
