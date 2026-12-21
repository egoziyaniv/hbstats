import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

// Gentle scale-down in the last 16 frames of a scene (the wipe covers the cut).
export const useExit = () => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  return interpolate(f, [d - 16, d], [1, 0.94], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
};
