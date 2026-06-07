#!/usr/bin/env bash
set -e
H=720          # barcode height
C=120          # columns (sampled frames) per video
mkdir -p strips
for f in videos/*.mp4; do
  name=$(basename "$f" .mp4)
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  fps=$(python -c "print(max($C/$D, 0.01))")
  echo ">> $name  dur=${D}s  fps=${fps}"
  ffmpeg -y -hide_banner -loglevel error -i "$f" \
    -vf "fps=${fps},scale=1:${H},tile=${C}x1" -frames:v 1 -update 1 "strips/${name}.png"
  magick "strips/${name}.png" -resize ${C}x${H}! "strips/${name}.png"
done
echo "== combining =="
magick +append strips/*.png barcode_combined.png
magick identify barcode_combined.png
