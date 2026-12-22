#!/bin/sh
# Render the promo film: 52 s at 60 frames a second, drawn at 4K and scaled to 1080p. About 13 GB of temporary frames.
set -e
cd "$(dirname "$0")"
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
rm -rf renders/promo; mkdir -p renders/promo/frames
export CAM=./promo.mjs Q='&film=1'; p=
for i in 0 1040 2080; do node render.mjs clip renders/promo/frames $i $((i+1040)) 3120 3840 2160 & p="$p $!"; done
for i in $p; do wait $i; done
../.venv/bin/python promo_captions.py 60 renders/santiago-promo.mp4
rm -r renders/promo
