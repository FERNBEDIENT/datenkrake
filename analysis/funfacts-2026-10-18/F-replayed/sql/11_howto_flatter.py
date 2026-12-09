# How-to videos have flatter replay curves: the median marker score is higher.
# How-to = title matches the regex below. Long-form only. Channel fixed effect via OLS.
# Run from repo root.
import duckdb, numpy as np, statsmodels.formula.api as smf
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""
select h.video_id, c.title ch, v.title, v.duration_s dur, median(h.score) med, avg((h.score > 0.5)::int) above5
from heatmap_markers h join videos v on v.id = h.video_id join channels c on c.id = v.channel_id
where not v.is_short and not v.was_livestream group by all""").df()
rx = r"so geht|anleitung|tutorial|einrichten|installieren|schritt für schritt|how to|erklärt"
df["howto"] = df.title.str.contains(rx, case=False)
print(df.groupby("howto").agg(n=("med", "size"), median_med=("med", "median"), median_above5=("above5", "median"), median_dur=("dur", "median")))
fit = smf.ols("med ~ howto + np.log(dur) + C(ch)", df).fit()
print("channel-FE coefficient howto:", round(fit.params["howto[T.True]"], 3), "p =", fit.pvalues["howto[T.True]"])
print("channels with how-to videos:", df[df.howto].ch.nunique())
# within-channel comparison for channels with >= 5 how-to and >= 5 other videos
g = df.groupby(["ch", "howto"]).med.median().unstack().dropna()
cnt = df.groupby(["ch", "howto"]).size().unstack().fillna(0)
ok = cnt[(cnt[True] >= 5) & (cnt[False] >= 5)].index
g = g.loc[g.index.intersection(ok)]
print(g.assign(diff=g[True] - g[False]).round(3)); print("channels where how-to is flatter:", (g[True] > g[False]).sum(), "of", len(g))
