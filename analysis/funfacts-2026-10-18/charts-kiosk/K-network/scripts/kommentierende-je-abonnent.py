"""K162: distinct commenters in our data per subscriber, per visible channel (analysis_network scope channels).
Hidden channels dropped."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from _bars import hbar, label, visible_channel_graph
from chartstyle import db, save, fmt_num, COLORS

con = db()
n, e, b = visible_channel_graph(con)
df = n[["title", "subscribers", "commenters"]].copy()
df["commenters_per_100_subs"] = (100 * df.commenters / df.subscribers).round(2)
df = df.sort_values("commenters_per_100_subs", ascending=False).reset_index(drop=True)
print(df.to_string())
top, low = df.iloc[0], df.iloc[-1]

f, ax, pos = hbar(df, "commenters_per_100_subs", accent=[top.title], second=[low.title],
                  xlabel="Kommentierende in unseren Daten je 100 Abonnenten", xpad=2.0)


def ann(f):
    label(ax, pos[top.title], top.commenters_per_100_subs,
          f"{fmt_num(top.commenters)} Kommentierende bei {fmt_num(top.subscribers)} Abonnenten")
    label(ax, pos[low.title], low.commenters_per_100_subs,
          f"{fmt_num(low.commenters)} bei {fmt_num(low.subscribers)}, etwa einer von {round(low.subscribers / low.commenters)}", COLORS["second"])


save(f, "K-network", "kommentierende-je-abonnent", "Kommentierende je Abonnent",
     f"Verschiedene Kommentierende in unseren Daten je 100 Abonnenten. {top.title} {fmt_num(top.commenters_per_100_subs)}, "
     f"{low.title} {fmt_num(low.commenters_per_100_subs)}. Abonnentenzahlen sind von YouTube gerundet.",
     annotate=ann, data=df)
