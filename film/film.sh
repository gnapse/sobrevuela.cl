#!/bin/sh
# The film for the whole site, with sound (film/sound.py, chosen with SOUND=, see film/mux.sh), wide (1920 x 1080) and tall (1080 x 1920), 60 frames a second, into film/renders/. Needs pnpm run view running and the data of every page.
# About 15 GB of temporary frames for each format.   sh film/film.sh [wide|tall]
set -e
cd "$(dirname "$0")/.."
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
for f in ${1:-wide tall}; do R=film/renders/frames-$f; rm -rf "$R"; mkdir -p "$R"
 node -e "import('./film/clips.mjs').then(({CLIPS})=>{for(const c of CLIPS){const n=Math.round(c.dur*60),k=Math.ceil(n/110);for(let i=0;i<k;i++)console.log(c.id,'$f','$R/$f-'+c.id,Math.round(n*i/k),Math.round(n*(i+1)/k))}})" | xargs -P 4 -L 1 node film/shoot.mjs
 node film/join.mjs $f "$R" film/renders/sobrevuela-$f.mp4; rm -r "$R"; sh film/mux.sh ${SOUND:-acorde-viento} $f
done
