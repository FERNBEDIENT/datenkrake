import os, glob, numpy as np
from PIL import Image

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW = os.path.join(ROOT, "raw")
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
    return np.asarray(im, dtype=np.float32)  # 0..255

paths = sorted(glob.glob(os.path.join(RAW, "*.jpg")))
print(f"{len(paths)} thumbnails")

# Streaming sum / sum-of-squares — avoids holding all 100 images at once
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
    if i % 20 == 0: print(f"  pass1 {i}/{len(paths)}")

mean = (sum_ / n).astype(np.float32)
var  = np.maximum(sum2_ / n - (sum_ / n) ** 2, 0).astype(np.float32)
std  = np.sqrt(var)               # per-channel
std_rgb = np.sqrt(std[..., 0]**2 + std[..., 1]**2 + std[..., 2]**2)   # combined

# Map std -> agreement in [0,1].  Stretch between the 2nd and 98th percentile of
# std so the full dynamic range is used (real footage never has std=0 anywhere).
lo = np.percentile(std_rgb, 2)
hi = np.percentile(std_rgb, 98)
print(f"std (combined) min={std_rgb.min():.2f}  p2={lo:.2f}  median={np.median(std_rgb):.2f}  p98={hi:.2f}  max={std_rgb.max():.2f}")
agree = np.clip(1.0 - (std_rgb - lo) / max(hi - lo, 1e-6), 0.0, 1.0)  # H,W in [0,1]

# Gamma sharpens the contrast between "agreeing" and "disagreeing" areas
for gamma, name in [(1.0, "soft"), (1.8, "med"), (3.0, "hard")]:
    w = agree ** gamma                # H,W
    # Fade-to-black: agreeing pixels keep mean color, noisy ones go dark
    out_black = (mean * w[..., None]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_black).save(os.path.join(ROOT, f"consensus_black_{name}.jpg"), quality=95)
    # Fade-to-grey: noisy pixels collapse to a neutral 128-grey (less harsh)
    grey = np.full_like(mean, 128.0)
    out_grey = (mean * w[..., None] + grey * (1 - w[..., None])).clip(0, 255).astype(np.uint8)
    Image.fromarray(out_grey).save(os.path.join(ROOT, f"consensus_grey_{name}.jpg"), quality=95)
    print(f"  saved gamma={gamma} ({name})")

# Also: pure agreement map (heat-style grayscale) — bright = high agreement
amap = (agree ** 1.5 * 255).astype(np.uint8)
Image.fromarray(amap).save(os.path.join(ROOT, "agreement_map.jpg"), quality=95)
print("Done.")
