#!/usr/bin/env bash
echo "name,duration_s,cuts" > out/scenecuts.csv
for f in videos/*.mp4; do
  name=$(basename "$f" .mp4)
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  cuts=$(ffmpeg -hide_banner -nostats -i "$f" -filter:v "select='gt(scene,0.3)',metadata=print" -an -f null - 2>&1 | grep -c "pts_time")
  echo "$name,$D,$cuts" >> out/scenecuts.csv
  echo "  $name  dur=${D%.*}s  cuts=$cuts"
done
