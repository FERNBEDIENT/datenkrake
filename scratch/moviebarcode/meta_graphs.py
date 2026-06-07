#!/usr/bin/env python
import json, csv, os, datetime as dt
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

os.makedirs("out", exist_ok=True)
rows=[json.loads(l) for l in open("meta/videos.jsonl",encoding="utf-8")]

def short(t):
    t=t.replace("ä","ae").replace("ö","oe").replace("ü","ue").replace("ß","ss").replace("Ü","Ue").replace("Ö","Oe").replace("Ä","Ae")
    return t if len(t)<=34 else t[:33]+"…"

for r in rows:
    r["date"]=dt.datetime.strptime(r["upload_date"],"%Y%m%d")
    r["mins"]=r["duration"]/60
    r["views"]=r.get("view_count") or 0
    r["likes"]=r.get("like_count") or 0
    r["comments"]=r.get("comment_count") or 0
    r["eng"]=(r["likes"]+r["comments"])/r["views"]*100 if r["views"] else 0
    r["s"]=short(r["title"])
rows.sort(key=lambda r:r["date"])

DARK="#111"; PANEL="#1a1a1a"
def style(ax):
    ax.set_facecolor(PANEL); ax.tick_params(colors="#ddd")
    for s in ax.spines.values(): s.set_color("#444")
    ax.yaxis.label.set_color("#ddd"); ax.xaxis.label.set_color("#ddd")
    ax.title.set_color("#fff")

# cuts/min map for correlation
cuts={}
for line in open("out/scenecuts.csv"):
    pass
cmap={}
import csv as _csv
for r2 in _csv.DictReader(open("out/scenecuts.csv")):
    cmap[r2["name"].split("_",1)[1]] = int(r2["cuts"])/(float(r2["duration_s"])/60)

# ---------- A) Views / Likes / Comments per video ----------
order=sorted(rows,key=lambda r:r["views"])
names=[r["s"] for r in order]; y=np.arange(len(order))
fig,axs=plt.subplots(1,3,figsize=(15,7),dpi=130); fig.patch.set_facecolor(DARK)
for ax,(key,col,lab) in zip(axs,[("views","#4aa3df","Views"),("likes","#e056fd","Likes"),("comments","#f0932b","Comments")]):
    vals=[r[key] for r in order]
    ax.barh(y,vals,color=col); style(ax); ax.set_title(lab)
    for i,v in enumerate(vals): ax.text(v,i,f" {v:,}",va="center",color="#ddd",fontsize=7)
    ax.margins(x=0.18)
axs[0].set_yticks(y); axs[0].set_yticklabels(names,fontsize=7)
for ax in axs[1:]: ax.set_yticks(y); ax.set_yticklabels([])
fig.suptitle("Audience metrics per video (sorted by views)",color="#fff",fontsize=14)
fig.tight_layout(rect=[0,0,1,0.96]); fig.savefig("out/m_audience_metrics.png",facecolor=DARK); plt.close(fig)
print("wrote m_audience_metrics.png")

# ---------- B) Upload cadence timeline ----------
fig,ax=plt.subplots(figsize=(13,4.5),dpi=140); fig.patch.set_facecolor(DARK)
dates=[r["date"] for r in rows]; views=[r["views"] for r in rows]
sizes=[120+ v/max(views)*900 for v in views]
ax.scatter(dates,[1]*len(rows),s=sizes,c=views,cmap="viridis",alpha=.85,edgecolors="#000")
for r in rows:
    ax.annotate(r["s"],(r["date"],1),rotation=40,fontsize=6.5,color="#ccc",
                ha="left",va="bottom",rotation_mode="anchor")
gaps=[(rows[i]["date"]-rows[i-1]["date"]).days for i in range(1,len(rows))]
style(ax); ax.set_yticks([]); ax.set_ylim(0.6,1.8)
ax.set_title(f"Upload timeline (bubble=views) — median gap {int(np.median(gaps))} days, {len(rows)} videos",fontsize=12)
fig.tight_layout(); fig.savefig("out/m_upload_timeline.png",facecolor=DARK); plt.close(fig)
print("wrote m_upload_timeline.png  gaps days:",gaps)

# ---------- C) Engagement rate ----------
order=sorted(rows,key=lambda r:r["eng"])
fig,ax=plt.subplots(figsize=(11,7),dpi=140); fig.patch.set_facecolor(DARK)
y=np.arange(len(order)); vals=[r["eng"] for r in order]
ax.barh(y,vals,color="#22a6b3"); style(ax)
ax.set_yticks(y); ax.set_yticklabels([r["s"] for r in order],fontsize=7)
ax.set_xlabel("(likes+comments)/views  in %"); ax.set_title("Engagement rate per video")
for i,v in enumerate(vals): ax.text(v,i,f" {v:.2f}%",va="center",color="#ddd",fontsize=7)
ax.margins(x=0.12)
fig.tight_layout(); fig.savefig("out/m_engagement.png",facecolor=DARK); plt.close(fig)
print("wrote m_engagement.png")

# ---------- D) Correlations: views vs length & views vs cuts/min ----------
fig,(a1,a2)=plt.subplots(1,2,figsize=(13,5.5),dpi=140); fig.patch.set_facecolor(DARK)
xs=[r["mins"] for r in rows]; ys=[r["views"] for r in rows]
a1.scatter(xs,ys,s=80,c="#4aa3df",edgecolors="#000")
for r in rows: a1.annotate(r["s"],(r["mins"],r["views"]),fontsize=6,color="#bbb")
if len(xs)>1:
    m,b=np.polyfit(xs,ys,1); xr=np.linspace(min(xs),max(xs),10); a1.plot(xr,m*xr+b,"--",color="#e056fd")
    cc=np.corrcoef(xs,ys)[0,1]; a1.set_title(f"Views vs length  (r={cc:.2f})")
a1.set_xlabel("length (min)"); a1.set_ylabel("views"); style(a1)
xs2=[cmap.get(r["id"],np.nan) for r in rows]
a2.scatter(xs2,ys,s=80,c="#6ab04c",edgecolors="#000")
for r,x in zip(rows,xs2): a2.annotate(r["s"],(x,r["views"]),fontsize=6,color="#bbb")
valid=[(x,yv) for x,yv in zip(xs2,ys) if not np.isnan(x)]
if len(valid)>1:
    xv,yv=zip(*valid); m,b=np.polyfit(xv,yv,1); xr=np.linspace(min(xv),max(xv),10)
    a2.plot(xr,m*xr+b,"--",color="#e056fd"); cc=np.corrcoef(xv,yv)[0,1]
    a2.set_title(f"Views vs editing pace  (r={cc:.2f})")
a2.set_xlabel("cuts / min"); a2.set_ylabel("views"); style(a2)
fig.suptitle("Does length or editing pace correlate with views?",color="#fff",fontsize=13)
fig.tight_layout(rect=[0,0,1,0.95]); fig.savefig("out/m_correlations.png",facecolor=DARK); plt.close(fig)
print("wrote m_correlations.png")

# ---------- E) Title word frequency ----------
import re,collections
stop=set("die der das und ein eine fuer mit so ich wir bei dir du auf ist im in den dem zu von alle des".split())
words=[]
for r in rows:
    for w in re.findall(r"[a-zA-ZäöüÄÖÜß]+", r["title"].lower()):
        w=w.replace("ä","ae").replace("ö","oe").replace("ü","ue").replace("ß","ss")
        if len(w)>2 and w not in stop: words.append(w)
cnt=collections.Counter(words).most_common(20)
fig,ax=plt.subplots(figsize=(9,7),dpi=140); fig.patch.set_facecolor(DARK)
w,c=zip(*cnt[::-1]); y=np.arange(len(w))
ax.barh(y,c,color="#eb4d4b"); ax.set_yticks(y); ax.set_yticklabels(w,fontsize=8)
style(ax); ax.set_title("Most frequent title words (stopwords removed)")
for i,v in enumerate(c): ax.text(v,i,f" {v}",va="center",color="#ddd",fontsize=8)
fig.tight_layout(); fig.savefig("out/m_title_words.png",facecolor=DARK); plt.close(fig)
print("wrote m_title_words.png")
print("DONE meta")
