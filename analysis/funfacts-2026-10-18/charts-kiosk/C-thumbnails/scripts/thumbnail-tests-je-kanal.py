# C027: share of long-form uploads since 25 May 2026 with a thumbnail A/B test (custom_slot set), per visible channel
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_pct, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
d = con.sql(f"""
with lv as (
  select v.id, c.title as ch from videos v join channels c on c.id = v.channel_id
  where not v.is_short and v.published_at >= '2026-05-25' and v.channel_id not in {HIDDEN_SQL}),
ab as (select distinct video_id from thumbnails where custom_slot is not null)
select ch, count(*) as n_long, count(ab.video_id) as with_test, count(ab.video_id) / count(*) as test_share
from lv left join ab on ab.video_id = lv.id
group by 1 having count(*) >= 8 order by test_share, n_long""").df()
print(d.to_string())

f, ax = fig(12, 9)
d["label"] = d.ch.map(short_channel)
col = [COLORS["accent"] if c == "CTech&Media" else COLORS["second"] if c == "SmarthomeAssistent" else COLORS["muted"] for c in d.ch]
ax.barh(d.label, d.test_share * 100, color=col, height=0.7)
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x)))
ax.set_xlabel("Anteil der neuen langen Videos mit Thumbnail-Test (seit 25. Mai 2026)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False)
ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)

def note(f_):
    for _, r in d.iterrows():
        if r.ch in ("CTech&Media", "SmarthomeAssistent"):
            y = list(d.ch).index(r.ch)
            ax.text(r.test_share * 100 + 1, y, f"{r.with_test} von {r.n_long}", va="center", fontsize=13,
                    color=COLORS["accent"] if r.ch == "CTech&Media" else COLORS["second"])

save(f, "C-thumbnails", "thumbnail-tests-je-kanal", "Wer Thumbnails gegeneinander testet",
     "Anteil der langen Videos seit 25. Mai 2026, bei denen mehrere Thumbnails gegeneinander liefen, je Kanal (ab 8 Uploads). CTech&Media 19 von 20, SmarthomeAssistent 0 von 60.",
     annotate=note, data=d[["ch", "n_long", "with_test", "test_share"]])
