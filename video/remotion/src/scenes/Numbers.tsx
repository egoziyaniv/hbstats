import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, STATS } from '../theme';
import { Backdrop } from './Backdrop';

const TILES = [
  { value: STATS.games, label: 'משחקים' },
  { value: STATS.players, label: 'שחקנים' },
  { value: STATS.events, label: 'אירועי משחק' },
  { value: STATS.lineups, label: 'שורות הרכב' },
];

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export const Numbers: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame: f - 4, fps, config: { damping: 18, stiffness: 120 } });
  const kicker = interpolate(f, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const seasons = interpolate(f, [6, 40], [0, STATS.seasons], { easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(f, [104, 120], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '0 130px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30, transform: `scale(${exit})` }}>
        <div style={{ color: C.red, fontSize: 40, fontWeight: 700, letterSpacing: 2, opacity: kicker }}>הנתונים של StatsAI</div>
        <div
          style={{
            color: C.ink, fontSize: 128, fontWeight: 900, lineHeight: 1.02,
            opacity: head, transform: `translateX(${(1 - head) * -80}px)`,
          }}
        >
          <span style={{ color: C.red }}>{Math.round(seasons)}</span> עונות של כדורגל ישראלי
        </div>
        <div style={{ display: 'flex', gap: 32, marginTop: 80 }}>
          {TILES.map((t, i) => {
            const start = 18 + i * 7;
            const pop = spring({ frame: f - start, fps, config: { damping: 16, stiffness: 140 } });
            const v = interpolate(f, [start, start + 48], [0, t.value], { easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div
                key={t.label}
                style={{
                  flex: 1, height: 330, borderRadius: 22, background: C.card,
                  borderTop: `5px solid ${C.red}`, boxShadow: '0 30px 60px rgba(0,0,0,0.35)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 36px', gap: 10, minWidth: 0,
                  opacity: pop, transform: `translateY(${(1 - pop) * 70}px)`,
                }}
              >
                <div style={{ color: C.ink, fontSize: 90, fontWeight: 800, direction: 'ltr', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(v)}</div>
                <div style={{ color: C.inkDim, fontSize: 42, fontWeight: 500 }}>{t.label}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
