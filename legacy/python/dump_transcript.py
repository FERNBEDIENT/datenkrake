"""Dump transcript as readable timestamped paragraphs."""
import json
import sys
import re

VIDEO_ID = sys.argv[1] if len(sys.argv) > 1 else "LqQ4fZJRe0g"
d = json.load(open(f"transcripts/{VIDEO_ID}.json", encoding="utf-8"))
segs = d["segments"]


def fmt(t):
    t = int(t)
    h, r = divmod(t, 3600)
    m, s = divmod(r, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


# Group into ~chunks of ~25s
out = []
cur, cur_start = [], None
for s in segs:
    if not cur:
        cur_start = s["start"]
    cur.append(s["text"].replace("\n", " ").strip())
    if s["start"] - cur_start > 25:
        out.append((cur_start, " ".join(cur)))
        cur, cur_start = [], None
if cur:
    out.append((cur_start, " ".join(cur)))

with open(f"transcripts/{VIDEO_ID}.txt", "w", encoding="utf-8") as f:
    for t, txt in out:
        txt = re.sub(r"\s+", " ", txt).strip()
        f.write(f"[{fmt(t)}] {txt}\n\n")

print(f"[*] Wrote {len(out)} paragraphs to transcripts/{VIDEO_ID}.txt")
