#!/bin/sh
# Puts a sound track from film/sound.py on the films, or takes the sound off, without encoding the picture again.
#   sh film/mux.sh viento|acorde|acorde-viento|none [wide|tall]
# Changes film/renders/sobrevuela-<format>.mp4 in place. With DEST=folder it writes folder/sobrevuela-<format>-<name>.mp4 instead
set -e
cd "$(dirname "$0")/.."
s=${1:?Name a sound track, or none}
[ "$s" = none ] || [ -f film/renders/sound-$s.wav ] || .venv/bin/python film/sound.py $s
for f in ${2:-wide tall}; do v=film/renders/sobrevuela-$f.mp4; o=${DEST:+$DEST/sobrevuela-$f-$s.mp4}; o=${o:-film/renders/tmp-$f.mp4}
 if [ "$s" = none ]; then ffmpeg -v error -y -i $v -map 0:v -c copy -movflags +faststart $o
 else ffmpeg -v error -y -i $v -i film/renders/sound-$s.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart $o; fi
 if [ -n "$DEST" ]; then echo $o; else mv $o $v; echo $v; fi
done
