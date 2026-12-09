# G094: number of distinct years in which a visible channel published on 24 December (Berlin date).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, short_channel, HIDDEN_SQL, COLORS
con = db()
B = "timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)"
d = con.execute(f"""
SELECT c.title AS kanal, count(DISTINCT year({B})) AS jahre, count(*) AS videos, string_agg(DISTINCT year({B})::VARCHAR, ', ' ORDER BY year({B})::VARCHAR) AS jahresliste
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.channel_id NOT IN {HIDDEN_SQL} AND month({B}) = 12 AND day({B}) = 24
GROUP BY 1 HAVING count(DISTINCT year({B})) >= 2 ORDER BY jahre DESC, videos DESC""").df()
tot = con.execute(f"""SELECT count(*) FROM videos v WHERE v.channel_id NOT IN {HIDDEN_SQL} AND month({B}) = 12 AND day({B}) = 24""").fetchone()[0]
print(d); print("christmas eve uploads:", tot)
p = d.iloc[::-1]
subj = d.kanal.iloc[0]
f, ax = fig()
cols = [COLORS["accent"] if k == subj else COLORS["muted"] for k in p.kanal]
ax.barh([short_channel(k) for k in p.kanal], p.jahre, color=cols, height=0.7)
ax.set_xticks(range(0, int(d.jahre.max()) + 1))
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Jahre mit einem Video an Heiligabend")


def ann(f_):
    r = d.iloc[0]
    ax.text(r.jahre + 0.08, len(d) - 1, r.jahresliste, va="center", fontsize=13)
    ax.set_xlim(0, r.jahre + 2.6)


save(f, "G-rhythm", "heiligabend", "Heiligabend bei SmartHome yourself",
     "Kanäle, die in mindestens zwei verschiedenen Jahren am 24. Dezember (Berliner Zeit) ein Video veröffentlicht haben, nach Zahl der Jahre.",
     annotate=ann, data=d)
