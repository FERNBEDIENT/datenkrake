"""K054: for every visible channel, its nearest audience neighbour (max jaccard overlap of commenters)
among the visible channels; how often each channel is chosen. Hidden channels dropped as nodes and on both edge ends."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from _bars import hbar, label, visible_channel_graph
from chartstyle import db, save, fmt_num, COLORS

con = db()
n, e, b = visible_channel_graph(con)
title = dict(zip(n.id, n.title))
nn = b.sort_values("jaccard").groupby("src").tail(1)
pairs = set(zip(nn.src, nn.dst))
mutual = sum(1 for s, d in pairs if (d, s) in pairs) // 2
df = nn.dst.map(title).value_counts().rename_axis("title").reset_index(name="chosen_as_nearest")
subs = dict(zip(n.title, n.subscribers))
df["subscribers"] = df.title.map(subs)
print(df.to_string()); print("channels:", len(n), "edges:", len(e), "mutual nearest pairs:", mutual)
print(n.sort_values("subscribers", ascending=False)[["title", "subscribers"]].head(3).to_string())
top = df.iloc[0]

f, ax, pos = hbar(df, "chosen_as_nearest", accent=[top.title],
                  xlabel=f"Für so viele der {len(n)} Kanäle ist er das ähnlichste Kommentar-Publikum", xpad=1.6, h=6.75)
ax.xaxis.set_major_locator(__import__("matplotlib").ticker.MaxNLocator(integer=True))


def ann(f):
    label(ax, pos[top.title], top.chosen_as_nearest, f"{fmt_num(top.chosen_as_nearest)} Kanäle, bei {fmt_num(top.subscribers)} Abonnenten")


save(f, "K-network", "naechster-nachbar", "Das ähnlichste Kommentar-Publikum",
     f"Wie oft ein Kanal für einen anderen das ähnlichste Kommentar-Publikum hat (Jaccard-Überlappung der Kommentierenden), "
     f"unter den {len(n)} Kanälen im Kiosk. {top.title} ist es für {fmt_num(top.chosen_as_nearest)} Kanäle. Nur Kanäle, die mindestens einmal gewählt werden.",
     annotate=ann, data=df)
