import React from 'react';
import { AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { C, CUTS, FONT, SCENES, TOTAL } from './theme';
import { Numbers } from './scenes/Numbers';
import { Decades } from './scenes/Decades';
import { Tour } from './scenes/Tour';
import { Features } from './scenes/Features';
import { Chat, CHAT_T } from './scenes/Chat';
import { Mobile, MOBILE_T } from './scenes/Mobile';
import { Outro } from './scenes/Outro';
import { Wipe } from './scenes/Wipe';

const Scene: React.FC<{ span: readonly [number, number]; children: React.ReactNode }> = ({ span, children }) => (
  <Sequence from={span[0]} durationInFrames={span[1] - span[0]}>{children}</Sequence>
);

// Sound effects: [frame, file, volume]. Bundled HyperFrames SFX (Pixabay licence).
const S = SCENES;
const SFX: [number, string, number][] = [
  [30, 'impact-bass-1', 0.75], // emblem lands (intro)
  [50, 'sparkle', 0.45], // tagline
  ...CUTS.slice(0, -1).map((c): [number, string, number] => [c - 5, 'whoosh', 0.7]), // every wipe (peak 0.17s on the cut)
  [S.outro[0] - 87, 'whoosh-cinematic', 0.45], // long whoosh cresting on the last cut
  ...[0, 1, 2, 3].map((i): [number, string, number] => [S.numbers[0] + 18 + i * 7, 'pop', 0.35]),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): [number, string, number] => [S.decades[0] + 16 + i * 7, 'click-soft', 0.4]),
  ...[1, 2, 3].map((i): [number, string, number] => [S.tour[0] + 6 + i * 55, 'whoosh', 0.3]),
  ...[0, 1, 2, 3].map((i): [number, string, number] => [S.features[0] + 12 + i * 6, 'pop', 0.35]),
  [S.chat[0] + CHAT_T.qStart, 'typing', 0.5],
  [S.chat[0] + CHAT_T.answer, 'notification', 0.45],
  [S.chat[0] + CHAT_T.score - 61, 'impact-bass-2', 0.6], // swell peaks (2.03s) on the score
  ...MOBILE_T.phones.map((p): [number, string, number] => [S.mobile[0] + p, 'pop', 0.4]),
  [S.outro[0] + 16, 'impact-bass-1', 0.8], // logo lands
];

export const Promo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.navyDeep, fontFamily: `${FONT}, sans-serif`, direction: 'rtl' }}>
    <Scene span={S.intro}>
      {/* Scene 1 — HyperFrames logo intro (rendered by video/intro) */}
      <OffthreadVideo src={staticFile('intro.mp4')} muted />
    </Scene>
    <Scene span={S.numbers}><Numbers /></Scene>
    <Scene span={S.decades}><Decades /></Scene>
    <Scene span={S.tour}><Tour /></Scene>
    <Scene span={S.features}><Features /></Scene>
    <Scene span={S.chat}><Chat /></Scene>
    <Scene span={S.mobile}><Mobile /></Scene>
    <Scene span={S.outro}><Outro /></Scene>
    {CUTS.map((cut) => (
      <Sequence key={cut} from={cut - 9} durationInFrames={18}>
        <Wipe />
      </Sequence>
    ))}

    {/* Music bed: fade in, fade out over the last 1.5s */}
    <Audio
      src={staticFile('music/bgm.wav')}
      volume={(f) => interpolate(f, [0, 12, TOTAL - 45, TOTAL - 2], [0, 0.8, 0.8, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
    />
    {SFX.map(([at, name, vol], i) => (
      <Sequence key={`${name}-${i}`} from={Math.max(0, at)}>
        <Audio src={staticFile(`sfx/${name}.mp3`)} volume={vol} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
