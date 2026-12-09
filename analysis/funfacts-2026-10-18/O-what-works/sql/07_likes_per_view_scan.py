"""Candidate 07: the same within-channel scan for likes per view at 72 h.
Prints every feature's channel counts, which (if any) pass the rule, and the
pooled within-channel permutation result for each feature."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel, summarise, FEATURES
from pooled import pooled_within
import pandas as pd

if __name__ == "__main__":
    b = sample(False, 20)
    print("videos with likes at 72 h:", int(b.lpv72.notna().sum()), "channels", b.channel_id.nunique())
    s = summarise(per_channel(b, "lpv_pct"))
    s = s[s.channels >= 5]
    feats = list(s.feature)
    pw = pd.DataFrame([dict(feature=f, **pooled_within(b, f, "lpv_pct", B=1000)) for f in feats])
    s = s.merge(pw, on="feature")
    pd.set_option("display.width", 250)
    print(s[["feature","channels","pos","neg","consistent","median_rho","rho","p","n","top_channel","top_rho","top_n"]].round(3).to_string(index=False))
    print("features passing the rule with >=5 channels:", list(s[s.consistent].feature))
    print("median likes per 100 views at 72 h by side:", (b.groupby("side").lpv72.median() * 100).round(2).to_dict())
