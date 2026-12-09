# Long-form title length by publication year, pooled and within channel (channel fixed effect).
import sys, pandas as pd, numpy as np, statsmodels.formula.api as smf
sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc
pd.set_option("display.width", 250)
con = connect()
v = con.execute("""select v.id, v.title, v.published_at, v.is_short, c.title channel from videos v
                   join channels c on c.id=v.channel_id where not v.is_short and year(v.published_at) >= 2010""").df()
v["t"] = v.title.map(nfc); v["chars"] = v.t.str.len(); v["words"] = v.t.str.split().str.len(); v["year"] = v.published_at.dt.year
y = v.groupby("year").agg(n=("id", "size"), channels=("channel", "nunique"), chars=("chars", "mean"), median=("chars", "median"), words=("words", "mean")).round(1)
print(y.to_string())
m = smf.ols("chars ~ C(year) + C(channel)", data=v).fit()
fe = pd.Series({yr: m.params.get(f"C(year)[T.{yr}]", 0.0) for yr in sorted(v.year.unique())}).round(1)
print("year effect vs 2010, channel fixed effect (chars):"); print(fe.to_string())
# the three channels that were already uploading in 2010-2012
for ch in ["appgefahren", "Tipps, Tests & News", "Daniel Klozbücher / IT-ION GmbH", "CTech&Media"]:
    d = v[v.channel == ch]
    print(ch, d.groupby(pd.cut(d.year, [2009, 2013, 2017, 2021, 2026])).chars.agg(["size", "median"]).to_dict("index"))
