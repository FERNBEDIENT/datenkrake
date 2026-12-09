"""Phone-legible re-rendering of the 47 channel reports' figure set, in German.

`ch_common.py` draws eight figures per channel and so accounts for 377 of the
audit's 545 figures. This script re-renders the same eight, from the same numbers,
for a German reader on a phone who has never seen a correlation coefficient
(CHART_SIMPLIFICATION_BRIEF.md).

**Nothing is re-analysed.** Every data-preparation block below is lifted verbatim
from the matching function in `ch_common.py` -- same filters, same minimum-N gates,
same blackout mask, same bin edges. Only the drawing and the language changed:

  archive      unchanged shape, plain title/axes, legend moved below the plot
  duration     the log-ECDF control panel dropped; histogram + median line only
  viewtail     split -> _1 (how many videos reached each view count)
                        _2 (how unevenly views are shared out)
  growth       12 tiny panels -> the 4 most-tracked videos, big enough to read
  velocity     split -> _1 (views per day)  _2 (how fast views kept coming)
  cadence      unchanged shape, 6 hour ticks in words instead of 12 in UTC digits
  engagement   split -> _1 (likes per 1,000 views)  _2 (comments per 1,000 views)
  edits        split -> _1 (what got changed)  _2 (how long after posting)

Callouts are NOT applied mechanically to every chart. The brief asks for one per
figure; the four charts where the callout only restated something already drawn
(the tallest bar, the labelled bar ends) carry the reference line alone. Which
charts have one is recorded per row in figures/simple/manifest.csv.

Output goes to figures/simple/ and figures/simple/manifest.csv. The originals in
figures/ and the top-level manifest.csv are not touched.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/90_simple_channels.py
        [--only slug1,slug2]  [--limit N]
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import matplotlib.dates as mdates
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from ch_common import BLACKOUT, WINDOW, _mask_blackout, gini, load_corpus  # noqa: E402

SCRIPT = "scripts/90_simple_channels.py"
WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag",
            "Samstag", "Sonntag"]
WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]


def _clock(hour):
    """An hour as the axis writes it -- "15 Uhr", not "15:00"."""
    if hour == 0:
        return "Mitternacht"
    return f"{hour} Uhr"


def _save(f, slug, key, *, title, tables, script, n, handle, claim,
          derived_from, n_unit="Videos", note=""):
    return dk.save_simple(
        f, f"ch_{slug}_{key}", title=title, tables=tables, script=script, n=n,
        date_range=WINDOW, level="channel", scope=handle, n_unit=n_unit,
        derived_from=derived_from, claim=claim, note=note)


# --------------------------------------------------------------------- archive

def s_archive(g, slug, handle, tracked_since):
    """Uploads per month. Same series as ch_common.fig_archive."""
    pub = g["published_at"].dropna()
    if len(pub) < 2:
        return None
    m = (pub.dt.tz_convert("UTC").dt.tz_localize(None).dt.to_period("M")
         .value_counts().sort_index())
    idx = pd.period_range(m.index.min(), m.index.max(), freq="M")
    m = m.reindex(idx, fill_value=0)
    x = m.index.to_timestamp()
    ts = tracked_since.tz_convert("UTC").tz_localize(None)
    pre = x < ts
    n_before, n_after = int(m.values[pre].sum()), int(m.values[~pre].sum())

    f, ax = dk.simple_fig(7.5, 4.4)
    ax.bar(x[pre], m.values[pre], width=24, color=dk.NEUTRAL,
           label="vorher hochgeladen")
    ax.bar(x[~pre], m.values[~pre], width=24, color=dk.SERIES[0],
           label="während der Beobachtung")
    dk.hint(ax, ax.axvline(ts, color=dk.SERIES[1], lw=1.4, ls="--"))
    dk.simple_title(ax, f"Wie viele Videos {handle} pro Monat hochgeladen hat")
    ax.set_xlabel("Monat des Uploads")
    ax.set_ylabel("hochgeladene Videos")
    ax.set_ylim(0, max(1, m.values.max() * 1.28))
    loc = mdates.AutoDateLocator(minticks=3, maxticks=6)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    # Legend under the plot, not in a corner: the callout needs a free corner and
    # a two-row legend inside the axes takes the only quiet part of a bar chart.
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.20), ncols=2)
    peak = int(m.values.max())
    dk.callout(ax, f"{n_after:,} davon haben wir wachsen sehen; die "
                   f"{n_before:,} grauen waren schon da".replace(",", "."),
               xy=(ts, peak * 0.62), width=28, avoid=(mdates.date2num(x), m.values))
    return _save(f, slug, "archive", handle=handle,
                 title=f"{handle}: Uploads pro Monat über das gesamte Archiv",
                 tables=["videos"], script=SCRIPT, n=len(pub),
                 derived_from=f"ch_{slug}_archive.png",
                 claim=f"{n_after} of {len(pub)} videos were posted after tracking "
                       f"began on {ts:%Y-%m-%d}")


# -------------------------------------------------------------------- duration

def s_duration(g, slug, handle):
    """Video length. ch_common.fig_duration's second panel (a log step-ECDF of the
    same numbers) is dropped: it is a control, not a claim.

    No callout: the median line already says the one thing worth saying, and a
    second label pointing at the visibly tallest bar adds nothing.
    """
    d = g["duration_s"].dropna()
    null_rate = 1 - len(d) / max(len(g), 1)
    if len(d) < 10:
        return None
    mins = (d / 60).to_numpy()
    med = float(np.median(mins))
    f, ax = dk.simple_fig(7.5, 4.6)
    counts, edges, _ = ax.hist(mins, bins=40, color=dk.SERIES[0])
    dk.title_with_caveat(
        ax, f"Wie lang die Videos von {handle} sind",
        f"Bei {dk.pct(null_rate)} der Videos dieses Kanals ist keine Länge "
        f"gespeichert — fast alle davon sind Shorts")
    ax.set_xlabel("Videolänge (Minuten)")
    ax.set_ylabel("Anzahl Videos")
    ax.set_xlim(0, edges[-1])
    ax.set_ylim(0, counts.max() * 1.20)
    dk.plain_ticks(ax, nticks=5, decimals=0)
    dk.refline(ax, med, f"die Hälfte ist kürzer als {dk.num(med)} Minuten",
               axis="x")
    return _save(f, slug, "duration", handle=handle,
                 title=f"{handle}: Verteilung der Videolängen",
                 tables=["videos"], script=SCRIPT, n=len(d),
                 derived_from=f"ch_{slug}_duration.png",
                 claim=f"median length {med:.1f} min; duration_s NULL for "
                       f"{null_rate:.1%} of this channel's videos",
                 note=f"duration_s NULL for {null_rate:.1%} of this channel's videos")


# ------------------------------------------------------------- view tail split

def s_viewtail(views, slug, handle):
    """ch_common.fig_viewtail split in two: the tail, then the concentration."""
    v = np.sort(np.asarray(views, dtype=float))
    v = v[np.isfinite(v) & (v > 0)]
    if v.size < 10:
        return []
    gi = gini(v)
    med, mx = float(np.median(v)), float(v.max())
    out = []

    # _1 -- the CCDF, relabelled from P(views > x) to a plain count of videos.
    n_at_least = v.size - np.arange(v.size)
    f, ax = dk.simple_fig(7.5, 4.6)
    ax.plot(v, n_at_least, color=dk.SERIES[0], lw=2.2)
    ax.set_xscale("log")
    ax.set_yscale("log")
    dk.simple_title(ax, f"Wie viele Videos von {handle} welche Aufrufzahl "
                        f"erreicht haben")
    ax.set_ylabel("Videos mit mindestens so vielen Aufrufen")
    dk.plain_ticks(ax, nticks=5)
    dk.log_label(ax, "x", "Aufrufe")
    dk.callout(ax, f"die Hälfte der {dk.num(v.size)} Videos liegt unter "
                   f"{dk.num(med)} Aufrufen; das größte kam auf {dk.num(mx)}",
               xy=(mx, 1), width=34, avoid=(v, n_at_least))
    out.append(_save(f, slug, "viewtail_1", handle=handle,
                     title=f"{handle}: erreichte Aufrufzahlen je Video",
                     tables=["video_stats", "videos"], script=SCRIPT, n=v.size,
                     derived_from=f"ch_{slug}_viewtail.png",
                     claim=f"median {med:,.0f} views, maximum {mx:,.0f}, "
                           f"n={v.size} videos with >0 views"))

    # _2 -- the Lorenz curve, with the Gini moved off the chart into the manifest.
    cum = np.cumsum(v) / v.sum()
    p = np.arange(1, v.size + 1) / v.size
    k = int(np.ceil(0.9 * v.size))
    top10 = float(1 - cum[k - 1])
    f, ax = dk.simple_fig(7.5, 4.8)
    dk.hint(ax, *ax.plot([0, 1], [0, 1], color=dk.INK3, lw=1.2, ls="--"))
    dk.hint(ax, ax.annotate("wenn jedes Video gleich viele bekäme", xy=(0.55, 0.55),
                            xytext=(2, 6), textcoords="offset points", rotation=37,
                            rotation_mode="anchor", color=dk.INK3, fontsize=10,
                            ha="left", va="bottom"))
    ax.plot(np.r_[0, p], np.r_[0, cum], color=dk.SERIES[1], lw=2.4)
    ax.fill_between(np.r_[0, p], np.r_[0, cum], np.r_[0, p],
                    color=dk.SERIES[1], alpha=0.14)
    dk.simple_title(ax, f"Wie ungleich sich die Aufrufe von {handle} verteilen")
    ax.set_xlabel("Anteil der Videos, die meistgesehenen zuletzt")
    ax.set_ylabel("Anteil aller Aufrufe des Kanals")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    dk.plain_ticks(ax, kind="pct", nticks=5)
    # No leader line: the empty wedge between the two curves *is* the region the
    # sentence is about, and an arrow across it would cross the reference label.
    dk.callout(ax, f"die besten 10 % der Videos holen {dk.pct(top10)} "
                   f"aller Aufrufe", xy=None, xytext=(0.04, 0.97), width=32)
    out.append(_save(f, slug, "viewtail_2", handle=handle,
                     title=f"{handle}: Ungleichverteilung der Aufrufe",
                     tables=["video_stats", "videos"], script=SCRIPT, n=v.size,
                     derived_from=f"ch_{slug}_viewtail.png",
                     claim=f"top 10% of videos hold {top10:.1%} of views "
                           f"(Gini {gi:.3f})",
                     note=f"Gini coefficient {gi:.3f}; the chart states the same "
                          f"concentration as a top-decile share instead"))
    return out


# ---------------------------------------------------------------------- growth

def s_growth(vs_g, slug, handle):
    """The four most-tracked videos, big enough to read, instead of twelve tiny
    panels. Same selection rule and same blackout mask as ch_common.fig_growth.

    No callout: a label on one of four panels reads as if it described all four,
    and the shape -- steep, then flat -- is the whole point and is already visible.
    """
    cnt = vs_g.groupby("video_id").size().sort_values(ascending=False)
    pick = list(cnt.index[:4])
    if not pick:
        return None
    series = []
    for vid in pick:
        s = _mask_blackout(vs_g[vs_g["video_id"] == vid]).dropna(subset=["views"])
        if len(s) < 2:
            continue
        hrs = (s["observed_at"] - s["observed_at"].min()).dt.total_seconds() / 3600
        series.append((vid, hrs.to_numpy(), s["views"].to_numpy(dtype=float)))
    if not series:
        return None
    rows = 2 if len(series) > 2 else 1
    cols = 2 if len(series) > 1 else 1
    f, axes = dk.simple_grid(rows, cols, 7.5, 5.0 if rows == 2 else 3.2)
    for i, (ax, (vid, hrs, vw)) in enumerate(zip(axes, series)):
        ax.plot(hrs, vw, color=dk.SERIES[0], lw=1.8)
        ax.set_title(f"#{i + 1}  {vid}", fontsize=10, color=dk.INK2, loc="left")
        ax.set_xlim(0, max(hrs.max(), 1))
        ax.set_ylim(0, vw.max() * 1.12)
        dk.plain_ticks(ax, nticks=4, decimals=0)
    for ax in axes[len(series):]:
        ax.set_axis_off()
    f.supxlabel("Stunden, seit wir das Video zum ersten Mal gesehen haben",
                color=dk.INK2, fontsize=12)
    f.supylabel("Aufrufe", color=dk.INK2, fontsize=12)
    dk.simple_title(axes[0], f"Wie die Aufrufe der meistgemessenen Videos von "
                             f"{handle} zusammenkamen")
    return _save(f, slug, "growth", handle=handle,
                 title=f"{handle}: Aufrufverläufe der meistgemessenen Videos",
                 tables=["video_stats"], script=SCRIPT,
                 n=int(sum(len(s[1]) for s in series)), n_unit="Messungen",
                 derived_from=f"ch_{slug}_growth.png",
                 claim=f"view trajectories of the {len(series)} most-sampled videos "
                       f"({', '.join(s[0] for s in series)})",
                 note="207h collector blackout 2026-08-07..08-15 removed before "
                      "plotting; ch_common draws the 12 most-sampled, this draws 4")


# -------------------------------------------------------------- velocity split

def s_velocity(vs_g, slug, handle):
    """ch_common.fig_velocity split in two. Both blocks below are that function's
    own computation, unchanged; only the axes are relabelled."""
    s = (_mask_blackout(vs_g).dropna(subset=["views"])
         .sort_values(["video_id", "observed_at"]))
    d = s.groupby("video_id").agg(
        dv=("views", lambda x: x.iloc[-1] - x.iloc[0]),
        dt=("observed_at", lambda x: (x.iloc[-1] - x.iloc[0]).total_seconds() / 86400),
        n=("views", "size"))
    d = d[(d["n"] >= 5) & (d["dt"] > 0.5)]
    if len(d) < 10:
        return []
    rate = (d["dv"] / d["dt"]).clip(lower=0)
    rate = rate[rate > 0].to_numpy()
    out = []

    # _1 -- the same 30 equal-width-in-log10 bins the original used, drawn against
    # a real views-per-day axis instead of a log10 axis. No callout: the median
    # line is the reading, the tallest bar needs no label to be seen.
    lo, hi = np.log10(rate.min()), np.log10(rate.max())
    f, ax = dk.simple_fig(7.5, 4.6)
    if hi > lo:
        counts, edges, _ = ax.hist(rate, bins=10.0 ** np.linspace(lo, hi, 31),
                                   color=dk.SERIES[0])
    else:
        counts = np.array([len(rate)])
        edges = np.array([rate[0] * 0.8, rate[0] * 1.2])
        ax.bar([rate[0]], [len(rate)], color=dk.SERIES[0], width=rate[0] * 0.4)
    ax.set_xscale("log")
    dk.simple_title(ax, f"Wie schnell die Videos von {handle} Aufrufe sammelten")
    ax.set_ylabel("Anzahl Videos")
    ax.set_ylim(0, max(counts.max() * 1.18, 1))
    dk.plain_ticks(ax, axis="x", kind="log", nticks=5)
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    dk.log_label(ax, "x", "Aufrufe pro Tag im Beobachtungszeitraum")
    dk.refline(ax, float(np.median(rate)),
               f"die Hälfte ist langsamer als {dk.num(np.median(rate))} "
               f"Aufrufe pro Tag", axis="x")
    out.append(_save(f, slug, "velocity_1", handle=handle,
                     title=f"{handle}: Verteilung der Aufrufgeschwindigkeit",
                     tables=["video_stats"], script=SCRIPT, n=len(d),
                     derived_from=f"ch_{slug}_velocity.png",
                     claim=f"median {np.median(rate):,.1f} views/day over our "
                           f"observation span, n={len(d)} videos",
                     note="rate measured over our observation span, not the "
                          "video's lifetime; blackout masked"))

    # _2 -- the median decay shape, exactly as ch_common builds it.
    GRID = np.arange(0.0, 30.25, 0.25)
    curves = []
    for vid, s_v in s.groupby("video_id"):
        if len(s_v) < 8:
            continue
        t = ((s_v["observed_at"] - s_v["observed_at"].min())
             .dt.total_seconds().to_numpy() / 86400)
        vv = s_v["views"].to_numpy(dtype=float)
        if t[-1] < 2:
            continue
        iv = np.interp(GRID, t, vv)
        iv[GRID > t[-1]] = np.nan
        dr = np.diff(iv) / np.diff(GRID)
        if not np.isfinite(dr[0]) or dr[0] <= 0:
            continue
        curves.append(dr / dr[0])
    if curves:
        arr = np.vstack(curves)
        gx = GRID[:-1]
        support = np.isfinite(arr).sum(axis=0)
        keep = support >= max(5, int(0.1 * len(curves)))
        med = np.nanmedian(arr, axis=0)
        q1, q3 = np.nanpercentile(arr, [25, 75], axis=0)
        f, ax = dk.simple_fig(7.5, 4.6)
        ax.fill_between(gx[keep], q1[keep], q3[keep], color=dk.SERIES[1], alpha=0.20,
                        label="die mittlere Hälfte der Videos")
        ax.plot(gx[keep], med[keep], color=dk.SERIES[1], lw=2.4,
                label="das typische Video")
        ax.set_yscale("log")
        dk.simple_title(ax, f"Wie schnell die Videos von {handle} aufhörten, "
                            f"Aufrufe zu sammeln")
        ax.set_xlabel("Tage, seit wir das Video zum ersten Mal gesehen haben")
        ax.set_xlim(0, float(gx[keep].max()) if keep.any() else 1)
        # Deliberate limits: on a thinly-tracked channel the lower quartile can dive
        # four decades and squash the median against the top of the frame. The axis
        # is capped at three decades and the clipping is recorded in the manifest.
        q1k, q3k = q1[keep], q3[keep]
        hi_y = max(float(np.nanmax(q3k)), 1.0) * 1.35
        lo_band = float(np.nanmin(q1k[q1k > 0])) if np.any(q1k > 0) else hi_y / 1000
        lo_y = max(lo_band * 0.8, hi_y / 1000)
        clipped = lo_y > lo_band * 0.81
        ax.set_ylim(lo_y, hi_y)
        dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
        dk.plain_ticks(ax, axis="y", kind="log", nticks=5)
        dk.log_label(ax, "y", "Tempo im Vergleich zum ersten Tag")
        dk.refline(ax, 1.0, "so schnell wie am ersten Tag", axis="y", where=0.02)
        ax.legend(loc="lower right")
        gk, mk = gx[keep], med[keep]
        at7 = float(np.interp(7, gk, mk)) if gk.size and gk.max() >= 7 else np.nan
        if np.isfinite(at7):
            dk.callout(ax, f"nach einer Woche war das typische Video noch "
                           f"{dk.pct(at7)} so schnell wie am ersten Tag",
                       xy=(7, at7), width=30, avoid=(np.r_[gk, gk], np.r_[mk, q1k]),
                       exclude={"lower right", "upper left"})
        else:
            last = float(mk[-1])
            dk.callout(ax, f"an Tag {dk.num(gk.max())} war das typische Video noch "
                           f"{dk.pct(last)} so schnell wie am ersten Tag",
                       xy=(float(gk.max()), last), width=30,
                       avoid=(np.r_[gk, gk], np.r_[mk, q1k]),
                       exclude={"lower right", "upper left"})
        out.append(_save(f, slug, "velocity_2", handle=handle,
                         title=f"{handle}: Abklingen der Aufrufgeschwindigkeit",
                         tables=["video_stats"], script=SCRIPT, n=len(curves),
                         derived_from=f"ch_{slug}_velocity.png",
                         claim=f"median decay curve over {len(curves)} videos with "
                               f">=8 samples spanning >=2 days",
                         note="only days a video was actually observed contribute; "
                              "blackout masked" +
                              ("; y-axis capped at 3 decades, the lower quartile "
                               "runs off the bottom" if clipped else "")))
    return out


# --------------------------------------------------------------------- cadence

def s_cadence(g, slug, handle):
    pub = g["published_at"].dropna()
    if len(pub) < 20:
        return None
    h = np.zeros((7, 24), dtype=int)
    for t in pub:
        h[t.weekday(), t.hour] += 1
    f, ax = dk.simple_fig(7.5, 4.4)
    im = ax.imshow(h, aspect="auto", cmap=dk.SEQ, origin="upper")
    ax.set_yticks(range(7), WEEKDAYS_SHORT)
    ax.set_xticks([0, 4, 8, 12, 16, 20],
                  ["0 Uhr", "4 Uhr", "8 Uhr", "12 Uhr", "16 Uhr", "20 Uhr"])
    dk.title_with_caveat(ax, f"Wann {handle} hochlädt",
                         "Uhrzeiten in UTC — die Ortszeit des Kanals gibt "
                         "YouTube nicht heraus")
    ax.set_xlabel("Uhrzeit des Uploads")
    ax.set_ylabel("Wochentag")
    ax.grid(False)
    cb = f.colorbar(im, ax=ax, pad=0.015)
    cb.set_label("hochgeladene Videos", color=dk.INK2, fontsize=11)
    cb.ax.tick_params(labelsize=10, colors=dk.INK3)
    cb.locator = dk._MaxNLocator(nbins=4, integer=True)
    cb.update_ticks()
    wd, hr = np.unravel_index(int(np.argmax(h)), h.shape)
    hh = _clock(int(hr))
    dk.callout(ax, f"{WEEKDAYS[wd]} um {hh} ist der häufigste Termin — "
                   f"{dk.num(int(h[wd, hr]))} Videos",
               xy=(hr, wd), xytext=(0.03, 0.14), width=30, va="top", shade=True)
    return _save(f, slug, "cadence", handle=handle,
                 title=f"{handle}: Upload-Rhythmus nach Wochentag und Stunde",
                 tables=["videos"], script=SCRIPT, n=len(pub),
                 derived_from=f"ch_{slug}_cadence.png",
                 claim=f"busiest slot {WEEKDAYS[wd]} {hr:02d}:00 UTC with "
                       f"{int(h[wd, hr])} videos, over the full archive",
                 note="UTC; YouTube reports publishDate in UTC, local time not "
                      "recoverable")


# ------------------------------------------------------------ engagement split

def s_engagement(d, slug, handle, corpus_like, corpus_cmt):
    """ch_common.fig_engagement split in two, with the ratios stated per 1,000
    views instead of as four-decimal fractions."""
    d = d[(d["views"] > 0)]
    if len(d) < 20:
        return []
    lr = (d["likes"] / d["views"]).replace([np.inf, -np.inf], np.nan)
    cr = (d["comment_rows"].fillna(0) / d["views"]).replace([np.inf, -np.inf], np.nan)
    out = []
    panels = [
        ("engagement_1", lr, corpus_like, "Likes",
         f"Wie viele Likes die Videos von {handle} bekommen", None,
         ["video_stats", "videos"], "likes are 4.5% NULL in video_stats"),
        ("engagement_2", cr, corpus_cmt, "Kommentare",
         f"Wie viele Kommentare die Videos von {handle} bekommen",
         "gezählt sind die Kommentare, die wir herunterladen konnten — nicht "
         "YouTubes eigener Zähler",
         ["comments", "video_stats", "videos"],
         "video_stats.comments is 100% NULL; comment counts are fetched-row counts"),
    ]
    for key, y, cmed, word, title, caveat, tables, note in panels:
        m = np.isfinite(y) & (y > 0)
        med = float(np.nanmedian(y))
        f, ax = dk.simple_fig(7.5, 4.8)
        if m.sum() >= 10:
            hb = ax.hexbin(d["views"][m], (y[m] * 1000), xscale="log", yscale="log",
                           gridsize=24, cmap=dk.SEQ, mincnt=1)
            cb = f.colorbar(hb, ax=ax, pad=0.015)
            cb.set_label("Videos an dieser Stelle", color=dk.INK2, fontsize=11)
            cb.ax.tick_params(labelsize=10, colors=dk.INK3)
            cb.locator = dk._MaxNLocator(nbins=4, integer=True)
            cb.update_ticks()
        else:
            ax.set_xscale("log")
            ax.set_yscale("log")
        if caveat:
            dk.title_with_caveat(ax, title, caveat)
        else:
            dk.simple_title(ax, title)
        ax.set_ylabel(f"{word} pro 1.000 Aufrufe")
        dk.plain_ticks(ax, nticks=5)
        dk.log_label(ax, "x", "Aufrufe")
        dk.refline(ax, cmed * 1000,
                   f"alle 47 Kanäle: {dk.num(cmed * 1000)} pro 1.000",
                   axis="y")
        cmp_word = "mehr" if med > cmed else "weniger"
        dk.callout(ax, f"typisch sind {dk.per_k(med, word)} — {cmp_word} als die "
                       f"{dk.num(cmed * 1000)} über alle 47 Kanäle",
                   xy=None, width=32, shade=True,
                   avoid=(d["views"][m], (y[m] * 1000)))
        out.append(_save(f, slug, key, handle=handle,
                         title=f"{handle}: {word} pro 1.000 Aufrufe, gegen Aufrufe",
                         tables=tables, script=SCRIPT, n=len(d),
                         derived_from=f"ch_{slug}_engagement.png",
                         claim=f"channel median {med:.6f} per view vs corpus "
                               f"median {cmed:.6f}",
                         note=note))
    return out


# ----------------------------------------------------------------- edits split

def s_edits(g, slug, handle, titles, thumbs, descs, variants, tracked_since):
    """ch_common.fig_edits split in two. The counting rules -- what an edit is, and
    which videos have an observable edit lag -- are that function's, unchanged."""
    ids = set(g["id"])
    t = titles[titles["video_id"].isin(ids)]
    th = thumbs[thumbs["video_id"].isin(ids)]
    de = descs[descs["video_id"].isin(ids)]
    va = variants[variants["video_id"].isin(ids)]
    ab_ids = set(va.groupby("video_id").size()[lambda s: s > 1].index)
    n_t = t.groupby("video_id").size()
    n_th = th.groupby("video_id").size()
    n_de = de.groupby("video_id").size()
    multi_t = set(n_t[n_t > 1].index)
    edited = multi_t - ab_ids
    pub = g.set_index("id")["published_at"]
    lags, archive_excluded = [], 0
    for vid in edited:
        p = pub.get(vid)
        if pd.isna(p):
            continue
        if p < tracked_since:
            archive_excluded += 1
            continue
        for ts in t[t["video_id"] == vid]["first_seen_at"].sort_values().iloc[1:]:
            lags.append((ts - p).total_seconds() / 86400)
    lags = np.array([x for x in lags if np.isfinite(x)])
    out = []

    # _1 -- no callout: every bar already carries its own number at the end, so a
    # label repeating the biggest one is pure duplication.
    cats = ["Titel geändert", "Beschreibung geändert", "Vorschaubild geändert",
            "YouTube hat Varianten getestet"]
    vals = [len(multi_t), int((n_de > 1).sum()), int((n_th > 1).sum()), len(ab_ids)]
    if sum(vals) == 0:
        # Four empty bars make no claim. The report says "nothing was ever edited"
        # in one sentence, which is the whole content of this chart.
        return out
    f, ax = dk.simple_fig(7.5, 4.0)
    ax.barh(cats[::-1], vals[::-1], color=dk.SERIES[0], height=0.62)
    for i, v in enumerate(vals[::-1]):
        ax.annotate(dk.num(v), (v, i), xytext=(6, 0), textcoords="offset points",
                    va="center", color=dk.INK2, fontsize=11)
    dk.simple_title(ax, f"Was {handle} nach dem Hochladen noch geändert hat")
    ax.set_xlabel(f"Videos, bei denen das passiert ist "
                  f"(von {dk.num(len(g))} beobachteten)")
    ax.set_xlim(0, max(max(vals) * 1.18, 1))
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.grid(axis="y", visible=False)
    out.append(_save(f, slug, "edits_1", handle=handle,
                     title=f"{handle}: nachträgliche Änderungen an Videos",
                     tables=["video_titles", "video_descriptions", "thumbnails",
                             "video_variants"], script=SCRIPT, n=len(g),
                     derived_from=f"ch_{slug}_edits.png",
                     claim=f"{len(edited)} videos re-titled outside A/B rotation, "
                           f"{len(multi_t & ab_ids)} while YouTube rotated variants",
                     note="append-on-change history tables; A/B rotation is YouTube "
                          "serving bundles, not the creator editing"))

    # _2 -- the lag histogram, drawn only where ch_common would have drawn it.
    # Where it would have printed "n too small" into an empty panel, we draw
    # nothing: an empty chart is worse than no chart.
    pos = lags[lags > 0] if lags.size >= 5 else np.array([])
    if pos.size >= 5:
        lg = np.log10(pos + 1e-3)
        edges = np.clip(10.0 ** np.linspace(lg.min(), lg.max(), 25) - 1e-3, 1e-4, None)
        f, ax = dk.simple_fig(7.5, 4.6)
        counts, edges, _ = ax.hist(pos, bins=edges, color=dk.SERIES[0])
        centres = np.sqrt(np.clip(edges[:-1], 1e-6, None) * edges[1:])
        ax.set_xscale("log")
        dk.simple_title(ax, f"Wie lange nach dem Upload {handle} den Titel änderte")
        ax.set_xlabel("Zeit zwischen Upload und Änderung")
        ax.set_ylabel("Titeländerungen")
        ax.set_ylim(0, max(counts.max() * 1.18, 1))
        marks = [(1 / 24, "1 Stunde"), (1, "1 Tag"), (7, "1 Woche"),
                 (30, "1 Monat"), (365, "1 Jahr")]
        lo, hi = float(edges[0]), float(edges[-1])
        keep = [(x, lb) for x, lb in marks if lo / 3 <= x <= hi * 3]
        if len(keep) >= 2:
            dk.thin_log_ticks(ax, "x", [x for x, _ in keep], [lb for _, lb in keep])
        else:
            dk.plain_ticks(ax, axis="x", kind="log", nticks=4)
        dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
        within_day = int((pos <= 1).sum())
        dk.callout(ax, f"{dk.num(within_day)} von {dk.num(pos.size)} "
                       f"Titeländerungen passierten noch am selben Tag",
                   xy=None, width=32, avoid=(centres, counts))
        out.append(_save(f, slug, "edits_2", handle=handle,
                         title=f"{handle}: Abstand zwischen Upload und Titeländerung",
                         tables=["video_titles", "videos"], script=SCRIPT,
                         n=int(pos.size), n_unit="Titeländerungen",
                         derived_from=f"ch_{slug}_edits.png",
                         claim=f"median lag {np.median(pos):.2f} days over "
                               f"{pos.size} observable title changes",
                         note=f"lag only observable for videos published after "
                              f"tracking began; {archive_excluded} archive videos "
                              f"excluded"))
    return out


# ------------------------------------------------------------------------ main

def run_channel(slug, corpus):
    r = corpus.feats[corpus.feats["slug"] == slug].iloc[0]
    cid, handle = r["channel_id"], r["handle"]
    tracked_since = pd.Timestamp(r["tracked_since"])
    if tracked_since.tzinfo is None:
        tracked_since = tracked_since.tz_localize("UTC")
    g = corpus.vids[corpus.vids["channel_id"] == cid].copy()
    ids = set(g["id"])
    vs_g = corpus.vs_small[corpus.vs_small["video_id"].isin(ids)]
    d = (corpus.last[corpus.last["video_id"].isin(ids)]
         .merge(corpus.ccount, on="video_id", how="left")
         .merge(g[["id", "duration_s", "is_short", "published_at", "tier"]],
                left_on="video_id", right_on="id", how="left"))

    made = []
    made.append(s_archive(g, slug, handle, tracked_since))
    made.append(s_duration(g, slug, handle))
    made += s_viewtail(d["views"], slug, handle)
    made.append(s_growth(vs_g, slug, handle))
    made += s_velocity(vs_g, slug, handle)
    made.append(s_cadence(g, slug, handle))
    made += s_engagement(d, slug, handle, corpus.corpus_like_rate,
                         corpus.corpus_cmt_rate)
    made += s_edits(g, slug, handle, corpus.titles, corpus.thumbs, corpus.descs,
                    corpus.variants, tracked_since)
    return [m for m in made if m is not None]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()

    dk.simple_style(lang="de")
    corpus = load_corpus()
    slugs = list(corpus.feats["slug"])
    if a.only:
        want = [s.strip() for s in a.only.split(",") if s.strip()]
        slugs = [s for s in slugs if s in want]
    if a.limit:
        slugs = slugs[:a.limit]
    total = 0
    for i, slug in enumerate(slugs, 1):
        made = run_channel(slug, corpus)
        total += len(made)
        print(f"  [{i:2d}/{len(slugs)}] {slug:<28} {len(made):2d} figures")
    print(f"\n{total} simple figures for {len(slugs)} channels -> {dk.SIMPLE_DIR}")


if __name__ == "__main__":
    main()
