#!/usr/bin/env bash
set -e
N=120
for f in videos/*.mp4; do
  name=$(basename "$f" .mp4)
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  fps=$(python -c "print(max($N/$D,0.01))")
  mkdir -p "frames/$name"
  ffmpeg -y -hide_banner -loglevel error -i "$f" -vf "fps=${fps},scale=320:180" "frames/$name/%04d.png"
  echo "  $name -> $(ls frames/$name | wc -l) frames"
done
