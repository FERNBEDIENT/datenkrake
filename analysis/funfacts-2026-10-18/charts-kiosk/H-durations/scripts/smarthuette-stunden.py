# H098: hours of video published in 2026 per visible channel, top 12; SmartHütte publishes only livestreams.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
SELECT c.title AS kanal, count(*) AS videos, count(*) FILTER (WHERE was_livestream) AS livestreams, sum(duration_s) / 3600.0 AS stunden_2026
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.channel_id NOT IN {HIDDEN_SQL} AND published_at >= '2026-01-01'
GROUP BY 1 HAVING sum(duration_s) IS NOT NULL ORDER BY stunden_2026 DESC LIMIT 12""").df()
print(d)
p = d.iloc[::-1]
subj = d.kanal.iloc[0]
f, ax = fig()
cols = [COLORS["accent"] if k == subj else COLORS["muted"] for k in p.kanal]
ax.barh([short_channel(k) for k in p.kanal], p.stunden_2026, color=cols, height=0.7)
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Stunden Video, veröffentlicht 2026 (bis 18.10.)")
ax.set_xlim(0, d.stunden_2026.max() * 1.45)


def ann(f_):
    for i, r in p.reset_index(drop=True).iterrows():
        ax.text(r.stunden_2026 + 1, i, f"{fmt_num(r.videos, 0)} Videos" + (f", nur Livestreams" if r.kanal == subj else ""), va="center", fontsize=12,
                color=COLORS["fg"] if r.kanal == subj else COLORS["muted"])


save(f, "H-durations", "smarthuette-stunden", "SmartHütte: die meisten Stunden mit den wenigsten Videos",
     "Summe der Videolänge aller 2026 veröffentlichten Videos je Kanal (Shorts ohne Längenangabe zählen nicht), die zwölf Kanäle mit den meisten Stunden.",
     annotate=ann, data=d)
