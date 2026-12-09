# G091: each visible channel's busiest single day (Berlin date), top ten channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
WITH cd AS (SELECT channel_id, timezone('Europe/Berlin', published_at::TIMESTAMPTZ)::DATE AS tag, count(*) AS uploads, sum(is_short::INT) AS shorts
            FROM videos WHERE channel_id NOT IN {HIDDEN_SQL} GROUP BY 1, 2)
SELECT c.title AS kanal, tag, uploads, shorts FROM cd JOIN channels c ON c.id = cd.channel_id
QUALIFY row_number() OVER (PARTITION BY cd.channel_id ORDER BY uploads DESC, tag) = 1
ORDER BY uploads DESC LIMIT 10""").df()
day = con.execute(f"""SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ)::DATE AS tag, count(*) FROM videos
WHERE channel_id NOT IN {HIDDEN_SQL} GROUP BY 1 ORDER BY 2 DESC LIMIT 2""").fetchall()
print(d); print(day)
p = d.iloc[::-1]
subj = d.kanal.iloc[0]
f, ax = fig()
cols = [COLORS["accent"] if k == subj else COLORS["muted"] for k in p.kanal]
ax.barh([f"{short_channel(k)}, {t.strftime('%d.%m.%Y')}" for k, t in zip(p.kanal, p.tag)], p.uploads, color=cols, height=0.7)
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Uploads an einem einzigen Tag (bester Tag je Kanal)")


def ann(f_):
    r = d.iloc[0]
    ax.text(r.uploads + 0.8, len(d) - 1, f"{r.uploads} Shorts von der IFA" if r.shorts == r.uploads else f"{r.uploads} Uploads, davon {r.shorts} Shorts", va="center", fontsize=14)
    ax.set_xlim(0, r.uploads * 1.4)


save(f, "G-rhythm", "ifa-63-shorts", "63 Shorts an einem Tag",
     "Der Tag mit den meisten Uploads je Kanal (Berliner Datum), die zehn Kanäle mit dem höchsten Wert; lange Videos und Shorts zusammen.",
     annotate=ann, data=d)
