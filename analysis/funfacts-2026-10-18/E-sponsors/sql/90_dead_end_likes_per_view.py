# Dead end: likes per view at day 7, videos with vs without a non-Amazon description sponsor (LLM subset), within channel and one side of 24 Aug.
import duckdb, json, pandas as pd, numpy as np
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
lv = con.execute("""
with base as (select v.id, v.channel_id, v.published_at from videos v where not v.is_short and v.published_at >= '2026-06-01' and v.published_at < '2026-10-11'),
s7 as (select b.id, arg_max(s.views, s.observed_at) as vw, arg_max(s.likes, s.observed_at) as lk from base b join video_stats s on s.video_id=b.id and s.observed_at between b.published_at + interval 6 day and b.published_at + interval 7 day and s.likes is not null and s.views>0 group by 1)
select b.*, c.title ch, vw, lk, lk::double/vw lpv, b.published_at >= '2026-08-24' post, (a.data->'$.description.sponsors')::varchar sp
from base b join s7 using(id) join channels c on c.id=b.channel_id join analysis_llm_video a on a.video_id=b.id""").df()
def flag(s):
    if not isinstance(s,str): return np.nan
    l=[x for x in json.loads(s) if not x.lower().startswith('amazon')]
    return len(l)>0
lv['sp_flag']=lv.sp.map(flag); lv=lv.dropna(subset=['sp_flag'])
print(len(lv))
g=lv.groupby(['ch','post','sp_flag']).lpv.agg(['median','count']).unstack('sp_flag')
g=g[(g[('count',True)]>=8)&(g[('count',False)]>=8)]
g['ratio']=g[('median',True)]/g[('median',False)]
print(g.round(4))
for post in [False,True]:
    x=g.xs(post,level='post'); print(post, len(x), 'median ratio', x.ratio.median().round(3), 'lower in', (x.ratio<1).sum())
