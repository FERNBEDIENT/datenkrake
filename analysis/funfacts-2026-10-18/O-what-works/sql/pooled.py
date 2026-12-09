"""Helper: pooled within-channel Spearman. Feature and outcome are both ranked
inside channel x side; the p-value comes from permuting the feature inside each
channel x side cell (so no cross-channel signal can leak in)."""
import numpy as np
from scipy import stats

def pooled_within(b, f, oc="views_pct", B=2000, seed=1):
    d = b[[f, oc, "channel_id", "side"]].dropna().copy()
    d["fr"] = d.groupby(["channel_id", "side"])[f].rank(pct=True)
    x = d.fr.values; y = d[oc].values
    obs = stats.spearmanr(x, y)[0]
    rng = np.random.default_rng(seed)
    cells = list(d.groupby(["channel_id", "side"]).indices.values())
    null = np.empty(B)
    for i in range(B):
        xp = x.copy()
        for idx in cells:
            xp[idx] = rng.permutation(x[idx])
        null[i] = stats.spearmanr(xp, y)[0]
    lo, hi = np.percentile(null, [2.5, 97.5])
    return dict(rho=obs, p=(np.abs(null) >= abs(obs)).mean(), n=len(d), null_lo=lo, null_hi=hi)
