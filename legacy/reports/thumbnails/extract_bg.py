import os, sys, numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = r"c:\Users\info\Downloads\jan\thumbnails"
RAW  = os.path.join(ROOT, "raw")

ids = [
    "6HtW8Wjlg1A",
    "elPoCEJrubI",
    "nMrV54izIIM",
    "ySFLe671afI",
]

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

# Load all 4 into a stack (4 * 1920*1080*3 * 4B ~ 95MB — fine)
stack = np.stack([load_norm(os.path.join(RAW, f"{v}.jpg")) for v in ids], axis=0)
print(f"stack {stack.shape}")

mean = stack.mean(axis=0)
# Per-pixel max channel deviation from mean across all images
# (more robust signal than std for "are they all the same?")
dev = np.abs(stack - mean[None, ...]).max(axis=(0, 3))   # H,W — worst-case channel deviation
std_rgb = np.sqrt(((stack - mean[None, ...]) ** 2).mean(axis=0).sum(axis=-1))  # combined std
print(f"max-dev   min={dev.min():.2f}  median={np.median(dev):.2f}  p90={np.percentile(dev,90):.2f}  max={dev.max():.2f}")
print(f"std_rgb   min={std_rgb.min():.2f}  median={np.median(std_rgb):.2f}  p90={np.percentile(std_rgb,90):.2f}  max={std_rgb.max():.2f}")

# Median image — robust per-pixel central value (better than mean for "the background color")
median = np.median(stack, axis=0).astype(np.float32)

# Save median (no transparency) for reference
Image.fromarray(median.clip(0,255).astype(np.uint8)).save(
    os.path.join(ROOT, "bg4_median.jpg"), quality=95)

# Helper: clean up the mask with morphological ops to remove speckle
from PIL import ImageFilter
def clean_mask(mask_bool):
    m = Image.fromarray((mask_bool.astype(np.uint8) * 255), mode="L")
    # Erode then dilate (open) to drop tiny "kept" islands inside foreground regions
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    return np.asarray(m, dtype=np.uint8)

# Build several thresholded RGBA outputs.  Threshold is on the per-pixel max channel
# deviation: a pixel is "background" if NO image deviates from the mean by more than T.
for T, name in [(10, "tight"), (20, "med"), (35, "loose"), (60, "veryloose")]:
    keep = dev <= T                                       # bool H,W
    alpha = clean_mask(keep)                              # uint8 0/255
    pct = (alpha > 0).mean() * 100
    print(f"  threshold={T:3d} ({name}): kept {pct:.1f}% of pixels")

    rgba = np.dstack([median.clip(0,255).astype(np.uint8), alpha])
    Image.fromarray(rgba, mode="RGBA").save(os.path.join(ROOT, f"bg4_extract_{name}.png"))

    # Also a "black-where-foreground" jpg for quick preview
    out = median.copy()
    out[alpha == 0] = 0
    Image.fromarray(out.clip(0,255).astype(np.uint8)).save(
        os.path.join(ROOT, f"bg4_extract_{name}_onblack.jpg"), quality=95)

# Soft version: alpha proportional to agreement (no hard cutoff)
lo, hi = float(np.percentile(dev, 5)), float(np.percentile(dev, 70))
soft = np.clip(1.0 - (dev - lo) / max(hi - lo, 1e-6), 0.0, 1.0)
alpha_soft = (soft * 255).astype(np.uint8)
rgba_soft = np.dstack([median.clip(0,255).astype(np.uint8), alpha_soft])
Image.fromarray(rgba_soft, mode="RGBA").save(os.path.join(ROOT, "bg4_extract_soft.png"))

# A diff heatmap for inspection
Image.fromarray(np.clip(dev * 2, 0, 255).astype(np.uint8)).save(
    os.path.join(ROOT, "bg4_diff_heatmap.jpg"), quality=95)
print("Done.")
