"""Shared per-channel computation for the 47 channel reports.

The figure set is fixed here so that all 47 reports are directly comparable: the
batch scripts call `channel_pack(slug)`, get back every number they need plus the
eight mandatory figures, and spend their effort on the narrative instead of
re-inventing the charts.

Usage from a batch script:

    import sys; sys.path.insert(0, r"analysis/audit-2026-09-12/scripts")
    from ch_common import channel_pack, load_corpus
    corpus = load_corpus()                 # once per process, it is not cheap
    pack = channel_pack("spielundzeug", corpus, script="scripts/ch_batch1.py")

`pack` is a dict of plain Python / pandas values (see `channel_pack` docstring).
Figures are already saved and registered in manifest.csv by the time it returns.
"""
from __future__ import annotations

import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.patches import Patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

# The corpus-wide collector blackout. Masked out of every rate / velocity figure.
BLACKOUT = (pd.Timestamp("2026-08-07 00:00", tz="UTC"),
            pd.Timestamp("2026-08-15 14:00", tz="UTC"))
WINDOW = "2026-05-25..2026-09-12"


@dataclass
class Corpus:
    ch: pd.DataFrame
    feats: pd.DataFrame
    vids: pd.DataFrame
    last: pd.DataFrame          # per video: latest views/likes + sample counts
    vs_small: pd.DataFrame      # video_stats, only the columns we need
    titles: pd.DataFrame
    descs: pd.DataFrame
    thumbs: pd.DataFrame
    variants: pd.DataFrame
    cmeta: pd.DataFrame
    ccount: pd.DataFrame        # per video: comment + reply row counts (our coverage)
    gaps: pd.DataFrame
    corpus_like_rate: float
    corpus_cmt_rate: float


def load_corpus() -> Corpus:
    ch = dk.channel_map()
    feats = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    vids = dk.load("videos")
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vs = vs.sort_values(["video_id", "observed_at"])

    last = (vs.groupby("video_id", as_index=False)
              .agg(views=("views", "last"), likes=("likes", "last"),
                   n_samples=("video_id", "size"),
                   first_obs=("observed_at", "min"), last_obs=("observed_at", "max"),
                   likes_null=("likes", lambda s: float(s.isna().mean()))))

    cm = dk.load("comments", columns=["video_id", "reply_level"])
    ccount = (cm.assign(is_reply=(cm["reply_level"] == 1))
                .groupby("video_id", as_index=False)
                .agg(comment_rows=("reply_level", "size"), reply_rows=("is_reply", "sum")))
    del cm

    lastj = last.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id")
    lastj = lastj.merge(ccount, on="video_id", how="left")
    ok = lastj[(lastj["views"] > 0)]
    corpus_like_rate = float((ok["likes"] / ok["views"]).median())
    corpus_cmt_rate = float((ok["comment_rows"].fillna(0) / ok["views"]).median())

    return Corpus(
        ch=ch, feats=feats, vids=vids, last=last,
        vs_small=vs,
        titles=dk.load("video_titles"),
        descs=dk.load("video_descriptions", columns=["video_id", "first_seen_at"]),
        thumbs=dk.load("thumbnails", columns=["video_id", "phash", "first_seen_at"]),
        variants=dk.load("video_variants"),
        cmeta=dk.load("comments_meta"),
        ccount=ccount,
        gaps=pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                         parse_dates=["start", "end"]),
        corpus_like_rate=corpus_like_rate, corpus_cmt_rate=corpus_cmt_rate,
    )


def _mask_blackout(df: pd.DataFrame, col: str = "observed_at") -> pd.DataFrame:
    return df[~((df[col] >= BLACKOUT[0]) & (df[col] <= BLACKOUT[1]))]


def gini(x) -> float:
    x = np.sort(np.asarray(x, dtype=float))
    x = x[np.isfinite(x) & (x >= 0)]
    if x.size < 2 or x.sum() == 0:
        return float("nan")
    n = x.size
    return float((2 * np.arange(1, n + 1) - n - 1).dot(x) / (n * x.sum()))


def _save(f, slug, key, *, title, tables, script, n, handle, note=""):
    return dk.save(f, f"ch_{slug}_{key}", title=title, tables=tables, script=script,
                   n=n, date_range=WINDOW, level="channel", scope=handle, note=note)


# ------------------------------------------------------------------ the figures

def fig_archive(g, slug, handle, tracked_since, script):
    """Publication timeline over the channel's whole archive, tracking start marked."""
    pub = g["published_at"].dropna()
    if len(pub) < 2:
        return None, 0
    # Period arithmetic has no timezone, so drop to naive UTC on both sides rather
    # than let pandas warn and guess.
    m = pub.dt.tz_convert("UTC").dt.tz_localize(None).dt.to_period("M") \
           .value_counts().sort_index()
    idx = pd.period_range(m.index.min(), m.index.max(), freq="M")
    m = m.reindex(idx, fill_value=0)
    x = m.index.to_timestamp()
    tracked_since = tracked_since.tz_convert("UTC").tz_localize(None)
    f, ax = dk.fig(9.5, 3.4)
    pre = x < tracked_since
    ax.bar(x[pre], m.values[pre], width=24, color=dk.NEUTRAL,
           label="published before tracking began (growth never observed)")
    ax.bar(x[~pre], m.values[~pre], width=24, color=dk.SERIES[0],
           label="published while tracked")
    ax.axvline(tracked_since, color=dk.WARN, lw=1.4, ls="--")
    ax.annotate(f"tracking starts {tracked_since:%Y-%m-%d}", (tracked_since, ax.get_ylim()[1]),
                xytext=(4, -10), textcoords="offset points", color=dk.WARN, fontsize=7,
                va="top")
    ax.set_title(f"{handle} — uploads per month, full archive")
    ax.set_xlabel("publication month")
    ax.set_ylabel("videos published (count)")
    ax.legend(loc="upper left")
    return _save(f, slug, "archive", title=f"{handle}: uploads per month over the full archive",
                 tables=["videos"], script=script, n=len(pub), handle=handle), len(pub)


def fig_duration(g, slug, handle, script):
    d = g["duration_s"].dropna()
    null_rate = 1 - len(d) / max(len(g), 1)
    if len(d) < 10:
        return None, len(d), null_rate
    f, (a1, a2) = dk.fig(9.5, 3.4, ncols=2)
    a1.hist(d / 60, bins=40, color=dk.SERIES[0])
    a1.set_title("duration histogram")
    a1.set_xlabel("video duration (minutes)")
    a1.set_ylabel("videos (count)")
    xs = np.sort(d / 60)
    a2.step(xs, np.arange(1, len(xs) + 1) / len(xs), where="post", color=dk.SERIES[0])
    a2.set_xscale("log")
    a2.set_title("step-ECDF, log duration")
    a2.set_xlabel("video duration (minutes, log scale)")
    a2.set_ylabel("cumulative share of videos")
    f.suptitle(f"{handle} — duration, n={len(d)} of {len(g)} "
               f"({null_rate:.0%} of this channel's videos have a NULL duration_s)",
               color=dk.INK, fontsize=10, x=0.01, ha="left")
    return (_save(f, slug, "duration", title=f"{handle}: video-duration distribution",
                  tables=["videos"], script=script, n=len(d), handle=handle,
                  note=f"duration_s NULL for {null_rate:.1%} of this channel's videos"),
            len(d), null_rate)


def fig_viewtail(views, slug, handle, script):
    v = np.sort(np.asarray(views, dtype=float))
    v = v[np.isfinite(v) & (v > 0)]
    if v.size < 10:
        return None, v.size, float("nan")
    gi = gini(v)
    f, (a1, a2) = dk.fig(9.5, 3.6, ncols=2)
    # CCDF on log-log
    ccdf = 1 - np.arange(v.size) / v.size
    a1.loglog(v, ccdf, color=dk.SERIES[0], lw=1.6)
    a1.set_title("CCDF of views, log-log")
    a1.set_xlabel("views (latest observed, log scale)")
    a1.set_ylabel("P(views > x)")
    # Lorenz
    cum = np.cumsum(v) / v.sum()
    p = np.arange(1, v.size + 1) / v.size
    a2.plot([0, 1], [0, 1], color=dk.INK3, lw=1.0, ls="--", label="perfect equality")
    a2.plot(np.r_[0, p], np.r_[0, cum], color=dk.SERIES[1], lw=1.8,
            label=f"observed (Gini {gi:.3f})")
    a2.fill_between(np.r_[0, p], np.r_[0, cum], np.r_[0, p], color=dk.SERIES[1], alpha=0.15)
    a2.set_title("Lorenz curve of views")
    a2.set_xlabel("cumulative share of videos")
    a2.set_ylabel("cumulative share of views")
    a2.legend(loc="upper left")
    f.suptitle(f"{handle} — view concentration, n={v.size} videos with >0 views",
               color=dk.INK, fontsize=10, x=0.01, ha="left")
    return (_save(f, slug, "viewtail", title=f"{handle}: view tail (CCDF) and Lorenz curve",
                  tables=["video_stats", "videos"], script=script, n=v.size, handle=handle),
            v.size, gi)


def fig_growth(vs_g, slug, handle, script, top=12):
    """Small multiples of the most-densely-sampled videos, gap-masked."""
    cnt = vs_g.groupby("video_id").size().sort_values(ascending=False)
    pick = list(cnt.index[:top])
    if not pick:
        return None, 0
    rows = int(np.ceil(len(pick) / 4))
    # constrained layout: without it the panel titles collide with the tick labels of
    # the row above (reported by three of the four channel-report batches).
    f, axes = dk.grid_fig(rows, 4, w=2.7, h=2.1, layout="constrained")
    axes = np.asarray(axes).ravel()
    for ax, vid in zip(axes, pick):
        s = _mask_blackout(vs_g[vs_g["video_id"] == vid]).dropna(subset=["views"])
        if len(s) < 2:
            ax.set_axis_off()
            continue
        hrs = (s["observed_at"] - s["observed_at"].min()).dt.total_seconds() / 3600
        ax.plot(hrs, s["views"], color=dk.SERIES[0], lw=1.3)
        ax.set_title(f"{vid}  n={len(s)}", fontsize=6.6, pad=2.5)
        ax.tick_params(labelsize=5.8)
        ax.ticklabel_format(axis="y", style="plain")
    for ax in axes[len(pick):]:
        ax.set_axis_off()
    f.supxlabel("hours since our first sample of that video", color=dk.INK2, fontsize=8)
    f.supylabel("views (count)", color=dk.INK2, fontsize=8)
    f.suptitle(f"{handle} — view trajectories, {len(pick)} most-sampled videos "
               f"(2026-08-07..08-15 blackout masked out)",
               color=dk.INK, fontsize=10, x=0.01, ha="left")
    return _save(f, slug, "growth", title=f"{handle}: view trajectories of the most-sampled videos",
                 tables=["video_stats"], script=script, n=int(cnt[pick].sum()), handle=handle,
                 note="207h collector blackout 2026-08-07..08-15 removed before plotting"), len(pick)


def fig_velocity(vs_g, slug, handle, script):
    """View-rate distribution across the channel, and the median decay shape."""
    s = _mask_blackout(vs_g).dropna(subset=["views"]).sort_values(["video_id", "observed_at"])
    d = s.groupby("video_id").agg(
        dv=("views", lambda x: x.iloc[-1] - x.iloc[0]),
        dt=("observed_at", lambda x: (x.iloc[-1] - x.iloc[0]).total_seconds() / 86400),
        n=("views", "size"))
    d = d[(d["n"] >= 5) & (d["dt"] > 0.5)]
    if len(d) < 10:
        return None, len(d)
    rate = (d["dv"] / d["dt"]).clip(lower=0)
    rate = rate[rate > 0]
    f, (a1, a2) = dk.fig(9.5, 3.4, ncols=2)
    a1.hist(np.log10(rate), bins=30, color=dk.SERIES[0])
    a1.set_title("observed view-rate per video")
    a1.set_xlabel("log10 views per day (over our observation span)")
    a1.set_ylabel("videos (count)")
    # Median decay shape on a SHARED calendar grid. An earlier version built a
    # per-video grid of 40 points spanning min(observed span, 30 d) and then plotted
    # every curve against a common 0-30 day axis, which stretched a 3-day series
    # across 30 days and produced an implausible cliff for short-tracked channels
    # (reported by the batch-3 agent). Now each video contributes only to the days it
    # was actually observed, and the panel states how many videos back each day.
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
        iv[GRID > t[-1]] = np.nan            # never extrapolate past what we observed
        dr = np.diff(iv) / np.diff(GRID)
        if not np.isfinite(dr[0]) or dr[0] <= 0:
            continue
        curves.append(dr / dr[0])
    if curves:
        arr = np.vstack(curves)
        gx = GRID[:-1]
        support = np.isfinite(arr).sum(axis=0)
        keep = support >= max(5, int(0.1 * len(curves)))   # don't plot 1-video medians
        med = np.nanmedian(arr, axis=0)
        q1, q3 = np.nanpercentile(arr, [25, 75], axis=0)
        a2.fill_between(gx[keep], q1[keep], q3[keep], color=dk.SERIES[1], alpha=0.2,
                        label="IQR across videos")
        a2.plot(gx[keep], med[keep], color=dk.SERIES[1], lw=1.8, label="median")
        a2.set_yscale("log")
        a2.legend(loc="upper right", fontsize=7)
        nmax = int(support.max())
        nmin = int(support[keep].min()) if keep.any() else 0
        a2.set_title(f"decay of view-rate, n={len(curves)} videos "
                     f"({nmax} at day 0, {nmin} at the right edge)", fontsize=9)
    else:
        a2.set_title("decay of view-rate: n too small", fontsize=9)
    a2.set_xlabel("days since our first sample (only observed days contribute)")
    a2.set_ylabel("view-rate / its own day-0 value")
    f.suptitle(f"{handle} — view velocity (blackout masked)", color=dk.INK, fontsize=10,
               x=0.01, ha="left")
    return _save(f, slug, "velocity", title=f"{handle}: view-rate distribution and decay shape",
                 tables=["video_stats"], script=script, n=len(d), handle=handle,
                 note="rate measured over our observation span, not the video's lifetime"), len(d)


def fig_cadence(g, slug, handle, script):
    pub = g["published_at"].dropna()
    if len(pub) < 20:
        return None, len(pub)
    h = np.zeros((7, 24), dtype=int)
    for t in pub:
        h[t.weekday(), t.hour] += 1
    f, ax = dk.fig(9.5, 3.0)
    im = ax.imshow(h, aspect="auto", cmap=dk.SEQ, origin="upper")
    ax.set_yticks(range(7), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    ax.set_xticks(range(0, 24, 2), [f"{i:02d}" for i in range(0, 24, 2)])
    ax.set_xlabel("publish hour (UTC, from videos.published_at)")
    ax.set_ylabel("weekday")
    ax.set_title(f"{handle} — publishing rhythm, n={len(pub)} videos, full archive")
    ax.grid(False)
    cb = f.colorbar(im, ax=ax, pad=0.01)
    cb.set_label("videos published (count)", color=dk.INK2, fontsize=8)
    cb.ax.tick_params(labelsize=7, colors=dk.INK3)
    return _save(f, slug, "cadence", title=f"{handle}: publishing weekday x hour heatmap",
                 tables=["videos"], script=script, n=len(pub), handle=handle,
                 note="UTC; YouTube reports publishDate in UTC, local time not recoverable"), len(pub)


def fig_engagement(d, slug, handle, script, corpus_like, corpus_cmt):
    """like-rate and comment-rate vs views, 2-D density, channel vs corpus median."""
    d = d[(d["views"] > 0)]
    if len(d) < 20:
        return None, len(d), (np.nan, np.nan)
    lr = (d["likes"] / d["views"]).replace([np.inf, -np.inf], np.nan)
    cr = (d["comment_rows"].fillna(0) / d["views"]).replace([np.inf, -np.inf], np.nan)
    f, (a1, a2) = dk.fig(9.8, 3.8, ncols=2)
    for ax, y, med, cmed, lab in (
            (a1, lr, np.nanmedian(lr), corpus_like, "likes / views"),
            (a2, cr, np.nanmedian(cr), corpus_cmt, "fetched comment rows / views")):
        m = np.isfinite(y) & (y > 0)
        if m.sum() >= 10:
            ax.hexbin(d["views"][m], y[m], xscale="log", yscale="log",
                      gridsize=24, cmap=dk.SEQ, mincnt=1)
        ax.axhline(med, color=dk.SERIES[1], lw=1.4,
                   label=f"this channel median {med:.4f}")
        ax.axhline(cmed, color=dk.INK3, lw=1.2, ls="--",
                   label=f"corpus median {cmed:.4f}")
        ax.set_xlabel("views (latest observed, log scale)")
        ax.set_ylabel(f"{lab} (log scale)")
        ax.set_title(lab)
        ax.legend(loc="lower left", fontsize=7)
    f.suptitle(f"{handle} — engagement ratios, n={len(d)} videos. Comment rows are OUR "
               f"fetch coverage, not YouTube's comment counter.",
               color=dk.INK, fontsize=9.5, x=0.01, ha="left")
    return (_save(f, slug, "engagement", title=f"{handle}: engagement ratios vs views",
                  tables=["video_stats", "comments", "videos"], script=script,
                  n=len(d), handle=handle,
                  note="video_stats.comments is 100% NULL; comment counts are fetched-row counts"),
            len(d), (float(np.nanmedian(lr)), float(np.nanmedian(cr))))


def fig_edits(g, slug, handle, script, titles, thumbs, descs, variants, tracked_since):
    """Title/description/thumbnail edit history, A/B rotation separated out."""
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
    # An "edit" is a second distinct title on a video NOT under A/B rotation; a video
    # with multiple variants was being rotated by YouTube, which is not the creator
    # editing anything.
    edited = multi_t - ab_ids
    rotated = multi_t & ab_ids

    # Publish -> edit lag is only interpretable for videos published AFTER tracking
    # began. For an archive video our first title observation is the onboarding
    # backfill, not the publication, so the "lag" would just be the video's age and
    # would say nothing about when the creator edited it. Those are excluded and
    # counted separately.
    pub = g.set_index("id")["published_at"]
    lags, archive_excluded = [], 0
    for vid in edited:
        p = pub.get(vid)
        if pd.isna(p):
            continue
        if p < tracked_since:
            archive_excluded += 1
            continue
        fs = t[t["video_id"] == vid]["first_seen_at"].sort_values()
        for ts in fs.iloc[1:]:
            lags.append((ts - p).total_seconds() / 86400)
    lags = np.array([x for x in lags if np.isfinite(x)])

    f, (a1, a2) = dk.fig(9.8, 3.4, ncols=2)
    cats = ["titles >1", "descriptions >1", "thumbnails >1", "A/B rotated"]
    vals = [len(multi_t), int((n_de > 1).sum()), int((n_th > 1).sum()), len(ab_ids)]
    a1.barh(cats, vals, color=[dk.SERIES[0], dk.SERIES[0], dk.SERIES[0], dk.SERIES[2]])
    for i, v in enumerate(vals):
        a1.annotate(f"{v}", (v, i), xytext=(4, 0), textcoords="offset points",
                    va="center", color=dk.INK2, fontsize=8)
    a1.set_xlabel(f"videos (count, of {len(g)} tracked)")
    a1.set_title("history-table churn")
    if lags.size >= 5:
        pos = lags[lags > 0]
        if pos.size >= 5:
            a2.hist(np.log10(pos + 1e-3), bins=24, color=dk.SERIES[1])
            a2.set_xlabel("log10 days between publication and the title change")
            a2.set_ylabel("title changes (count)")
            a2.set_title(f"publish to title-change lag, n={pos.size}")
        else:
            a2.set_axis_off()
    else:
        a2.text(0.5, 0.5, f"n too small (n={lags.size} title changes on videos\n"
                          f"published after tracking began; {archive_excluded} archive\n"
                          f"videos excluded — their lag is unobservable)",
                ha="center", va="center",
                color=dk.INK3, transform=a2.transAxes, fontsize=8)
        a2.set_axis_off()
    f.suptitle(f"{handle} — editorial churn. {len(edited)} videos re-titled outside A/B "
               f"rotation, {len(rotated)} re-titled while YouTube rotated variants.",
               color=dk.INK, fontsize=9.5, x=0.01, ha="left")
    fp = _save(f, slug, "edits", title=f"{handle}: title/description/thumbnail edit history",
               tables=["video_titles", "video_descriptions", "thumbnails", "video_variants"],
               script=script, n=len(g), handle=handle,
               note="append-on-change history tables; A/B rotation is YouTube serving "
                    "bundles, not the creator editing; edit lag only for post-tracking uploads")
    return fp, {"videos": len(g), "multi_title": len(multi_t), "edited_not_ab": len(edited),
                "retitled_while_ab": len(rotated), "ab_rotated": len(ab_ids),
                "multi_desc": int((n_de > 1).sum()), "multi_thumb": int((n_th > 1).sum()),
                "median_lag_days": float(np.median(lags)) if lags.size else float("nan"),
                "n_title_changes_with_lag": int(lags.size),
                "archive_edits_lag_unobservable": archive_excluded}


def channel_pack(slug, corpus: Corpus, script: str):
    """Compute + plot everything the spec requires for one channel.

    Returns a dict with:
      meta      identity row (handle, id, subs, cohort, group memberships, ...)
      stats     the numbers the report body needs (gini, medians, edit counts, coverage)
      outliers  DataFrame of within-channel robust-z engagement outliers
      figures   {key: path or None}
      gates     {key: reason} for anything skipped on a minimum-N gate
    """
    row = corpus.feats[corpus.feats["slug"] == slug]
    if not len(row):
        raise KeyError(f"unknown slug {slug!r}")
    r = row.iloc[0]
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

    figs, gates = {}, {}

    figs["archive"], n_pub = fig_archive(g, slug, handle, tracked_since, script)
    if figs["archive"] is None:
        gates["archive"] = f"n too small (n={n_pub} videos with a publication date)"

    figs["duration"], n_dur, dur_null = fig_duration(g, slug, handle, script)
    if figs["duration"] is None:
        gates["duration"] = f"n too small (n={n_dur} videos with a non-NULL duration_s)"

    figs["viewtail"], n_v, gi = fig_viewtail(d["views"], slug, handle, script)
    if figs["viewtail"] is None:
        gates["viewtail"] = f"n too small (n={n_v} videos with >0 observed views)"

    figs["growth"], n_g = fig_growth(vs_g, slug, handle, script)
    if figs["growth"] is None:
        gates["growth"] = "n too small (no video with >=2 samples outside the blackout)"

    figs["velocity"], n_vel = fig_velocity(vs_g, slug, handle, script)
    if figs["velocity"] is None:
        gates["velocity"] = (f"n too small (n={n_vel} videos with >=5 samples over "
                             f">0.5 d outside the blackout)")

    figs["cadence"], n_cad = fig_cadence(g, slug, handle, script)
    if figs["cadence"] is None:
        gates["cadence"] = f"n too small (n={n_cad} videos with a publication date; need 20)"

    figs["engagement"], n_eng, meds = fig_engagement(
        d, slug, handle, script, corpus.corpus_like_rate, corpus.corpus_cmt_rate)
    if figs["engagement"] is None:
        gates["engagement"] = f"n too small (n={n_eng} videos with >0 views; need 20)"

    figs["edits"], edit_stats = fig_edits(g, slug, handle, script, corpus.titles,
                                          corpus.thumbs, corpus.descs, corpus.variants,
                                          tracked_since)

    # Within-channel robust-z engagement outliers.
    dd = d[d["views"] > 0].copy()
    tcanon = (corpus.titles[corpus.titles["video_id"].isin(ids)]
              .sort_values(["video_id", "observation_n"])
              .groupby("video_id", as_index=False).last()[["video_id", "title"]])
    dd = dd.merge(tcanon, on="video_id", how="left")
    dd["like_rate"] = dd["likes"] / dd["views"]
    dd["cmt_rate"] = dd["comment_rows"].fillna(0) / dd["views"]
    dd["reply_rate"] = (dd["reply_rows"].fillna(0) /
                        dd["comment_rows"].replace(0, np.nan))
    out = []
    for col in ["like_rate", "cmt_rate", "reply_rate"]:
        sub = dd[np.isfinite(dd[col])]
        if len(sub) < 20:
            gates[f"outlier_{col}"] = f"n too small (n={len(sub)}; need 20)"
            continue
        z = dk.robust_z(sub[col].to_numpy())
        s = sub.assign(metric=col, z=z)
        out.append(s.loc[np.abs(z) >= 3.5,
                         ["video_id", "title", "views", col, "metric", "z"]]
                   .rename(columns={col: "value"}))
    outliers = (pd.concat(out, ignore_index=True).sort_values("z", key=np.abs,
                                                              ascending=False)
                if out else pd.DataFrame(columns=["video_id", "title", "views", "value",
                                                  "metric", "z"]))

    # Coverage for this channel.
    days = vs_g["observed_at"].dt.floor("D").nunique()
    win_days = (corpus.vs_small["observed_at"].max().floor("D") -
                tracked_since.floor("D")).days + 1
    cm_g = corpus.cmeta[corpus.cmeta["video_id"].isin(ids)]

    stats = {
        "channel_id": cid, "handle": handle, "title": r["title"],
        "tracked_since": tracked_since, "cohort": r["grp_cohort"],
        "subscribers": r["subscribers"], "videos": int(r["videos"]),
        "shorts": int(r["shorts"]), "shorts_share": float(r["shorts_share"]),
        "livestreams": int(r["livestreams"]),
        "livestream_share": float(r["livestream_share"]),
        "uploads_per_week": float(r["uploads_per_week"]),
        "median_duration_s": r["median_duration_s"],
        "duration_null_rate": dur_null,
        "median_views": r["median_views"],
        "gini_views": gi, "n_videos_with_views": n_v,
        "like_rate_median": meds[0], "cmt_rate_median": meds[1],
        "corpus_like_rate_median": corpus.corpus_like_rate,
        "corpus_cmt_rate_median": corpus.corpus_cmt_rate,
        "stats_samples": int(len(vs_g)),
        "samples_per_video": float(len(vs_g) / max(len(g), 1)),
        "days_with_samples": int(days), "days_in_window": int(win_days),
        "day_coverage": float(days / win_days) if win_days else np.nan,
        "likes_null_rate": float(vs_g["likes"].isna().mean()) if len(vs_g) else np.nan,
        "tier_counts": dict(g["tier"].value_counts()),
        "comments_fetched": int(cm_g["total_fetched"].sum()) if len(cm_g) else 0,
        "comments_disabled": int(cm_g["comments_disabled"].sum()) if len(cm_g) else 0,
        "groups": {k: r[k] for k in ["grp_size", "grp_format", "grp_cadence",
                                     "grp_livestream", "grp_sponsor", "grp_cohort"]},
        **{f"edit_{k}": v for k, v in edit_stats.items()},
    }
    return {"meta": r.to_dict(), "stats": stats, "outliers": outliers,
            "figures": figs, "gates": gates}
