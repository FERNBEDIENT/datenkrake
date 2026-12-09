import duckdb, pandas as pd, statsmodels.formula.api as smf, numpy as np
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
f = con.execute("""select v.channel_id ch, epoch(v.published_at)/86400/365.25+1970 yr, (t.data->>'$.textWords')::double tw, (t.data->>'$.width')::int w
 from thumbnail_features t join videos v on v.id=t.video_id where not v.is_short and v.published_at>='2016-01-01'""").df().dropna()
m = smf.ols("tw ~ yr + C(ch) + C(w)", f).fit(cov_type='cluster', cov_kwds={'groups': pd.factorize(f.ch)[0]})
print("FE slope", m.params['yr'], "cluster se", m.bse['yr'])
m2 = smf.ols("tw ~ yr + C(ch) + C(w)", f).fit(); print("plain se", m2.bse['yr'])
down=up=n=0; rows=[]
for ch,g in f.groupby('ch'):
    if len(g)<30 or g.yr.max()-g.yr.min()<2: continue
    n+=1; r = smf.ols("tw ~ yr", g).fit()
    if r.pvalues['yr']<0.05: down += r.params['yr']<0; up += r.params['yr']>0
print("channels", n, "sig down", down, "sig up", up)
