# J049: Spearman of gratitude rate vs creator reply share, and a worst-case audience-only rate
import duckdb, pandas as pd, sys
from scipy import stats
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d=con.execute("""select c.title ch, (a.data->>'$.totalComments')::int tot, (a.data->'$.intentsRatePer100'->>'$.gratitude')::double grat,
 (a.data->>'$.creatorReplies')::int cr, (a.data->'$.intentsTotal'->>'$.gratitude')::int gn, (a.data->'$.intentsTotal'->>'$.correction')::int cn from analysis_comments_channel a join channels c on c.id=a.channel_id""").df()
d['crs']=d.cr/d.tot
for th in [500,1000]:
    x=d[d.tot>=th]; print(th, len(x), 'rho', round(stats.spearmanr(x.grat,x.crs)[0],3))
x=d[d.tot>=1000].copy()
x['aud_floor']=((x.grat*x.tot/100 - x.cr).clip(lower=0))/(x.tot-x.cr)*100
print(x.sort_values('grat',ascending=False)[['ch','tot','grat','crs','aud_floor']].head(6).round(3).to_string())
print('rho grat vs creator share, audience floor vs share', round(stats.spearmanr(x.aud_floor,x.crs)[0],3))
# J157 totals
print('total', d.tot.sum(), 'grat', d.gn.sum(), 'corr', d.cn.sum(), 'corr per100', round(d.cn.sum()/d.tot.sum()*100,3), 'grat/corr', round(d.gn.sum()/d.cn.sum(),1), '1 in', round(d.tot.sum()/d.cn.sum()))
print('max corr rate (>=1000 comments)', con.execute("select max((data->'$.intentsRatePer100'->>'$.correction')::double) from analysis_comments_channel where (data->>'$.totalComments')::int>=1000").fetchone())
