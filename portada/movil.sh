#!/bin/sh
# Flights for phones, into portada/data/web/movil-*: sh portada/movil.sh [santiago] [chile] [rapa-nui] [torres-del-paine] [san-pedro-de-atacama] [glaciar-union] [valparaiso] [canal-beagle] [estrecho-magallanes] [punta-arenas] [valle-del-elqui] [lago-llanquihue] [chiloe] [valdivia] [iquique] [antofagasta] [lago-villarrica] [aysen] [concepcion]. Without names it makes the listed pages again.
# Needs the flyovers with their data, and pnpm run view running.
set -e
cd "$(dirname "$0")/.."
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
[ $# -gt 0 ] || set -- santiago chile rapa-nui torres-del-paine san-pedro-de-atacama glaciar-union valparaiso canal-beagle estrecho-magallanes punta-arenas valle-del-elqui lago-llanquihue chiloe valdivia iquique antofagasta lago-villarrica aysen concepcion
R=portada/data/raw-movil W=portada/data/web; mkdir -p "$R" "$W"
for n in "$@"; do
 # Parts recorded at the same time, quality and size. Chile is three times as long, so it is smaller. Lake Llanquihue and Chiloé have woods in most of their pictures, which take more room
 q=26 z=900:1754
 case $n in
  santiago) set 0 361 721;;
  chile) set 0 575 1150 1725 2301; q=28 z=720:1404;;
  torres-del-paine | san-pedro-de-atacama | glaciar-union | valparaiso) set 0 481 961;;
  canal-beagle) set 0 631 1261;;
  valle-del-elqui) set 0 481 961 1441;;
  lago-llanquihue) set 0 521 1041 1561; q=28 z=810:1578;;
  chiloe) set 0 601 1201 1801; q=29 z=810:1578;;
  lago-villarrica) set 0 720 1440 2161; q=29 z=810:1578;;
  aysen) set 0 570 1140 1711; q=28 z=810:1578;;
  concepcion) set 0 550 1100 1651; q=28 z=810:1578;;
  iquique) set 0 720 1440; z=810:1578;;
  valdivia | antofagasta) set 0 750 1501; q=28 z=810:1578;;
  punta-arenas) set 0 411 821 1231;;
  estrecho-magallanes) set 0 641 1281 1921;;
  *) set 0 391 781;;
 esac
 rm -rf "$R/$n"; p=
 while [ $# -gt 1 ]; do node portada/movil.mjs $n "$R/$n" $1 $2 & p="$p $!"; shift; done
 for i in $p; do wait $i; done
 ffmpeg -v error -y -framerate 30 -i "$R/$n/%05d.jpg" -vf scale=$z:flags=lanczos,format=yuv420p -an -c:v libx264 -preset slow -crf $q -maxrate 6M -bufsize 12M -movflags +faststart "$W/movil-$n.mp4"
 ffmpeg -v error -y -i "$R/$n/00000.jpg" -vf scale=600:-2 "$R/$n.png"; cwebp -quiet -q 70 "$R/$n.png" -o "$W/movil-$n.webp"
done
rm -r "$R"; ls -l "$W"
