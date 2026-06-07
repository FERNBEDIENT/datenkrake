#!/usr/bin/env python
import os, glob, numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import gridspec

FRAMES = "frames"
os.makedirs("out", exist_ok=True)

# short titles (ASCII-safe), keyed by folder name
TITLES = {
 "01_uqbInsCglrk":"Wahrheit ueber unsere PV-Anlage",
 "02_sWXyiNADbFk":"Haussanierung: 12 Fehler",
 "03_e4Vr_E6L5w4":"Stadt entwickelt die Zukunft",
 "04_FxdyZqkjgCU":"Die Technik der Zukunft",
 "06_JNNtB1PVdUM":"Eure uebertriebenen Smarthomes",
 "07_YBZ8nEqh4RU":"Smarthome fuer die Familie",
 "08_mv4TtLk5nDM":"Nur den Garten bewaessern",
 "09_aHAJIlsU-oc":"Koennen wir gut gebrauchen",
 "10_IssbmXRZexw":"Warum so viel Strom?",
 "12_7pX5pb0X4nw":"Uebertriebene Smarthomes #34",
 "13_-tG_GE5KwMw":"Warum dieser Maehroboter?",
 "14_lr6XWQPRaR0":"Nuki Keypad 2 NFC",
 "15_qD32Y82nLZk":"Lego Smart Play Bricks",
 "16_wKDT6mcHnyE":"Was zieht bei dir ein?",
 "17_e_wcwp3bacg":"Deine Nachbarschaft aendert sich",
 "18_gsqJbtqjSpM":"Was ist bei Apple los?",
 "19_sf8M_Q8v8Ng":"Ich kann so nicht arbeiten",
 "20_2gF6gTgUiJY":"Die naechsten Wochen wild!",
}

vids = sorted([d for d in os.listdir(FRAMES) if os.path.isdir(os.path.join(FRAMES,d))])
print("videos:", len(vids))

def load_stack(v):
    fs = sorted(glob.glob(os.path.join(FRAMES, v, "*.png")))
    arr = np.stack([np.asarray(Image.open(f).convert("RGB"), dtype=np.float32) for f in fs])
    return arr  # (N,H,W,3)

data = {}
for v in vids:
    a = load_stack(v)
    data[v] = {
        "mean_frame": a.mean(axis=0),                       # (H,W,3)
        "mean_color": a.reshape(-1,3).mean(axis=0),         # (3,)
        "bright_t": a.mean(axis=(1,2,3)),                   # (N,)
        "stack": a,
    }
    print("loaded", v, a.shape)

# ---------- 1) Average-frame contact sheet ----------
ncol = 6; nrow = 3
fig = plt.figure(figsize=(ncol*2.6, nrow*1.9), dpi=130)
fig.patch.set_facecolor("#111")
for i, v in enumerate(vids):
    ax = fig.add_subplot(nrow, ncol, i+1)
    ax.imshow(data[v]["mean_frame"].astype(np.uint8))
    ax.set_title(TITLES.get(v,v), color="#ddd", fontsize=7)
    ax.axis("off")
fig.suptitle("Temporal average frame per video (newest -> oldest)", color="#fff", fontsize=12)
fig.tight_layout(rect=[0,0,1,0.96])
fig.savefig("out/avg_frames_contact_sheet.png", facecolor=fig.get_facecolor())
plt.close(fig); print("wrote avg_frames_contact_sheet.png")

# ---------- 2) Channel mean-color palette ----------
fig, ax = plt.subplots(figsize=(12, 3.2), dpi=140)
fig.patch.set_facecolor("#111")
for i, v in enumerate(vids):
    c = data[v]["mean_color"]/255.0
    ax.add_patch(plt.Rectangle((i,0),1,1,color=c))
    hexc = "#%02x%02x%02x" % tuple(data[v]["mean_color"].astype(int))
    lum = data[v]["mean_color"].mean()
    ax.text(i+0.5, 0.5, hexc, rotation=90, ha="center", va="center",
            fontsize=7, color="white" if lum<128 else "black")
ax.set_xlim(0,len(vids)); ax.set_ylim(0,1); ax.axis("off")
ax.set_title("Channel palette - mean color of each video", color="#fff", fontsize=12)
fig.tight_layout()
fig.savefig("out/channel_mean_palette.png", facecolor=fig.get_facecolor())
plt.close(fig); print("wrote channel_mean_palette.png")

# ---------- 3) Dominant 5-color palette per video ----------
def dom_colors(a, k=5):
    # quantize via PIL on the mean-ish sample for speed
    small = Image.fromarray(a[::3].reshape(-1,3).astype(np.uint8)[None,:,:]) if False else None
    # build a representative image from all frames downsized
    img = Image.fromarray(a.mean(axis=0).astype(np.uint8))  # mean frame keeps composition
    # better: use a montage of pixels -> use full stack sampled
    flat = a.reshape(-1,3).astype(np.uint8)
    idx = np.random.choice(len(flat), size=min(20000,len(flat)), replace=False)
    pimg = Image.fromarray(flat[idx][None,:,:])
    q = pimg.quantize(colors=k, method=Image.MEDIANCUT)
    pal = np.array(q.getpalette()[:k*3]).reshape(-1,3)
    counts = np.bincount(np.asarray(q).ravel(), minlength=k)
    order = np.argsort(-counts)
    return pal[order], counts[order]/counts.sum()

fig, axes = plt.subplots(len(vids), 1, figsize=(11, len(vids)*0.5), dpi=140)
fig.patch.set_facecolor("#111")
for ax, v in zip(axes, vids):
    pal, frac = dom_colors(data[v]["stack"], 6)
    x = 0
    for c, fr in zip(pal, frac):
        ax.add_patch(plt.Rectangle((x,0), fr, 1, color=np.array(c)/255.0))
        x += fr
    ax.set_xlim(0,1); ax.set_ylim(0,1); ax.axis("off")
    ax.text(-0.01, 0.5, TITLES.get(v,v), ha="right", va="center", color="#ddd", fontsize=7)
fig.suptitle("Dominant color palette per video (6 colors, by frequency)", color="#fff", fontsize=12)
fig.tight_layout(rect=[0.18,0,1,0.97])
fig.savefig("out/dominant_palettes.png", facecolor=fig.get_facecolor())
plt.close(fig); print("wrote dominant_palettes.png")

# ---------- 4) Brightness-over-time heatmap ----------
H = np.stack([data[v]["bright_t"] for v in vids])  # (V, N)
fig, ax = plt.subplots(figsize=(12, 5), dpi=140)
fig.patch.set_facecolor("#111")
im = ax.imshow(H, aspect="auto", cmap="magma", vmin=0, vmax=255)
ax.set_yticks(range(len(vids)))
ax.set_yticklabels([TITLES.get(v,v) for v in vids], color="#ddd", fontsize=7)
ax.set_xlabel("normalized time (start -> end)", color="#ddd")
ax.tick_params(colors="#ddd")
ax.set_title("Brightness over time per video", color="#fff", fontsize=12)
cb = fig.colorbar(im); cb.ax.yaxis.set_tick_params(color="#ddd")
plt.setp(plt.getp(cb.ax,"yticklabels"), color="#ddd")
fig.tight_layout()
fig.savefig("out/brightness_heatmap.png", facecolor=fig.get_facecolor())
plt.close(fig); print("wrote brightness_heatmap.png")

print("DONE")
