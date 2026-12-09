# Most frequent title words, prices in titles (who and how high), English-language titles.
import sys, re, collections, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 100)
con = connect()
v = con.execute("""select v.id, v.title, v.published_at, v.is_short, c.title channel from videos v
                   join channels c on c.id=v.channel_id""").df()
v["t"] = v.title.map(nfc); v["year"] = v.published_at.dt.year
STOP = set("der die das und mit für im in ist ein eine von zu den the auf mehr so was wie nicht ich dein du es an aus oder vs vs. - | & : – auch bei mein meine to of a and for".split())
c = collections.Counter()
for s in v.t:
    for w in set(re.findall(r"[A-Za-zÄÖÜäöüß0-9\-]+", s.lower())):
        if w not in STOP and len(w) > 1:
            c[w] += 1
print("top title words (videos containing):", c.most_common(30))
first = v.t.str.split().str[0].str.lower().str.strip(":!?,")
print("most common first word:", first.value_counts().head(10).to_dict())
pr = v.t.str.extract(r"(\d{1,3}(?:[.,]\d{3})*(?:,\d+)?)\s?(?:€|euro\b)", flags=re.I)[0]
v["price"] = pr.str.replace(".", "", regex=False).str.replace(",", ".", regex=False).astype(float)
p = v[v.price.notna()]
print("titles with a € price:", len(p), "| by channel", p.channel.value_counts().head(5).to_dict())
print("per year:", p.groupby("year").size().tail(6).to_dict())
print("highest prices:"); print(p.nlargest(5, "price")[["id", "channel", "price", "t"]].to_string())
DE = re.compile(r"[äöüßÄÖÜ]|\b(und|der|die|das|mit|ist|für|ich|wie|im|ein|eine|nicht|was|so|neue|neuer|mein|dein|bei|auf|zu|von)\b", re.I)
EN = re.compile(r"\b(the|and|how|to|with|your|my|for|this|what|is|of|in|new|best)\b", re.I)
v["en"] = v.t.str.contains(EN) & ~v.t.str.contains(DE)
print("English-looking titles:", int(v.en.sum()), f"{100*v.en.mean():.1f} %", v[v.en].channel.value_counts().head(5).to_dict())
