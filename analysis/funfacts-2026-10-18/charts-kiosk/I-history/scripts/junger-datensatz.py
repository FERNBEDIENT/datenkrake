# I105: half of all videos are younger than September 2024; 2026 brought more uploads than 2008 to
# 2020 together. Uploads per year (long-form and Shorts), median publish date. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *

con = db()
for label, w in [("all 47", "true"), ("kiosk", where_visible("videos"))]:
    print(label, con.execute(f"""select median(published_at), count(*), sum((published_at >= '2026-01-01')::int),
        sum((published_at < '2021-01-01')::int), sum((published_at >= '2026-01-01' and not is_short)::int),
        sum((published_at < '2021-01-01' and not is_short)::int),
        round(sum(case when published_at >= '2026-01-01' then duration_s end) / 3600.0),
        round(sum(case when published_at < '2020-01-01' then duration_s end) / 3600.0) from videos where {w}""").fetchone())
d = con.execute(f"""select year(published_at) as jahr, count(*) as uploads,
    count(*) filter (where is_short) as shorts from videos where {where_visible('videos')} group by 1 order by 1""").df()
med = pd.Timestamp(con.execute(f"select median(published_at) from videos where {where_visible('videos')}").fetchone()[0])
early = int(d[d.jahr <= 2020].uploads.sum()); u26 = int(d[d.jahr == 2026].uploads.iloc[0])
print("median", med, "2008-2020", early, "2026", u26)

f, ax = fig(); ax.set_axisbelow(True)
col = [COLORS["accent"] if y == 2026 else COLORS["muted"] for y in d.jahr]
ax.bar(d.jahr, d.uploads, color=col, width=0.75)
ax.set_xticks(range(2008, 2027, 2)); year_axis(ax); ax.set_xticks(range(2008, 2027, 2))
num_axis(ax.yaxis); ax.set_ylabel("Uploads pro Jahr")
medx = med.year + (med.dayofyear - 1) / 365.25 - 0.5   # bar centred on the year


def annotate(f_):
    ax.axvline(medx, color=COLORS["second"], lw=2, ls="--")
    ax.text(medx - 0.2, d.uploads.max() * 0.97, f"Hälfte aller Videos\nnach {de_date(med)}", ha="right", va="top", color=COLORS["second"], fontsize=14)
    ax.axhline(early, color=COLORS["fg"], lw=1.2, ls=":")
    ax.text(2008, early * 1.02, f"2008 bis 2020 zusammen: {fmt_num(early)} Uploads", ha="left", va="bottom", color=COLORS["fg"], fontsize=14)
    ax.text(2026, u26 * 0.97, f"2026: {fmt_num(u26)}", ha="center", va="top", rotation=90, color=COLORS["bg"], fontsize=14)
    ax.set_ylim(0, d.uploads.max() * 1.08)


ax.set_ylim(0, d.uploads.max() * 1.08)
save(f, THEME, "junger-datensatz", "Die Hälfte der Videos ist jünger als September 2024",
     "Uploads (lange Videos und Shorts) je Veröffentlichungsjahr, 2026 bis 18.10. Gestrichelt: Median des Veröffentlichungsdatums. "
     "Nur Videos, die noch online sind.", annotate=annotate, data=d)
