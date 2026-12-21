# StatsAI promo video (15s)

Two tools, one film:

- **`intro/`** — HyperFrames (HTML + GSAP). The 3.5s logo reveal.
- **`remotion/`** — Remotion (React). The full 15s film: plays the intro clip, then the data scene (live production numbers), the features scene (with a mock AI chat) and the closing card.

## Build

```bash
# 1. Render the intro with HyperFrames → it becomes a Remotion asset
cd video/intro
npx --yes hyperframes@0.10.58 render -o ../remotion/public/intro.mp4 --quality high

# 2. Render the full film with Remotion
cd ../remotion
npm install
npx remotion render src/index.ts StatsAIPromo out/statsai-promo.mp4 --codec h264 --crf 16
```

Live preview: `npx hyperframes preview` (in `intro/`) or `npx remotion studio src/index.ts` (in `remotion/`).

The numbers are in `remotion/src/theme.ts` (`STATS`). They were taken from the production DB on 21.12.2026; update them before re-rendering.
