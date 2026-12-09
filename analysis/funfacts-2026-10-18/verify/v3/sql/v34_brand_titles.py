# I151: brand share of titles by year, channel-balanced (channels with >=10 uploads that year)
import duckdb, re, pandas as pd, sys
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("select v.id, v.channel_id, c.title ch, v.published_at, year(v.published_at) yr, v.title from videos v join channels c on c.id=v.channel_id").df()
B = {"FHEM": (r"\bfhem\b", re.I), "Homematic": (r"homematic", re.I), "Alexa": (r"\balexa\b", re.I), "KI": (r"\bKI\b", 0),
     "Matter": (r"\bmatter\b", re.I), "Thread": (r"\bthread\b", re.I), "openHAB": (r"openhab", re.I)}
for b,(p,f) in B.items(): df[b] = df.title.str.contains(re.compile(p, f))
pc = df.groupby(["yr","channel_id"]).agg(n=("id","size"), **{b:(b,"mean") for b in B}).reset_index()
pc = pc[pc.n>=10]
bal = pc.groupby("yr")[list(B)].mean()*100
bal["nch"] = pc.groupby("yr").size()
print(bal.loc[2014:].round(1).to_string())
for b in ["FHEM","openHAB"]:
    last = df[df[b]].sort_values("published_at").tail(2)[["id","ch","published_at","title"]]
    print(b, "\n", last.to_string())
print("KI channels 2026:", df[(df.KI)&(df.yr==2026)].channel_id.nunique())
# who drives peaks
for b, y in [("FHEM",2016),("Homematic",2015),("Alexa",2017)]:
    print(b, y, df[(df[b])&(df.yr==y)].ch.value_counts().head(3).to_dict())
