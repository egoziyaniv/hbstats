import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { C } from '../theme';

// A slanted red slab crossing right → left; the cut happens under it (frame 9 of 18).
export const Wipe: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 17], [2300, -2300], { easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: -200, left: 0, width: 2300, height: 1480, transform: `translateX(${x}px) skewX(-14deg)`, display: 'flex' }}>
        <div style={{ width: 120, background: C.redSoft }} />
        <div style={{ flex: 1, background: C.red }} />
        <div style={{ width: 160, background: C.navyDeep }} />
      </div>
    </AbsoluteFill>
  );
};
