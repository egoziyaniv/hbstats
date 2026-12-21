import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const FPS = 30;
// Scene cuts (frames). Intro is the HyperFrames render (3.5s).
export const CUT_NUMBERS = 105;
export const CUT_FEATURES = 225;
export const CUT_OUTRO = 345;
export const TOTAL = 450; // 15s

export const C = {
  red: '#e31e24',
  redSoft: '#ff5a5f',
  navy: '#0c1324',
  navyDeep: '#070b14',
  card: 'rgba(255,255,255,0.055)',
  line: 'rgba(255,255,255,0.10)',
  ink: '#ffffff',
  inkDim: 'rgba(255,255,255,0.62)',
  paper: '#f5f6fa',
  slate: '#111827',
};

export const FONT = 'Heebo';
loadFont({ family: FONT, url: staticFile('Heebo.ttf'), weight: '100 900' });

// Live production numbers, 21.12.2026
export const STATS = {
  seasons: 80,
  games: 17748,
  players: 32958,
  events: 158192,
  lineups: 321505,
};
