"""A068: late surges with almost no likes. Per long-form video of a visible channel: the best 7-day view
gain at age >= 14 days (daily maxima, from 2026-06-08, windows not spanning the blackout), at least
10.000 views gained, likes known at both ends. 'Silent' = under 0.5 likes per 1.000 of those views.
The window date is shown so both sides of 24 Aug stay visible."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/A-growth/scripts")
from _common import *

c = db()
x = c.execute(f"""with s as (select s.video_id, s.observed_at::date d_day, max(s.views) v, max(s.likes) l
           from video_stats s join videos v on v.id = s.video_id
           where s.views > 0 and s.observed_at >= timestamp '2026-06-08' and v.channel_id not in {HIDDEN_SQL} group by all),
w as (select a.video_id, a.d_day d0, b.d_day d1, a.v v0, b.v v1, a.l l0, b.l l1
      from s a join s b on a.video_id = b.video_id and b.d_day = a.d_day + 7
      where not (a.d_day < date '2026-08-16' and b.d_day > date '2026-08-06')),
r as (select w.*, row_number() over (partition by video_id order by v1 - v0 desc) rn from w)
select r.video_id, c.title channel, v.title, r.d0, r.d1, r.v1 - r.v0 neue_aufrufe, r.l1 - r.l0 neue_likes
from r join videos v on v.id = r.video_id join channels c on c.id = v.channel_id
where rn = 1 and r.d0 - v.published_at::date >= 14 and r.v1 - r.v0 >= 10000
  and r.l0 is not null and r.l1 is not null and not v.is_short
order by neue_aufrufe desc""").df()
x["likes_pro_1000"] = 1000 * x.neue_likes / x.neue_aufrufe
x["still"] = x.likes_pro_1000 < 0.5
print(x.drop(columns="title").round(2).to_string())
print(x.groupby("still")[["neue_aufrufe", "neue_likes"]].agg(["count", "sum"]))

p = x.iloc[::-1].reset_index(drop=True)
lab = [f"{short_channel(ch)}, ab {de_date(d)}" for ch, d in zip(p.channel, p.d0)]
f, ax = fig(12, 7.5)
ax.barh(lab, p.neue_aufrufe, color=[COLORS["accent"] if s else COLORS["muted"] for s in p.still])
ax.set_xscale("log"); num_axis(ax.xaxis)
ax.set_xlabel("neue Aufrufe in den stärksten 7 Tagen, mindestens zwei Wochen nach dem Upload (log. Skala)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.tick_params(axis="y", labelsize=12)
ax.set_xlim(8000, 1.2e6)

def annotate(fig_):
    for i, r_ in p.iterrows():
        ax.text(r_.neue_aufrufe * 1.08, i, f"+{int(r_.neue_likes):,} Likes".replace(",", "."), va="center", fontsize=12,
                color=COLORS["fg"] if r_.still else COLORS["muted"])

save(f, THEME, "stille-spaetzuender", "Späte Aufrufe ohne Likes",
     "Lange Videos mit einem späten Schub (mindestens 10.000 neue Aufrufe in 7 Tagen, frühestens zwei Wochen nach dem Upload), "
     "Juni bis Okt. 2026. Orange: weniger als 0,5 Likes pro 1.000 neue Aufrufe. Datum = Beginn des 7-Tage-Fensters "
     "(ab 24. Aug. neue Zählweise).", annotate=annotate, data=x)
