import os, sys, urllib.request, urllib.error, numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW  = os.path.join(ROOT, "raw")
os.makedirs(RAW, exist_ok=True)

# all_videos.txt is newest-first. The "first 100" uploaded = oldest 100 = last 100 lines.
with open(os.path.join(ROOT, "all_videos.txt"), encoding="utf-8") as f:
    rows = [ln.rstrip("\n") for ln in f if "\t" in ln]
print(f"{len(rows)} total videos")

oldest = rows[-100:]  # chronologically first 100
ids_titles = []
for ln in oldest:
    vid, title = ln.split("\t", 1)
    if len(vid) == 11:
        ids_titles.append((vid, title))
print(f"{len(ids_titles)} ids selected (first 100 uploaded)")
print(f"  oldest in set:  {ids_titles[-1][0]}  {ids_titles[-1][1]}")
print(f"  newest in set:  {ids_titles[0][0]}  {ids_titles[0][1]}")

QUALITIES = ["maxresdefault", "sddefault", "hqdefault", "mqdefault", "default"]

def fetch(vid):
    out = os.path.join(RAW, f"{vid}.jpg")
    if os.path.exists(out) and os.path.getsize(out) > 1500:
        return out, "cached"
    for q in QUALITIES:
        url = f"https://i.ytimg.com/vi/{vid}/{q}.jpg"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as r:
                buf = r.read()
            if len(buf) < 1500:
                continue
            with open(out, "wb") as f:
                f.write(buf)
            return out, q
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
        except Exception as e:
            print(f"  {vid} {q}: {e}")
    return None, None

paths = []
for i, (vid, _) in enumerate(ids_titles, 1):
    p, q = fetch(vid)
    if p:
        paths.append(p)
        if i % 10 == 0 or q != "cached":
            print(f"[{i:3}/{len(ids_titles)}] {vid} -> {q}")
    else:
        print(f"[{i:3}/{len(ids_titles)}] {vid} -> FAILED")
print(f"\n{len(paths)} thumbnails available")

W, H = 1920, 1080
def load_norm(p):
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
    return np.asarray(im, dtype=np.float32)

sum_  = np.zeros((H, W, 3), dtype=np.float64)
sum2_ = np.zeros((H, W, 3), dtype=np.float64)
n = 0
for i, p in enumerate(paths, 1):
    try:
        a = load_norm(p)
    except Exception as e:
        print(f"skip {p}: {e}"); continue
    sum_  += a
    sum2_ += a * a
    n += 1
    if i % 25 == 0: print(f"  pass {i}/{len(paths)}")

mean = (sum_ / n).astype(np.float32)
var  = np.maximum(sum2_ / n - (sum_ / n) ** 2, 0).astype(np.float32)
std_rgb = np.sqrt((np.sqrt(var) ** 2).sum(axis=-1))

lo = float(np.percentile(std_rgb, 2))
hi = float(np.percentile(std_rgb, 98))
print(f"std combined  p2={lo:.2f}  median={np.median(std_rgb):.2f}  p98={hi:.2f}")
agree = np.clip(1.0 - (std_rgb - lo) / max(hi - lo, 1e-6), 0.0, 1.0)

Image.fromarray(mean.clip(0,255).astype(np.uint8)).save(
    os.path.join(ROOT, "first100_overlay_average.jpg"), quality=95)

for gamma, name in [(1.0, "soft"), (1.8, "med"), (3.0, "hard")]:
    w = agree ** gamma
    out_black = (mean * w[..., None]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_black).save(
        os.path.join(ROOT, f"first100_consensus_black_{name}.jpg"), quality=95)
    grey = np.full_like(mean, 128.0)
    out_grey = (mean * w[..., None] + grey * (1 - w[..., None])).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_grey).save(
        os.path.join(ROOT, f"first100_consensus_grey_{name}.jpg"), quality=95)
    print(f"  saved gamma={gamma} ({name})")

amap = (agree ** 1.5 * 255).astype(np.uint8)
Image.fromarray(amap).save(os.path.join(ROOT, "first100_agreement_map.jpg"), quality=95)
print("Done.")
