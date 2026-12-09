# Within-channel trend of words on long-form thumbnails, 2016 onwards.
# OLS tw ~ year + C(channel) + C(width), plus per-channel Spearman.
import duckdb, pandas as pd, statsmodels.formula.api as smf
from scipy.stats import spearmanr
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.sql("""
select c.title ch, extract(year from v.published_at)::int yr, (t.data->>'$.textWords')::int tw, (t.data->>'$.width')::int w
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short and v.published_at >= '2016-01-01'""").df()
m = smf.ols("tw ~ yr + C(ch) + C(w)", data=d).fit()
print("n", len(d), "slope words/year (channel FE)", round(m.params["yr"], 3), "se", round(m.bse["yr"], 3))
rs = []
for ch, x in d.groupby("ch"):
    if len(x) >= 60 and x.yr.nunique() >= 4:
        r, p = spearmanr(x.yr, x.tw); rs.append((ch, len(x), r, p))
rs = pd.DataFrame(rs, columns=["ch", "n", "rho", "p"])
print("channels tested", len(rs), "sig negative", ((rs.rho < 0) & (rs.p < .05)).sum(), "sig positive", ((rs.rho > 0) & (rs.p < .05)).sum())
