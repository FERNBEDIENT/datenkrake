"""Phone-legible re-rendering of the figures FINDINGS.md actually points at, in German.

Priority 2 of CHART_SIMPLIFICATION_BRIEF.md section 3: after the 377 channel-report
figures, the ~12 charts the report cites by name are what a reader actually opens.

**Nothing is re-analysed.** Every number comes either from the table the producing
family already wrote to disk (`forensics/B-monotonicity/tables/*.csv`,
`forensics/zero-views-bug/*.csv`, `global/delivery-shape/*.csv`,
`global/F1-text/cache/*.csv`) or from the producing script's own computation,
imported and called rather than re-implemented (`20_jumps.part3_cusum_ewma`,
`02_global_overview.load`). That is the strongest available guarantee that a
simplified chart says the same thing as the original.

Covered:
  fx_zero_views_bug        3 panels -> 2 charts (panel 1 folds into panel 2's rows)
  b_decrements_calendar    same heatmap, plain week labels
  b_decrements_waterfall   stacked waterfall, 16 rotated labels -> ranked bars, 11
  b_decrements_gap_share   same 3 bars -- BUT SEE THE WARNING BELOW
  b_cusum_smallmultiples   8 tiny panels -> one chart, the alarm leader lit
  b_ewma_control_chart     same chart, plain axes
  gl_collector_pulse       same chart, plain axes
  gl_inequality            split -> _1 (view tail) _2 (concentration)
  gl_sampling_bias         split -> _1 (density vs age) _2 (samples by tier)
  gl_delivery_shape        4-panel composite -> one ranked bar chart
  f1_nmf_topic_streamgraph centred streamgraph, 12 topics -> stacked area, top 3 + rest

WARNING, b_decrements_gap_share: the original figure's title reads "Decrements are
far more likely to straddle a coverage gap than a random sample pair". The numbers
under it say the opposite -- 7.11% of decrements straddle a gap against a 12.94%
base rate, i.e. 0.55x, which is what `forensics/B-monotonicity/findings.md` itself
reports ("decrements are *under*-represented in gap-straddling pairs"). The
simplified chart states what the bars show. The original is left untouched; this is
reported in figures/simple/README.md and in the hand-back, not fixed silently.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/91_simple_headline.py
"""
from __future__ import annotations

import importlib.util
import sys
import tempfile
from pathlib import Path

import matplotlib.dates as mdates
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/91_simple_headline.py"
WINDOW = "2026-05-25..2026-09-12"
BLACKOUT = (pd.Timestamp("2026-08-07 00:00", tz="UTC"),
            pd.Timestamp("2026-08-15 14:00", tz="UTC"))
BTAB = dk.AUDIT / "forensics" / "B-monotonicity" / "tables"
ZERO = dk.AUDIT / "forensics" / "zero-views-bug"
WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]


def _import(stem):
    """Import a script whose name starts with a digit, without running main()."""
    path = Path(__file__).resolve().parent / f"{stem}.py"
    spec = importlib.util.spec_from_file_location(f"_dk_{stem}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ------------------------------------------------------- the zero-views bug (2)

def zero_views():
    st = pd.read_csv(ZERO / "zero_views_bug_stats.csv", index_col=0)["value"]
    n_az = int(st["always_zero_videos"])
    # Corpus baselines, computed exactly as scripts/03_zero_views_bug.py computes them.
    vs = dk.load("video_stats", columns=["video_id", "views", "likes"])
    g = vs.groupby("video_id").agg(lmax=("likes", "max"))
    tx = dk.load("transcripts", columns=["video_id", "no_transcript"])
    cm = dk.load("comments_meta")
    base = [float(cm["comments_disabled"].mean()),
            float((g["lmax"] > 0).mean()),
            float((tx["no_transcript"] == False).mean()),   # noqa: E712
            float((cm["total_fetched"] > 0).mean())]
    vals = [st["always_zero_comments_disabled"] / n_az,
            st["always_zero_with_positive_likes"] / n_az,
            st["always_zero_with_real_transcript"] / n_az,
            1.0 if st["always_zero_comments_fetched"] else 0.0]
    labels = ["Kommentare abgeschaltet", "hat trotzdem Likes",
              "hat ein echtes Transkript", "Kommentare abrufbar"]

    # A dumbbell rather than paired bars: four pairs of long bars leave no room
    # for the sentence that is the whole point, and the comparison a reader wants
    # is the *gap* between the two dots, which is what this draws.
    f, ax = dk.simple_fig(7.5, 4.4)
    y = np.arange(len(labels))[::-1]
    for yi, a, b in zip(y, base, vals):
        ax.plot([a, b], [yi, yi], color=dk.INK3, lw=1.2, zorder=1)
    ax.scatter(base, y, s=90, color=dk.NEUTRAL, zorder=3, label="alle 22.410 Videos")
    ax.scatter(vals, y, s=90, color=dk.SERIES[1], zorder=3,
               label=f"die {n_az} Videos mit 0 Aufrufen")
    ax.set_yticks(y, labels)
    ax.set_xlim(-0.03, 1.03)
    ax.set_ylim(-0.6, len(labels) - 0.4)
    dk.simple_title(ax, "Videos, die 0 Aufrufe melden, sehen gesperrt aus — "
                        "nicht ungesehen")
    ax.set_xlabel("Anteil der Videos")
    dk.plain_ticks(ax, axis="x", kind="pct", nticks=5)
    ax.grid(axis="y", visible=False)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.20), ncols=2)
    dk.callout(ax, f"{int(st['always_zero_with_positive_likes'])} dieser "
                   f"{n_az} Videos haben Likes — ein Video mit 0 Aufrufen "
                   f"kann keine Likes haben",
               xy=(vals[1], y[1]), xytext=(0.04, 0.94), width=28, va="top",
               shade=True)
    dk.save_simple(f, "fx_zero_views_bug_1",
                   title="Zero-view videos look access-restricted, not unwatched",
                   tables=["video_stats", "videos", "comments_meta", "transcripts"],
                   script=SCRIPT, n=n_az, date_range=WINDOW, level="forensics",
                   scope="collector", n_unit="Videos",
                   derived_from="fx_zero_views_bug.png",
                   claim=f"{int(st['always_zero_with_positive_likes'])}/{n_az} have "
                         f"likes, {int(st['always_zero_comments_disabled'])}/{n_az} "
                         f"have comments disabled, 0 comments ever fetched",
                   note="corpus baselines over all 22,410 videos; the original's "
                        "panel 1 (peak likes per affected video) is row 2 here")

    # Panel 3: how much of the decrement signal the artefact explains.
    fake = [float(st["fake_share_of_decrement_events"]),
            float(st["fake_share_of_decrement_magnitude"])]
    parts = ["Rückgänge\n(Anzahl)", "Rückgänge\n(Summe der Aufrufe)"]
    f, ax = dk.simple_fig(7.5, 4.4)
    x = np.arange(2)
    ax.bar(x, [1 - v for v in fake], color=dk.NEUTRAL, width=0.5,
           label="alles andere")
    ax.bar(x, fake, bottom=[1 - v for v in fake], color=dk.SERIES[1], width=0.5,
           label="durch diesen Fehler erzeugt")
    ax.set_xticks(x, parts)
    ax.set_ylim(0, 1)
    dk.simple_title(ax, "Wie viel von den Aufruf-Rückgängen dieser Fehler erklärt")
    ax.set_ylabel("Anteil aller gemessenen Rückgänge")
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5)
    ax.legend(loc="center right")
    dk.callout(ax, f"nur {dk.pct(fake[1], 2)} der zurückgenommenen Aufrufe gehen "
                   f"auf diesen Fehler zurück — der Rest ist echt gemessen",
               xy=None, xytext=(0.03, 0.60), width=34, va="top")
    dk.save_simple(f, "fx_zero_views_bug_2",
                   title="Share of counter decrements explained by the zero bug",
                   tables=["video_stats"], script=SCRIPT,
                   n=int(st["all_decrement_events"]), date_range=WINDOW,
                   level="forensics", scope="collector", n_unit="Rückgänge",
                   derived_from="fx_zero_views_bug.png",
                   claim=f"positive->0 artefact is {fake[0]:.4%} of decrement events "
                         f"and {fake[1]:.4%} of decrement magnitude",
                   note="15 positive->0 transitions worth 1,753 views, against "
                        "36,962 decrement events worth 736,872 views")


# ----------------------------------------------------------- decrements (3)

def decrements():
    dv = pd.read_csv(BTAB / "decrements_views.csv",
                     usecols=["day", "gap_straddle"], parse_dates=["day"])
    n_dv = len(dv)

    # --- calendar heatmap -------------------------------------------------
    by_day = dv.groupby("day").size()
    all_days = pd.date_range(by_day.index.min(), by_day.index.max(), freq="D",
                             tz="UTC")
    by_day = by_day.reindex(all_days, fill_value=0)
    weeks = ((by_day.index - all_days[0]).days // 7)
    dow = by_day.index.dayofweek
    grid = np.full((7, int(weeks.max()) + 1), np.nan)
    for wk, dw, val in zip(weeks, dow, by_day.values):
        grid[dw, wk] = val

    f, ax = dk.simple_fig(7.5, 4.2)
    im = ax.imshow(grid, aspect="auto", cmap=dk.SEQ, interpolation="nearest")
    ax.set_yticks(range(7), WEEKDAYS_SHORT)
    week_starts = [all_days[0] + pd.Timedelta(weeks=int(w))
                   for w in range(grid.shape[1])]
    tick_idx = list(range(0, grid.shape[1], max(1, grid.shape[1] // 5)))
    ax.set_xticks(tick_idx, [week_starts[i].strftime("%d.%m.") for i in tick_idx])
    ax.grid(False)
    dk.title_with_caveat(
        ax, "An welchen Tagen YouTube Aufrufe wieder abgezogen hat",
        "die fast leere Woche im August ist unser Messausfall, kein ruhiger Zähler")
    ax.set_xlabel("Woche ab")
    ax.set_ylabel("Wochentag")
    cb = f.colorbar(im, ax=ax, pad=0.015)
    cb.set_label("Rückgänge an diesem Tag", color=dk.INK2, fontsize=11)
    cb.ax.tick_params(labelsize=10, colors=dk.INK3)
    cb.locator = dk._MaxNLocator(nbins=4, integer=True)
    cb.update_ticks()
    bl_wk = int((BLACKOUT[0].tz_convert("UTC") - all_days[0]).days // 7)
    dk.callout(ax, "in dieser Woche stand unsere Messung still — "
                   "207 Stunden ohne Daten",
               xy=(bl_wk, 3), xytext=(0.03, 0.32), width=26, va="top", shade=True)
    dk.save_simple(f, "b_decrements_calendar",
                   title="View-count decrements per calendar day",
                   tables=["video_stats"], script=SCRIPT, n=n_dv,
                   date_range=WINDOW, level="forensics", scope="B-monotonicity",
                   n_unit="Rückgänge", derived_from="b_decrements_calendar.png",
                   claim=f"{n_dv:,} view-count decrements over "
                         f"{len(all_days)} calendar days",
                   note="cell = samples where views(t) < views(t-1); the near-blank "
                        "2026-08-07..08-15 cells are the collector blackout")

    # --- per-channel budget ----------------------------------------------
    by_ch = pd.read_csv(BTAB / "decrements_by_channel.csv")
    by_ch = by_ch.sort_values("total_views_lost", ascending=False)
    total = float(by_ch["total_views_lost"].sum())
    top = by_ch.head(10).copy()
    rest = by_ch.iloc[10:]
    top = pd.concat([top, pd.DataFrame([{
        "handle": f"alle anderen {len(rest)} Kanäle",
        "total_views_lost": float(rest["total_views_lost"].sum()),
        "n_decrements": int(rest["n_decrements"].sum())}])], ignore_index=True)

    f, ax = dk.simple_fig(7.5, 6.0)
    ypos = np.arange(len(top))[::-1]
    colors = [dk.SERIES[1]] + [dk.SERIES[0]] * (len(top) - 2) + [dk.NEUTRAL]
    ax.barh(ypos, top["total_views_lost"], color=colors, height=0.66)
    ax.set_yticks(ypos, list(top["handle"]))
    ax.set_xlim(0, float(top["total_views_lost"].max()) * 1.22)
    dk.simple_title(ax, "Bei welchen Kanälen YouTube die meisten Aufrufe "
                        "zurücknahm")
    ax.set_xlabel("Summe der zurückgenommenen Aufrufe")
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.grid(axis="y", visible=False)
    share = float(top["total_views_lost"].iloc[0]) / total
    dk.callout(ax, f"{top['handle'].iloc[0]} allein steht für {dk.pct(share)} "
                   f"davon",
               xy=None, xytext=(0.30, 0.20), width=30, va="top")
    dk.save_simple(f, "b_decrements_waterfall",
                   title="Per-channel decrement budget, top 10 of 45 plus the rest",
                   tables=["video_stats", "videos", "channels"], script=SCRIPT,
                   n=int(by_ch["n_decrements"].sum()), date_range=WINDOW,
                   level="forensics", scope="B-monotonicity", n_unit="Rückgänge",
                   derived_from="b_decrements_waterfall.png",
                   claim=f"{top['handle'].iloc[0]} holds {share:.1%} of the "
                         f"{total:,.0f} views summed over all decrements",
                   note="family B's own decrement definition; the cross-check's "
                        "stricter definition puts the same channel at 75.5% "
                        "(FINDINGS.md #3). A display-counter tally, not lost views. "
                        "Original was a stacked waterfall with 16 rotated labels")

    # --- gap-straddling share ---------------------------------------------
    # The base rate is measured in 20_decrements.py over all 3,704,581 consecutive
    # pairs and reported in forensics/B-monotonicity/findings.md; the two decrement
    # rates are recomputed here from the family's own event tables.
    dl = pd.read_csv(BTAB / "decrements_likes.csv", usecols=["gap_straddle"])
    base_gap_rate = 0.1294
    vals = [base_gap_rate, float(dv["gap_straddle"].mean()),
            float(dl["gap_straddle"].mean())]
    cats = ["irgendein Messpaar", "Aufrufe gingen zurück", "Likes gingen zurück"]
    f, ax = dk.simple_fig(7.5, 4.4)
    ax.bar(cats, vals, color=[dk.NEUTRAL, dk.SERIES[1], dk.SERIES[0]], width=0.5)
    for i, v in enumerate(vals):
        ax.annotate(dk.pct(v), (i, v), xytext=(0, 6), textcoords="offset points",
                    ha="center", color=dk.INK2, fontsize=11)
    ax.set_ylim(0, max(vals) * 1.28)
    dk.simple_title(ax, "Rückgänge fallen seltener in eine Messlücke als ein "
                        "beliebiges Messpaar")
    ax.set_ylabel("Anteil über eine Messlücke hinweg")
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5)
    dk.callout(ax, f"{dk.pct(vals[1])} gegen {dk.pct(vals[0])}: die Rückgänge "
                   f"sind nicht durch unsere Messlücken erklärbar",
               xy=None, xytext=(0.30, 0.95), width=32, va="top")
    dk.save_simple(f, "b_decrements_gap_share",
                   title="Gap-straddling share: decrements vs all sample pairs",
                   tables=["video_stats"], script=SCRIPT, n=3704581,
                   date_range=WINDOW, level="forensics", scope="B-monotonicity",
                   n_unit="Messpaare", derived_from="b_decrements_gap_share.png",
                   claim=f"view decrements straddle a flagged gap {vals[1]:.2%} of "
                         f"the time against a {base_gap_rate:.2%} base rate (0.55x)",
                   note="THE ORIGINAL FIGURE'S TITLE CLAIMS THE OPPOSITE DIRECTION "
                        "('far more likely'); the family's own findings.md and these "
                        "bars both say under-represented. Base rate from "
                        "20_decrements.py over 3,704,581 consecutive pairs")


# --------------------------------------------------------- control charts (2)

def control_charts():
    jumps = _import("20_jumps")
    with tempfile.TemporaryDirectory() as td:
        jumps.TAB = Path(td)          # do not rewrite family B's own table
        ch = dk.channel_map()
        channel_daily, all_days, blackout_days, feat = jumps.part3_cusum_ewma(ch)
    handles = ch.set_index("id")["handle"].to_dict()

    def cusum_of(cid):
        total = channel_daily[cid]
        growth_pct = total.diff() / total.shift(1)
        growth_pct = growth_pct.mask(blackout_days | np.roll(blackout_days, 1))
        gv = growth_pct.dropna()
        mu, sigma = gv.mean(), gv.std(ddof=1)
        if not np.isfinite(sigma) or sigma == 0:
            return None, None, growth_pct
        z = (growth_pct - mu) / sigma
        k, cp, cn = 0.5, 0.0, 0.0
        pos, neg = [], []
        for zi in z.values:
            zi = zi if np.isfinite(zi) else 0.0
            cp = max(0, cp + zi - k)
            cn = min(0, cn + zi + k)
            pos.append(cp)
            neg.append(cn)
        return np.array(pos), np.array(neg), growth_pct

    lead = feat.iloc[0]
    lead_cid, lead_handle = lead["channel_id"], handles.get(lead["channel_id"])

    # --- one chart, the alarm leader lit, the other 46 grey ----------------
    f, ax = dk.simple_fig(7.5, 4.6)
    for cid in feat["channel_id"]:
        if cid == lead_cid:
            continue
        pos, neg, _ = cusum_of(cid)
        if pos is None:
            continue
        ax.plot(all_days, pos, color=dk.NEUTRAL, lw=0.7, alpha=0.55, zorder=1)
    ax.plot([], [], color=dk.NEUTRAL, lw=1.4, label="die übrigen 46 Kanäle")
    pos, neg, _ = cusum_of(lead_cid)
    ax.plot(all_days, pos, color=dk.SERIES[1], lw=2.2, zorder=3,
            label=f"{lead_handle}")
    dk.simple_title(ax, "Laufende Summe, wie weit ein Kanal vom eigenen "
                        "Normalmaß abweicht")
    ax.set_xlabel("Datum")
    ax.set_ylabel("aufsummierte Abweichung")
    ax.set_ylim(0, None)
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    dk.refline(ax, 5.0, "ab hier gilt es als auffällig", axis="y", va="bottom",
               ha="right", where=0.985)
    ax.legend(loc="upper left")
    dk.callout(ax, f"{lead_handle} war an {int(lead['n_cusum_alarms'])} Tagen "
                   f"über der Auffälligkeitsschwelle",
               xy=None, width=26,
               avoid=(mdates.date2num(all_days), pos))
    dk.save_simple(f, "b_cusum_smallmultiples",
                   title="Running deviation from each channel's own normal growth",
                   tables=["video_stats", "videos"], script=SCRIPT,
                   n=f"{len(feat)} Kanäle", date_range=WINDOW, level="forensics",
                   scope="B-monotonicity", n_unit="",
                   derived_from="b_cusum_smallmultiples.png",
                   claim=f"{lead_handle} has {int(lead['n_cusum_alarms'])} alarm days, "
                         f"the most of {len(feat)} tested channels",
                   note="Page's CUSUM on z-scored day-over-day % growth of summed "
                        "tracked views, k=0.5 sigma, h=5 sigma. Blackout masked. "
                        "Original drew the top 8 as separate panels; this lights the "
                        "leader and greys the rest, and drops the CUSUM- arm")

    # --- EWMA, the single detailed example ---------------------------------
    _, _, growth_pct = cusum_of(lead_cid)
    lam = 0.2
    ewma = growth_pct.ewm(alpha=lam, adjust=False).mean()
    mu = growth_pct.dropna().mean()
    sigma = growth_pct.dropna().std(ddof=1)
    se = sigma * np.sqrt(lam / (2 - lam))

    f, ax = dk.simple_fig(7.5, 4.6)
    ax.plot(all_days, growth_pct, color=dk.NEUTRAL, lw=0.9, alpha=0.7,
            label="Zuwachs an einem einzelnen Tag")
    ax.fill_between(all_days, mu - 3 * se, mu + 3 * se, color=dk.SERIES[0],
                    alpha=0.14, label="normaler Bereich")
    ax.plot(all_days, ewma, color=dk.SERIES[0], lw=2.2, label="geglätteter Verlauf")
    dk.simple_title(ax, f"Täglicher Zuwachs der Aufrufe bei {lead_handle}")
    ax.set_xlabel("Datum")
    ax.set_ylabel("Zuwachs gegenüber dem Vortag")
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5, decimals=2)
    n_out = int((growth_pct > mu + 3 * se).sum() + (growth_pct < mu - 3 * se).sum())
    dk.callout(ax, f"an {n_out} von {int(growth_pct.notna().sum())} Tagen lag der "
                   f"Zuwachs außerhalb des normalen Bereichs",
               xy=None, width=32,
               avoid=(mdates.date2num(all_days), growth_pct.values))
    dk.save_simple(f, "b_ewma_control_chart",
                   title=f"Daily tracked-view growth for {lead_handle}",
                   tables=["video_stats", "videos"], script=SCRIPT,
                   n=int(growth_pct.notna().sum()), date_range=WINDOW,
                   level="forensics", scope=str(lead_handle), n_unit="Tage",
                   derived_from="b_ewma_control_chart.png",
                   claim=f"{n_out} of {int(growth_pct.notna().sum())} days fall "
                         f"outside the mean +-3 EWMA standard errors",
                   note="lambda=0.2; band = process mean +- 3 x EWMA standard error. "
                        "Blackout week masked, not imputed")


# ------------------------------------------------------------ collector pulse

def collector_pulse():
    vs = dk.load("video_stats", columns=["observed_at"])
    daily = vs.groupby(vs["observed_at"].dt.floor("D")).size()
    full = pd.date_range(daily.index.min(), daily.index.max(), freq="D", tz="UTC")
    daily = daily.reindex(full, fill_value=0)
    gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                       parse_dates=["start", "end"])
    f, ax = dk.simple_fig(7.5, 4.4)
    for _, g in gaps.iterrows():
        ax.axvspan(g["start"], g["end"], color=dk.SERIES[1], alpha=0.16, lw=0)
    ax.fill_between(daily.index, daily.values, step="mid", color=dk.SERIES[0])
    dk.title_with_caveat(
        ax, "Wie viele Messungen wir pro Tag geschafft haben",
        "orange hinterlegt: die 91 Zeiträume, in denen deutlich weniger ankam "
        "als sonst")
    ax.set_xlabel("Datum")
    ax.set_ylabel("gespeicherte Messungen pro Tag")
    ax.set_ylim(0, float(daily.max()) * 1.20)
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    dk.callout(ax, "207 Stunden am Stück ohne Messung, 7.–15. August",
               xy=(BLACKOUT[0], float(daily.max()) * 0.45),
               xytext=(0.03, 0.62), width=26, va="top", coords="data")
    dk.save_simple(f, "gl_collector_pulse",
                   title="Daily video_stats throughput with flagged coverage gaps",
                   tables=["video_stats"], script=SCRIPT, n=int(daily.sum()),
                   date_range=WINDOW, level="global", n_unit="Messungen",
                   derived_from="gl_collector_pulse.png",
                   claim=f"{int(daily.sum()):,} samples over {len(daily)} days; "
                         f"91 flagged low-coverage runs; 207h blackout in August",
                   note="api_calls is empty, so throughput is the only available "
                        "collector-health proxy")


# ------------------------------------------- global inequality + sampling bias

def global_overview():
    gl = _import("02_global_overview")
    ch, feats, vids, vs, d, grp = gl.load()

    # --- inequality, split in two -----------------------------------------
    v = d["views"].dropna()
    v = v[v > 0].to_numpy(dtype=float)
    xs = np.sort(v)
    g_all, lo, hi = gl.gini_ci(xs)
    n_at_least = xs.size - np.arange(xs.size)

    f, ax = dk.simple_fig(7.5, 4.6)
    ax.plot(xs, n_at_least, color=dk.SERIES[0], lw=2.2)
    ax.set_xscale("log")
    ax.set_yscale("log")
    dk.simple_title(ax, "Wie viele der 22.315 Videos welche Aufrufzahl erreichten")
    ax.set_ylabel("Videos mit mindestens so vielen Aufrufen")
    dk.plain_ticks(ax, nticks=5)
    dk.log_label(ax, "x", "Aufrufe")
    med = float(np.median(xs))
    dk.callout(ax, f"die Hälfte liegt unter {dk.num(med)} Aufrufen; das größte "
                   f"Video kam auf {dk.num(xs.max())}",
               xy=(xs.max(), 1), width=34, avoid=(xs, n_at_least))
    dk.save_simple(f, "gl_inequality_1",
                   title="How many videos reached each view count, whole corpus",
                   tables=["video_stats", "videos"], script=SCRIPT, n=int(xs.size),
                   date_range=WINDOW, level="global", n_unit="Videos",
                   derived_from="gl_inequality.png",
                   claim=f"median {med:,.0f} views, maximum {xs.max():,.0f}",
                   note="latest observed view count per video; the Hill tail index "
                        "on the original is dropped, no plain-language form is worth "
                        "the space")

    cum = np.cumsum(xs) / xs.sum()
    p = np.arange(1, xs.size + 1) / xs.size
    top10 = 1 - cum[int(0.9 * len(cum))]
    f, ax = dk.simple_fig(7.5, 4.8)
    dk.hint(ax, *ax.plot([0, 1], [0, 1], color=dk.INK3, lw=1.2, ls="--"))
    dk.hint(ax, ax.annotate("wenn jedes Video gleich viele bekäme", xy=(0.55, 0.55),
                            xytext=(2, 6), textcoords="offset points", rotation=37,
                            rotation_mode="anchor", color=dk.INK3, fontsize=10,
                            ha="left", va="bottom"))
    ax.plot(np.r_[0, p], np.r_[0, cum], color=dk.SERIES[1], lw=2.4)
    ax.fill_between(np.r_[0, p], np.r_[0, cum], np.r_[0, p], color=dk.SERIES[1],
                    alpha=0.14)
    dk.simple_title(ax, "Wie ungleich sich die Aufrufe über alle Kanäle verteilen")
    ax.set_xlabel("Anteil der Videos, die meistgesehenen zuletzt")
    ax.set_ylabel("Anteil aller Aufrufe")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    dk.plain_ticks(ax, kind="pct", nticks=5)
    dk.callout(ax, f"die besten 10 % der Videos holen {dk.pct(top10)} "
                   f"aller Aufrufe", xy=None, xytext=(0.04, 0.97), width=32)
    dk.save_simple(f, "gl_inequality_2",
                   title="How unevenly views are shared across the whole corpus",
                   tables=["video_stats", "videos"], script=SCRIPT, n=int(xs.size),
                   date_range=WINDOW, level="global", n_unit="Videos",
                   derived_from="gl_inequality.png",
                   claim=f"top 10% of videos hold {top10:.1%} of all views "
                         f"(Gini {g_all:.3f}, 95% CI {lo:.3f}-{hi:.3f})",
                   note=f"Gini {g_all:.3f} (95% CI {lo:.3f}-{hi:.3f}, 2,000-resample "
                        f"bootstrap); the chart states the same concentration as a "
                        f"top-decile share")

    # --- sampling bias, split in two ---------------------------------------
    dd = d.dropna(subset=["published_at", "n_samples"]).copy()
    snap = pd.Timestamp("2026-09-12 13:44:47", tz="UTC")
    dd["age_d"] = (snap - dd["published_at"]).dt.total_seconds() / 86400
    dd = dd[dd["age_d"] > 0]

    f, ax = dk.simple_fig(7.5, 4.8)
    hb = ax.hexbin(dd["age_d"], dd["n_samples"], xscale="log", yscale="log",
                   gridsize=36, cmap=dk.SEQ, mincnt=1)
    cb = f.colorbar(hb, ax=ax, pad=0.015)
    cb.set_label("Videos an dieser Stelle", color=dk.INK2, fontsize=11)
    cb.ax.tick_params(labelsize=10, colors=dk.INK3)
    cb.locator = dk._MaxNLocator(nbins=4, integer=True)
    cb.update_ticks()
    dk.title_with_caveat(
        ax, "Ältere Videos haben wir viel seltener gemessen",
        "das ist unsere Messregel, keine Eigenschaft der Videos — und es "
        "verzerrt jeden Vergleich zwischen alt und neu")
    dk.plain_ticks(ax, nticks=5)
    dk.log_label(ax, "x", "Alter des Videos am Stichtag (Tage)")
    dk.log_label(ax, "y", "Messungen, die wir haben")
    dk.save_simple(f, "gl_sampling_bias_1",
                   title="Sampling density falls with video age",
                   tables=["video_stats", "videos"], script=SCRIPT, n=len(dd),
                   date_range=WINDOW, level="global", n_unit="Videos",
                   derived_from="gl_sampling_bias.png",
                   claim="samples per video falls with video age, by construction "
                         "of the polling tiers",
                   note="tiers: hot <=48h -> 5 min, warm <=30d -> 1 h, "
                        "cool <=180d -> 6 h, cold -> 24 h")

    order = ["hot", "warm", "cool", "cold"]
    german = {"hot": "alle 5 Minuten", "warm": "jede Stunde",
              "cool": "alle 6 Stunden", "cold": "einmal am Tag"}
    present = [t for t in order if t in set(dd["tier"])]
    f, ax = dk.simple_fig(7.5, 4.6)
    for i, t in enumerate(present):
        vv = np.sort(dd.loc[dd["tier"] == t, "n_samples"].to_numpy(dtype=float))
        ax.step(vv, np.arange(1, vv.size + 1) / vv.size, where="post",
                color=dk.SERIES[i], lw=2.0,
                label=f"{german[t]} ({dk.num(vv.size)} Videos)")
    ax.set_xscale("log")
    ax.set_ylim(0, 1)
    dk.simple_title(ax, "Wie oft wir ein Video gemessen haben, je nach Messtakt")
    ax.set_ylabel("Anteil der Videos bis zu diesem Wert")
    dk.plain_ticks(ax, axis="x", kind="log", nticks=5)
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5)
    dk.log_label(ax, "x", "Messungen pro Video")
    ax.legend(loc="upper left")
    dk.save_simple(f, "gl_sampling_bias_2",
                   title="Samples per video by polling tier",
                   tables=["video_stats", "videos"], script=SCRIPT, n=len(dd),
                   date_range=WINDOW, level="global", n_unit="Videos",
                   derived_from="gl_sampling_bias.png",
                   claim="samples-per-video distribution by polling tier, "
                         f"{', '.join(present)}",
                   note="tier names replaced by the polling interval they mean")


# ------------------------------------------------------------ delivery shape

def delivery_shape():
    t = pd.read_csv(dk.AUDIT / "global" / "delivery-shape" /
                    "channel_delivery_shape.csv")
    t = t.sort_values("med", ascending=False)
    corpus = float(t["corpus_longform_median_persistence"].iloc[0])
    show = t.head(10)
    f, ax = dk.simple_fig(7.5, 5.6)
    ypos = np.arange(len(show))[::-1]
    ax.barh(ypos, show["med"], color=dk.SERIES[0], height=0.62)
    ax.set_yticks(ypos, list(show["handle"]))
    ax.set_xlim(0, float(show["med"].max()) * 1.30)
    dk.title_with_caveat(
        ax, "Wo Aufrufe auch nach dem ersten Tag noch gleichmäßig weiterlaufen",
        "die 10 auffälligsten von 17 geprüften Kanälen — die Form allein sagt "
        "nichts über die Ursache")
    ax.set_xlabel("Tempo an Tag 2–7, im Verhältnis zu Tag 0–1")
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5)
    ax.grid(axis="y", visible=False)
    dk.refline(ax, corpus, f"üblich: {dk.num(corpus)}", axis="x", where=0.5)
    dk.callout(ax, f"bei {show['handle'].iloc[0]} laufen die Aufrufe in Woche 1 "
                   f"noch {dk.num(show['med'].iloc[0] / corpus)}× so schnell "
                   f"wie beim üblichen Video",
               xy=None, xytext=(0.30, 0.28), width=30, va="top")
    dk.save_simple(f, "gl_delivery_shape",
                   title="Per-channel view-delivery shape, top 10 of 17 screened",
                   tables=["video_stats", "videos", "channels"], script=SCRIPT,
                   n=int(t["n"].sum()), date_range=WINDOW, level="global",
                   n_unit="Videos", derived_from="gl_delivery_shape.png",
                   claim=f"median day-2-7 / day-0-1 view-rate ratio per channel; "
                         f"corpus long-form median {corpus:.4f}",
                   note="DESCRIPTIVE ONLY. The audit's position is that purchased "
                        "views and legitimate paid promotion are indistinguishable "
                        "in this data; the chart says what the shape is, not what "
                        "caused it. Original was a 4-panel composite with four lines "
                        "of prose inside the lower-left axes")


# --------------------------------------------------------------- topic shares

def topic_stream():
    doc = pd.read_csv(dk.AUDIT / "global" / "F1-text" / "cache" /
                      "nmf_doc_topics.csv", parse_dates=["published_at"])
    words = pd.read_csv(dk.AUDIT / "global" / "F1-text" / "cache" /
                        "nmf_topic_words.csv")
    lab = {int(r["topic"]): ", ".join(str(r["top_words"]).split(", ")[:3])
           for _, r in words.iterrows()}
    doc = doc.dropna(subset=["published_at"])
    doc["month"] = doc["published_at"].dt.tz_convert("UTC").dt.tz_localize(None) \
                                      .dt.to_period("M")
    share = (doc.groupby(["month", "topic"]).size().unstack("topic", fill_value=0))
    share = share.div(share.sum(axis=1), axis=0)
    keep = list(share.sum().nlargest(3).index)
    other = share.drop(columns=keep).sum(axis=1)
    x = share.index.to_timestamp()

    f, ax = dk.simple_fig(7.5, 4.8)
    ys = [share[k].to_numpy() for k in keep] + [other.to_numpy()]
    labels = [lab.get(int(k), str(k)) for k in keep] + ["alle übrigen Themen"]
    ax.stackplot(x, *ys, colors=[dk.SERIES[0], dk.SERIES[1], dk.SERIES[2],
                                 dk.NEUTRAL], labels=labels)
    dk.title_with_caveat(ax, "Worüber die Kanäle im Lauf der Zeit gesprochen haben",
                         "Anteil an allen Videos eines Monats, aus den "
                         "Transkripten geschätzt; die frühen Jahre stützen sich "
                         "auf sehr wenige Videos")
    ax.set_xlabel("Monat")
    ax.set_ylabel("Anteil der Videos")
    ax.set_xlim(x.min(), x.max())
    ax.set_ylim(0, 1)
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.22), ncols=2)
    dk.save_simple(f, "f1_nmf_topic_streamgraph",
                   title="Topic share over time, top 3 topics plus the rest",
                   tables=["transcripts", "videos"], script=SCRIPT, n=len(doc),
                   date_range=WINDOW, level="global", n_unit="Videos",
                   derived_from="f1_nmf_topic_streamgraph.png",
                   claim="monthly share of videos assigned to each of the 3 largest "
                         "NMF topics, everything else folded into one band",
                   note="NMF topic assignment from global/F1-text/cache/"
                        "nmf_doc_topics.csv, k=12; original was a centred "
                        "streamgraph of all 12 topics")


def main():
    dk.simple_style(lang="de")
    for name, fn in [("zero-views bug", zero_views),
                     ("decrements", decrements),
                     ("control charts", control_charts),
                     ("collector pulse", collector_pulse),
                     ("global overview", global_overview),
                     ("delivery shape", delivery_shape),
                     ("topic shares", topic_stream)]:
        print(f"  {name} ...", flush=True)
        fn()
    print(f"\nheadline figures -> {dk.SIMPLE_DIR}")


if __name__ == "__main__":
    main()
