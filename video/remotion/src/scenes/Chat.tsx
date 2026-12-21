import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BIGGEST_WIN, C, STATS } from '../theme';
import { Backdrop } from './Backdrop';
import { useExit } from './useExit';

const QUESTION = 'מה הניצחון הגדול ביותר של באר שבע?';
// Beat timings (scene-local frames) — Promo.tsx syncs sound effects to these.
export const CHAT_T = { qStart: 18, qEnd: 56, dots: 60, answer: 86, score: 98 };

export const Chat: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const head = spring({ frame: f - 2, fps, config: { damping: 18 } });
  const win = spring({ frame: f - 6, fps, config: { damping: 17 } });
  const qChars = Math.round(interpolate(f, [CHAT_T.qStart, CHAT_T.qEnd], [0, QUESTION.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const dotsOn = f >= CHAT_T.dots && f < CHAT_T.answer;
  const ans = spring({ frame: f - CHAT_T.answer, fps, config: { damping: 15 } });
  const score = spring({ frame: f - CHAT_T.score, fps, config: { damping: 10, stiffness: 160 } });
  const caret = f < CHAT_T.qEnd + 4 && Math.floor(f / 8) % 2 === 0;

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '90px 260px', display: 'flex', flexDirection: 'column', gap: 44, transform: `scale(${exit})` }}>
        <div style={{ color: C.ink, fontSize: 92, fontWeight: 900, textAlign: 'center', opacity: head, transform: `translateY(${(1 - head) * 40}px)` }}>
          שאלו את <span style={{ color: C.red }}>StatsAI</span>. בעברית.
        </div>
        <div
          style={{
            flex: 1, borderRadius: 32, background: 'rgba(255,255,255,0.07)', border: `1px solid ${C.line}`,
            padding: '36px 44px', display: 'flex', flexDirection: 'column', gap: 30, boxShadow: '0 40px 90px rgba(0,0,0,0.45)',
            opacity: win, transform: `translateY(${(1 - win) * 80}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: C.ink, fontSize: 36, fontWeight: 700 }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#22c55e' }} /> הצ'אט של StatsAI
          </div>
          <div style={{ alignSelf: 'flex-start', background: C.red, color: C.ink, fontSize: 46, fontWeight: 600, padding: '24px 36px', borderRadius: '30px 30px 30px 8px', minHeight: 100, minWidth: 120, opacity: f >= CHAT_T.qStart - 4 ? 1 : 0 }}>
            {QUESTION.slice(0, qChars)}
            <span style={{ opacity: caret ? 1 : 0 }}>|</span>
          </div>
          <div
            style={{
              alignSelf: 'flex-end', width: dotsOn ? 160 : 1060, background: 'rgba(255,255,255,0.12)', color: C.ink,
              padding: '26px 36px', borderRadius: '30px 30px 8px 30px', minHeight: 100,
              opacity: f >= CHAT_T.dots ? 1 : 0, overflow: 'hidden',
            }}
          >
            {dotsOn ? (
              <span style={{ display: 'flex', gap: 12, paddingTop: 16 }}>
                {[0, 1, 2].map((k) => (
                  <span key={k} style={{ width: 16, height: 16, borderRadius: 8, background: C.ink, opacity: 0.35 + 0.65 * Math.abs(Math.sin((f - CHAT_T.dots) / 4 - k * 0.9)) }} />
                ))}
              </span>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22, opacity: ans, transform: `translateY(${(1 - ans) * 20}px)` }}>
                <div style={{ fontSize: 38, color: C.inkDim }}>הניצחון הגדול ביותר במאגר:</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34, background: 'rgba(0,0,0,0.25)', borderRadius: 24, padding: '26px 30px' }}>
                  <div style={{ fontSize: 48, fontWeight: 800, flex: 1, textAlign: 'center' }}>{BIGGEST_WIN.home}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 96, fontWeight: 900, transform: `scale(${0.6 + score * 0.4})`, opacity: score }}>
                    <span style={{ color: C.red }}>{BIGGEST_WIN.hs}</span>
                    <span style={{ color: C.inkDim, fontSize: 60 }}>:</span>
                    <span>{BIGGEST_WIN.as}</span>
                  </div>
                  <div style={{ fontSize: 48, fontWeight: 800, flex: 1, textAlign: 'center' }}>{BIGGEST_WIN.away}</div>
                </div>
                <div style={{ fontSize: 32, color: C.inkDim }}>
                  {BIGGEST_WIN.date} · מתוך {STATS.games.toLocaleString('en-US')} משחקים במאגר
                </div>
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
