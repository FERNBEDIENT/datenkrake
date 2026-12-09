"""M059: share of videos published since 2026-05-29 whose description changed at least once,
long-form vs Shorts, plus timing and link share of the first edit. Kiosk channels only.
Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, fmt_pct, HIDDEN_SQL
import pandas as pd
from matplotlib.ticker import FuncFormatter

c = db()
df = c.execute(f"""
  with x as (select v.id, v.is_short, count(d.id) as n from videos v join video_descriptions d on d.video_id = v.id
             where v.published_at >= '2026-05-29' and v.channel_id not in {HIDDEN_SQL} group by all)
  select is_short, count(*) as videos, sum((n > 1)::int) as changed, 100.0 * avg((n > 1)::int) as pct_changed
  from x group by 1 order by 1""").df()
edits = c.execute(f"""
  with d2 as (select d.video_id, d.description, d.first_seen_at,
                     row_number() over (partition by d.video_id order by d.first_seen_at) as rn
              from video_descriptions d join videos v on v.id = d.video_id
              where v.published_at >= '2026-05-29' and not v.is_short and v.channel_id not in {HIDDEN_SQL}),
  p as (select a.video_id, b.first_seen_at as changed_at,
               len(a.description) - len(replace(a.description, 'http', '')) as h1,
               len(b.description) - len(replace(b.description, 'http', '')) as h2
        from d2 a join d2 b on a.video_id = b.video_id and a.rn = 1 and b.rn = 2)
  select count(*) as first_edits,
         median(epoch(changed_at - v.published_at)/3600.0) as median_h,
         median(epoch(changed_at - v.published_at)/3600.0) filter (where changed_at > v.published_at) as median_h_after_release,
         100.0 * avg((h2 > h1)::int) as pct_adds_link
  from p join videos v on v.id = p.video_id""").df().iloc[0]
no_aa = c.execute(f"""
  with x as (select v.id, count(d.id) as n from videos v join video_descriptions d on d.video_id = v.id
             join channels ch on ch.id = v.channel_id
             where v.published_at >= '2026-05-29' and not v.is_short and v.channel_id not in {HIDDEN_SQL}
               and ch.title <> 'Alles Automatisch' group by all)
  select count(*) as videos, sum((n > 1)::int) as changed, 100.0 * avg((n > 1)::int) as pct from x""").df().iloc[0]
print(df.round(1).to_string(index=False)); print(edits.round(1).to_dict()); print("without Alles Automatisch", no_aa.round(1).to_dict())

df["label"] = df.is_short.map({False: "lange Videos", True: "Shorts"})
f, ax = fig(12, 4.5)
p = df.sort_values("is_short", ascending=False)
ax.barh(p.label, p.pct_changed, color=[COLORS["muted"] if s else COLORS["accent"] for s in p.is_short], height=0.55)
ax.set_axisbelow(True); ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlim(0, 40)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlabel("Anteil der Videos, deren Beschreibung nach dem Upload noch geändert wurde")
for i, r in enumerate(p.itertuples()):
    ax.text(r.pct_changed + 0.6, i, fmt_pct(r.pct_changed, 1), va="center", color=COLORS["fg"])


def note(fg):
    ax.text(39.5, 0.5, f"jede {fmt_num(round(100 / edits.pct_adds_link), 0)}. erste Änderung\nfügt einen Link hinzu",
            ha="right", va="center", color=COLORS["fg"], fontsize=13)


save(f, "M-scale", "beschreibung-nachgebessert",
     "Beschreibungen werden nachgebessert, bei langen Videos",
     f"Videos veröffentlicht seit 29.05.2026 ({fmt_num(int(df.videos.sum()), 0)}, ohne die im Kiosk ausgeblendeten Kanäle), "
     "deren Beschreibung wir in mehr als einer Fassung gesehen haben, lange Videos gegen Shorts.",
     annotate=note, data=df.drop(columns="label").round(2))
