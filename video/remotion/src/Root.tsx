import React from 'react';
import { Composition } from 'remotion';
import { Film } from './film/Film';
import { DUR, FPS, H, W } from './film/util';

export const Root: React.FC = () => <Composition id="StatsAIPromo" component={Film} durationInFrames={DUR * FPS} fps={FPS} width={W} height={H} />;
