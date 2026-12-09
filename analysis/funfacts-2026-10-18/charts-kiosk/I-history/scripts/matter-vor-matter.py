# I152: Matter was talked about long before it had its name. Timeline 2019-10 to 2021-12: videos whose
# transcript names the predecessor ("Connected Home over IP", "Projekt/Project CHIP"), plus smartrev's
# 2019-12-24 review of the new alliance (UfbNaRbzBoA, around 600 s, checked by hand), against videos
# with "Matter" in the title. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *
import matplotlib.dates as mdates

con = db()
pre = con.execute(f"""select v.id, min(v.published_at) as datum, any_value(c.title) as channel
    from transcript_segments t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
    where v.published_at < '2021-07-01' and {where_visible()}
      and regexp_matches(t.text, '(?i)connected home over ip|home over ip|connected home oder ip|projekt chip|project chip')
    group by 1 order by 2""").df()
first_talk = con.execute("select v.id, v.published_at as datum, c.title as channel from videos v join channels c on c.id = v.channel_id where v.id = 'UfbNaRbzBoA'").df()
pre = pd.concat([first_talk, pre]).drop_duplicates("id").sort_values("datum")
pre["reihe"] = "Vorgänger im Gespräch"
mat = con.execute(f"""select v.id, v.published_at as datum, c.title as channel from videos v join channels c on c.id = v.channel_id
    where regexp_matches(v.title, '(?i)\\bmatter\\b') and v.published_at < '2022-01-01' and {where_visible()} order by 2""").df()
mat["reihe"] = "Matter im Titel"
first_name = pre[pre.id != "UfbNaRbzBoA"].datum.min(); first_title = mat.datum.min()
print("first talk", first_talk.datum.iloc[0], "| first name", first_name, "| first Matter title", first_title, mat.channel.iloc[0])
print("days talk->title", (first_title - first_talk.datum.iloc[0]).days, "| name->title", (first_title - first_name).days,
      "| predecessor videos", len(pre), "channels", pre.channel.nunique(), "| Matter titles 2021", len(mat))
d = pd.concat([pre, mat])[["reihe", "datum", "channel", "id"]]

f, ax = fig(12, 4.8)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True); ax.set_axisbelow(True)
ax.scatter(pre.datum, [1] * len(pre), color=COLORS["second"], s=110, alpha=0.85, zorder=3)
ax.scatter(mat.datum, [0] * len(mat), color=COLORS["accent"], s=110, alpha=0.85, zorder=3)
ax.set_yticks([0, 1]); ax.set_yticklabels(["„Matter“\nim Titel", "Vorgänger\nim Gespräch"], fontsize=14)
ax.set_ylim(-0.7, 1.9)
ax.set_xlim(pd.Timestamp("2019-10-01"), pd.Timestamp("2022-01-15"))
ax.xaxis.set_major_locator(mdates.MonthLocator(bymonth=[1, 7]))
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{MONTHS[mdates.num2date(x).month - 1]} {mdates.num2date(x).year}"))
ax.spines["left"].set_visible(False); ax.tick_params(axis="y", length=0)


def annotate(f_):
    t0 = first_talk.datum.iloc[0]
    ax.annotate(f"{de_date(t0)}:\nneue Smarthome-Allianz", xy=(t0, 1), xytext=(t0, 1.45), ha="left", va="bottom",
                color=COLORS["fg"], fontsize=13, arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))
    ax.annotate(f"{de_date(first_title)}: erster Titel", xy=(first_title, 0), xytext=(first_title - pd.Timedelta(days=330), 0.42),
                ha="left", va="bottom", color=COLORS["fg"], fontsize=13, arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))


save(f, THEME, "matter-vor-matter", "Matter war Thema, bevor es so hieß",
     "Jeder Punkt ein Video. Oben: Transkript nennt den Matter-Vorgänger (Smarthome-Allianz, Connected Home over IP, Projekt CHIP); "
     "unten: Titel enthält „Matter“. Oktober 2019 bis Dezember 2021. Meist automatische Untertitel.", annotate=annotate, data=d)
