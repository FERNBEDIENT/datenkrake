"""J155: videos flagged comments_disabled, and how many of them were last fetched before the video went public.
Rates by format: as flagged, and with the before-publish fetches removed. Kiosk-hidden channels removed."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import numpy as np
from matplotlib.ticker import FuncFormatter
from chartstyle import db, save, fig, fmt_pct, fmt_num, COLORS, HIDDEN_SQL

con = db()
tot = con.sql(f"""select count(*) disabled, count(*) filter (where cc.last_fetched_at < v.published_at) fetched_before_publish
from comment_counts cc join videos v on v.id=cc.video_id where cc.comments_disabled and v.channel_id not in {HIDDEN_SQL}""").df()
print(tot.to_string())
df = con.sql(f"""select case when v.is_short then 'Shorts' when v.was_livestream then 'Livestreams und Premieren' else 'Videos' end format,
  count(*) n, count(*) filter (where cc.comments_disabled) disabled, round(100.0*disabled/n, 2) pct_flagged,
  count(*) filter (where cc.comments_disabled and cc.last_fetched_at >= v.published_at) disabled_after_publish,
  round(100.0*disabled_after_publish/n, 2) pct_after_publish
from comment_counts cc join videos v on v.id=cc.video_id where v.channel_id not in {HIDDEN_SQL} group by 1 order by pct_flagged desc""").df()
print(df.to_string())

f, ax = fig(12, 6.75)
x = np.arange(len(df)); w = 0.36
ax.bar(x - w / 2, df.pct_flagged, w, color=COLORS["muted"], label="als abgeschaltet markiert")
ax.bar(x + w / 2, df.pct_after_publish, w, color=COLORS["accent"], label="nach Veröffentlichung geprüft")
ax.set_axisbelow(True)
ax.set_xticks(x); ax.set_xticklabels(df.format)
ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt_pct(v, 0)))
ax.set_ylabel("Anteil mit abgeschalteten Kommentaren")
ax.set_ylim(0, df.pct_flagged.max() * 1.25)
ax.legend(loc="upper right")


def ann(f):
    for i, r in df.iterrows():
        ax.text(i - w / 2, r.pct_flagged + 0.15, fmt_pct(r.pct_flagged, 1), ha="center", color=COLORS["fg"], fontsize=12)
        ax.text(i + w / 2, r.pct_after_publish + 0.15, fmt_pct(r.pct_after_publish, 1), ha="center", color=COLORS["accent"], fontsize=12)
    t = tot.iloc[0]
    ax.text(0.98, 0.72, f"{fmt_num(t.fetched_before_publish)} von {fmt_num(t.disabled)} waren nur noch nicht online",
            transform=ax.transAxes, ha="right", color=COLORS["accent"], fontsize=13)


t = tot.iloc[0]
save(f, "J-comments", "kommentare-aus", "Abgeschaltete Kommentare",
     f"Anteil der Videos mit abgeschalteten Kommentaren je Format, einmal wie markiert, einmal ohne die Videos, die wir nur vor ihrer Veröffentlichung "
     f"geprüft haben. {fmt_num(t.fetched_before_publish)} von {fmt_num(t.disabled)} markierten Videos waren beim letzten Abruf noch nicht online.",
     annotate=ann, data=df)
