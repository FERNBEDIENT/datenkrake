"""E037, kiosk edition (no hidden channel involved). Seven channels published a video with Aqara
advertising in the description within three days around Amazon's Prime Deal Days (6.-7. Oct.
2026): six from the LLM subset (description.sponsors names Aqara) plus haus:automation's
'(Werbung) Aqara Prime Deal Days' found in the raw description (verifier 1). The script
re-checks both sources and draws one dot per video on a time axis."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *
import matplotlib.dates as md

c = db()
llm = c.execute(f"""
select a.video_id, ch.title channel, v.published_at, (a.data->'$.description.sponsors')::varchar sp
from analysis_llm_video a join videos v on v.id = a.video_id join channels ch on ch.id = v.channel_id
where v.published_at between '2026-10-04' and '2026-10-08' and {VIS}""").df()
llm = llm[llm.sp.fillna("").str.contains("aqara", case=False)].assign(quelle="KI-Auswertung der Beschreibung")
raw = c.execute(f"""
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select d.video_id, ch.title channel, v.published_at
from d join videos v on v.id = d.video_id join channels ch on ch.id = v.channel_id
where v.published_at between '2026-10-04' and '2026-10-08' and {VIS}
  and regexp_matches(descr, '\(Werbung\)\s*Aqara')""").df().assign(quelle="Beschreibung, nicht in der KI-Auswertung")
raw = raw[~raw.video_id.isin(llm.video_id)]
d = pd.concat([llm.drop(columns="sp"), raw]).sort_values("published_at")
print(d.to_string())
span = d.published_at.max() - d.published_at.min()
print("channels:", d.channel.nunique(), "span:", span)
d = d.drop_duplicates("channel").reset_index(drop=True)

f, ax = fig(12, 6)
y = np.arange(len(d))[::-1]
cols = [COLORS["accent"] if q.startswith("KI") else COLORS["second"] for q in d.quelle]
ax.scatter(d.published_at, y, s=140, color=cols, zorder=3)
ax.set_yticks(y); ax.set_yticklabels([short_channel(t) for t in d.channel])
ax.set_xlim(pd.Timestamp("2026-10-04 00:00"), pd.Timestamp("2026-10-08 00:00"))
ax.xaxis.set_major_locator(md.DayLocator())
ax.xaxis.set_major_formatter(mt.FuncFormatter(lambda x, _: f"{md.num2date(x).day}. Okt."))
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.set_axisbelow(True)
ax.set_xlabel("Veröffentlicht (UTC)")
ax.set_ylim(-0.7, len(d) - 0.3)

def annotate(fig_):
    ax.axvspan(pd.Timestamp("2026-10-06"), pd.Timestamp("2026-10-08"), color="#222222", zorder=0)
    ax.text(pd.Timestamp("2026-10-07 00:00"), len(d) - 0.55, "Prime Deal Days", ha="center", fontsize=14, color=COLORS["fg"])
    i = d.index[d.quelle.str.startswith("Beschreibung")]
    for k in i:
        ax.annotate("nur in der Beschreibung gefunden", (d.published_at[k], y[k]), (12, -4), textcoords="offset points",
                    fontsize=12, color=COLORS["muted"], va="center")

save(f, THEME, "aqara-welle", "Aqara-Werbung auf sieben Kanälen",
     f"Videos mit Aqara-Werbung in der Beschreibung vom 4. bis 7. Okt. 2026, ein Punkt pro Video, {d.channel.nunique()} Kanäle in "
     f"knapp drei Tagen. Orange: Aqara steht in der KI-Auswertung der Beschreibung als Sponsor; blau: „(Werbung) Aqara“ steht in der "
     f"Beschreibung, das Video ist nicht in der KI-Auswertung. Die KI-Auswertung deckt nur einen Teil der Videos ab, die Welle kann größer sein.",
     annotate=annotate, data=d.assign(published_at=d.published_at.astype(str)))
