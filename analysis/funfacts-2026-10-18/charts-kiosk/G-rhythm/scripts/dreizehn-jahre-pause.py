# G147: longest gap between two consecutive uploads per visible channel (the channel came back), top ten.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter, MultipleLocator
from chartstyle import db, fig, save, fmt_num, short_channel, HIDDEN_SQL, COLORS
con = db()
d = con.execute(f"""
WITH g AS (SELECT channel_id, published_at, lag(published_at) OVER (PARTITION BY channel_id ORDER BY published_at) AS prev_at
           FROM videos WHERE channel_id NOT IN {HIDDEN_SQL})
SELECT c.title AS kanal, prev_at::DATE AS letztes_video_davor, published_at::DATE AS comeback,
       date_diff('day', prev_at, published_at) AS tage
FROM g JOIN channels c ON c.id = g.channel_id WHERE prev_at IS NOT NULL
QUALIFY row_number() OVER (PARTITION BY g.channel_id ORDER BY date_diff('day', prev_at, published_at) DESC) = 1
ORDER BY tage DESC LIMIT 10""").df()
d["jahre"] = d.tage / 365.25
print(d)
p = d.iloc[::-1]
subj = d.kanal.iloc[0]
f, ax = fig()
cols = [COLORS["accent"] if k == subj else COLORS["muted"] for k in p.kanal]
ax.barh([short_channel(k) for k in p.kanal], p.jahre, color=cols, height=0.7)
ax.xaxis.set_major_locator(MultipleLocator(2)); ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.grid(axis="x", visible=True); ax.grid(axis="y", visible=False)
ax.set_xlabel("Längste Pause zwischen zwei Videos (Jahre)")


def ann(f_):
    r = d.iloc[0]
    ax.text(r.jahre + 0.15, len(d) - 1, f"{fmt_num(int(r.tage), 0)} Tage: {r.letztes_video_davor.strftime('%d.%m.%Y')} bis {r.comeback.strftime('%d.%m.%Y')}", va="center", fontsize=13)
    ax.set_xlim(0, r.jahre * 1.55)


save(f, "G-rhythm", "dreizehn-jahre-pause", "Zurück nach fast dreizehn Jahren",
     "Längste Pause zwischen zwei aufeinanderfolgenden Videos je Kanal, die zehn längsten; alle Kanäle haben danach wieder veröffentlicht.",
     annotate=ann, data=d)
