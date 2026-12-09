# Title superlatives over current titles (videos.title, NFC): longest, shortest, one-word,
# ending in "...", exact duplicates across channels, most-used title, own channel name.
import sys, re, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 120)
con = connect()
v = con.execute("""select v.id, v.title, v.published_at, v.is_short, c.title channel, c.handle
                   from videos v join channels c on c.id=v.channel_id""").df()
v["t"] = v.title.map(nfc); v["chars"] = v.t.str.len(); v["words"] = v.t.str.split().str.len()
print("n videos", len(v))
print("\nlongest:"); print(v.nlargest(3, "chars")[["id", "channel", "chars", "t"]].to_string())
print("\nshortest:"); print(v.nsmallest(8, "chars")[["id", "channel", "chars", "t", "is_short"]].to_string())
one = v[v.words == 1]
print("\none-word titles:", len(one), "| by channel:", one.channel.value_counts().head(5).to_dict())
print(one.sample(min(12, len(one)), random_state=0)[["id", "channel", "t"]].to_string())
ell = v[v.t.str.endswith(("...", "…"))]
print("\nending in ... or …:", len(ell), round(100 * len(ell) / len(v), 2), "% | channels", ell.channel.nunique(), ell.channel.value_counts().head(4).to_dict())
print(ell.sample(6, random_state=1)[["id", "channel", "t"]].to_string())
# own channel name (title of the channel, or its handle, as a whole token, case-insensitive)
def own(r):
    names = {r.handle.lower()}
    base = re.split(r"\s[|/\-:]\s|\s[I]\s", r.channel)[0].strip().lower()
    names.add(base)
    tl = r.t.lower()
    return any(len(n) >= 4 and re.search(r"(?<!\w)" + re.escape(n) + r"(?!\w)", tl) for n in names)
v["own"] = v.apply(own, axis=1)
print("\nmentions own channel name:", int(v.own.sum()), round(100 * v.own.mean(), 1), "%")
o = v.groupby("channel").own.agg(["sum", "mean", "size"]).sort_values("mean", ascending=False)
print(o.head(8).round(3).to_string())
print("channels that never name themselves:", int((o["sum"] == 0).sum()), "of", len(o))
print("\nunique titles: videos", len(v), "distinct exact", v.t.nunique())
