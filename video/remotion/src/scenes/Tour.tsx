import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../theme';
import { Backdrop } from './Backdrop';
import { useExit } from './useExit';

const PAGES = [
  { img: 'shots/home.jpg', url: 'statsai.co.il', title: 'דף הבית', sub: 'לייב, תוצאות וחדשות' },
  { img: 'shots/game.jpg', url: 'statsai.co.il/games', title: 'מרכז משחק', sub: 'סטטיסטיקה, אירועים וניתוח' },
  { img: 'shots/standings.jpg', url: 'statsai.co.il/standings', title: 'טבלת הליגה', sub: 'כל העונות, כל הליגות' },
  { img: 'shots/stats.jpg', url: 'statsai.co.il/statistics', title: 'מרכז הסטטיסטיקות', sub: 'מלכי שערים, בישולים וכרטיסים' },
];
const SEG = 55; // frames per page
const W = 1240; // browser width
const VIEW_H = 700; // visible page height
const IMG_H = (W / 1440) * 2000;

export const Tour: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const enter = spring({ frame: f, fps, config: { damping: 18 } });
  const active = Math.min(PAGES.length - 1, Math.floor(Math.max(0, f - 6) / SEG));

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '0 110px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 70, transform: `scale(${exit})` }}>
        {/* Captions (right, RTL start) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18, opacity: enter }}>
          <div style={{ color: C.red, fontSize: 38, fontWeight: 700, marginBottom: 12 }}>סיור באתר</div>
          {PAGES.map((p, i) => {
            const on = i === active;
            const prog = on ? interpolate(f - 6 - i * SEG, [0, SEG], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : i < active ? 1 : 0;
            return (
              <div key={p.title} style={{ padding: '18px 26px', borderRadius: 18, background: on ? 'rgba(227,30,36,0.16)' : 'transparent', borderInlineStart: `5px solid ${on ? C.red : C.line}` }}>
                <div style={{ color: on ? C.ink : C.inkDim, fontSize: on ? 50 : 40, fontWeight: 800 }}>{p.title}</div>
                <div style={{ color: C.inkDim, fontSize: 28, height: on ? 40 : 0, overflow: 'hidden' }}>{p.sub}</div>
                <div style={{ height: 4, marginTop: on ? 10 : 0, background: C.line, borderRadius: 2, overflow: 'hidden', opacity: on ? 1 : 0 }}>
                  <div style={{ width: `${prog * 100}%`, height: '100%', background: C.red }} />
                </div>
              </div>
            );
          })}
        </div>
        {/* Browser (left) */}
        <div
          style={{
            width: W, borderRadius: 22, overflow: 'hidden', background: '#fff', boxShadow: '0 50px 100px rgba(0,0,0,0.55)',
            transform: `translateX(${(1 - enter) * -200}px) perspective(2400px) rotateY(${(1 - enter) * -12}deg)`, opacity: enter,
          }}
        >
          <div style={{ height: 56, background: '#eef0f4', display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px', direction: 'ltr' }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
            <div style={{ marginLeft: 18, flex: 1, height: 34, borderRadius: 17, background: '#fff', color: '#4b5563', fontSize: 20, display: 'flex', alignItems: 'center', padding: '0 18px' }}>
              {PAGES[active].url}
            </div>
          </div>
          <div style={{ position: 'relative', height: VIEW_H, overflow: 'hidden', direction: 'ltr' }}>
            {PAGES.map((p, i) => {
              const local = f - 6 - i * SEG;
              const slide = i === 0 ? 1 : interpolate(local, [0, 12], [0, 1], { easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              const scroll = interpolate(local, [8, SEG + 10], [0, Math.min(520, IMG_H - VIEW_H)], { easing: Easing.inOut(Easing.quad), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              if (local < 0 && i > 0) return null;
              return (
                <div key={p.img} style={{ position: 'absolute', inset: 0, background: '#fff', transform: `translateX(${(1 - slide) * -W}px)` }}>
                  <Img src={staticFile(p.img)} style={{ width: W, transform: `translateY(${-scroll}px)` }} />
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
