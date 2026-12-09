"""K052: for each visible channel, the largest share of its commenters who also commented on one single other
visible channel. Hidden channels dropped as nodes and on both edge ends. Channels with >= 100 commenters shown."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from _bars import hbar, label, visible_channel_graph
from chartstyle import db, save, fmt_num, fmt_pct, COLORS

con = db()
n, e, b = visible_channel_graph(con)
title = dict(zip(n.id, n.title))
best = b.sort_values("weight").groupby("src").tail(1)
df = best.merge(n[["id", "title", "subscribers", "commenters", "comments", "videos"]], left_on="src", right_on="id")
df["partner"] = df.dst.map(title)
df["shared"] = df.weight
df["share_pct"] = (100 * df.shared / df.commenters).round(1)
df = df[["title", "subscribers", "commenters", "partner", "shared", "share_pct"]].sort_values("share_pct")
print(df.to_string())
df = df[df.commenters >= 100].reset_index(drop=True)
biggest = df.sort_values("subscribers").iloc[-1]
top = df.sort_values("share_pct").iloc[-1]
print("biggest:", biggest.title, biggest.subscribers, biggest.share_pct, "lowest share:", df.iloc[0].title)

f, ax, pos = hbar(df, "share_pct", accent=[biggest.title], second=[top.title],
                  xlabel="Anteil der Kommentierenden, die auch beim nächstverwandten Kanal kommentieren",
                  fmt=lambda x, *_: fmt_pct(x, 0), xpad=1.6)


def ann(f):
    label(ax, pos[biggest.title], biggest.share_pct,
          f"größter Kanal ({fmt_num(biggest.subscribers)} Abonnenten): {fmt_pct(biggest.share_pct, 1)} bei {biggest.partner}")
    label(ax, pos[top.title], top.share_pct, f"{fmt_pct(top.share_pct, 1)} bei {top.partner}", COLORS["second"])


save(f, "K-network", "publikum-ueberschneidung", "Wie eigen das Publikum ist",
     f"Für jeden Kanal der größte Anteil seiner Kommentierenden, der auch bei einem einzelnen anderen Kanal kommentiert hat. "
     f"Der größte Kanal, {biggest.title}, liegt mit {fmt_pct(biggest.share_pct, 1)} am niedrigsten, {top.title} mit {fmt_pct(top.share_pct, 1)} am höchsten. "
     f"Kanäle mit mindestens 100 Kommentierenden.",
     annotate=ann, data=df)
