"""Candidate 03: within a channel, later upload hour (Europe/Berlin) goes with
fewer views at 72 h. Per-channel Spearman sign count, pooled within-channel
permutation, morning vs evening percentile, per side, and FE OLS with weekday control."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel, summarise
from pooled import pooled_within
import numpy as np, pandas as pd, statsmodels.formula.api as smf

if __name__ == "__main__":
    b = sample(False, 20)
    pc = per_channel(b, "views_pct"); pc = pc[pc.feature == "hour_berlin"]
    print(pc[["channel","n","rho","p"]].round(3).to_string(index=False))
    k = len(pc); print("channels", k, "for(-)", (pc.rho < 0).sum(), "against(+)", (pc.rho > 0).sum(),
                      "median rho", round(pc.rho.median(), 3), "rule", (pc.rho < 0).sum() >= k/3 and (pc.rho > 0).sum() < k/6)
    print("pooled", pooled_within(b, "hour_berlin"))
    b["slot"] = pd.cut(b.hour_berlin, [-1, 11, 15, 24], labels=["vor 12", "12-15", "ab 16"])
    print(b.groupby("slot", observed=True).views_pct.agg(["size", "mean"]).round(3))
    b["cs"] = b.channel_id + b.side; b["fri_sun"] = (b.weekday >= 4).astype(int)
    m = smf.ols("views_pct ~ hour_berlin + fri_sun + C(cs)", b).fit(cov_type="cluster", cov_kwds={"groups": b.channel_id})
    print("FE OLS hour coef per hour", round(m.params.hour_berlin, 4), "p", round(m.pvalues.hour_berlin, 4))
    for s in ["pre", "post"]:
        p2 = per_channel(b[b.side == s], "views_pct"); p2 = p2[p2.feature == "hour_berlin"]
        print("side", s, "channels", len(p2), "neg", (p2.rho < 0).sum(), "pos", (p2.rho > 0).sum(), "median", round(p2.rho.median(), 3))
    s = sample(True, 12); p3 = per_channel(s, "views_pct"); p3 = p3[p3.feature == "hour_berlin"]
    print("strict: channels", len(p3), "neg", (p3.rho < 0).sum(), "pos", (p3.rho > 0).sum())
    s = sample(False, 15); p4 = per_channel(s, "views_pct"); p4 = p4[p4.feature == "hour_berlin"]
    print("min15: channels", len(p4), "neg", (p4.rho < 0).sum(), "pos", (p4.rho > 0).sum(), "median", round(p4.rho.median(), 3))
