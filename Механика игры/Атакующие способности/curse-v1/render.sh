#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
for part in entry action depart; do
  node curse-complete.cjs "$part"
done | ffmpeg -y -v error -f image2pipe -framerate 25 -vcodec png -i - -filter_complex 'scale=484:352:flags=lanczos,split[p][q];[p]palettegen=max_colors=256:stats_mode=full[pal];[q][pal]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle' -loop 0 preview.gif
