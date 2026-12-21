import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, DECADES } from '../theme';
import { Backdrop } from './Backdrop';
import { useExit } from './useExit';

const MAX = Math.max(...DECADES.map((d) => d.n));
const H = 470;

export const Decades: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const head = spring({ frame: f - 2, fps, config: { damping: 18 } });
  const sub = interpolate(f, [10, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '110px 150px 90px', display: 'flex', flexDirection: 'column', transform: `scale(${exit})` }}>
        <div style={{ color: C.ink, fontSize: 96, fontWeight: 900, opacity: head, transform: `translateX(${(1 - head) * -70}px)` }}>
          כל ההיסטוריה. <span style={{ color: C.red }}>משחק אחרי משחק.</span>
        </div>
        <div style={{ color: C.inkDim, fontSize: 40, marginTop: 12, opacity: sub }}>משחקים במאגר לפי עשור</div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 36, direction: 'ltr', borderBottom: `3px solid ${C.line}`, paddingBottom: 0, marginTop: 40 }}>
          {DECADES.map((d, i) => {
            const start = 16 + i * 7;
            const g = interpolate(f, [start, start + 34], [0, 1], { easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            const h = (d.n / MAX) * H * g;
            const hot = d.d >= 2010;
            return (
              <div key={d.d} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div style={{ color: C.ink, fontSize: 40, fontWeight: 800, opacity: g, fontVariantNumeric: 'tabular-nums' }}>
                  {Math.round(d.n * g).toLocaleString('en-US')}
                </div>
                <div
                  style={{
                    width: '100%', height: h, borderRadius: '14px 14px 0 0',
                    background: hot ? `linear-gradient(180deg, ${C.redSoft}, ${C.red})` : 'linear-gradient(180deg, rgba(255,255,255,0.32), rgba(255,255,255,0.14))',
                  }}
                />
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 36, direction: 'ltr', marginTop: 16 }}>
          {DECADES.map((d) => (
            <div key={d.d} style={{ flex: 1, textAlign: 'center', color: C.inkDim, fontSize: 34, fontWeight: 600 }}>{d.d}</div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
