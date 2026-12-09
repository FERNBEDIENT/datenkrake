# F087: how-to titles have flatter heatmaps? own check with channel FE and alternative regex
import duckdb, numpy as np, pandas as pd, sys, statsmodels.formula.api as smf
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""select h.video_id, v.title, c.title ch, max(h.duration_ms)/1000.0 dur, median(h.score) med, avg((h.score>0.5)::int) above5,
  avg(h.score) mean_s, v.published_at
 from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id where not v.is_short group by all""").df()
for name, rx in [("explorer", r"so geht|anleitung|tutorial|einrichten|installieren|schritt für schritt|how to|erklärt"),
                 ("narrow", r"anleitung|tutorial|schritt für schritt|how to"),
                 ("broad", r"so geht|anleitung|tutorial|einrichten|installieren|schritt für schritt|how to|erklärt|guide|richtig|in \d+ minuten|für anfänger|einsteiger")]:
    df["howto"] = df.title.str.contains(rx, case=False, regex=True)
    fit = smf.ols("med ~ howto + np.log(dur) + C(ch)", df).fit()
    g = df.groupby(["ch","howto"]).med.median().unstack()
    cnt = df.groupby(["ch","howto"]).size().unstack().fillna(0)
    ok = (cnt.get(True,0)>=5)&(cnt.get(False,0)>=5)
    gg = g[ok]
    print(name, "n how", df.howto.sum(), "n rest", (~df.howto).sum(), "med", round(df[df.howto].med.median(),3), round(df[~df.howto].med.median(),3),
          "above5", round(df[df.howto].above5.median(),3), round(df[~df.howto].above5.median(),3),
          "FE", round(fit.params["howto[T.True]"],3), "p", round(fit.pvalues["howto[T.True]"],4),
          "within", (gg[True]>gg[False]).sum(), "of", len(gg))
df["howto"] = df.title.str.contains(r"so geht|anleitung|tutorial|einrichten|installieren|schritt für schritt|how to|erklärt", case=False)
print(df[df.howto].ch.value_counts().head(6))
# drop SmarthomeAssistent and Jan Poertner
sub = df[~df.ch.isin(["SmarthomeAssistent"]) & ~df.ch.str.startswith("Jan P")]
fit = smf.ols("med ~ howto + np.log(dur) + C(ch)", sub).fit(); print("FE without SHA/JP", round(fit.params["howto[T.True]"],3), round(fit.pvalues["howto[T.True]"],4))
