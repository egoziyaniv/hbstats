#!/bin/bash
# 4K60 master, then two 1080p60 copies made from it side by side: full quality, and a light one for messaging apps
set -euo pipefail
cd "$(dirname "$0")/../remotion"
npx remotion render src/index.ts StatsAIPromo out/statsai-film-4k.mp4 --scale=2 --image-format=png --crf=15 --color-space=bt709 --audio-bitrate=320k --concurrency=10 --log=error
V="-vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -v error -y -i out/statsai-film-4k.mp4 $V -crf 15 -c:a copy out/statsai-film-45s.mp4 &
ffmpeg -v error -y -i out/statsai-film-4k.mp4 $V -crf 23 -c:a aac -b:a 192k out/statsai-film-45s-share.mp4 &
wait
