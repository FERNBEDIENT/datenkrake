# How often each channel ran a title A/B test, on long-form videos published 2026-06-01..2026-10-03
# (after onboarding, and old enough that the 15-day variant window is over). Also: tests that keep
# a fixed prefix and only vary the end, and tests that ran in more than one round.
import sys, os, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, ab_tests
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 100)
con = connect()
t = ab_tests(con)
vids = con.execute("""select v.id, c.title channel from videos v join channels c on c.id=v.channel_id
   where not v.is_short and v.published_at >= '2026-06-01' and v.published_at < '2026-10-03'""").df()
tested = set(t.video_id)
vids["tested"] = vids.id.isin(tested)
r = vids.groupby("channel").tested.agg(["sum", "size"]); r["pct"] = (100 * r["sum"] / r["size"]).round(0)
print("long-form uploads", len(vids), "tested", int(vids.tested.sum()), f"({100*vids.tested.mean():.1f} %)",
      "| channels with >=1 test", int((r["sum"] > 0).sum()), "of", len(r))
print(r.sort_values("sum", ascending=False).head(10).to_string())
# shorts tested at all?
print("tests on Shorts:", int(t.drop_duplicates("video_id").is_short.sum()))
# fixed prefix: all titles in the test share their first 50 % of characters
def prefix_len(ts):
    return len(os.path.commonprefix(list(ts)))
p = t.groupby("video_id").agg(pre=("nt", prefix_len), minlen=("nt", lambda s: s.str.len().min()), channel=("channel", "first"))
p["fixed"] = p.pre >= 0.5 * p.minlen
print("tests where every title shares >= half its text as a common prefix:", int(p.fixed.sum()), "of", len(p),
      p[p.fixed].channel.value_counts().head(3).to_dict())
# rounds: a tested title first seen more than 3 days after the first tested title
first = t.groupby("video_id")["first"].transform("min")
late = t[(t["first"] - first).dt.total_seconds() > 3 * 86400]
print("tests with a title added > 3 days later:", late.video_id.nunique(), late.drop_duplicates("video_id").channel.value_counts().head(3).to_dict())
print("decided tests per channel:", t.drop_duplicates("video_id").channel.value_counts().head(4).to_dict())
