#!/bin/sh
# Render the flyover: 720 frames at 4K, downsampled to 1080p30, credits over the last 4 seconds.
set -e
cd "$(dirname "$0")"
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
rm -rf renders/frames; mkdir -p renders/frames
node render.mjs clip renders/frames 0 360 720 3840 2160 & a=$!
node render.mjs clip renders/frames 360 720 720 3840 2160 & b=$!
wait $a; wait $b
../.venv/bin/python caption.py
ffmpeg -v error -y -framerate 30 -i renders/frames/%05d.jpg -loop 1 -framerate 30 -i renders/caption.png -filter_complex "[0]scale=1920:1080:flags=lanczos[v];[1]format=rgba,fade=in:st=20:d=0.6:alpha=1[c];[v][c]overlay=shortest=1,format=yuv420p" -c:v libx264 -crf 17 -preset medium -movflags +faststart renders/santiago-from-the-sky.mp4
rm -r renders/frames renders/caption.png
