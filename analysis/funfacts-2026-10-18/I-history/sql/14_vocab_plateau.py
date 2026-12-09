# New unique content words per video, first 50 vs last 50 transcribed videos, from
# analysis_channel.data.vocabularyGrowth (cumulative unique words in publication order).
# Also words spoken in the last 50 transcribed videos (from transcript_segments) to get
# new words per 1.000 spoken words.
import duckdb, json, pandas as pd
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
a = con.execute("select c.title, a.channel_id, a.data->'$.vocabularyGrowth' g, a.data->>'$.vocabularySize' vs from analysis_channel a join channels c on c.id=a.channel_id").df()
w = con.execute("""select v.channel_id, v.id, v.published_at, sum(len(string_split(trim(t.text),' '))) words
  from transcript_segments t join videos v on v.id=t.video_id where trim(t.text)<>'' group by all""").df()
rows=[]
for _,r in a.iterrows():
    g=[x["cumulativeUnique"] for x in json.loads(r.g)]
    n=len(g)
    if n<150: continue
    inc=[g[0]]+[g[i]-g[i-1] for i in range(1,n)]
    ww=w[w.channel_id==r.channel_id].sort_values("published_at")
    last_words=ww.words.tail(50).sum(); first_words=ww.words.head(50).sum()
    rows.append(dict(channel=r.title, n=n, vocab=g[-1], new_first50=round(sum(inc[:50])/50,1), new_last50=round(sum(inc[-50:])/50,1),
      new_last50_per1000w=round(sum(inc[-50:])/last_words*1000,2), words_last50=int(last_words), n_tr_match=len(ww),
      last_video=ww.published_at.max()))
d=pd.DataFrame(rows).sort_values("new_last50_per1000w",ascending=False)
pd.set_option("display.width",250); print(d.to_string(index=False))
