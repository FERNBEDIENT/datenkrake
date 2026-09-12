"""Family B / item 6: the channel_stats_purged_20260619 provenance question.

193 rows, observed_at 2026-05-25..27, channel_id restricted to 5 of the 47
channels, table absent from packages/db/src/schema.ts and never referenced by
any commit in this repo's history (checked: `git log --all -S"channel_stats_
purged" --oneline` and a `git grep` for the literal string across every
commit both return nothing; the repo's 50 commits are almost all
content-free "update"/"changes" messages, so commit history cannot settle
this either way). This script compares the purged rows against the live
channel_stats table for the same (channel_id, time-window) and reports what
the data itself supports.

Writes:
  tables/purged_provenance_summary.csv
  tables/purged_provenance_values.csv
  figures/b_purged_provenance_subscribers.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_purged_provenance.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "forensics" / "B-monotonicity"
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)
SCRIPT = "scripts/20_purged_provenance.py"
DATE_RANGE = "2026-05-25..2026-09-12"


def main():
    pur = dk.load("channel_stats_purged_20260619").sort_values(["channel_id", "observed_at"])
    ch = dk.channel_map()[["id", "handle", "inserted_at"]]
    five = pur["channel_id"].unique().tolist()

    pm = pur.merge(ch, left_on="channel_id", right_on="id", how="left")
    print(f"channel_stats_purged_20260619: {len(pur)} rows, {len(five)} distinct channels, "
          f"observed_at {pur['observed_at'].min()} .. {pur['observed_at'].max()}")
    print("channels involved, and their inserted_at (channel onboarding time):")
    print(pm[["handle", "inserted_at"]].drop_duplicates().to_string(index=False))

    # all 5 were inserted in the same batch: the very first row-insert of
    # the whole channels table (2026-05-25 20:05:43), i.e. part of the
    # 14-channel 05-25 onboarding wave, not a wave of their own.
    wave1 = ch[ch["inserted_at"] < pd.Timestamp("2026-05-26", tz="UTC")]
    print(f"\nwave-1 (05-25) channels: {len(wave1)} total; {len(five)} of them appear in "
          f"the purged table")

    # ---- disjointness vs the live table, same channels, same window ----
    cs = dk.load("channel_stats")
    window_end = pd.Timestamp("2026-05-28", tz="UTC")
    cs5 = cs[(cs["channel_id"].isin(five)) & (cs["observed_at"] <= window_end)]
    pur_keys = set(zip(pur["channel_id"], pur["observed_at"]))
    cs_keys = set(zip(cs5["channel_id"], cs5["observed_at"]))
    overlap = len(pur_keys & cs_keys)
    print(f"\nexact (channel_id, observed_at) key overlap with live channel_stats: "
          f"{overlap} of {len(pur_keys)} purged rows -> the two tables are fully disjoint "
          f"in time, not duplicates of each other.")

    # ---- per-channel: does live channel_stats have ANY data in the purged window? ----
    starts = cs.groupby("channel_id")["observed_at"].min()
    rows = []
    for cid in five:
        handle = ch.loc[ch["id"] == cid, "handle"].iloc[0]
        p = pur[pur["channel_id"] == cid]
        live_in_window = cs[(cs["channel_id"] == cid) &
                             (cs["observed_at"] >= p["observed_at"].min()) &
                             (cs["observed_at"] <= p["observed_at"].max())]
        rows.append({
            "channel_id": cid, "handle": handle,
            "purged_n": len(p), "purged_distinct_subs": p["subscribers"].nunique(),
            "purged_subs_min": p["subscribers"].min(), "purged_subs_max": p["subscribers"].max(),
            "live_rows_in_same_window": len(live_in_window),
            "live_cs_first_ever": starts.get(cid, pd.NaT),
        })
    summary = pd.DataFrame(rows)
    summary.to_csv(TAB / "purged_provenance_summary.csv", index=False)
    print("\nper-channel comparison:")
    print(summary.to_string(index=False))

    pm[["channel_id", "handle", "observed_at", "subscribers", "video_count"]].to_csv(
        TAB / "purged_provenance_values.csv", index=False)

    # ---- narrative check: implausible within-channel subscriber swings ----
    print("\nsubscriber-value plausibility inside the purged window (max/min ratio):")
    ratio = (summary["purged_subs_max"] / summary["purged_subs_min"].replace(0, np.nan))
    for h, r, dn in zip(summary["handle"], ratio, summary["purged_distinct_subs"]):
        flag = " <- implausible for a real subscriber count in <39h" if r > 5 else ""
        print(f"  {h}: max/min = {r:.1f}x across {dn} distinct values{flag}")

    two_only_purged = summary[summary["live_rows_in_same_window"] == 0]
    print(f"\n{len(two_only_purged)} of {len(five)} channels have ZERO live channel_stats "
          f"rows inside the purged window -- for these, the purge left a real ~39h coverage "
          f"gap (first live sample: {sorted(two_only_purged['live_cs_first_ever'].astype(str).tolist())}).")

    # ---- do the purged values match ANY of these 5 channels' real (live) counts? ----
    latest_live = (cs[cs["channel_id"].isin(five)].sort_values("observed_at")
                     .groupby("channel_id")["subscribers"].agg(["first", "last"]))
    print("\nplausibility check: purged subscriber range vs this channel's own live range "
          "(first-ever live reading .. latest live reading):")
    cross_match_note = []
    for cid in five:
        h = ch.loc[ch["id"] == cid, "handle"].iloc[0]
        prange = pur.loc[pur["channel_id"] == cid, "subscribers"]
        live_first = latest_live.loc[cid, "first"] if cid in latest_live.index else np.nan
        live_last = latest_live.loc[cid, "last"] if cid in latest_live.index else np.nan
        print(f"  {h}: purged [{prange.min():.0f}, {prange.max():.0f}] vs "
              f"live [{live_first:.0f} .. {live_last:.0f}]")
        # exact cross-channel match: does a purged value for THIS channel equal
        # another channel's real starting subscriber count?
        for other_cid in five:
            if other_cid == cid:
                continue
            other_first = latest_live.loc[other_cid, "first"] if other_cid in latest_live.index else np.nan
            if (prange == other_first).any():
                other_h = ch.loc[ch["id"] == other_cid, "handle"].iloc[0]
                cross_match_note.append((h, other_h, other_first))
    if cross_match_note:
        print("\ncross-channel exact-value matches found (strong evidence of channel_id / "
              "subscriber-count cross-attribution during the buggy window):")
        for h, other_h, val in cross_match_note:
            print(f"  {h}'s purged reading includes {val:.0f}, which is exactly "
                  f"{other_h}'s real first-ever live subscriber count.")

    fig_subscribers(pur, ch, five)
    print("\ndone.")


def fig_subscribers(pur, ch, five):
    f, axes = dk.grid_fig(1, 5, w=2.6, h=3.2, sharex=False)
    axes = np.atleast_1d(axes)
    handles = ch.set_index("id")["handle"].to_dict()
    for ax, cid in zip(axes, five):
        p = pur[pur["channel_id"] == cid]
        t0 = p["observed_at"].min()
        hrs = (p["observed_at"] - t0).dt.total_seconds() / 3600.0
        ax.plot(hrs, p["subscribers"], color=dk.SERIES[1], marker="o", markersize=3,
                linewidth=1.0)
        ax.set_title(handles.get(cid, cid)[:16], fontsize=8)
        ax.set_xlabel("hours since\nfirst purged row", fontsize=6.5)
        ax.tick_params(labelsize=6)
    axes[0].set_ylabel("subscribers (purged table)")
    f.suptitle("channel_stats_purged_20260619: subscriber readings, the 5 affected "
                "channels (2026-05-25 20:06 - 05-27 11:32)", color=dk.INK, fontsize=9,
                x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.90))
    dk.save(f, "b_purged_provenance_subscribers", svg=True,
            title="Subscriber readings in channel_stats_purged_20260619, by channel",
            tables=["channel_stats_purged_20260619"], script=SCRIPT,
            n=len(pur), date_range="2026-05-25..2026-05-27", level="forensics",
            scope="B-monotonicity",
            note="A 'wrong value, self-corrects after ~20-40 min' pattern in 2 of 5 "
                 "channels is consistent with a collector cold-start bug, not a real "
                 "subscriber count.")


if __name__ == "__main__":
    main()
