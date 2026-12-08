#!/bin/bash
# grade com 8 quadros de um vídeo para conferência
f=$1; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f"); i=0
for k in 1 2 3 4 5 6 7 8; do t=$(python3 -c "print(round($d*($k-0.5)/8,1))"); ffmpeg -v error -y -ss $t -i "$f" -frames:v 1 -vf scale=640:360 /tmp/q$k.png; done
ffmpeg -v error -y $(for k in 1 2 3 4 5 6 7 8; do echo -i /tmp/q$k.png; done) -filter_complex "xstack=inputs=8:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h0|w0_h0+h0|0_h0+h0+h0|w0_h0+h0+h0" /tmp/grade.png
