import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { CUT_FEATURES, CUT_NUMBERS, CUT_OUTRO, TOTAL, C, FONT } from './theme';
import { Numbers } from './scenes/Numbers';
import { Features } from './scenes/Features';
import { Outro } from './scenes/Outro';
import { Wipe } from './scenes/Wipe';

export const Promo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.navyDeep, fontFamily: `${FONT}, sans-serif`, direction: 'rtl' }}>
    {/* Scene 1 — HyperFrames logo intro (rendered by video/intro) */}
    <Sequence durationInFrames={CUT_NUMBERS}>
      <OffthreadVideo src={staticFile('intro.mp4')} muted />
    </Sequence>
    <Sequence from={CUT_NUMBERS} durationInFrames={CUT_FEATURES - CUT_NUMBERS}>
      <Numbers />
    </Sequence>
    <Sequence from={CUT_FEATURES} durationInFrames={CUT_OUTRO - CUT_FEATURES}>
      <Features />
    </Sequence>
    <Sequence from={CUT_OUTRO} durationInFrames={TOTAL - CUT_OUTRO}>
      <Outro />
    </Sequence>
    {/* Red wipes centred on each cut */}
    {[CUT_NUMBERS, CUT_FEATURES, CUT_OUTRO].map((cut) => (
      <Sequence key={cut} from={cut - 9} durationInFrames={18}>
        <Wipe />
      </Sequence>
    ))}
  </AbsoluteFill>
);
