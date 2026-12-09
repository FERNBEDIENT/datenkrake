# L118: the ten most-voted community polls (visible channels); the shoe-size poll is third
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter
import textwrap

con = db()
d = con.sql(f"""
SELECT p.id, c.title AS channel, p.published_text, p.data->>'$.text' AS text,
       TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS poll_votes
FROM channel_posts p JOIN channels c ON c.id = p.channel_id
WHERE json_type(p.data->'$.poll') = 'OBJECT' AND p.channel_id NOT IN {HIDDEN_SQL}
ORDER BY poll_votes DESC LIMIT 10""").df()
print(d[["channel", "poll_votes", "published_text"]].assign(t=d.text.str[:60]).to_string())

def short(t):
    t = t.split("\n")[0].strip()
    t = "".join(ch for ch in t if ord(ch) < 0x2000 or ch in "„“–…").strip()
    return textwrap.shorten(t, 58, placeholder=" …")
d["label"] = [f"{short(t)}\n({short_channel(c)})" for t, c in zip(d.text, d.channel)]
y = d.iloc[::-1].reset_index(drop=True)
shoe = y.text.str.contains("Schuhgröße")
f, ax = fig(12, 9)
ax.barh(y.label, y.poll_votes, color=[COLORS["accent"] if s else COLORS["muted"] for s in shoe], height=0.7)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xlabel("Stimmen")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=11.5)
ax.set_axisbelow(True)

def note(f_):
    i = y.index[shoe][0]
    ax.text(y.poll_votes[i] + 150, i, f"{fmt_num(y.poll_votes[i], 0)} Stimmen", va="center", fontsize=13, color=COLORS["accent"])

save(f, "L-music-posts", "schuhgroessen-umfrage", "Die Schuhgrößen-Umfrage",
     "Die zehn Community-Umfragen mit den meisten Stimmen. Auf Platz drei fragt Spiel und Zeug nach der Schuhgröße (5.339 Stimmen).",
     annotate=note, data=d.drop(columns=["label"]))
