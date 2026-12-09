# L163: share of covered videos (polled since the first music capture, 2026-06-25 21:04) that carry a music credit,
# per visible channel with >= 40 covered videos. Music credits = music_tracks rows with a non-empty artist.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
d = con.sql(f"""
WITH mus AS (
  SELECT DISTINCT video_id FROM music_tracks
  WHERE coalesce(artist, '') <> '' AND NOT regexp_matches(artist, '^[0-9]{{4}}$')
), cov AS (SELECT * FROM videos WHERE last_polled_at >= TIMESTAMP '2026-06-25 21:04' AND channel_id NOT IN {HIDDEN_SQL})
SELECT c.title AS ch, count(*) AS covered, count(*) FILTER (WHERE cov.is_short) AS covered_shorts,
       count(m.video_id) AS with_music, count(m.video_id) / count(*) AS share
FROM cov JOIN channels c ON c.id = cov.channel_id LEFT JOIN mus m ON m.video_id = cov.id
GROUP BY 1 HAVING count(*) >= 40 ORDER BY share DESC, covered""").df()
print(d.to_string())

f, ax = fig(12, 9)
d["label"] = d.ch.map(short_channel)
y = d.iloc[::-1].reset_index(drop=True)
ax.barh(y.label, y.share * 100, color=[COLORS["accent"] if c == "haus:automation" else COLORS["muted"] for c in y.ch], height=0.7)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_xlabel("Geprüfte Videos mit Musikangabe")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)

def note(f_):
    for c in ("haus:automation", "Jan Pörtner - Smart Home | Heimnetzwerk | Technik"):
        i = y.index[y.ch == c][0]; r = y.iloc[i]
        ax.text(r.share * 100 + 0.5, i, f"{r.with_music} von {r.covered}", va="center", fontsize=13,
                color=COLORS["accent"] if c == "haus:automation" else COLORS["fg"])

save(f, "L-music-posts", "kanaele-ohne-musik", "Kanäle ohne Musikangabe",
     "Anteil der Videos mit einem Song in den Musik-Angaben je Kanal, unter den Videos, die seit dem 25. Juni 2026 abgefragt wurden (ab 40 Videos). haus:automation: 0 von 123.",
     annotate=note, data=d.drop(columns=["label"]))
