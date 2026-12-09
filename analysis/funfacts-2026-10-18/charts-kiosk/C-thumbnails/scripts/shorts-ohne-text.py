# C132: Shorts vs long-form thumbnails: share without any text, and the share with a face for comparison
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter
import numpy as np

con = db()
d = con.sql(f"""
select case when v.is_short then 'Shorts' else 'lange Videos' end as art, count(*) as n,
       avg(((t.data->>'$.textWords')::int = 0)::int) as ohne_text,
       avg((t.data->>'$.textCoverage')::double) as textflaeche,
       avg(((t.data->>'$.faces')::int > 0)::int) as mit_gesicht
from thumbnail_features t join videos v on v.id = t.video_id
where v.channel_id not in {HIDDEN_SQL} group by 1 order by 1""").df()
print(d)

f, ax = fig(12, 5.5)
metrics = [("ohne_text", "Thumbnails ohne Text"), ("textflaeche", "Fläche mit Text (Mittel)")]
yy = np.arange(len(metrics))
for k, (art, colr) in enumerate((("Shorts", COLORS["accent"]), ("lange Videos", COLORS["second"]))):
    r = d[d.art == art].iloc[0]
    vals = [r[m] * 100 for m, _ in metrics]
    ax.barh(yy + (-0.2 if k == 0 else 0.2), vals, height=0.38, color=colr, label=art)
ax.set_yticks(yy); ax.set_yticklabels([l for _, l in metrics]); ax.invert_yaxis()
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
ax.set_axisbelow(True)
ax.legend(loc="lower right")

def note(f_):
    for k, art in enumerate(("Shorts", "lange Videos")):
        r = d[d.art == art].iloc[0]
        for j, (m, _) in enumerate(metrics):
            ax.text(r[m] * 100 + 1, j + (-0.2 if k == 0 else 0.2), fmt_pct(r[m] * 100), va="center", fontsize=13,
                    color=COLORS["accent"] if k == 0 else COLORS["second"])

save(f, "C-thumbnails", "shorts-ohne-text", "Shorts-Thumbnails ohne Text",
     "Anteil der Thumbnails ganz ohne erkannten Text und mittlerer Anteil der Bildfläche mit Text, Shorts gegen lange Videos.",
     annotate=note, data=d)
