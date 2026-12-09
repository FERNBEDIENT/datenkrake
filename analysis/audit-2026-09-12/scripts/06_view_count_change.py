"""YouTube's view-counting change of 24.08.2026, measured in our own data.

TeamYouTube announced on 17.08.2026 that from 24.08 a public view counts from the
first frame for every format (rolled out by 27.08); Shorts had already switched in
2025. If that is visible here, uploads published after the rollout should gain more
views in their first 72 hours while likes -- which are counted exactly as before --
stay put, so likes per 1,000 views drop. Shorts are the control group: their rule
did not change, so they should move much less.

Why launch curves and not the back catalogue: the collector stopped polling every
cold-tier video between 20.06 and 22.06 (scheduler.ts orders by tier and LIMITs the
batch, and ~6,000 warm-tiered Shorts fill it), so there is no before/after series for
older long-form videos at all. A fresh upload is polled densely at every age we use.
And not channel totals: channel_stats.total_views is NULL in every row.

Method: per video, views and likes interpolated at exactly 24 h and 72 h after
published_at (an observation must exist within 6 h either side). Videos whose 72-h
window touches the 207-h blackout are dropped. Each value is divided by the median of
the same channel and format over uploads whose 72-h window ended before 24.08, so a
change in which channels upload cannot pose as a change in counting.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/06_view_count_change.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import matplotlib.dates as mdates
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/06_view_count_change.py"
UTC = "UTC"
OUTDIR = dk.AUDIT / "global" / "view-count-change"
BLACKOUT = (pd.Timestamp("2026-08-07 00:00", tz=UTC), pd.Timestamp("2026-08-15 14:00", tz=UTC))
ROLLOUT = (pd.Timestamp("2026-08-24 00:00", tz=UTC), pd.Timestamp("2026-08-28 00:00", tz=UTC))
FIRST_UPLOAD = pd.Timestamp("2026-06-01", tz=UTC)
AGES_H = (24, 72)
TOL_H = 6
MIN_WEEK_N = 10
FORMATS = {"long": ("Longform", dk.SERIES[0]),
           "live": ("Livestreams", dk.SERIES[3]),
           "short": ("Shorts", dk.SERIES[1])}
EPOCH = pd.Timestamp("1970-01-01", tz=UTC)


def launch_values():
    """One row per upload: views/likes at 24 h and 72 h, period, channel-normalised ratios."""
    export = pd.Timestamp(dk.EXPORT_TS).tz_convert(UTC)
    v = dk.load("videos", columns=["id", "channel_id", "published_at", "is_short", "was_livestream"])
    v["fmt"] = np.where(v.is_short.fillna(False), "short",
                        np.where(v.was_livestream.fillna(False), "live", "long"))
    v = v[(v.published_at >= FIRST_UPLOAD) &
          (v.published_at <= export - pd.Timedelta(hours=max(AGES_H) + TOL_H))].set_index("id")

    s = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    s = s[s.video_id.isin(v.index)].sort_values(["video_id", "observed_at"])
    ids = s.video_id.to_numpy()
    t = (s.observed_at - EPOCH).dt.total_seconds().to_numpy()
    views = s.views.to_numpy(dtype=float)
    likes = s.likes.to_numpy(dtype=float)
    pub = ((v.published_at - EPOCH).dt.total_seconds()).to_dict()
    bounds = np.flatnonzero(np.r_[True, ids[1:] != ids[:-1], True])

    rows = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        tt, vv, ll = t[a:b], views[a:b], likes[a:b]
        rec = {"video_id": ids[a]}
        for h in AGES_H:
            target = pub[ids[a]] + h * 3600
            i = np.searchsorted(tt, target)
            ok = (0 < i < len(tt) and target - tt[i - 1] <= TOL_H * 3600
                  and tt[i] - target <= TOL_H * 3600)
            m = ~np.isnan(ll)
            rec[f"views_{h}h"] = np.interp(target, tt[i - 1:i + 1], vv[i - 1:i + 1]) if ok else np.nan
            rec[f"likes_{h}h"] = (np.interp(target, tt[m], ll[m])
                                  if ok and m.sum() >= 2 else np.nan)
        rows.append(rec)

    d = pd.DataFrame(rows).set_index("video_id").join(v)
    end72 = d.published_at + pd.Timedelta(hours=72)
    d["period"] = np.where(d.published_at >= ROLLOUT[1], "post",
                           np.where(end72 > ROLLOUT[0], "rollout", "pre"))
    d = d[~((d.published_at < BLACKOUT[1]) & (end72 > BLACKOUT[0]))]
    d = d.dropna(subset=["views_72h"])
    d = d[d.views_72h > 0]
    d["likes_per_1000_72h"] = 1000 * d.likes_72h / d.views_72h

    base = (d[d.period == "pre"].groupby(["channel_id", "fmt"])
            [["views_72h", "likes_per_1000_72h"]].median()
            .rename(columns=lambda c: c + "_channel_pre"))
    d = d.join(base, on=["channel_id", "fmt"])
    d["rel_views_72h"] = d.views_72h / d.views_72h_channel_pre
    d["rel_likes_per_1000_72h"] = d.likes_per_1000_72h / d.likes_per_1000_72h_channel_pre
    d["week"] = d.published_at.dt.tz_convert(None).dt.to_period("W-SUN").dt.start_time
    return d


def summarise(d):
    rows = []
    for (fmt, period), g in d.groupby(["fmt", "period"]):
        rel_v = g.rel_views_72h.dropna()
        rel_l = g.rel_likes_per_1000_72h.dropna()
        _, lo_v, hi_v = dk.boot_ci(rel_v.to_numpy(), stat=np.median)
        _, lo_l, hi_l = dk.boot_ci(rel_l.to_numpy(), stat=np.median)
        rows.append({"fmt": fmt, "period": period, "uploads": len(g),
                     "channels": g.channel_id.nunique(),
                     "median_views_72h": g.views_72h.median(),
                     "median_likes_per_1000_72h": g.likes_per_1000_72h.median(),
                     "rel_views_72h": rel_v.median(), "rel_views_ci_lo": lo_v, "rel_views_ci_hi": hi_v,
                     "rel_likes_per_1000": rel_l.median(), "rel_likes_ci_lo": lo_l,
                     "rel_likes_ci_hi": hi_l})
    return pd.DataFrame(rows)


def per_channel(d):
    pp = d[d.period.isin(["pre", "post"])]
    g = pp.groupby(["fmt", "channel_id", "period"]).agg(
        views=("views_72h", "median"), lpk=("likes_per_1000_72h", "median"),
        n=("views_72h", "size")).unstack("period")
    g = g[(g[("n", "pre")] >= 3) & (g[("n", "post")] >= 3)]
    return pd.DataFrame({"views_ratio": g[("views", "post")] / g[("views", "pre")],
                         "likes_per_1000_ratio": g[("lpk", "post")] / g[("lpk", "pre")],
                         "uploads_pre": g[("n", "pre")], "uploads_post": g[("n", "post")]})


def weekly(d):
    w = d.groupby(["week", "fmt"]).agg(rel_views_72h=("rel_views_72h", "median"),
                                       rel_likes_per_1000=("rel_likes_per_1000_72h", "median"),
                                       uploads=("rel_views_72h", "size")).reset_index()
    return w


def chart(w, col, name, title, caveat, claim, n):
    f, ax = dk.simple_fig(7.5, 4.6)
    top = w.loc[w.uploads >= MIN_WEEK_N, col].max()
    for fmt, (label, color) in FORMATS.items():
        g = w[(w.fmt == fmt) & (w.uploads >= MIN_WEEK_N)].sort_values("week")
        # the blackout weeks fall below MIN_WEEK_N; break the line there instead of
        # drawing a straight segment across three missing weeks
        full = pd.DataFrame({"week": pd.date_range(w.week.min(), w.week.max(), freq="7D")})
        g = full.merge(g, on="week", how="left")
        ax.plot(g.week, g[col], color=color, marker="o", ms=4.5, label=label)
    ax.axhline(1.0, color=dk.INK3, lw=1.0, zorder=1)
    dk.refline(ax, mdates.date2num(pd.Timestamp("2026-08-24")), "neue Zählung ab 24.08.",
               axis="x", where=0.985)
    ax.set_ylim(0, top * 1.2)             # headroom so the refline label clears the data
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5)
    ax.set_ylabel("Kanal-Normal vor dem 24.08. = 100 %")
    ax.set_xlabel("Upload-Woche")
    ax.xaxis.set_major_locator(mdates.WeekdayLocator(byweekday=mdates.MO, interval=2))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%d.%m."))
    ax.grid(axis="x", visible=False)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.2), ncols=3)
    dk.title_with_caveat(ax, title, caveat)
    dk.save_simple(f, name, title=claim, tables=["videos", "video_stats"], script=SCRIPT,
                   n=n, date_range="2026-06-01..2026-09-12", level="global",
                   scope="view-count-change", n_unit="Videos", claim=claim)


def main():
    dk.simple_style("de")
    OUTDIR.mkdir(parents=True, exist_ok=True)
    d = launch_values()
    s = summarise(d)
    pc = per_channel(d)
    w = weekly(d)
    d.drop(columns=["is_short", "was_livestream"]).to_csv(OUTDIR / "launch_72h.csv")
    s.to_csv(OUTDIR / "summary.csv", index=False)
    pc.to_csv(OUTDIR / "per_channel.csv")
    w.to_csv(OUTDIR / "weekly_cohorts.csv", index=False)

    pd.set_option("display.width", 220)
    print(s.round(3).to_string(index=False))
    print(pc.groupby("fmt").agg(channels=("views_ratio", "size"),
                                views_up=("views_ratio", lambda x: int((x > 1).sum())),
                                likes_rate_down=("likes_per_1000_ratio", lambda x: int((x < 1).sum())),
                                median_views_ratio=("views_ratio", "median"),
                                median_likes_rate_ratio=("likes_per_1000_ratio", "median")).round(2))

    # save_simple only appends to the manifest; drop this script's rows from an
    # earlier run so a rerun replaces them instead of duplicating them
    if dk.SIMPLE_MANIFEST.exists():
        m = pd.read_csv(dk.SIMPLE_MANIFEST, dtype=str, keep_default_na=False)
        m[m.script != SCRIPT].to_csv(dk.SIMPLE_MANIFEST, index=False)

    caveat = ("Nur Videos in ihren ersten 72 Stunden; jeder Wert relativ zum Median "
              "desselben Kanals und Formats vor dem 24.08.")
    chart(w, "rel_likes_per_1000", "vc_likes_pro_aufruf_woche",
          "Seit YouTube ab dem ersten Frame zählt, bringt jeder Aufruf weniger Likes",
          caveat,
          "Likes per 1,000 views at 72 h fall to ~40% of the channel norm for long-form "
          "and livestream uploads after 24.08.2026; Shorts barely move", len(d))
    chart(w, "rel_views_72h", "vc_aufrufe_72h_woche",
          "Neue Longform-Videos haben nach 72 Stunden rund doppelt so viele Aufrufe",
          caveat,
          "Views at 72 h roughly double for long-form and livestream uploads after "
          "24.08.2026; Shorts stay at their channel norm", len(d))


if __name__ == "__main__":
    main()
