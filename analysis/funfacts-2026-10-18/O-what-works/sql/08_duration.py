"""Candidate 08: within a channel, longer uploads tend to rank higher in views
at 72 h (10 of 14 channels) but the rule is not met; c't 3003 goes the other way
and that is its c't 4004 long format. Also re-runs c't without c't 4004."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel
from pooled import pooled_within
from scipy import stats

if __name__ == "__main__":
    b = sample(False, 20)
    p = per_channel(b, "views_pct"); p = p[p.feature == "duration_s"].sort_values("rho")
    print(p[["channel", "n", "rho", "p"]].round(3).to_string(index=False))
    k = len(p); pos = (p.rho > 0).sum(); neg = (p.rho < 0).sum()
    print("channels", k, "pos", pos, "neg", neg, "median rho", round(p.rho.median(), 3), "rule", pos >= k/3 and neg < k/6)
    print("pooled", pooled_within(b, "duration_s"))
    ct = b[b.channel == "c't 3003"]
    reg = ct[~ct.title.str.contains("c't 4004", regex=False)]
    print("c't 3003 all: rho", round(stats.spearmanr(ct.duration_s, ct.views_pct)[0], 3), "n", len(ct))
    print("c't 3003 without c't 4004: rho", round(stats.spearmanr(reg.duration_s, reg.views_pct)[0], 3), "n", len(reg))
    for s in ["pre", "post"]:
        q = per_channel(b[b.side == s], "views_pct"); q = q[q.feature == "duration_s"]
        print("side", s, "channels", len(q), "pos", (q.rho > 0).sum(), "neg", (q.rho < 0).sum(), "median", round(q.rho.median(), 3))
    s15 = sample(False, 15); q = per_channel(s15, "views_pct"); q = q[q.feature == "duration_s"]
    print("min15 channels", len(q), "pos", (q.rho > 0).sum(), "neg", (q.rho < 0).sum(), "median", round(q.rho.median(), 3),
          "sign p", round(stats.binomtest(int((q.rho > 0).sum()), len(q), 0.5).pvalue, 4))
