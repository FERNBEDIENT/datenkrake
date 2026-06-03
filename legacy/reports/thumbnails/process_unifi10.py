import os, sys, numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW  = os.path.join(ROOT, "raw")

with open(os.path.join(ROOT, "unifi_ids.txt"), encoding="utf-8") as f:
    ids = [ln.strip() for ln in f if len(ln.strip()) == 11][:10]

# Show the titles being used
titles = {}
with open(os.path.join(ROOT, "unifi_matches.txt"), encoding="utf-8") as f:
    for ln in f:
        if "\t" in ln:
            v, t = ln.rstrip("\n").split("\t", 1)
            titles[v] = t
print("Last 10 unifi videos:")
for i, v in enumerate(ids, 1):
    print(f"  {i:2}. {v}  {titles.get(v,'')}")

paths = [os.path.join(RAW, f"{v}.jpg") for v in ids]
paths = [p for p in paths if os.path.exists(p)]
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
for p in paths:
    a = load_norm(p)
    sum_  += a
    sum2_ += a * a
    n += 1

mean = (sum_ / n).astype(np.float32)
var  = np.maximum(sum2_ / n - (sum_ / n) ** 2, 0).astype(np.float32)
std_rgb = np.sqrt((np.sqrt(var) ** 2).sum(axis=-1))

lo = float(np.percentile(std_rgb, 2))
hi = float(np.percentile(std_rgb, 98))
print(f"std combined  p2={lo:.2f}  median={np.median(std_rgb):.2f}  p98={hi:.2f}")
agree = np.clip(1.0 - (std_rgb - lo) / max(hi - lo, 1e-6), 0.0, 1.0)

Image.fromarray(mean.clip(0,255).astype(np.uint8)).save(
    os.path.join(ROOT, "unifi10_overlay_average.jpg"), quality=95)

for gamma, name in [(1.0, "soft"), (1.8, "med"), (3.0, "hard")]:
    w = agree ** gamma
    out_black = (mean * w[..., None]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_black).save(
        os.path.join(ROOT, f"unifi10_consensus_black_{name}.jpg"), quality=95)
    grey = np.full_like(mean, 128.0)
    out_grey = (mean * w[..., None] + grey * (1 - w[..., None])).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_grey).save(
        os.path.join(ROOT, f"unifi10_consensus_grey_{name}.jpg"), quality=95)
    print(f"  saved gamma={gamma} ({name})")

amap = (agree ** 1.5 * 255).astype(np.uint8)
Image.fromarray(amap).save(os.path.join(ROOT, "unifi10_agreement_map.jpg"), quality=95)
print("Done.")
