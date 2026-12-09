# D076: words per minute in each channel's first vs latest year (auto captions, long-form, >= 8 videos per year, >= 3 years apart).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = con.execute(f"""
with base as (
  select v.channel_id, year(v.published_at) as yr, (a.data->>'$.wordsPerMinute')::double as wpm
  from analysis_video a join videos v on v.id = a.video_id join transcripts t on t.video_id = a.video_id
  where not v.is_short and t.is_generated and v.channel_id not in {HIDDEN_SQL}
    and (a.data->>'$.tokenCount')::int >= 300 and (a.data->>'$.durationSeconds')::double >= 120),
cy as (select channel_id, yr, median(wpm) as wpm, count(*) as n from base group by 1, 2 having count(*) >= 8),
ends as (select channel_id, min(yr) as y0, max(yr) as y1 from cy group by 1 having max(yr) - min(yr) >= 3)
select c.title as channel, e.y0 as erstes_jahr, a.wpm as wpm_erstes_jahr, a.n as videos_erstes_jahr,
       e.y1 as letztes_jahr, b.wpm as wpm_letztes_jahr, b.n as videos_letztes_jahr
from ends e join cy a on a.channel_id = e.channel_id and a.yr = e.y0
            join cy b on b.channel_id = e.channel_id and b.yr = e.y1 join channels c on c.id = e.channel_id""").df()
df["aenderung_pct"] = 100 * (df.wpm_letztes_jahr / df.wpm_erstes_jahr - 1)
df = df.sort_values("aenderung_pct", ascending=False).reset_index(drop=True)
df["label"] = [f"{short_channel(c)} ({a}–{str(b)[2:]})" for c, a, b in zip(df.channel, df.erstes_jahr, df.letztes_jahr)]
subj = df.channel.iloc[0]
f, ax = fig(12, 10)
ax.set_axisbelow(True)
n = len(df); y = list(range(n))[::-1]
for yi, r in zip(y, df.itertuples()):
    c = COLORS["accent"] if r.channel == subj else COLORS["muted"]
    ax.plot([r.wpm_erstes_jahr, r.wpm_letztes_jahr], [yi, yi], color=c, lw=2.5, zorder=2)
    ax.scatter([r.wpm_erstes_jahr], [yi], s=60, facecolor=COLORS["bg"], edgecolor=c, lw=2, zorder=3)
    ax.scatter([r.wpm_letztes_jahr], [yi], s=60, color=c, zorder=3)
ax.set_yticks(y); ax.set_yticklabels(df.label); ax.tick_params(axis="y", length=0)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_ylim(-0.8, n - 0.2)
ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_num(v)))
ax.set_xlabel("Wörter pro Minute (Median), hohler Punkt erstes Jahr, voller Punkt letztes Jahr")
label_color(ax, {df.label.iloc[0]: COLORS["accent"]})
faster = int((df.aenderung_pct > 0.5).sum()); med = df.aenderung_pct.median()

def annotate(f_):
    r = df.iloc[0]
    ax.text(r.wpm_letztes_jahr + 3, y[0], f"{fmt_num(round(r.wpm_erstes_jahr))} → {fmt_num(round(r.wpm_letztes_jahr))} (+{fmt_pct(r.aenderung_pct, 0)})",
            va="center", fontsize=14, fontweight="bold", color=COLORS["accent"])
    ax.text(0.99, 0.02, f"{faster} von {n} Kanälen schneller, im Mittel +{fmt_pct(med, 0)}", transform=ax.transAxes,
            ha="right", va="bottom", fontsize=14, color=COLORS["fg"])

save(f, "D-language", "alle-reden-schneller", "Alle reden schneller",
     "Gesprochene Wörter pro Minute je Kanal im ersten und im letzten Jahr mit mindestens acht langen Videos (nur automatische Untertitel, mindestens drei Jahre Abstand).",
     annotate=annotate, data=df.drop(columns="label").round(1))
print(df[["channel", "erstes_jahr", "wpm_erstes_jahr", "letztes_jahr", "wpm_letztes_jahr", "aenderung_pct"]].round(1).to_string(), faster, n, med)
