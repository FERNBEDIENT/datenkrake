# Alexa vs KI/AI vs Home Assistant in long-form titles by year (videos.title), with channel spread,
# plus the most common two-word title openers.
import sys, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc
pd.set_option("display.width", 250)
con = connect()
v = con.execute("""select v.id, v.title, v.published_at, v.is_short, c.title channel from videos v
                   join channels c on c.id=v.channel_id""").df()
v["t"] = v.title.map(nfc); v["year"] = v.published_at.dt.year
v["alexa"] = v.t.str.contains(r"\balexa\b", case=False)
v["ki"] = v.t.str.contains(r"\bki\b|\bai\b|chatgpt|\bllm\b|claude|gemini|openai", case=False)
v["ha"] = v.t.str.contains(r"home ?assistant", case=False)
lf = v[~v.is_short & (v.year >= 2015)]
g = lf.groupby("year")
out = pd.DataFrame({"n": g.size(), "alexa_n": g.alexa.sum(), "alexa_pct": (100 * g.alexa.mean()).round(1),
                    "ki_n": g.ki.sum(), "ki_pct": (100 * g.ki.mean()).round(1), "ha_pct": (100 * g.ha.mean()).round(1),
                    "alexa_channels": g.apply(lambda d: d[d.alexa].channel.nunique()),
                    "ki_channels": g.apply(lambda d: d[d.ki].channel.nunique())})
print(out.to_string())
out.to_csv("analysis/funfacts-2026-10-18/B-titles/figures/alexa-ki.csv")
op = v.t.str.split().str[:2].str.join(" ").str.lower()
print("top two-word openers:", op.value_counts().head(8).to_dict())
print("'star citizen' openers by channel:", v[op == "star citizen"].channel.value_counts().to_dict(),
      v[op == "star citizen"].published_at.agg(["min", "max"]).astype(str).to_dict())
