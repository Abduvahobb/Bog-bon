#!/bin/bash
# kadrlar + musiqa -> mp4: yigish.sh <kadrlar papkasi> <musiqa.wav> <chiqish.mp4>
set -e; D=94; F=24; X=0.4; I=(); FL=""; P="[0:v]"; O=0
for n in 0 1 2 3 4 5 6; do I+=(-framerate $F -i "$1/s${n}_%03d.jpg"); done
for n in 1 2 3 4 5 6; do O=$(python3 -c "print(round($n*($D/$F-$X),3))"); FL+="${P}[$n:v]xfade=transition=fade:duration=$X:offset=$O[v$n];"; P="[v$n]"; done
ffmpeg -y -loglevel error "${I[@]}" -i "$2" -filter_complex "${FL}[v6]format=yuv420p[v]" -map "[v]" -map 7:a -c:v libx264 -crf 21 -preset medium -c:a aac -b:a 160k -movflags +faststart -shortest "$3"
