#!/bin/sh
# Pictures and hover loops for the home page, into portada/data/web/. Needs the three flyovers with their data, and pnpm run view running.
# Each clip is 13 s; the last second fades into the first, so that it repeats without a jump. The still is the first frame.
set -e
cd "$(dirname "$0")/.."
: "${CHROMIUM:?Set CHROMIUM to a Chrome or Chromium executable}"
R=portada/data/raw W=portada/data/web; rm -rf $R; mkdir -p $R $W
p=
for r in '0 195' '195 390'; do CAM=../portada/santiago.mjs node santiago/render.mjs clip $R/santiago $r 390 2560 2880 & p="$p $!"; done
for i in $p; do wait $i; done; p=
for r in '0 195' '195 390'; do node portada/chile.mjs $R/chile $r 390 & p="$p $!"; done
for i in $p; do wait $i; done; p=
for r in '0 195' '195 390'; do node portada/isla.mjs $R/isla $r 390 & p="$p $!"; done
for i in $p; do wait $i; done; p=
for n in santiago chile isla; do
 ffmpeg -v error -y -framerate 30 -i $R/$n/%05d.jpg -filter_complex "scale=1280:1440:flags=lanczos,split[a][b];[a]trim=start_frame=30,setpts=PTS-STARTPTS[a];[b]trim=end_frame=30,setpts=PTS-STARTPTS[b];[a][b]xfade=duration=1:offset=11,format=yuv420p" -an -c:v libx264 -preset slow -crf 26 -movflags +faststart $W/$n.mp4 & p="$p $!"
 ffmpeg -v error -y -i $R/$n/00030.jpg -vf scale=1600:1800:flags=lanczos $R/$n.png
done
for i in $p; do wait $i; done
for n in santiago chile isla; do cwebp -quiet -q 80 $R/$n.png -o $W/$n.webp; done
node portada/desierto.mjs $R/desierto.png; cwebp -quiet -q 80 $R/desierto.png -o $W/desierto.webp
node portada/share.mjs; rm -r $R; ls -l $W
