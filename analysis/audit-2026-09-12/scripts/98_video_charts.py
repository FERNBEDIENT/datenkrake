"""Video level of the coverage set: `vx_<video_id>_<kind>`, a small page per video.

A video does NOT get one chart per scalar. Naively, 22,410 videos x ~90 video-level
metrics is two million PNGs, which is a denial-of-service on the reader and on the
disk (CHART_COVERAGE_BRIEF.md section 2). A scalar belongs on a distribution chart
across videos, where a reader can see where this video sits; the video level is
only for what a video has that a distribution cannot show -- its own path over
time, and the shape of its own runtime.

Five charts, each drawn only where that video actually has the data, each carrying
its CHANNEL's value as the reference line:

  vx_<id>_aufrufe      its own view curve            >= 20 of its own samples
  vx_<id>_likes        its own like curve            >= 20 samples WITH a like count
  vx_<id>_wiedergabe   where in its runtime it is replayed most >= 20 heatmap markers
  vx_<id>_werbung      where the sponsor blocks sit  >= 1 ad segment
  vx_<id>_kommentare   comments that ARRIVED while we watched, >= 20 of them

The comment chart leaves out every comment first seen within 24 hours of that
video's first comment fetch. That first fetch is the backlog -- a video's whole
comment history landing on one day -- and drawing it made every page's comment
chart one tall spike on the day we started looking, which reads as "everyone
commented on 29 May" and is a statement about the collector, not the audience.

## The selection rule, stated

Which videos get a page is a rule, not a judgement -- "the most interesting" is a
rule you cannot state and therefore cannot defend. The candidate set is the union
of every video that has data no distribution can show:

  A  a most-replayed heatmap with at least 20 markers
  B  a language-model analysis
  C  at least one sponsor segment
  D  the top 20 by latest view count within its channel

and then, because that union is 2,991 videos and five charts each would be 15,000
figures, each chart kind is capped at the top K by latest view count WITHIN each
channel. (The brief's own arithmetic -- 1,988 + 890 + 785 + 20 x 47 -- counts rows;
set C is 418 here, because 367 of the 785 `video_ad_segments` rows hold an empty
segment list, which is "looked and found nothing", not a sponsor block.)

K is not picked by eye either: it is the largest K from 1 to 20 whose
resulting figure count fits `--budget` (default 1,900, which lands the whole
three-level set inside the brief's 1,500-3,000 band). The chosen K, the resulting
N, and the band arithmetic are printed and go into COVERAGE.md.

`vx_*_werbung` is exempt from the cap: 418 videos have a sponsor segment, and a
sponsor block's position inside one particular video appears nowhere else in the
set.

Usage:
  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/98_video_charts.py
      [--budget N]  [--k K]  [--only vid1,vid2]  [--dry-run]
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import traceback
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

import dataclasses  # noqa: E402

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import cx_registry as reg  # noqa: E402
import dk  # noqa: E402

SCRIPT = "scripts/98_video_charts.py"
REFS = cx.CACHE / "corpus_refs.json"
PLAN_OUT = cx.AUDIT / "data-snapshot" / "video_selection.csv"

MIN_SAMPLES = cx.N_DIST     # samples of its own before a curve is worth drawing
MIN_MARKERS = cx.N_DIST
MIN_COMMENTS = cx.N_DIST
BACKLOG = pd.Timedelta(hours=24)    # after a video's first comment fetch


# ------------------------------------------------------------ the candidate set

def candidates(ctx) -> pd.DataFrame:
    """The union set A|B|C|D, with the columns the cap and the gates need."""
    vl = ctx.vl
    hm = ctx.heatmap_per.set_index("video_id")
    ads = ctx.ad_segments.groupby("video_id").size()
    llm = set(ctx.table("analysis_llm_video")["video_id"])
    arrivals = comment_arrivals(ctx)
    cpv = arrivals.groupby("video_id").size()

    a = set(hm.index[hm["n_markers"] >= MIN_MARKERS])
    b = set(llm)
    c = set(ads.index)
    d = set(vl.sort_values("views", ascending=False)
            .groupby("channel_id").head(20).index)
    sel = sorted(a | b | c | d)

    out = pd.DataFrame(index=pd.Index(sel, name="video_id"))
    out["channel_id"] = vl["channel_id"].reindex(sel).to_numpy()
    out["views"] = vl["views"].reindex(sel).to_numpy()
    out["n_samples"] = vl["n_samples"].reindex(sel).fillna(0).to_numpy()
    # Likes are gated on NON-NULL like samples, the same test `draw` applies. The
    # first run planned likes on the view-sample count and reserved 183 slots of
    # the budget for curves that then failed the draw-time gate.
    out["n_like_samples"] = ((vl["n_samples"] - vl["n_likes_null"])
                             .reindex(sel).fillna(0).to_numpy())
    out["n_markers"] = hm["n_markers"].reindex(sel).fillna(0).to_numpy()
    out["n_ads"] = ads.reindex(sel).fillna(0).to_numpy()
    out["n_comments"] = cpv.reindex(sel).fillna(0).to_numpy()
    out["in_A_heatmap"] = out.index.isin(a)
    out["in_B_llm"] = out.index.isin(b)
    out["in_C_ads"] = out.index.isin(c)
    out["in_D_top20"] = out.index.isin(d)
    # Rank within the channel by latest view count -- the cap's only input.
    out["rank_in_channel"] = (out.groupby("channel_id")["views"]
                              .rank(ascending=False, method="first"))
    return out


def comment_arrivals(ctx) -> pd.DataFrame:
    """Comments first seen more than 24 h after that video's first comment fetch."""
    c = ctx.comments[["video_id", "first_seen_at"]]
    first = c.groupby("video_id")["first_seen_at"].transform("min")
    return c[c["first_seen_at"] > first + BACKLOG]


def plan_for(cand: pd.DataFrame, k: int) -> dict[str, pd.Index]:
    """Which videos each chart kind covers at cap K."""
    cap = cand["rank_in_channel"] <= k
    return {
        "aufrufe": cand.index[cap & (cand["n_samples"] >= MIN_SAMPLES)],
        "likes": cand.index[cap & (cand["n_like_samples"] >= MIN_SAMPLES)],
        "wiedergabe": cand.index[cap & (cand["n_markers"] >= MIN_MARKERS)],
        "kommentare": cand.index[cap & (cand["n_comments"] >= MIN_COMMENTS)],
        # No cap: a sponsor block's place in one video is nowhere else in the set.
        "werbung": cand.index[cand["n_ads"] >= 1],
    }


def choose_k(cand: pd.DataFrame, budget: int) -> tuple[int, dict]:
    """The largest cap that fits the budget. A stated rule, not a judgement."""
    best_k, best_plan = 1, plan_for(cand, 1)
    for k in range(1, 21):
        pl = plan_for(cand, k)
        if sum(len(v) for v in pl.values()) <= budget:
            best_k, best_plan = k, pl
        else:
            break
    return best_k, best_plan


# ---------------------------------------------------------------- the renderers

def draw(rl, ctx, spec_by_id, refs, kind, vid, cand_row, series, comments, hm,
         ads, ch_ref, handle, title=""):
    """One video-level figure. Returns True when something was drawn."""
    if kind in ("aufrufe", "likes"):
        col = "views" if kind == "aufrufe" else "likes"
        mid = ("video_stats__views_over_time" if kind == "aufrufe"
               else "video_stats__likes_over_time")
        s = series.loc[series["video_id"] == vid, ["h", col]].dropna()
        if len(s) < MIN_SAMPLES:
            return False
        p = pd.DataFrame({"h": s["h"].to_numpy(),
                          "value": s[col].to_numpy(dtype="float64")})
        env = rl.Env(spec=spec_by_id[mid], name=f"vx_{vid}_{kind}", level="video",
                     scope=vid, ref=ch_ref.get(mid, {}), n_unit="Messpunkte",
                     script=SCRIPT,
                     note=f"Kanal: {handle}", display=title)
        rl.render("trajectory", env, p)
        return True

    if kind == "wiedergabe":
        mid = "video_heatmap__retention_profile"
        sub = hm[hm["video_id"] == vid]
        if len(sub) < MIN_MARKERS:
            return False
        p = pd.DataFrame({"pos": sub["pos"].to_numpy(),
                          "value": sub["value"].to_numpy()},
                         index=pd.Index([vid] * len(sub)))
        env = rl.Env(spec=spec_by_id[mid], name=f"vx_{vid}_wiedergabe",
                     level="video", scope=vid, ref=ch_ref.get(mid, {}),
                     n_unit="Abschnitte", script=SCRIPT, note=f"Kanal: {handle}",
                     display=title)
        rl.render("position", env, p)
        return True

    if kind == "werbung":
        mid = "video_ad_segments__position_density"
        sub = ads[ads["video_id"] == vid]
        if sub.empty or sub["start_pct"].isna().all():
            return False
        p = pd.DataFrame({"pos": sub["start_pct"].to_numpy(),
                          "end": sub["end_pct"].to_numpy(), "w": 1.0},
                         index=pd.Index([vid] * len(sub))).dropna(subset=["pos"])
        if p.empty:
            return False
        env = rl.Env(spec=spec_by_id[mid], name=f"vx_{vid}_werbung", level="video",
                     scope=vid, ref=ch_ref.get(mid, {}), n_unit="Werbeblöcke",
                     script=SCRIPT, note=f"Kanal: {handle}", display=title)
        rl.render("position", env, p)
        return True

    if kind == "kommentare":
        mid = "comments__first_seen_at"
        sub = comments.loc[comments["video_id"] == vid, ["first_seen_at"]]
        if len(sub) < MIN_COMMENTS:
            return False
        p = pd.DataFrame({"t": sub["first_seen_at"].to_numpy(),
                          "channel_id": cand_row["channel_id"]})
        # Our tracking window is under 120 days, so the timeline renderer always
        # buckets this per day -- the same unit the channel reference is in.
        spec = dataclasses.replace(
            spec_by_id[mid], label="Neue Kommentare, während wir zusahen",
            caveat=(cx.CAV_COMMENTS + " Ohne die Kommentare der ersten 24 "
                    "Stunden nach unserem ersten Abruf: das ist der Bestand, "
                    "nicht der Zugang."))
        env = rl.Env(spec=spec, name=f"vx_{vid}_kommentare",
                     level="video", scope=vid, ref=ch_ref.get(mid, {}),
                     n_unit="Kommentare", script=SCRIPT, note=f"Kanal: {handle}",
                     display=title)
        rl.render("timeline", env, p)
        return True
    return False


# ---------------------------------------------------- the channel's own reference

def channel_refs(rl, ctx, spec_by_id) -> dict:
    """Per channel, what a video chart compares itself against.

    A video-level chart carries ITS CHANNEL's value, not the corpus's (brief
    section 3). Each reference is on the same basis as the chart it goes on:

      growth curves   the channel's median gain PER DAY, over the hours we were
                      watching (blackout excluded) -- the curve's reference line
                      is that rate times this video's own days
      replay curve    the channel's mean shape
      sponsor bands   the channel's median block start, and its share curve
      comments        the channel's median new comments per day per video,
                      counted the same way as the chart: backlog excluded
    """
    out: dict = {}
    vl = ctx.vl
    span_ok = vl["span_h"] > 24
    likes_pd = pd.Series(np.where(span_ok, (vl["likes"] - vl["likes_first"])
                                  / vl["span_h"] * 24, np.nan), index=vl.index)
    for mid, series in (("video_stats__views_over_time", vl["views_per_day"]),
                        ("video_stats__likes_over_time", likes_pd)):
        med = series.groupby(vl["channel_id"]).median()
        for cid, v in med.items():
            if pd.notna(v):
                out.setdefault(str(cid), {})[mid] = {"per_day_p50": float(v)}

    for mid in ("video_heatmap__retention_profile",
                "video_ad_segments__position_density"):
        spec = spec_by_id.get(mid)
        if spec is None:
            continue
        p = spec.fetch(ctx)
        for cid, grp in p.groupby("channel_id"):
            out.setdefault(str(cid), {})[mid] = rl.reference("position", grp)

    arr = comment_arrivals(ctx)
    if len(arr):
        days = (arr.groupby("video_id")["first_seen_at"]
                .agg(lambda t: max((t.max() - t.min()).total_seconds() / 86400.0,
                                   1.0)))
        rate = arr.groupby("video_id").size() / days
        med = rate.groupby(ctx.v2ch.reindex(rate.index).to_numpy()).median()
        for cid, v in med.items():
            if pd.notna(v):
                out.setdefault(str(cid), {})["comments__first_seen_at"] = {
                    "mean_per_bucket": float(v)}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--budget", type=int, default=1900,
                    help="maximum video-level figures; the cap K is derived from it")
    ap.add_argument("--k", type=int, default=0, help="force the per-channel cap")
    ap.add_argument("--only", default="")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    dk.simple_style(lang="de")
    rl = cx.load_render_lib()
    ctx = cx.Ctx()
    spec_by_id = {m.id: m for m in reg.build(ctx)}

    cand = candidates(ctx)
    k, plan = (args.k, plan_for(cand, args.k)) if args.k else \
        choose_k(cand, args.budget)
    total = sum(len(v) for v in plan.values())
    print(f"candidate set: {len(cand)} videos "
          f"(A Wiedergabekurve {int(cand['in_A_heatmap'].sum())}, "
          f"B Sprachmodell {int(cand['in_B_llm'].sum())}, "
          f"C Werbeblock {int(cand['in_C_ads'].sum())}, "
          f"D Top 20 je Kanal {int(cand['in_D_top20'].sum())})")
    print(f"cap K = {k} videos per channel (budget {args.budget}) -> "
          f"{total} figures")
    for kind, idx in plan.items():
        print(f"  {kind:<12} {len(idx):>5}")

    cand.assign(**{f"plan_{kk}": cand.index.isin(vv)
                   for kk, vv in plan.items()}).to_csv(PLAN_OUT,
                                                       encoding="utf-8")
    print(f"selection written -> {PLAN_OUT}")
    if args.dry_run:
        return

    need = sorted(set().union(*plan.values()))
    if args.only:
        keep = {s.strip() for s in args.only.split(",") if s.strip()}
        need = [v for v in need if v in keep]
        plan = {kk: vv[vv.isin(need)] for kk, vv in plan.items()}

    print("loading the per-video series ...")
    series = ctx.video_series(
        sorted(set(plan["aufrufe"]) | set(plan["likes"])))
    hm = ctx.heatmap
    hm = hm[hm["video_id"].isin(set(plan["wiedergabe"]))]
    ads = ctx.ad_segments[ctx.ad_segments["video_id"].isin(set(plan["werbung"]))]
    arrivals = comment_arrivals(ctx)
    comments = arrivals[arrivals["video_id"].isin(set(plan["kommentare"]))]
    refs = channel_refs(rl, ctx, spec_by_id)
    handle_of = ctx.handle_of
    print(f"  {len(series)} samples, {len(hm)} markers, {len(ads)} ad segments, "
          f"{len(comments)} comments")

    made, failed = 0, []
    t0 = time.time()
    for i, vid in enumerate(need, 1):
        row = cand.loc[vid]
        cid = str(row["channel_id"])
        ch_ref = refs.get(cid, {})
        handle = str(handle_of.get(cid, cid))
        # Short enough that "<title>: <quantity> dieses Videos" stays inside the
        # 80-character headline limit for most quantities; headline() falls back
        # to the quantity alone when it does not.
        raw = str(ctx.title_of.get(vid, "") or "")
        title = (raw[:38].rstrip() + " …") if len(raw) > 40 else raw
        for kind, idx in plan.items():
            if vid not in idx:
                continue
            try:
                if draw(rl, ctx, spec_by_id, refs, kind, vid, row, series,
                        comments, hm, ads, ch_ref, handle, title):
                    made += 1
            except Exception as exc:              # noqa: BLE001
                failed.append((vid, kind, f"{type(exc).__name__}: {exc}"))
                if len(failed) <= 3:
                    traceback.print_exc(limit=4)
        if i % 100 == 0:
            print(f"  {i}/{len(need)} videos ... {made} figures, "
                  f"{len(failed)} failed, {time.time() - t0:.0f}s")

    print(f"\nvideo level done: {made} figures over {len(need)} videos in "
          f"{time.time() - t0:.0f}s, {len(failed)} failed")
    for vid, kind, why in failed[:20]:
        print(f"  FAILED {vid} / {kind}: {why}")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
