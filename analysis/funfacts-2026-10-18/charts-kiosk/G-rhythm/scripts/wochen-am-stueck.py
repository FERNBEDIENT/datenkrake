# G090: longest weekly upload streak per visible channel (ISO weeks, Berlin), and whether it is still running.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter
from chartstyle import db, fig, save, fmt_num, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
WITH w AS (SELECT DISTINCT channel_id, date_trunc('week', timezone('Europe/Berlin', published_at::TIMESTAMPTZ))::DATE AS wk
           FROM videos WHERE channel_id NOT IN {HIDDEN_SQL}),
isl AS (SELECT channel_id, wk, date_diff('week', DATE '2000-01-03', wk) - row_number() OVER (PARTITION BY channel_id ORDER BY wk) AS grp FROM w),
runs AS (SELECT channel_id, min(wk) AS von_woche, max(wk) AS bis_woche, count(*) AS wochen FROM isl GROUP BY channel_id, grp)
SELECT c.title AS kanal, r.wochen, r.von_woche, r.bis_woche, r.bis_woche >= DATE '2026-10-12' AS laeuft_noch
FROM runs r JOIN channels c ON c.id = r.channel_id
WHERE r.bis_woche >= DATE '2026-10-12'
ORDER BY r.wochen DESC LIMIT 10""").df()
print(d)
p = d.iloc[::-1]
subj = d.kanal.iloc[0]
f, ax = fig()
cols = [COLORS["accent"] if k == subj else COLORS["muted"] for k in p.kanal]
ax.barh([short_channel(k) for k in p.kanal], p.wochen, color=cols, height=0.7)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Wochen in Folge mit mindestens einem Video, Serie läuft noch")


def ann(f_):
    r = d.iloc[0]
    ax.text(r.wochen + 2, len(d) - 1, f"{r.wochen} Wochen, seit {r.von_woche.day}. {['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'][r.von_woche.month-1]} {r.von_woche.year}", va="center", fontsize=14)
    ax.set_xlim(0, r.wochen * 1.35)


save(f, "G-rhythm", "wochen-am-stueck", "Keine Woche ohne Video",
     "Längste noch laufende Serie von Kalenderwochen (Montag bis Sonntag, Berliner Zeit) mit mindestens einem Video (lange Videos und Shorts), Stand 18.10.2026; die zehn längsten.",
     annotate=ann, data=d)
