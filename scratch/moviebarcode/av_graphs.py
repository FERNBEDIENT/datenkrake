#!/usr/bin/env python
import os, glob, re, wave, json
import numpy as np
from PIL import Image
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

os.makedirs("out", exist_ok=True)
DARK="#111"; PANEL="#1a1a1a"
def style(ax):
    ax.set_facecolor(PANEL); ax.tick_params(colors="#ddd")
    for s in ax.spines.values(): s.set_color("#444")
    ax.title.set_color("#fff"); ax.xaxis.label.set_color("#ddd"); ax.yaxis.label.set_color("#ddd")

TITLES={"01_uqbInsCglrk":"Wahrheit PV-Anlage","02_sWXyiNADbFk":"Haussanierung 12 Fehler","03_e4Vr_E6L5w4":"Stadt Zukunft","04_FxdyZqkjgCU":"Technik der Zukunft","06_JNNtB1PVdUM":"Uebertriebene Smarthomes","07_YBZ8nEqh4RU":"Smarthome Familie","08_mv4TtLk5nDM":"Garten bewaessern","09_aHAJIlsU-oc":"Gut gebrauchen","10_IssbmXRZexw":"Wie viel Strom?","12_7pX5pb0X4nw":"Smarthomes #34","13_-tG_GE5KwMw":"Maehroboter","14_lr6XWQPRaR0":"Nuki Keypad 2","15_qD32Y82nLZk":"Lego Smart Bricks","16_wKDT6mcHnyE":"Was zieht ein?","17_e_wcwp3bacg":"Nachbarschaft","18_gsqJbtqjSpM":"Apple los?","19_sf8M_Q8v8Ng":"Kann nicht arbeiten","20_2gF6gTgUiJY":"Wochen wild!"}
vids=sorted(TITLES.keys())

# ===== AUDIO: loudness over time + speech density =====
def rms_series(path, win=1.0):
    w=wave.open(path,"rb"); sr=w.getframerate(); n=w.getnframes()
    raw=np.frombuffer(w.readframes(n),dtype=np.int16).astype(np.float32)/32768.0
    w.close()
    wlen=int(sr*win); cols=len(raw)//wlen
    if cols==0: return np.array([0.0]),sr
    seg=raw[:cols*wlen].reshape(cols,wlen)
    rms=np.sqrt((seg**2).mean(axis=1)+1e-9)
    db=20*np.log10(rms+1e-9)
    return db,sr

loud_rows=[]; speech_pct=[]; dyn=[]
for v in vids:
    db,sr=rms_series(f"audio/{v}.wav",1.0)
    # resample to 120 cols for heatmap
    idx=np.linspace(0,len(db)-1,120).astype(int); loud_rows.append(db[idx])
    # speech density: fraction of 1s windows above (noise floor + 12 dB)
    floor=np.percentile(db,10); thr=floor+12
    speech_pct.append((db>thr).mean()*100)
    dyn.append(np.percentile(db,95)-np.percentile(db,5))

H=np.array(loud_rows)
fig,ax=plt.subplots(figsize=(12,5.2),dpi=140); fig.patch.set_facecolor(DARK)
im=ax.imshow(H,aspect="auto",cmap="inferno")
ax.set_yticks(range(len(vids))); ax.set_yticklabels([TITLES[v] for v in vids],fontsize=7)
ax.set_xlabel("normalized time (start -> end)"); style(ax)
ax.set_title("Audio loudness over time per video (dBFS, brighter = louder)")
cb=fig.colorbar(im); cb.ax.tick_params(colors="#ddd")
fig.tight_layout(); fig.savefig("out/a_loudness_heatmap.png",facecolor=DARK); plt.close(fig)
print("wrote a_loudness_heatmap.png")

order=np.argsort(speech_pct)
fig,(a1,a2)=plt.subplots(1,2,figsize=(13,6),dpi=140); fig.patch.set_facecolor(DARK)
y=np.arange(len(vids))
a1.barh(y,[speech_pct[i] for i in order],color="#f9ca24")
a1.set_yticks(y); a1.set_yticklabels([TITLES[vids[i]] for i in order],fontsize=7)
a1.set_xlabel("% of time with active audio"); a1.set_title("Speech/audio density"); style(a1)
for i,iv in enumerate(order): a1.text(speech_pct[iv],i,f" {speech_pct[iv]:.0f}%",va="center",color="#ddd",fontsize=7)
a2.barh(y,[dyn[i] for i in order],color="#7ed6df")
a2.set_yticks(y); a2.set_yticklabels([]); a2.set_xlabel("dB"); a2.set_title("Dynamic range (p95-p5)"); style(a2)
for i,iv in enumerate(order): a2.text(dyn[iv],i,f" {dyn[iv]:.0f}",va="center",color="#ddd",fontsize=7)
fig.suptitle("Audio character per video",color="#fff",fontsize=13)
fig.tight_layout(rect=[0,0,1,0.96]); fig.savefig("out/a_speech_density.png",facecolor=DARK); plt.close(fig)
print("wrote a_speech_density.png")

# ===== SHOT LENGTH distribution from cut timestamps =====
all_shots=[]; per_vid_median=[]
for v in vids:
    times=[]
    p=f"cuts/{v}.txt"
    if os.path.exists(p):
        for line in open(p,encoding="utf-8",errors="ignore"):
            m=re.search(r"pts_time:([0-9.]+)",line)
            if m: times.append(float(m.group(1)))
    times=sorted(times)
    shots=np.diff(times) if len(times)>1 else np.array([])
    all_shots.extend(shots.tolist())
    per_vid_median.append(np.median(shots) if len(shots) else np.nan)
all_shots=np.array([s for s in all_shots if 0<s<60])
fig,(a1,a2)=plt.subplots(1,2,figsize=(13,5.2),dpi=140); fig.patch.set_facecolor(DARK)
a1.hist(all_shots,bins=60,color="#e17055")
a1.axvline(np.median(all_shots),color="#fff",ls="--",label=f"median {np.median(all_shots):.1f}s")
a1.set_xlabel("shot length (s)"); a1.set_ylabel("count"); a1.set_title("Shot-length distribution (all videos)")
a1.legend(facecolor=PANEL,labelcolor="#ddd"); style(a1)
oo=np.argsort([m if not np.isnan(m) else 1e9 for m in per_vid_median])
y=np.arange(len(vids))
a2.barh(y,[per_vid_median[i] for i in oo],color="#fab1a0")
a2.set_yticks(y); a2.set_yticklabels([TITLES[vids[i]] for i in oo],fontsize=7)
a2.set_xlabel("median shot length (s)"); a2.set_title("Median shot length per video"); style(a2)
fig.tight_layout(); fig.savefig("out/v_shot_length.png",facecolor=DARK); plt.close(fig)
print("wrote v_shot_length.png")

# ===== MOTION intensity timeline (frame diff) + colorfulness =====
def load_stack(v):
    fs=sorted(glob.glob(f"frames/{v}/*.png"))
    return np.stack([np.asarray(Image.open(f).convert("RGB"),dtype=np.float32) for f in fs])
motion_rows=[]; colorfulness=[]; sat_mean=[]
import colorsys
for v in vids:
    a=load_stack(v)
    d=np.abs(np.diff(a,axis=0)).mean(axis=(1,2,3))
    idx=np.linspace(0,len(d)-1,119).astype(int); motion_rows.append(d[idx])
    # colorfulness (Hasler-Susstrunk)
    R,G,B=a[...,0],a[...,1],a[...,2]
    rg=R-G; yb=0.5*(R+G)-B
    cf=np.sqrt(rg.std()**2+yb.std()**2)+0.3*np.sqrt(rg.mean()**2+yb.mean()**2)
    colorfulness.append(cf)
    mx=a.max(axis=-1); mn=a.min(axis=-1); sat=np.where(mx>0,(mx-mn)/(mx+1e-6),0)
    sat_mean.append(sat.mean()*100)
M=np.array(motion_rows)
fig,ax=plt.subplots(figsize=(12,5.2),dpi=140); fig.patch.set_facecolor(DARK)
im=ax.imshow(M,aspect="auto",cmap="viridis")
ax.set_yticks(range(len(vids))); ax.set_yticklabels([TITLES[v] for v in vids],fontsize=7)
ax.set_xlabel("normalized time"); style(ax)
ax.set_title("Visual motion / change intensity over time (brighter = more motion/cuts)")
cb=fig.colorbar(im); cb.ax.tick_params(colors="#ddd")
fig.tight_layout(); fig.savefig("out/v_motion_heatmap.png",facecolor=DARK); plt.close(fig)
print("wrote v_motion_heatmap.png")

oo=np.argsort(colorfulness)
fig,ax=plt.subplots(figsize=(10,7),dpi=140); fig.patch.set_facecolor(DARK)
y=np.arange(len(vids))
ax.barh(y,[colorfulness[i] for i in oo],color="#a29bfe")
ax.set_yticks(y); ax.set_yticklabels([TITLES[vids[i]] for i in oo],fontsize=8)
ax.set_xlabel("colorfulness (Hasler-Susstrunk)"); style(ax)
ax.set_title("How colorful is each video?")
for i,iv in enumerate(oo): ax.text(colorfulness[iv],i,f" {colorfulness[iv]:.0f}",va="center",color="#ddd",fontsize=7)
fig.tight_layout(); fig.savefig("out/v_colorfulness.png",facecolor=DARK); plt.close(fig)
print("wrote v_colorfulness.png")
print("DONE av")
