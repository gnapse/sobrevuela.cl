#!/bin/sh
# Pictures and hover loops for the home page, into portada/data/web/: sh portada/media.sh [santiago] [chile] [isla] [paine] [atacama] [valparaiso] [beagle] [estrecho] [elqui] [llanquihue] [chiloe] [valdivia] [iquique] [antofagasta] [lago-villarrica] [aysen] [concepcion] [desierto]. Without names it makes all of them again.
# Needs those flyovers with their data, and pnpm run view running. After it, node portada/share.mjs makes the pictures for shared links.
# Each clip is 13 s; the last second fades into the first, so that it repeats without a jump. The still is the first frame.
set -e
cd "$(dirname "$0")/.."
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
[ $# -gt 0 ] || set -- santiago chile isla paine atacama valparaiso beagle estrecho elqui llanquihue chiloe valdivia iquique antofagasta lago-villarrica aysen concepcion desierto
R=portada/data/raw W=portada/data/web; mkdir -p $R $W
for n in "$@"; do
 rm -rf "$R/$n"
 if [ $n = desierto ]; then node portada/desierto.mjs $R/desierto.png; cwebp -quiet -q 80 $R/desierto.png -o $W/desierto.webp; continue; fi
 p=
 [ $n != chile ] || { node portada/chile.mjs $R/chile-ancho.png; cwebp -quiet -q 80 $R/chile-ancho.png -o $W/chile-ancho.webp; }
 for r in '0 195' '195 390'; do
  case $n in
   santiago) CAM=../portada/santiago.mjs node santiago/render.mjs clip $R/santiago $r 390 2560 2880 & ;;
   valdivia | iquique | antofagasta | lago-villarrica | aysen | concepcion) node portada/ciudades.mjs "$n" $R/$n $r 390 & ;;
   *) node portada/$n.mjs $R/$n $r 390 & ;;
  esac
  p="$p $!"
 done
 for i in $p; do wait $i; done
 ffmpeg -v error -y -framerate 30 -i $R/$n/%05d.jpg -filter_complex "scale=1280:1440:flags=lanczos,split[a][b];[a]trim=start_frame=30,setpts=PTS-STARTPTS[a];[b]trim=end_frame=30,setpts=PTS-STARTPTS[b];[a][b]xfade=duration=1:offset=11,format=yuv420p" -an -c:v libx264 -preset slow -crf 26 -movflags +faststart $W/$n.mp4
 ffmpeg -v error -y -i $R/$n/00030.jpg -vf scale=1600:1800:flags=lanczos $R/$n.png
 cwebp -quiet -q 80 $R/$n.png -o $W/$n.webp
done
rm -r $R; ls -l $W
