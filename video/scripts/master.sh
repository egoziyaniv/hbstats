#!/bin/bash
# mix-raw.wav -> mix.wav at -14 LUFS / -1.5 dBTP (two-pass loudnorm)
set -euo pipefail
cd "$(dirname "$0")/../remotion/public/music"
M=$(ffmpeg -hide_banner -i mix-raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=20:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' |
  python3 -c "import json,sys;d=json.load(sys.stdin);print(':'.join(f'measured_{a}={d[b]}' for a,b in (('I','input_i'),('TP','input_tp'),('LRA','input_lra'),('thresh','input_thresh')))+':offset='+d['target_offset'])")
ffmpeg -v error -y -i mix-raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=20:${M}:linear=true" -ar 48000 -t 45 mix.wav
ffmpeg -hide_banner -i mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:|LRA:"
