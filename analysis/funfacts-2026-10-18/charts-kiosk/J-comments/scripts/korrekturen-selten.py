"""J157: correction phrases vs "Danke" (gratitude intent) per 100 collected comments, per channel and pooled.
Channels with at least 1000 collected comments, kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import FuncFormatter, FixedLocator
from chartstyle import db, save, fig, fmt_num, short_channel, COLORS, HIDDEN_SQL

con = db()
pooled = con.sql(f"""select sum((data->>'$.totalComments')::int) total, sum((data->>'$.intentsTotal.correction')::int) correction,
  sum((data->>'$.intentsTotal.gratitude')::int) gratitude,
  round(100.0*correction/total, 3) correction_per_100, round(total/correction) comments_per_correction,
  round(100.0*gratitude/total, 2) gratitude_per_100, round(gratitude/correction, 1) gratitude_per_correction
from analysis_comments_channel where channel_id not in {HIDDEN_SQL}""").df()
print(pooled.to_string())
df = con.sql(f"""select ch.title, (a.data->>'$.totalComments')::int total,
  round((a.data->>'$.intentsRatePer100.gratitude')::double, 2) danke_per_100,
  round((a.data->>'$.intentsRatePer100.correction')::double, 3) correction_per_100
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where a.channel_id not in {HIDDEN_SQL} and (a.data->>'$.totalComments')::int >= 1000 order by danke_per_100""").df()
print(df.to_string()); print("max correction:", df.correction_per_100.max())

f, ax = fig(12, max(6.75, 0.32 * len(df) + 1.5))
y = range(len(df))
for i, r in df.iterrows():
    ax.plot([max(r.correction_per_100, 0.01), r.danke_per_100], [i, i], color=COLORS["grid"], lw=1.5, zorder=1)
ax.scatter(df.danke_per_100, y, s=90, color=COLORS["second"], zorder=3, label="„Danke“")
ax.scatter(df.correction_per_100.clip(lower=0.01), y, s=90, color=COLORS["accent"], zorder=3, label="Korrektur")
ax.set_xscale("log")
ax.set_xlim(0.01, 100)
ax.xaxis.set_major_locator(FixedLocator([0.01, 0.1, 1, 10, 100]))
ax.xaxis.set_minor_formatter(FuncFormatter(lambda v, _: ""))
ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_num(v, 2 if v < 0.1 else 1 if v < 1 else None)))
ax.set_yticks(list(y)); ax.set_yticklabels([short_channel(t) for t in df.title])
ax.set_ylim(-0.7, len(df) - 0.3)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlabel("Treffer je 100 gesammelte Kommentare (logarithmisch)")
ax.legend(loc="upper center", bbox_to_anchor=(0.6, 1.0))


def ann(f):
    p = pooled.iloc[0]
    ax.text(0.012, len(df) - 0.9, f"Korrektur: {fmt_num(p.correction_per_100, 2)} je 100,\netwa jeder {fmt_num(p.comments_per_correction)}. Kommentar",
            color=COLORS["accent"], fontsize=12, va="top")
    ax.text(14, 1.0, f"„Danke“: {fmt_num(p.gratitude_per_100)} je 100,\n{fmt_num(round(p.gratitude_per_correction))}-mal so oft",
            color=COLORS["second"], fontsize=12, va="bottom")


p = pooled.iloc[0]
save(f, "J-comments", "korrekturen-selten", "Korrekturen und Dank",
     f"Treffer für Korrektur-Formulierungen und für „Danke“ je 100 gesammelte Kommentare, je Kanal. Über alle Kanäle "
     f"{fmt_num(p.correction_per_100, 2)} Korrekturen und {fmt_num(p.gratitude_per_100)} „Danke“ je 100 Kommentare. "
     f"Kanäle mit mindestens 1.000 gesammelten Kommentaren.",
     annotate=ann, data=df)
