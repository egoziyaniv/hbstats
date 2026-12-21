# StatsAI promo video (45s)

Two tools, one film:

- **`intro/`** — HyperFrames (HTML + GSAP): the 4.8s logo reveal.
- **`remotion/`** — Remotion (React): the full 45s film. It plays the intro clip, then 7 scenes: live numbers → games per decade → site tour (real screenshots) → features → AI chat (a real answer from the DB) → mobile → closing card. It also lays the music bed and the sound effects.

The cuts sit on the music's half-bars (125 BPM). Every number lives in `remotion/src/theme.ts` (taken from the production DB on 21.12.2026).

## Media (not in git)

Screenshots, music and sound effects are regenerated locally and are not committed:

```bash
# Real screenshots of statsai.co.il → remotion/public/shots/
node video/scripts/capture-shots.js

# Music: local MusicGen (original track, no licence), 125 BPM, then cut to 45s at bar boundaries
python3 -m venv /tmp/mg && /tmp/mg/bin/pip install torch transformers soundfile numpy
/tmp/mg/bin/python video/scripts/musicgen-seed.py "energetic modern sports broadcast theme, driving electronic beat, punchy kick and claps, pulsing synth bass, bright synth stabs, uplifting and confident, stadium energy, 124 bpm, no vocals" seedA.wav 7
/tmp/mg/bin/python video/scripts/build-bgm.py seedA.wav video/remotion/public/music/bgm.wav

# Sound effects: copy from the HyperFrames media-use skill library (Pixabay licence: commercial use OK, but the raw files may not be redistributed)
cp ~/.claude/skills/media-use/audio/assets/sfx/{whoosh,whoosh-cinematic,impact-bass-1,impact-bass-2,sparkle,pop,typing,notification,click-soft}.mp3 video/remotion/public/sfx/
```

## Build

```bash
cd video/intro
npx --yes hyperframes@0.10.58 render -o ../remotion/public/intro.mp4 --quality high

cd ../remotion && npm install
npx remotion render src/index.ts StatsAIPromo out/raw.mp4 --codec h264 --crf 16 --audio-bitrate 256k
# Loudness normalization (-14 LUFS, true peak -1.5 dB)
ffmpeg -i out/raw.mp4 -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 256k -movflags +faststart out/statsai-promo-45s.mp4
```

Live preview: `npx remotion studio src/index.ts` (in `remotion/`).
