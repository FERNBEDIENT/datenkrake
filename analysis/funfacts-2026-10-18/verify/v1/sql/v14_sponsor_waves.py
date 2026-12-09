# E037: widest one-week sponsor wave in analysis_llm_video description.sponsors; plus raw description check for Aqara
import duckdb, pandas as pd, json, sys, re
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d=con.execute("select a.video_id, a.data->'$.description'->'$.sponsors' sp, v.published_at, c.title ch from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id").df()
rows=[]
for r in d.itertuples():
    try: sp=json.loads(r.sp) if r.sp else []
    except: sp=[]
    for s in sp or []:
        name=s if isinstance(s,str) else (s.get('name') or s.get('brand') or '')
        b=re.sub(r'[^a-z0-9]','',name.lower())
        if b: rows.append((b,r.video_id,r.published_at,r.ch))
x=pd.DataFrame(rows,columns=['b','vid','pub','ch']); print('videos with sponsor entry', x.vid.nunique())
best=[]
for b,g in x.groupby('b'):
    g=g.sort_values('pub')
    for t in g.pub:
        w=g[(g.pub>=t)&(g.pub<t+pd.Timedelta(days=7))]
        best.append((b,w.ch.nunique(),t,w.pub.max(),sorted(w.ch.unique())))
bb=pd.DataFrame(best,columns=['b','nch','t0','t1','chs']).sort_values('nch',ascending=False).drop_duplicates('b')
print(bb.head(6).to_string())
# raw descriptions: Aqara mentioned in descriptions of videos published 2026-10-01..10-10
r=con.execute("""select c.title ch, v.id, v.published_at, (a.video_id is not null) in_llm from videos v join channels c on c.id=v.channel_id left join analysis_llm_video a on a.video_id=v.id
 where v.published_at between '2026-10-01' and '2026-10-11' and exists (select 1 from video_descriptions d where d.video_id=v.id and d.description ilike '%aqara%') order by v.published_at""").df()
print(r.to_string()); print('channels with Aqara in description 10-01..10-11:', r.ch.nunique())
# --- simon42 entry, and sponsor markers near "aqara" in the raw descriptions
print(con.execute("select a.data->'$.description'->'$.sponsors' from analysis_llm_video a where video_id='xK03dCCiF3U'").fetchone())
for vid,ch in zip(r.id,r.ch):
    desc=con.execute("select description from video_descriptions where video_id=? order by last_seen_at desc limit 1",[vid]).fetchone()[0]
    low=desc.lower(); i=low.find('aqara')
    marker=bool(re.search(r'werbung|gesponsert|sponsored|anzeige|kooperation|unterstützt|partner|bezahlte', low))
    print(ch,'|',vid,'| marker',marker,'|',desc[max(0,i-150):i+120].replace('\n',' / '))
