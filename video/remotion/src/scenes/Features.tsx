import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../theme';
import { Backdrop } from './Backdrop';
import { useExit } from './useExit';

export const Icon: React.FC<{ d: string[]; size?: number }> = ({ d, size = 54 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);

const FEATURES = [
  { title: 'לייב', sub: 'תוצאות, אירועים והרכבים בזמן אמת', icon: ['M22 12h-4l-3 9L9 3l-3 9H2'] },
  { title: 'טבלאות וסטטיסטיקות', sub: 'מלכי שערים, בישולים וכרטיסים בכל עונה', icon: ['M3 3v18h18', 'M18 17V9', 'M13 17V5', 'M8 17v-3'] },
  { title: "צ'אט AI", sub: 'שאלו כל שאלה על הנתונים, בעברית', icon: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'] },
  { title: 'ניתוח משחקים', sub: 'ניתוח אחרי כל משחק ודירוגי שחקנים', icon: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z'] },
];

export const Features: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const head = spring({ frame: f - 2, fps, config: { damping: 18 } });
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ padding: '0 130px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 80, transform: `scale(${exit})` }}>
        <div style={{ color: C.ink, fontSize: 112, fontWeight: 900, opacity: head, transform: `translateX(${(1 - head) * -70}px)` }}>
          כל המשחק. <span style={{ color: C.red }}>במקום אחד.</span>
        </div>
        <div style={{ display: 'flex', gap: 30 }}>
          {FEATURES.map((ft, i) => {
            const s = spring({ frame: f - (12 + i * 6), fps, config: { damping: 15, stiffness: 130 } });
            return (
              <div
                key={ft.title}
                style={{
                  flex: 1, minWidth: 0, height: 400, background: C.card, borderRadius: 26, borderTop: `5px solid ${C.red}`,
                  padding: '44px 38px', display: 'flex', flexDirection: 'column', gap: 22, boxShadow: '0 30px 60px rgba(0,0,0,0.35)',
                  opacity: s, transform: `translateY(${(1 - s) * 80}px) scale(${0.9 + s * 0.1})`,
                }}
              >
                <div style={{ width: 96, height: 96, borderRadius: 24, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={ft.icon} />
                </div>
                <div style={{ color: C.ink, fontSize: 50, fontWeight: 800, lineHeight: 1.1 }}>{ft.title}</div>
                <div style={{ color: C.inkDim, fontSize: 32, lineHeight: 1.35 }}>{ft.sub}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
