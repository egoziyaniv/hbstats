# StatsAI film (45s, 4K60)

One idea: **every dot on screen is a real played game from the database.**

| Seconds | What happens |
|---|---|
| 0–4 | One dot drops, bounces and becomes the period of "משחק אחד." (the 1945 cup game, the earliest in the DB) |
| 4–14 | 17,522 games rain into their years while the camera pulls back |
| 14–18 | The same dots form a football |
| 18–25 | Kick. Hapoel Be'er Sheva's 2,856 games by goal difference; dive into the outlier |
| 25–33 | 15:0 v Beitar Jaffa, 10.5.1958, goal by goal |
| 33–39.5 | Real cards captured from the site, then the whole wall |
| 39.5–45 | The dots form the logo; the red one becomes the first period of statsai.co.il |

- `intro/`: HyperFrames (HTML + GSAP), the 4s opener.
- `remotion/`: Remotion (React + canvas), everything else and the final render. `src/film/dots.ts` is the dot engine, `board.ts` the card wall, `Film.tsx` the scenes.
- Music grid: 120 BPM, a bar every 2 seconds. Cuts sit on bars.

## Numbers

`src/film/dots.json` is generated from a DB export (24.12.2026). It counts only games that were played: no fixtures, no cancelled games. Be'er Sheva means Hapoel only.

    node scripts/build-dots.js <games.json> [YYYY-MM-DD]

## Media (not in git)

- `node scripts/capture-cards.js` captures the product cards into `remotion/public/cards/`.
- Opener frames, from `intro/`: `npx hyperframes@0.10.58 render --resolution 4k --fps 60 --format png-sequence --output ../remotion/public/intro`
- `remotion/public/music/bed.wav`: made locally with MusicGen (`scripts/musicgen-seed.py`).
- `remotion/public/sfx/`: whooshes and impacts from Pixabay (raw files may not be redistributed); ball kick, bounce, whistle and stadium crowd are CC0, from Openverse.

## Build

    python scripts/mix.py       # needs numpy, scipy, librosa, soundfile
    scripts/master.sh           # -14 LUFS
    scripts/render.sh           # out/statsai-film-4k.mp4 and the 1080p copies
