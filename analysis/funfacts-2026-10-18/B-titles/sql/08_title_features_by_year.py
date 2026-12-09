# Share of long-form titles with a question mark, exclamation mark, emoji, ALL-CAPS word, digit,
# "du"-address, "ich", price, year, by publication year; plus channel-fixed-effect check and the
# earliest titles with an emoji / question mark.
import sys, pandas as pd, statsmodels.formula.api as smf
sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc, features
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 90)
con = connect()
v = con.execute("""select v.id, v.title, v.published_at, v.is_short, c.title channel from videos v
                   join channels c on c.id=v.channel_id where year(v.published_at) >= 2010""").df()
v["t"] = v.title.map(nfc); v["year"] = v.published_at.dt.year
F = pd.DataFrame([features(s) for s in v.t], index=v.index); v = pd.concat([v, F], axis=1)
v["yearin"] = v.t.str.contains(r"\b(?:19|20)\d\d\b")
cols = ["question", "exclaim", "emoji", "caps", "digit", "du", "ich", "price", "yearin", "brand"]
lf = v[~v.is_short]
print("long-form, % of titles"); print((lf.groupby("year")[cols].mean() * 100).round(1).assign(n=lf.groupby("year").size()).to_string())
print("shorts 2022+, % of titles"); s = v[v.is_short & (v.year >= 2022)]
print((s.groupby("year")[cols].mean() * 100).round(1).to_string())
print("all videos, all years, %"); print((v[cols].mean() * 100).round(1).to_dict())
for c in ["question", "exclaim", "emoji", "du"]:
    d = lf.assign(y=lf[c].astype(int), late=(lf.year >= 2024).astype(int), early=(lf.year <= 2017).astype(int))
    d = d[(d.late == 1) | (d.early == 1)]
    m = smf.ols("y ~ late + C(channel)", data=d).fit()
    print(f"{c}: 2024-26 vs 2010-17 within channel, +{100*m.params['late']:.1f} pp (channels with both periods: {d.groupby('channel').late.nunique().eq(2).sum()})")
for c in ["emoji", "question"]:
    e = v[v[c]].nsmallest(3, "published_at")[["id", "channel", "published_at", "t"]]
    print("earliest with", c); print(e.to_string())
