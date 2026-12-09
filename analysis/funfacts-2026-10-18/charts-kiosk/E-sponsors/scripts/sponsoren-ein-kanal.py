"""E142, kiosk edition. On how many visible channels each sponsor brand appears (LLM subset,
description.sponsors; brand = first word of the entry before ' (' etc., lowercased). Amazon
is left out: it is the affiliate store, not a sponsor (as in E037's brand-wave script)."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *

c = db()
df = c.execute(f"""
select a.video_id, ch.title channel, (v.channel_id in {HIDDEN_SQL}) hidden, (a.data->'$.description.sponsors')::varchar s
from analysis_llm_video a join videos v on v.id = a.video_id join channels ch on ch.id = v.channel_id""").df()


def norm(x):
    b = re.split(r"\s+\(|\s+[–-]\s+|:\s|,\s", x.strip())[0].strip().lower()
    return b.split()[0] if b else b


rows = [(r.video_id, r.channel, r.hidden, norm(x)) for r in df.itertuples() if isinstance(r.s, str) for x in json.loads(r.s)]
s = pd.DataFrame(rows, columns=["video_id", "channel", "hidden", "brand"]).drop_duplicates(["video_id", "brand"])
s = s[(s.brand != "") & (s.brand != "amazon")]
res = {}
for nm, q in [("all 47", s), ("kiosk 39", s[~s.hidden])]:
    g = q.groupby("brand").agg(videos=("video_id", "nunique"), channels=("channel", "nunique"))
    res[nm] = g
    print(nm, "videos", q.video_id.nunique(), "channels", q.channel.nunique(), "brands", len(g),
          "one channel", int((g.channels == 1).sum()), round(100 * (g.channels == 1).mean(), 1))
    print(g.sort_values(["channels", "videos"], ascending=False).head(5).T)
g = res["kiosk 39"]
dist = g.channels.value_counts().reindex(range(1, g.channels.max() + 1), fill_value=0)
share1 = 100 * dist[1] / dist.sum()
f, ax = fig()
cols = [COLORS["accent"] if k == 1 else COLORS["muted"] for k in dist.index]
ax.bar(dist.index, dist.values, color=cols, width=0.8)
ax.set_xticks(dist.index); num_axis(ax.yaxis); ax.set_axisbelow(True)
ax.set_xlabel("Zahl der Kanäle, bei denen die Marke als Sponsor auftaucht")
ax.set_ylabel("Sponsor-Marken")
top = g.sort_values(["channels", "videos"], ascending=False).head(2)
NAMES = {"switchbot": "SwitchBot", "ugreen": "Ugreen"}


def annotate(fig_):
    ax.text(1.6, dist[1] * 0.97, f"{fmt_num(dist[1])} von {fmt_num(dist.sum())} Marken ({fmt_pct(share1, 0)})\nnur bei einem Kanal",
            fontsize=14, va="top")
    for k, (b, r) in enumerate(top.iterrows()):
        ax.annotate(f"{NAMES.get(b, b.title())}: {r.channels} Kanäle", (r.channels, dist[r.channels] + 1),
                    (r.channels - 0.6, dist[1] * (0.45 - 0.13 * k)), ha="right", fontsize=13,
                    arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))


save(f, THEME, "sponsoren-ein-kanal", "Die meisten Sponsoren bleiben bei einem Kanal",
     f"Sponsor-Marken in den Videobeschreibungen (KI-Auswertung, {s[~s.hidden].video_id.nunique()} Videos mit Sponsor), gezählt "
     f"nach der Zahl der Kanäle, bei denen sie auftauchen. Amazon ist als Partnershop nicht mitgezählt.",
     annotate=annotate, data=dist.rename("marken").rename_axis("kanaele").reset_index())
