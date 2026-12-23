# StatsAI film (45s, 4K60)

One idea: **every dot on screen is a real played game from the database.**

| Seconds | What happens |
|---|---|
| 0–4 | "משחק אחד" waits for its period; one dot drops, bounces and becomes it (the 1945 cup final, the earliest game in the DB) |
| 4–14 | "כל נקודה היא משחק." 17,475 games rain into their years while the camera pulls back |
| 14–18 | The same dots form a football: "17,475 משחקים. באתר אחד. statsai.co.il" |
| 18–25 | Kick. "למשל, הפועל באר שבע": 2,852 games by goal difference; dive into the outlier |
| 25–33 | 15:0 v Beitar Jaffa, 10.5.1958, goal by goal |
| 33–39.5 | Three whole cards from the site, readable on a phone (line-up, top scorers, table), then the wall |
| 39.5–45 | The dots form the logo, the red one becomes the first period of statsai.co.il, "חפשו את הקבוצה שלכם." |

- `intro/`: HyperFrames (HTML + GSAP), the 4s opener.
- `remotion/`: Remotion (React + canvas), everything else and the final render. `src/film/dots.ts` is the dot engine, `board.ts` the card wall, `Film.tsx` the scenes.
- Music grid: 120 BPM, a bar every 2 seconds. Cuts sit on bars.

## Numbers

`src/film/dots.json` is generated from a DB export (24.12.2026). It counts only games that were played: no fixtures, no cancelled games. Be'er Sheva means Hapoel only.
The export was also cleaned of 47 rows that are certainly the same game twice: 41 State Cup finals that also exist as a league game dated 1 September, and 6 games from 2019–2020 imported under two API-Football ids. They are still in the production DB.

    node scripts/build-dots.js <games.json> [YYYY-MM-DD]

## Media (not in git)

- `node scripts/capture-cards.js` captures the product cards into `remotion/public/cards/`. They are live pages: recapture before re-rendering and check the captions in `board.ts` (team, season, rounds played).
- Opener frames, from `intro/`: `npx hyperframes@0.10.58 render --resolution 4k --fps 60 --format png-sequence --output ../remotion/public/intro`
- `remotion/public/music/bed.wav`: made locally with MusicGen (`scripts/musicgen-seed.py`).
- `remotion/public/sfx/`: whooshes and impacts from Pixabay (raw files may not be redistributed); ball kick, bounce, whistle and stadium crowd are CC0, from Openverse.

## Build

    python scripts/mix.py       # needs numpy, scipy, librosa, soundfile
    scripts/master.sh           # -14 LUFS
    scripts/render.sh           # out/statsai-film-4k.mp4 and the 1080p copies
