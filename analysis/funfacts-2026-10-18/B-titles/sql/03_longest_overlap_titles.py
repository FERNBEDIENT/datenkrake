# Longest time two different titles of one video were both alive, by video_titles seen-windows
# (player + search). @mention-rendering twins merged (text before the first "@" compared);
# translated twins (one German, one English title) flagged and excluded.
import sys, itertools, re, pandas as pd; sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect, nfc, mention_key
pd.set_option("display.width", 260); pd.set_option("display.max_colwidth", 90)
con = connect()
vt = con.execute("""select t.video_id, t.title, t.first_seen_at, t.last_seen_at, t.observation_n, v.title cur, c.title channel, v.published_at
  from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id""").df()
vt["nt"] = vt.title.map(nfc)
vt["k"] = vt.nt.map(lambda x: mention_key(x.split("@")[0]))
vt["win"] = vt.nt == vt.cur.map(nfc)
g = vt.groupby(["video_id", "k"]).agg(nt=("nt", "first"), first=("first_seen_at", "min"), last=("last_seen_at", "max"),
        obs=("observation_n", "sum"), win=("win", "max"), channel=("channel", "first"), pub=("published_at", "first")).reset_index()
n = g.groupby("video_id").size(); g = g[g.video_id.isin(n[n > 1].index)]
DE = re.compile(r"[äöüßÄÖÜ]|\b(und|der|die|das|mit|ist|für|ich|wie|im|ein|eine|nicht|was|anleitung)\b", re.I)
EN = re.compile(r"\b(the|and|how|to|with|guide|of|is|your|my|for|this|what)\b", re.I)
rows = []
for vid, d in g.groupby("video_id"):
    for (_, a), (_, b) in itertools.combinations(d.iterrows(), 2):
        ov = (min(a["last"], b["last"]) - max(a["first"], b["first"])).total_seconds() / 86400
        if ov > 0:
            transl = (bool(DE.search(a.nt)) != bool(DE.search(b.nt))) or (bool(EN.search(a.nt)) != bool(EN.search(b.nt)))
            rows.append((vid, a.channel, ov, transl, a.nt, b.nt, a.win, b.win, a.pub))
r = pd.DataFrame(rows, columns=["video_id", "channel", "days", "translation", "a", "b", "a_win", "b_win", "pub"])
r = r.sort_values("days", ascending=False)
print("overlapping pairs", len(r), "flagged as translation", int(r.translation.sum()))
print(r[~r.translation].head(10).to_string())
top = r[~r.translation].video_id.iloc[0]
print(vt[vt.video_id == top].sort_values("first_seen_at")[["nt", "first_seen_at", "last_seen_at", "observation_n", "win"]].to_string())
print(con.execute(f"select vt.title, vv.first_seen_at, vv.last_seen_at, vv.observation_n from video_variants vv join video_titles vt on vt.id=vv.title_id where vv.video_id='{top}' order by 2").df().to_string())
