import os, sys, urllib.request, urllib.error, numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW  = os.path.join(ROOT, "raw")
os.makedirs(RAW, exist_ok=True)

ids = [
    "ZpTvGgWFIoY",
    "Ni-XYzJy05g",
    "ySFLe671afI",
    "nMrV54izIIM",
    "ht0XIxlxctE",
    "elPoCEJrubI",
    "6HtW8Wjlg1A",
    "amH16meBaks",
    "yPNBm5-2PrU",
]
print(f"{len(ids)} ids")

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
            if len(buf) < 1500: continue
            with open(out, "wb") as f: f.write(buf)
            return out, q
        except urllib.error.HTTPError as e:
            if e.code != 404: print(f"  {vid} {q}: HTTP {e.code}")
        except Exception as e:
            print(f"  {vid} {q}: {e}")
    return None, None

paths = []
for i, vid in enumerate(ids, 1):
    p, q = fetch(vid)
    print(f"[{i}/{len(ids)}] {vid} -> {q}")
    if p: paths.append(p)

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
    return np.asarray(im.resize((W, H), Image.LANCZOS), dtype=np.float32)

sum_  = np.zeros((H, W, 3), dtype=np.float64)
sum2_ = np.zeros((H, W, 3), dtype=np.float64)
n = 0
for p in paths:
    a = load_norm(p)
    sum_  += a; sum2_ += a * a; n += 1

mean = (sum_ / n).astype(np.float32)
var  = np.maximum(sum2_ / n - (sum_ / n) ** 2, 0).astype(np.float32)
std_rgb = np.sqrt((np.sqrt(var) ** 2).sum(axis=-1))

lo = float(np.percentile(std_rgb, 2))
hi = float(np.percentile(std_rgb, 98))
print(f"std combined  p2={lo:.2f}  median={np.median(std_rgb):.2f}  p98={hi:.2f}")
agree = np.clip(1.0 - (std_rgb - lo) / max(hi - lo, 1e-6), 0.0, 1.0)

Image.fromarray(mean.clip(0,255).astype(np.uint8)).save(
    os.path.join(ROOT, "custom9_overlay_average.jpg"), quality=95)

for gamma, name in [(1.0, "soft"), (1.8, "med"), (3.0, "hard")]:
    w = agree ** gamma
    Image.fromarray((mean * w[..., None]).clip(0, 255).astype(np.uint8)).save(
        os.path.join(ROOT, f"custom9_consensus_black_{name}.jpg"), quality=95)
    grey = np.full_like(mean, 128.0)
    Image.fromarray((mean * w[..., None] + grey * (1 - w[..., None])).clip(0, 255).astype(np.uint8)).save(
        os.path.join(ROOT, f"custom9_consensus_grey_{name}.jpg"), quality=95)
    print(f"  saved gamma={gamma}")

Image.fromarray((agree ** 1.5 * 255).astype(np.uint8)).save(
    os.path.join(ROOT, "custom9_agreement_map.jpg"), quality=95)
print("Done.")
