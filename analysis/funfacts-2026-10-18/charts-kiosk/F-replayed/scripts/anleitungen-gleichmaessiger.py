"""F087, kiosk edition. How-to videos (title regex below) have flatter replay curves: higher
median marker score. Long-form (premieres under one hour kept), visible channels. Channel
fixed effect plus log duration via OLS; within-channel comparison for channels with at least
5 how-to and 5 other videos, which is what the chart shows (one row per channel)."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/F-replayed/scripts")
from _common import *
import statsmodels.formula.api as smf

c = db()
df = c.execute(f"""
select h.video_id, ch.title ch, v.title, v.duration_s dur, (v.channel_id in {HIDDEN_SQL}) hidden,
       median(h.score) med, avg((h.score > 0.5)::int) above5
from heatmap_markers h join videos v on v.id = h.video_id join channels ch on ch.id = v.channel_id
where {LONGFORM} and v.duration_s > 0 group by all""").df()
RX = r"so geht|anleitung|tutorial|einrichten|installieren|schritt für schritt|how to|erklärt"
df["howto"] = df.title.str.contains(RX, case=False)
for nm, q in [("all 47", df), ("kiosk 39", df[~df.hidden])]:
    fit = smf.ols("med ~ howto + np.log(dur) + C(ch)", q).fit()
    gm = q.groupby("howto").med.median(); ga = q.groupby("howto").above5.median()
    print(nm, "n", q.howto.sum(), "vs", (~q.howto).sum(), "median", gm.round(3).to_dict(), "above .5", ga.round(3).to_dict(),
          "FE", round(fit.params["howto[T.True]"], 3), "p", fit.pvalues["howto[T.True]"])
v = df[~df.hidden]
cnt = v.groupby(["ch", "howto"]).size().unstack(fill_value=0)
ok = cnt[(cnt[True] >= 5) & (cnt[False] >= 5)].index
g = v[v.ch.isin(ok)].groupby(["ch", "howto"]).med.median().unstack()
g.columns = ["andere", "anleitung"]
g = g.join(cnt.rename(columns={False: "n_andere", True: "n_anleitung"})).assign(diff=lambda x: x.anleitung - x.andere)
g = g.sort_values("diff").reset_index()
print(g.round(3).to_string()); print("flatter in", (g["diff"] > 0).sum(), "of", len(g))

f, ax = fig()
y = np.arange(len(g))
ax.hlines(y, g.andere, g.anleitung, color=COLORS["muted"], lw=1.5)
ax.scatter(g.andere, y, s=110, color=COLORS["second"], zorder=3, label="andere Videos")
ax.scatter(g.anleitung, y, s=110, color=COLORS["accent"], zorder=3, label="Anleitungen")
ax.set_yticks(y); ax.set_yticklabels([short_channel(ch) for ch in g.ch])
ax.xaxis.set_major_formatter(mt.FuncFormatter(lambda x, _: fmt_num(x, 2)))
ax.set_xlabel("typischer Wert einer Stelle im Video (Median, 1 = Spitze)")
ax.legend(loc="lower right")
hbar_style(ax)
ax.set_ylim(-0.7, len(g) - 0.3)


def annotate(fig_):
    ax.text(0.99, 0.27, f"Anleitungen gleichmäßiger: {(g['diff'] > 0).sum()} von {len(g)} Kanälen",
            transform=ax.transAxes, ha="right", fontsize=13)


save(f, THEME, "anleitungen-gleichmaessiger", "Anleitungen werden gleichmäßiger angesehen",
     f"Median-Wert aller Stellen eines Videos, typisch je Kanal, für Anleitungen (Titel mit „Anleitung“, „Tutorial“, „einrichten“, "
     f"„So geht“ und ähnlich) und die übrigen langen Videos. Kanäle mit mindestens 5 Videos in beiden Gruppen. Höher heißt: der Rest des Videos "
     f"wird im Verhältnis zur meistgesehenen Stelle öfter angesehen.",
     annotate=annotate, data=g.round(4))
