# D078: "ciao" vs "tschüss" anywhere in the closer (last ~30 words) of long-form videos, per channel (>= 50 videos).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
base = f"""
with o as (select v.channel_id, lower(a.data->>'$.closer') as cl
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and v.channel_id not in {HIDDEN_SQL})"""
tot = con.execute(base + """
select count(*) as videos, count(*) filter (where cl like '%ciao%') as ciao, count(*) filter (where cl like '%tschüss%') as tschuess,
       count(distinct channel_id) filter (where cl like '%ciao%') as kanaele_ciao from o""").df().iloc[0]
df = con.execute(base + """
select c.title as channel, count(*) as videos, count(*) filter (where cl like '%ciao%') as ciao,
       count(*) filter (where cl like '%tschüss%') as tschuess
from o join channels c on c.id = o.channel_id group by 1 having count(*) >= 50""").df()
df["ciao_pct"] = 100 * df.ciao / df.videos
df["tschuess_pct"] = 100 * df.tschuess / df.videos
df = df.sort_values(["ciao_pct", "tschuess_pct"], ascending=[False, True]).reset_index(drop=True)
df["label"] = df.channel.map(short_channel)
f, ax = fig(12, 12)
ax.set_axisbelow(True)
n = len(df); y = list(range(n))[::-1]
ax.scatter(df.ciao_pct, y, s=90, color=COLORS["accent"], zorder=3, label="„Ciao“")
ax.scatter(df.tschuess_pct, y, s=90, color=COLORS["second"], zorder=3, label="„Tschüss“")
for yi, r in zip(y, df.itertuples()):
    ax.plot([min(r.ciao_pct, r.tschuess_pct), max(r.ciao_pct, r.tschuess_pct)], [yi, yi], color=COLORS["grid"], lw=2, zorder=1)
ax.set_yticks(y); ax.set_yticklabels(df.label); ax.tick_params(axis="y", length=0)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_ylim(-0.8, n - 0.2); ax.set_xlim(-2, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_pct(v, 0)))
ax.set_xlabel("Anteil der langen Videos, in deren letzten Sätzen das Wort fällt")
ax.legend(loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2, markerscale=1.2)

def annotate(f_):
    ax.text(0.98, 0.40, f"alle Kanäle: „Ciao“ in {fmt_num(int(tot.ciao))} Videos,\n„Tschüss“ in {fmt_num(int(tot.tschuess))}",
            transform=ax.transAxes, ha="right", va="bottom", fontsize=14, color=COLORS["fg"])

save(f, "D-language", "ciao-statt-tschuess", "Ciao statt Tschüss",
     "Wie oft „Ciao“ und „Tschüss“ in den letzten rund 30 Wörtern langer Videos vorkommen, je Kanal mit mindestens 50 langen Videos mit Transkript.",
     annotate=annotate, data=df.drop(columns="label").round(1))
print(tot.to_dict())
