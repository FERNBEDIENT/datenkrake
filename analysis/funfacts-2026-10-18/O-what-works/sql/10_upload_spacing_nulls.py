"""Candidate 10: within a channel, a longer break before an upload, or other
uploads (Shorts included) in the 72 h after it, do not move views at 72 h."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel
from pooled import pooled_within

if __name__ == "__main__":
    b = sample(False, 20)
    pc = per_channel(b, "views_pct")
    for f in ["gap_prev_days", "uploads_next72", "shorts_next72"]:
        p = pc[pc.feature == f]
        print(f, "channels", len(p), "pos", (p.rho > 0).sum(), "neg", (p.rho < 0).sum(),
              "median rho", round(p.rho.median(), 3), "pooled", {k: round(float(v), 3) for k, v in pooled_within(b, f).items()})
    print("median gap to previous long-form upload (days):", round(b.gap_prev_days.median(), 2),
          "IQR", b.gap_prev_days.quantile([.25, .75]).round(2).tolist())
