"""Candidate 06: within a channel, uploads that ran a title A/B test (more than
one title first seen within 72 h of publication) rank lower in views at 72 h.
Also: how soon after publication the second title appears."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from within import sample, per_channel
from pooled import pooled_within
import duckdb, pandas as pd, numpy as np

def counts(b, f, oc="views_pct"):
    p = per_channel(b, oc); p = p[p.feature == f]
    return len(p), int((p.rho < 0).sum()), int((p.rho > 0).sum()), p.rho.median(), p.med_diff.median(), p

if __name__ == "__main__":
    b = sample(False, 20)
    for f in ["ab_test72", "n_titles72"]:
        k, neg, pos, mr, md, p = counts(b, f)
        print(f, "channels", k, "neg", neg, "pos", pos, "median rho", round(mr, 3), "median med_diff", round(md, 3) if md == md else None,
              "rule", neg >= k/3 and pos < k/6)
    print(counts(b, "ab_test72")[5][["channel", "n", "n_with", "rho", "med_diff"]].round(3).to_string(index=False))
    print("pooled ab_test72", pooled_within(b, "ab_test72"))
    print("share of sample with an A/B title test:", round(b.ab_test72.mean(), 3), "of", len(b))
    for s in ["pre", "post"]:
        k, neg, pos, mr, md, _ = counts(b[b.side == s], "ab_test72")
        print("side", s, "channels", k, "neg", neg, "pos", pos, "median rho", round(mr, 3) if k else None)
    k, neg, pos, mr, md, _ = counts(sample(True, 12), "ab_test72")
    print("strict min12: channels", k, "neg", neg, "pos", pos, "median rho", round(mr, 3))
    k, neg, pos, mr, md, _ = counts(b, "ab_test72", "lpv_pct")
    print("likes/view: channels", k, "neg", neg, "pos", pos, "median rho", round(mr, 3))
    c = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
    c.register("bb", b[["id", "published_at"]])
    t = c.execute("""select date_diff('minute', p.published_at, t.first_seen_at)/60.0 h
                     from (select *, row_number() over (partition by video_id order by first_seen_at) k from video_titles) t
                     join bb p on p.id = t.video_id where t.k = 2""").df()
    print("hours from publication to 2nd title first seen: median", round(t.h.median(), 2),
          "share <= 1 h", round((t.h <= 1).mean(), 3), "n", len(t))
