# Dead end: face on thumbnail vs log views at 66-72 h, long-form published 2026-06-08..08-20 (before the 24 Aug break), channel FE.
import duckdb, numpy as np, pandas as pd,sys, statsmodels.formula.api as smf
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb",read_only=True)
con.execute("SET memory_limit='3GB'")
con.execute(open("analysis/funfacts-2026-10-18/C-thumbnails/sql/07_face_always_never.sql",encoding="utf-8").read().split(";")[0])
print(con.sql("""select c.title ch, count(distinct t.video_id) ab_videos, count(distinct v2.id) total_since from thumbnails t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
 left join videos v2 on v2.channel_id=c.id and v2.published_at>='2026-05-25' and not v2.is_short
 where t.custom_slot is not null group by 1 order by 2 desc limit 10""").df())
d=con.sql("""with base as (select f.*, epoch(published_at) p from f where not is_short and published_at between '2026-06-08' and '2026-08-20')
select b.id, b.ch, b.faces, b.br, b.tw, b.sat, (select max(views) from video_stats s where s.video_id=b.id and s.observed_at between b.published_at + interval 66 hour and b.published_at + interval 72 hour) v72
from base b""").df()
d=d.dropna(); d=d[d.v72>0]; d['lv']=np.log(d.v72); d['face']=(d.faces>0).astype(int)
print(len(d), d.ch.nunique())
m=smf.ols('lv ~ face + C(ch)',data=d).fit(); print('face FE', m.params['face'], m.bse['face'])
m=smf.ols('lv ~ face',data=d).fit(); print('face pooled', m.params['face'])
m=smf.ols('lv ~ tw + C(ch)',data=d).fit(); print('tw FE', m.params['tw'], m.bse['tw'])
