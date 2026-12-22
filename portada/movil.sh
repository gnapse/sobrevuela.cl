#!/bin/sh
# Flights for phones, into portada/data/web/movil-*. Needs the flyovers with their data, and pnpm view running. Takes about 5 minutes.
set -e
cd "$(dirname "$0")/.."
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
R=portada/data/raw-movil W=portada/data/web; rm -rf "$R"; mkdir -p "$R" "$W"
run(){ p=; for r in "$@"; do node portada/movil.mjs $r & p="$p $!"; done; for i in $p; do wait $i; done; }
run "santiago $R/santiago 0 361" "santiago $R/santiago 361 721" "isla-de-pascua $R/isla-de-pascua 0 391" "isla-de-pascua $R/isla-de-pascua 391 781"
run "chile $R/chile 0 575" "chile $R/chile 575 1150" "chile $R/chile 1150 1725" "chile $R/chile 1725 2301"
p=
# name:quality:size. Chile is three times as long, so it is smaller
for x in santiago:26:900:1754 chile:28:720:1404 isla-de-pascua:26:900:1754; do n=${x%%:*}; x=${x#*:}; q=${x%%:*}; z=${x#*:}
 ffmpeg -v error -y -framerate 30 -i "$R/$n/%05d.jpg" -vf scale=$z:flags=lanczos,format=yuv420p -an -c:v libx264 -preset slow -crf $q -maxrate 6M -bufsize 12M -movflags +faststart "$W/movil-$n.mp4" & p="$p $!"
 ffmpeg -v error -y -i "$R/$n/00000.jpg" -vf scale=600:-2 "$R/$n.png"; cwebp -quiet -q 70 "$R/$n.png" -o "$W/movil-$n.webp"
done; for i in $p; do wait $i; done
rm -r "$R"; ls -l "$W"
