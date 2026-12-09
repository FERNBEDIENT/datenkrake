# A/B records: longest test (2+ tested titles alive at once), most titles, most bundles.
import sys, itertools, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, ab_tests, nfc, mention_key
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 110)
con = connect()
t = ab_tests(con, decided_before=None)          # all tests, running ones included
print("title A/B tests (all):", t.video_id.nunique(), "| decided (published < 2026-10-03):",
      ab_tests(con).video_id.nunique())

# longest overlap of two tested titles, by video_variants seen-windows
rows = []
for vid, d in t.groupby("video_id"):
    best = 0
    for (_, a), (_, b) in itertools.combinations(d.iterrows(), 2):
        ov = (min(a["last"], b["last"]) - max(a["first"], b["first"])).total_seconds() / 86400
        best = max(best, ov)
    rows.append((vid, d.channel.iloc[0], len(d), best, d["first"].min(), d["last"].max()))
r = pd.DataFrame(rows, columns=["video_id", "channel", "titles", "overlap_days", "first", "last"]).sort_values("overlap_days", ascending=False)
print(r.head(8).to_string())
print("median overlap days", round(r.overlap_days.median(), 1))

print("\nmost distinct tested titles:")
print(r.sort_values("titles", ascending=False).head(6).to_string())
vid = r.sort_values("titles", ascending=False).video_id.iloc[0]
print(t[t.video_id == vid].sort_values("first")[["nt", "first", "last", "obs", "win"]].to_string())

print("\nmost bundles (video_variants rows) and most distinct titles in video_titles (NFC, @-twins merged):")
print(con.execute("""select vv.video_id, c.title channel, v.title, count(*) bundles,
       count(distinct title_id) titles, count(distinct thumbnail_id) thumbs
  from video_variants vv join videos v on v.id=vv.video_id join channels c on c.id=v.channel_id
  group by all order by bundles desc limit 5""").df().to_string())
vt = con.execute("select video_id, title from video_titles").df()
vt["k"] = vt.title.map(lambda s: mention_key(nfc(s)))
print(vt.groupby("video_id").k.nunique().sort_values(ascending=False).head(5))
