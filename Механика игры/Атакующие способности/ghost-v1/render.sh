#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
node emerge.cjs wide >"$temp/entry.mjpg"
node circle.cjs wide >"$temp/flight.mjpg"
node retreat.cjs wide >>"$temp/flight.mjpg"
node dash.cjs full >>"$temp/flight.mjpg"
ffmpeg -v error -y -framerate 60 -f mjpeg -i "$temp/entry.mjpg" -framerate 30 -f mjpeg -i "$temp/flight.mjpg" -filter_complex "[0:v]fps=30,setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,fps=30,scale=800:480:flags=lanczos,split[p][q];[p]palettegen=max_colors=256:stats_mode=full[pal];[q][pal]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 preview.gif
