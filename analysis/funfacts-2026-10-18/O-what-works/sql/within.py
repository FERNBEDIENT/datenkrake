"""Within-channel what-works scan (theme O). Never pools across channels.
Usage (repo root):
  .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/O-what-works/sql/within.py [--strict] [--min N]
--strict : brief definition (drop every was_livestream video). Default keeps
           Streams-tab videos under 1 h (premieres), see CANDIDATES.md notes.
--min N  : minimum eligible videos per channel (default 20).
Outcome = percentile of views72 (or likes/view at 72 h) within channel AND side
(side = published before / from 2026-08-24), so both sides combine without the
counting-rule break. Per channel: Spearman(feature, outcome percentile).
Writes within_<sample>_<min>.csv (per channel x feature) and prints the summary.
"""
import os, sys, numpy as np, pandas as pd
from scipy import stats
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import build

FEATURES = ["title_len","has_number","has_question","has_exclam","has_caps_word","has_emoji",
            "has_face","face_frac","text_words","brightness","saturation","colorfulness",
            "duration_s","hour_berlin","weekday","weekend","sponsor_sb","sponsor_any",
            "n_titles","ab_test","n_desc","n_titles72","ab_test72","n_desc72",
            "gap_prev_days","uploads_next72","shorts_next72","views72"]
BINARY = {"has_number","has_question","has_exclam","has_caps_word","has_emoji","has_face",
          "weekend","sponsor_sb","sponsor_any","ab_test","ab_test72"}

def sample(strict=False, min_n=20):
    b = build()
    if strict:
        b = b[b.was_livestream == False]
    b = b.copy()
    b["views_pct"] = b.groupby(["channel_id","side"])["views72"].rank(pct=True)
    b["lpv_pct"] = b.groupby(["channel_id","side"])["lpv72"].rank(pct=True)
    n = b.groupby("channel_id").size()
    keep = n[n >= min_n].index
    return b[b.channel_id.isin(keep)].copy()

def per_channel(b, outcome):
    rows = []
    for ch, g in b.groupby("channel_id"):
        for f in FEATURES:
            d = g[[f, outcome]].dropna()
            if f in BINARY:
                k = d[f].sum(); m = len(d) - k
                if k < 3 or m < 3:
                    continue
                med_diff = d.loc[d[f]==1, outcome].median() - d.loc[d[f]==0, outcome].median()
            else:
                if len(d) < 15 or d[f].nunique() < 3:
                    continue
                med_diff = np.nan
            if len(d) < 15:
                continue
            r, p = stats.spearmanr(d[f], d[outcome])
            rows.append(dict(channel_id=ch, channel=g.channel.iloc[0], feature=f, outcome=outcome,
                             n=len(d), rho=r, p=p, med_diff=med_diff,
                             n_with=int(d[f].sum()) if f in BINARY else np.nan))
    return pd.DataFrame(rows)

def summarise(pc):
    out = []
    for f, g in pc.groupby("feature"):
        k = len(g); pos = (g.rho > 0).sum(); neg = (g.rho < 0).sum()
        maj, mino = (pos, neg) if pos >= neg else (neg, pos)
        sign = "+" if pos >= neg else "-"
        consistent = (maj >= k/3) and (mino < k/6)
        # two-sided sign test across channels
        sp = stats.binomtest(int(maj), int(pos+neg), 0.5).pvalue if pos+neg else np.nan
        top = g.loc[g.rho.abs().idxmax()]
        out.append(dict(feature=f, channels=k, pos=pos, neg=neg, sign=sign, consistent=consistent,
                        median_rho=g.rho.median(), sign_test_p=sp, n_videos=int(g.n.sum()),
                        median_med_diff=g.med_diff.median(),
                        top_channel=top.channel, top_rho=top.rho, top_p=top.p, top_n=int(top.n)))
    return pd.DataFrame(out).sort_values("median_rho", key=abs, ascending=False)

if __name__ == "__main__":
    strict = "--strict" in sys.argv
    min_n = int(sys.argv[sys.argv.index("--min")+1]) if "--min" in sys.argv else 20
    b = sample(strict, min_n)
    tag = f"{'strict' if strict else 'incl_premieres'}_{min_n}"
    print(f"sample={tag}: {len(b)} videos, {b.channel_id.nunique()} channels, "
          f"pre={int((b.side=='pre').sum())} post={int((b.side=='post').sum())}")
    print(b.groupby("channel").size().sort_values(ascending=False).to_string())
    pd.set_option("display.width", 250)
    allpc = []
    for oc in ["views_pct", "lpv_pct"]:
        pc = per_channel(b, oc); allpc.append(pc)
        print(f"\n=== outcome {oc} ===")
        print(summarise(pc).round(3).to_string(index=False))
    here = os.path.dirname(os.path.abspath(__file__))
    pd.concat(allpc).to_csv(os.path.join(here, "..", f"within_{tag}.csv"), index=False)
