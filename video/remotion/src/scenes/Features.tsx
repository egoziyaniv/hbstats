import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, STATS } from '../theme';
import { Backdrop } from './Backdrop';

const Icon: React.FC<{ d: string[] }> = ({ d }) => (
  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);

const FEATURES = [
  { title: 'לייב', sub: 'תוצאות, אירועים והרכבים בזמן אמת', icon: ['M22 12h-4l-3 9L9 3l-3 9H2'] },
  { title: 'טבלאות וסטטיסטיקות', sub: 'מלכי שערים, בישולים וכרטיסים', icon: ['M3 3v18h18', 'M18 17V9', 'M13 17V5', 'M8 17v-3'] },
  { title: "צ'אט AI", sub: 'שאלו כל שאלה על הנתונים', icon: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'] },
  { title: 'ניתוח משחקים', sub: 'ניתוח אחרי כל משחק ודירוגי שחקנים', icon: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z'] },
];

const QUESTION = 'מי הבקיע הכי הרבה שערים בדרבי הדרום?';
const ANSWER = `מחפש ב־${STATS.games.toLocaleString('en-US')} משחקים ו־${STATS.events.toLocaleString('en-US')} אירועים…`;

export const Features: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame: f - 2, fps, config: { damping: 18 } });
  const panel = spring({ frame: f - 10, fps, config: { damping: 17 } });
  const qChars = Math.round(interpolate(f, [22, 58], [0, QUESTION.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const botIn = spring({ frame: f - 62, fps, config: { damping: 15 } });
  const typing = f >= 62 && f < 84;
  const aChars = Math.round(interpolate(f, [84, 108], [0, ANSWER.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const exit = interpolate(f, [104, 120], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '120px 140px', display: 'flex', flexDirection: 'column', gap: 50, transform: `scale(${exit})` }}>
        <div style={{ color: C.ink, fontSize: 96, fontWeight: 900, opacity: head, transform: `translateX(${(1 - head) * -70}px)` }}>
          כל המשחק. <span style={{ color: C.red }}>במקום אחד.</span>
        </div>
        <div style={{ display: 'flex', gap: 48, flex: 1 }}>
          {/* Feature cards (RTL: first column on the right) */}
          <div style={{ flex: 1.25, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28 }}>
            {FEATURES.map((ft, i) => {
              const s = spring({ frame: f - (10 + i * 6), fps, config: { damping: 15, stiffness: 130 } });
              return (
                <div
                  key={ft.title}
                  style={{
                    background: C.card, borderRadius: 24, borderInlineStart: `5px solid ${C.red}`,
                    padding: '34px 36px', display: 'flex', flexDirection: 'column', gap: 16,
                    opacity: s, transform: `translateY(${(1 - s) * 60}px) scale(${0.9 + s * 0.1})`,
                  }}
                >
                  <div style={{ width: 78, height: 78, borderRadius: 20, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={ft.icon} />
                  </div>
                  <div style={{ color: C.ink, fontSize: 46, fontWeight: 800 }}>{ft.title}</div>
                  <div style={{ color: C.inkDim, fontSize: 30, fontWeight: 400, lineHeight: 1.3 }}>{ft.sub}</div>
                </div>
              );
            })}
          </div>
          {/* Chat mock */}
          <div
            style={{
              flex: 1, borderRadius: 28, background: 'rgba(255,255,255,0.07)', border: `1px solid ${C.line}`,
              padding: 36, display: 'flex', flexDirection: 'column', gap: 26,
              opacity: panel, transform: `translateX(${(1 - panel) * -120}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: C.ink, fontSize: 38, fontWeight: 700 }}>
              <div style={{ width: 16, height: 16, borderRadius: 8, background: '#22c55e' }} /> הצ'אט של StatsAI
            </div>
            <div style={{ alignSelf: 'flex-start', maxWidth: '88%', background: C.red, color: C.ink, fontSize: 40, fontWeight: 500, padding: '22px 30px', borderRadius: '26px 26px 26px 6px', minHeight: 84, opacity: f >= 20 ? 1 : 0 }}>
              {QUESTION.slice(0, qChars)}
            </div>
            <div
              style={{
                alignSelf: 'flex-end', maxWidth: '88%', background: 'rgba(255,255,255,0.12)', color: C.ink, fontSize: 38,
                padding: '22px 30px', borderRadius: '26px 26px 6px 26px', minHeight: 84,
                opacity: botIn, transform: `translateY(${(1 - botIn) * 24}px)`,
              }}
            >
              {typing ? (
                <span style={{ display: 'flex', gap: 10, paddingTop: 14 }}>
                  {[0, 1, 2].map((k) => (
                    <span key={k} style={{ width: 14, height: 14, borderRadius: 7, background: C.ink, opacity: 0.35 + 0.65 * Math.abs(Math.sin((f - 62) / 4 - k * 0.9)) }} />
                  ))}
                </span>
              ) : (
                ANSWER.slice(0, aChars)
              )}
            </div>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(0,0,0,0.25)', border: `1px solid ${C.line}`, borderRadius: 999, padding: '14px 14px 14px 30px' }}>
              <div style={{ width: 62, height: 62, borderRadius: 31, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
              </div>
              <div style={{ color: C.inkDim, fontSize: 32 }}>שאלו את StatsAI…</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
