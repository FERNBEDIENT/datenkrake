"""Candidate 01: within a channel, uploads published Friday to Sunday (Europe/Berlin)
rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads.
Outcome = percentile of views72 within channel and side (24 Aug 2026 split)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample
import numpy as np, pandas as pd, statsmodels.formula.api as smf
from scipy import stats

def run(strict=False, min_n=20, side=None, drop=None):
    b = sample(strict, min_n)
    if drop: b = b[b.channel != drop]
    b["fri_sun"] = (b.weekday >= 4).astype(int)
    if side:  # re-rank inside one side only
        b = b[b.side == side]
    rows = []
    for ch, g in b.groupby("channel"):
        k = g.fri_sun.sum()
        if k >= 3 and len(g) - k >= 3:
            rows.append(dict(channel=ch, n=len(g), n_fri_sun=int(k),
                             rho=stats.spearmanr(g.fri_sun, g.views_pct)[0],
                             mean_diff=g[g.fri_sun == 1].views_pct.mean() - g[g.fri_sun == 0].views_pct.mean(),
                             med_diff=g[g.fri_sun == 1].views_pct.median() - g[g.fri_sun == 0].views_pct.median()))
    r = pd.DataFrame(rows)
    return b, r

if __name__ == "__main__":
    b, r = run()
    print(r.round(3).to_string(index=False))
    k = len(r); pos = (r.rho > 0).sum(); neg = (r.rho < 0).sum()
    print(f"channels={k} for={pos} against={neg} zero={k-pos-neg} rule(>=1/3 and <1/6)={pos>=k/3 and neg<k/6}")
    print(f"median rho={r.rho.median():.3f} median mean_diff={r.mean_diff.median():.3f} median med_diff={r.med_diff.median():.3f} videos={r.n.sum()}")
    print("sign test p (zeros dropped):", stats.binomtest(int(pos), int(pos+neg), 0.5).pvalue)
    # second angle: pooled OLS with channel x side fixed effects, controls for hour and log duration,
    # SE clustered by channel
    b["fri_sun"] = (b.weekday >= 4).astype(int); b["cs"] = b.channel_id + b.side
    d = b.dropna(subset=["duration_s"]); d = d.assign(logdur=np.log(d.duration_s))
    m = smf.ols("views_pct ~ fri_sun + hour_berlin + logdur + C(cs)", d).fit(cov_type="cluster", cov_kwds={"groups": d.channel_id})
    print("FE OLS fri_sun coef", round(m.params.fri_sun, 3), "p", round(m.pvalues.fri_sun, 4), "n", int(m.nobs))
    print("mean percentile by Berlin weekday (0=Mon):")
    print(b.groupby("weekday").views_pct.agg(["size", "mean"]).round(3).to_string())
    for lab, kw in [("strict sample (no Streams-tab videos), min 12", dict(strict=True, min_n=12)),
                    ("without c't 3003", dict(drop="c't 3003"))]:
        _, r2 = run(**kw)
        print(lab, "channels", len(r2), "for", (r2.rho > 0).sum(), "against", (r2.rho < 0).sum(), "median rho", round(r2.rho.median(), 3))
    # per side: channel needs 3+3 within the side
    for s in ["pre", "post"]:
        _, r3 = run(side=s)
        print("side", s, "channels", len(r3), "for", (r3.rho > 0).sum(), "against", (r3.rho < 0).sum(), "median mean_diff", round(r3.mean_diff.median(), 3))
