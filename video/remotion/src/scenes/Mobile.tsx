import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../theme';
import { Backdrop } from './Backdrop';
import { useExit } from './useExit';

const PW = 380; // phone screen width
const PH = 822; // phone screen height (390x844 aspect)
const IMG_H = (PW / 390) * 1900;

const Phone: React.FC<{ img: string; delay: number; x: number; rot: number; scale: number; z: number }> = ({ img, delay, x, rot, scale, z }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - delay, fps, config: { damping: 14, stiffness: 110 } });
  const scroll = interpolate(f, [delay + 24, 170], [0, Math.min(560, IMG_H - PH - 40)], { easing: Easing.inOut(Easing.quad), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute', left: '50%', top: '50%', width: PW + 28, height: PH + 28, marginLeft: -(PW + 28) / 2, marginTop: -(PH + 28) / 2 + 60,
        borderRadius: 64, background: '#0b0d12', padding: 14, zIndex: z,
        boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(255,255,255,0.12)',
        opacity: s, transform: `translateX(${x * s}px) translateY(${(1 - s) * 300}px) rotate(${rot * s}deg) scale(${scale})`,
      }}
    >
      <div style={{ position: 'relative', width: PW, height: PH, borderRadius: 52, overflow: 'hidden', background: '#fff' }}>
        <Img src={staticFile(img)} style={{ width: PW, transform: `translateY(${-scroll}px)` }} />
        <div style={{ position: 'absolute', top: 10, left: '50%', width: 120, height: 34, marginLeft: -60, borderRadius: 17, background: '#0b0d12' }} />
      </div>
    </div>
  );
};

export const MOBILE_T = { phones: [10, 18, 26] };

export const Mobile: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = useExit();
  const head = spring({ frame: f - 2, fps, config: { damping: 18 } });
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ transform: `scale(${exit})` }}>
        <div style={{ position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', color: C.ink, fontSize: 92, fontWeight: 900, opacity: head, transform: `translateY(${(1 - head) * 40}px)`, zIndex: 5 }}>
          גם בנייד. <span style={{ color: C.red }}>בכל מקום.</span>
        </div>
        <Phone img="shots/m-standings.jpg" delay={MOBILE_T.phones[1]} x={480} rot={7} scale={0.86} z={1} />
        <Phone img="shots/m-game.jpg" delay={MOBILE_T.phones[2]} x={-480} rot={-7} scale={0.86} z={1} />
        <Phone img="shots/m-home.jpg" delay={MOBILE_T.phones[0]} x={0} rot={0} scale={0.98} z={2} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
