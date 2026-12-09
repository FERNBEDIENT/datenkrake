# Title templates and buzzwords across all current titles (videos.title): count, channels, top channel,
# and share of long-form titles per period.
import sys, re, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 60)
con = connect()
v = con.execute("select v.id, v.title, v.published_at, v.is_short, c.title channel from videos v join channels c on c.id=v.channel_id").df()
v["t"] = v.title.map(nfc); v["year"] = v.published_at.dt.year
P = {
    "im Test": r"\bim test\b",
    "| TEST |": r"\|\s*test\s*\|",
    "Test (word)": r"\btest\b",
    "getestet": r"getestet",
    "X vs Y": r"\bvs\.?\b|\bversus\b",
    "Ich habe ... getestet": r"\bich habe\b.*\bgetestet\b",
    "Die besten": r"\bdie (\d+ )?besten\b",
    "Top N": r"\btop[ -]?\d+\b",
    "N Tipps/Tricks/Gründe/Fehler": r"\b\d+\s+(tipps|tricks|gründe|fehler|dinge|ideen|automationen|gadgets)\b",
    "lohnt sich": r"lohnt (es )?sich",
    "wirklich": r"\bwirklich\b",
    "endlich": r"\bendlich\b",
    "nie wieder": r"\bnie wieder\b",
    "Tutorial": r"tutorial",
    "Anleitung": r"anleitung",
    "Unboxing": r"unboxing",
    "Review": r"review",
    "Hands-On": r"hands[- ]?on",
    "erklärt": r"erklärt",
    "Home Assistant": r"home ?assistant",
    "Matter": r"\bmatter\b",
    "KI / AI": r"\bki\b|\bai\b",
    "Alexa": r"\balexa\b",
    "Clickbait disclaimer": r"kein clickbait|no clickbait",
    "#shorts": r"#shorts?\b",
    "Hashtag": r"#\w",
}
rows = []
for name, pat in P.items():
    m = v.t.str.contains(pat, case=False, regex=True)
    top = v[m].channel.value_counts()
    rows.append((name, int(m.sum()), int(v[m].channel.nunique()), top.index[0] if len(top) else "", int(top.iloc[0]) if len(top) else 0))
r = pd.DataFrame(rows, columns=["template", "videos", "channels", "top_channel", "top_n"]).sort_values("videos", ascending=False)
print(r.to_string(index=False))
lf = v[~v.is_short]
per = pd.cut(lf.year, [2009, 2015, 2019, 2022, 2024, 2026], labels=["2010-15", "2016-19", "2020-22", "2023-24", "2025-26"])
out = {}
for name in ["lohnt sich", "wirklich", "endlich", "Home Assistant", "KI / AI", "Matter", "Alexa", "Review", "Tutorial", "Hashtag", "im Test", "getestet"]:
    out[name] = lf.t.str.contains(P[name], case=False, regex=True).groupby(per).mean().mul(100).round(1)
print(pd.DataFrame(out).T.to_string())
