#!/usr/bin/env bash
mkdir -p audio cuts
for f in videos/*.mp4; do
  name=$(basename "$f" .mp4)
  # 8kHz mono wav for loudness analysis
  ffmpeg -y -hide_banner -loglevel error -i "$f" -ac 1 -ar 8000 "audio/$name.wav"
  # scene cut timestamps
  ffmpeg -hide_banner -nostats -i "$f" -filter:v "select='gt(scene,0.3)',metadata=print:file=cuts/$name.txt" -an -f null - 2>/dev/null
  echo "  done $name"
done
