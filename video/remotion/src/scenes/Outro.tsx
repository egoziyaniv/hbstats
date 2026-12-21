import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../theme';

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f - 6, fps, config: { damping: 14, stiffness: 110 } });
  const pill = spring({ frame: f - 26, fps, config: { damping: 13 } });
  const sub = interpolate(f, [38, 52], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const drift = interpolate(f, [0, 105], [1, 1.035]);

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 80% at 50% 45%, #ffffff 0%, ${C.paper} 60%, #e6e8ef 100%)` }}>
      <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, transform: `scale(${drift})` }}>
        <Img src={staticFile('statsai-logo-full.png')} style={{ width: 1500, opacity: logo, transform: `scale(${0.8 + logo * 0.2})` }} />
        <div
          style={{
            background: C.red, color: C.ink, fontSize: 70, fontWeight: 800, direction: 'ltr',
            padding: '14px 56px 20px', borderRadius: 999, boxShadow: '0 24px 50px rgba(227,30,36,0.35)',
            opacity: pill, transform: `translateY(${(1 - pill) * 40}px) scale(${0.85 + pill * 0.15})`,
          }}
        >
          statsai.co.il
        </div>
        <div style={{ color: C.slate, fontSize: 42, fontWeight: 600, opacity: sub }}>באתר ובאפליקציה</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
