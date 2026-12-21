import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const FPS = 30;

// Scene timeline (frames @30fps). Intro is the HyperFrames render (4.8s).
// Cuts sit on the music's half-bars (125 BPM → 0.96s = 28.8 frames).
export const SCENES = {
  intro: [0, 144],
  numbers: [144, 288],
  decades: [288, 461],
  tour: [461, 691],
  features: [691, 835],
  chat: [835, 1008],
  mobile: [1008, 1181],
  outro: [1181, 1350],
} as const;
export const TOTAL = 1350; // 45s
export const CUTS = [144, 288, 461, 691, 835, 1008, 1181];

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

// Games in the database per decade (production, 21.12.2026)
export const DECADES = [
  { d: 1950, n: 160 },
  { d: 1960, n: 330 },
  { d: 1970, n: 808 },
  { d: 1980, n: 395 },
  { d: 1990, n: 2655 },
  { d: 2000, n: 2494 },
  { d: 2010, n: 5816 },
  { d: 2020, n: 5089 },
];

// A real answer from the database: Hapoel Be'er Sheva's biggest win on record
export const BIGGEST_WIN = { home: 'הפועל באר שבע', away: 'בית״ר יפו', hs: 15, as: 0, date: '10.5.1958' };
