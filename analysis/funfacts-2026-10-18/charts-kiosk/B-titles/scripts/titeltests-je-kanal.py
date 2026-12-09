# B022: share of new long-form videos (published 2026-06-01 to 2026-10-02) that ran a title A/B
# test, per channel. Test definition from the explorer's common.ab_tests. Kiosk channels; the chart
# shows channels with at least 5 long-form uploads in the window.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from _b import *
from common import ab_tests

con = db()
tested = set(ab_tests(con).video_id)
vids = con.execute(f"""select v.id, c.title as channel, v.channel_id in {HIDDEN_SQL} as hidden
    from videos v join channels c on c.id = v.channel_id
    where not v.is_short and v.published_at >= '2026-06-01' and v.published_at < '2026-10-03'""").df()
vids["tested"] = vids.id.isin(tested)
for label, d in [("all 47", vids), ("kiosk", vids[~vids.hidden])]:
    r = d.groupby("channel").tested.agg(["sum", "size"])
    print(label, "uploads", len(d), "tested", int(d.tested.sum()), f"{100 * d.tested.mean():.1f} %",
          "channels", len(r), "never", int((r["sum"] == 0).sum()))
k = vids[~vids.hidden]
r = k.groupby("channel").tested.agg(getestet="sum", uploads="size").reset_index()
r["anteil_pct"] = 100 * r.getestet / r.uploads
r = r[r.uploads >= 5].sort_values(["anteil_pct", "uploads"]).reset_index(drop=True)
total = 100 * k.tested.mean()

f, ax = fig(12, 10); ax.set_axisbelow(True)
col = [COLORS["accent"] if c == "CTech&Media" else COLORS["muted"] for c in r.channel]
ax.barh(range(len(r)), r.anteil_pct, color=col, height=0.72)
ax.set_yticks(range(len(r))); ax.set_yticklabels([short_channel(c) for c in r.channel], fontsize=12)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlim(0, 112); pct_axis(ax.xaxis); ax.set_xticks(range(0, 101, 20))
ax.set_xlabel("Anteil der neuen langen Videos mit Titeltest")
ax.set_ylim(-0.6, len(r) - 0.4)


def annotate(f_):
    ax.axvline(total, color=COLORS["second"], lw=1.5, ls="--")
    ax.text(total + 1, 1.0, f"alle Kanäle: {fmt_pct(total, 0)}", color=COLORS["second"], fontsize=13)
    i = r.index[r.channel == "CTech&Media"][0]
    ax.text(r.anteil_pct[i] + 1.5, i, f"{r.getestet[i]} von {r.uploads[i]}", va="center", color=COLORS["accent"], fontsize=13)


out = r.assign(channel=r.channel.map(short_channel)).round(1)
save(f, THEME, "titeltests-je-kanal", "Mehr als jedes dritte neue Video testet seinen Titel",
     "Anteil der langen Videos (veröffentlicht 1.6. bis 2.10.2026) mit mindestens zwei gleichzeitig gezeigten Titeln, je Kanal; "
     f"Kanäle mit mindestens 5 langen Videos im Zeitraum. Über alle Kanäle {fmt_pct(total, 0)}.", annotate=annotate, data=out)
