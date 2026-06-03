import os, sys, urllib.request, urllib.error, io
from PIL import Image

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW = os.path.join(ROOT, "raw")
os.makedirs(RAW, exist_ok=True)

# Read IDs (file written by PowerShell tee is UTF-16-LE w/ BOM)
ids_path = os.path.join(ROOT, "ids.txt")
with open(ids_path, "rb") as f:
    data = f.read()
try:
    text = data.decode("utf-16")
except UnicodeError:
    text = data.decode("utf-8", "replace")
ids = [ln.strip() for ln in text.splitlines() if ln.strip() and len(ln.strip()) == 11]
print(f"Loaded {len(ids)} video ids")

QUALITIES = ["maxresdefault", "sddefault", "hqdefault", "mqdefault", "default"]

def fetch(vid):
    out = os.path.join(RAW, f"{vid}.jpg")
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        return out, "cached"
    for q in QUALITIES:
        url = f"https://i.ytimg.com/vi/{vid}/{q}.jpg"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as r:
                buf = r.read()
            # YouTube returns a 120x90 grey placeholder when the quality doesn't exist; min real size is ~2KB
            if len(buf) < 1500:
                continue
            with open(out, "wb") as f:
                f.write(buf)
            return out, q
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            print(f"  {vid} {q}: HTTP {e.code}")
        except Exception as e:
            print(f"  {vid} {q}: {e}")
    return None, None

paths = []
for i, vid in enumerate(ids, 1):
    p, q = fetch(vid)
    if p:
        paths.append(p)
        print(f"[{i:3}/{len(ids)}] {vid} -> {q}")
    else:
        print(f"[{i:3}/{len(ids)}] {vid} -> FAILED")

print(f"\nDownloaded {len(paths)} thumbnails")

# --- Overlay (average) ---
# Standardize to a common resolution. YouTube thumbnails are 16:9 — use 1920x1080.
W, H = 1920, 1080
acc = None
n = 0
for p in paths:
    try:
        im = Image.open(p).convert("RGB")
        # Crop to 16:9 if needed (some maxres come 1280x720, sd 640x480 etc.)
        iw, ih = im.size
        target = W / H
        ratio = iw / ih
        if ratio > target:
            new_w = int(ih * target); off = (iw - new_w) // 2
            im = im.crop((off, 0, off + new_w, ih))
        elif ratio < target:
            new_h = int(iw / target); off = (ih - new_h) // 2
            im = im.crop((0, off, iw, off + new_h))
        im = im.resize((W, H), Image.LANCZOS)
        arr_bytes = im.tobytes()
    except Exception as e:
        print(f"skip {p}: {e}")
        continue

    import numpy as np
    a = np.frombuffer(arr_bytes, dtype=np.uint8).reshape(H, W, 3).astype(np.float32)
    if acc is None:
        acc = a
    else:
        acc += a
    n += 1

if n == 0:
    print("No images to merge"); sys.exit(1)

import numpy as np
avg = (acc / n).clip(0, 255).astype("uint8")
out_avg = Image.fromarray(avg)
out_avg_path = os.path.join(ROOT, "overlay_average.jpg")
out_avg.save(out_avg_path, quality=95)
print(f"Saved {out_avg_path}  ({n} images averaged)")

# Also do a "screen" blend (lightens — useful for vibrant overlay)
acc2 = None
for p in paths:
    try:
        im = Image.open(p).convert("RGB")
        iw, ih = im.size
        target = W / H; ratio = iw / ih
        if ratio > target:
            new_w = int(ih * target); off = (iw - new_w) // 2
            im = im.crop((off, 0, off + new_w, ih))
        elif ratio < target:
            new_h = int(iw / target); off = (ih - new_h) // 2
            im = im.crop((0, off, iw, off + new_h))
        im = im.resize((W, H), Image.LANCZOS)
        a = np.asarray(im, dtype=np.float32) / 255.0
    except Exception:
        continue
    if acc2 is None:
        acc2 = 1.0 - a
    else:
        acc2 *= (1.0 - a)
screen = ((1.0 - acc2) * 255).clip(0, 255).astype("uint8")
out_screen_path = os.path.join(ROOT, "overlay_screen.jpg")
Image.fromarray(screen).save(out_screen_path, quality=95)
print(f"Saved {out_screen_path}")
