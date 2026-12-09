"""Recomputes the numbers in the README for O017, O061, O170, O173 on the kiosk sample
(8 channels, 252 videos): sign counts, pooled within-channel rho with permutation p, FE OLS.
Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/O-what-works/scripts")
from o_sample import sample, per_channel, summarise, pooled_within
import numpy as np, pandas as pd, statsmodels.formula.api as smf
from scipy import stats
pd.set_option("display.width", 250)
b = sample()
FEATS = ["title_len","has_number","has_question","has_exclam","has_caps_word","has_emoji",
         "has_face","face_frac","text_words","brightness","saturation","colorfulness","n_desc72"]
pc = per_channel(b, "views_pct")
s = summarise(pc); s = s[s.feature.isin(FEATS)]
pw = pd.DataFrame([dict(feature=f, **pooled_within(b, f)) for f in FEATS])
print(s.merge(pw, on="feature")[["feature","channels","pos","neg","consistent","median_rho","rho","p","n"]].round(3).to_string(index=False))
# O061
b["fri_sun"] = (b.weekday >= 4).astype(int)
rows=[]
for ch,g in b.groupby("channel"):
    k=g.fri_sun.sum()
    if k>=3 and len(g)-k>=3:
        rows.append(dict(channel=ch,n=len(g),k=k,rho=stats.spearmanr(g.fri_sun,g.views_pct)[0],
          md=g[g.fri_sun==1].views_pct.mean()-g[g.fri_sun==0].views_pct.mean()))
r=pd.DataFrame(rows); print(r.round(3)); print("fri_sun for",(r.rho>0).sum(),"against",(r.rho<0).sum(),"median md",r.md.median())
b["cs"]=b.channel_id+b.side
d=b.dropna(subset=["duration_s"]); d=d.assign(logdur=np.log(d.duration_s))
m=smf.ols("views_pct ~ fri_sun + hour_berlin + logdur + C(cs)",d).fit(cov_type="cluster",cov_kwds={"groups":d.channel_id})
print("FE fri_sun",m.params.fri_sun,m.pvalues.fri_sun)
# O170
p=pc[pc.feature=="hour_berlin"]; print(p[["channel","n","rho"]].round(3)); print("hour neg",(p.rho<0).sum(),"pos",(p.rho>0).sum(),"median",p.rho.median())
print("pooled hour",pooled_within(b,"hour_berlin"))
b["slot"]=pd.cut(b.hour_berlin,[-1,11,15,24],labels=["vor 12","12-15","ab 16"])
print(b.groupby("slot",observed=True).views_pct.agg(["size","mean"]))
m=smf.ols("views_pct ~ hour_berlin + fri_sun + C(cs)",b).fit(cov_type="cluster",cov_kwds={"groups":b.channel_id})
print("FE hour",m.params.hour_berlin,m.pvalues.hour_berlin)
# O173
for f in ["gap_prev_days","uploads_next72","shorts_next72"]:
    p=pc[pc.feature==f]; print(f,len(p),(p.rho>0).sum(),(p.rho<0).sum(),round(p.rho.median(),3),{k:round(float(v),3) for k,v in pooled_within(b,f).items()})
print("median gap",b.gap_prev_days.median())
