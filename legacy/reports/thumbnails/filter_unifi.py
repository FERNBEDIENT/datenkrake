import re, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

src = r"c:\Users\info\Downloads\jan\thumbnails\all_videos.txt"
dst_ids = r"c:\Users\info\Downloads\jan\thumbnails\unifi_ids.txt"
dst_log = r"c:\Users\info\Downloads\jan\thumbnails\unifi_matches.txt"

with open(src, encoding="utf-8") as f:
    rows = [ln.rstrip("\n") for ln in f if "\t" in ln]

hits = []
for ln in rows:
    vid, title = ln.split("\t", 1)
    if re.search(r"unifi", title, re.I) and len(vid) == 11:
        hits.append((vid, title))

with open(dst_ids, "w", encoding="utf-8") as f:
    for vid, _ in hits:
        f.write(vid + "\n")
with open(dst_log, "w", encoding="utf-8") as f:
    for vid, t in hits:
        f.write(f"{vid}\t{t}\n")

print(f"total videos: {len(rows)}")
print(f"unifi-matching: {len(hits)}")
for vid, t in hits[:5]:
    print(f"  {vid}  {t}")
print("  ...")
for vid, t in hits[-3:]:
    print(f"  {vid}  {t}")
