#!/bin/bash
# 4K60 master, then a 1080p60 copy scaled down from it
set -euo pipefail
cd "$(dirname "$0")/../remotion"
npx remotion render src/index.ts StatsAIPromo out/statsai-film-4k.mp4 --scale=2 --image-format=png --crf=15 --color-space=bt709 --audio-bitrate=320k --concurrency=10 --log=error
ffmpeg -v error -y -i out/statsai-film-4k.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy -movflags +faststart out/statsai-film-45s.mp4
ffmpeg -v error -y -i out/statsai-film-45s.mp4 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart out/statsai-film-45s-share.mp4
