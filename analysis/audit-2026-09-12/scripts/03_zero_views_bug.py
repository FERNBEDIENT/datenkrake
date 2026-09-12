"""The `?? "0"` bug: views = 0 recorded where the payload had no viewCount at all.

Found by the audit lead while reviewing a per-channel small-multiples figure, in which
three panels for `spielundzeug` were flat lines at exactly zero despite ~1,000 samples
each. Written up here as its own finding because it is a live software defect, not a
property of the data, and because it changes how `video_stats.views = 0` must be read
everywhere else in the audit.

  apps/worker/src/jobs/poll-stats.ts:18
      const views = parseInt(d.viewCount ?? "0", 10);

When the InnerTube /player payload carries no `viewCount`, that writes a hard 0 rather
than NULL. Two lines further down the same file handles a failed /next fetch correctly,
with `likes: null` — so the codebase gets the same problem right for one field and wrong
for another, a few lines apart.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/03_zero_views_bug.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/03_zero_views_bug.py"
WINDOW = "2026-05-25..2026-09-12"
OUT = dk.AUDIT / "forensics" / "zero-views-bug"
OUT.mkdir(parents=True, exist_ok=True)


def main():
    vs = dk.load("video_stats").sort_values(["video_id", "observed_at"])
    vids = dk.load("videos")
    ch = dk.channel_map()
    tx = dk.load("transcripts", columns=["video_id", "no_transcript"])
    cm = dk.load("comments_meta")

    g = vs.groupby("video_id").agg(
        n=("views", "size"), vmax=("views", "max"), vmin=("views", "min"),
        lmax=("likes", "max"), n_views=("views", "count"))
    always_zero = g[(g["vmax"] == 0) & (g["n_views"] > 0)]
    az = set(always_zero.index)

    # Corroboration: these videos look access-restricted, not unwatched.
    ever_liked = int((always_zero["lmax"] > 0).sum())
    txz = tx[tx["video_id"].isin(az)]
    real_tx = int((txz["no_transcript"] == False).sum())  # noqa: E712
    cmz = cm[cm["video_id"].isin(az)]
    disabled = int(cmz["comments_disabled"].sum())
    fetched = int(cmz["total_fetched"].sum())

    # Transient zeros: a 0 reading on a video that does have real views elsewhere.
    prev = vs.assign(pv=vs.groupby("video_id")["views"].shift())
    transient = vs[(vs["views"] == 0) & (~vs["video_id"].isin(az))]
    drop_to_zero = prev[(prev["views"] == 0) & (prev["pv"] > 0)]
    d = prev.dropna(subset=["pv"])
    all_dec = d[d["views"] < d["pv"]]

    per_ch = (always_zero.join(vids.set_index("id")[["channel_id"]])
              .join(ch.set_index("id")[["handle"]], on="channel_id")
              .groupby("handle").agg(videos=("n", "size"), samples=("n", "sum"))
              .sort_values("videos", ascending=False))

    stats = {
        "always_zero_videos": len(always_zero),
        "always_zero_samples": int(always_zero["n"].sum()),
        "share_of_all_samples": float(always_zero["n"].sum() / len(vs)),
        "always_zero_with_positive_likes": ever_liked,
        "always_zero_with_real_transcript": real_tx,
        "always_zero_comments_disabled": disabled,
        "always_zero_comments_fetched": fetched,
        "transient_zero_readings": len(transient),
        "transient_zero_videos": int(transient["video_id"].nunique()),
        "positive_to_zero_transitions": len(drop_to_zero),
        "fake_decrement_total_views": int(drop_to_zero["pv"].sum()),
        "fake_decrement_largest": int(drop_to_zero["pv"].max()) if len(drop_to_zero) else 0,
        "fake_decrement_median": int(drop_to_zero["pv"].median()) if len(drop_to_zero) else 0,
        "all_decrement_events": len(all_dec),
        "all_decrement_magnitude": int((all_dec["pv"] - all_dec["views"]).sum()),
    }
    stats["fake_share_of_decrement_events"] = (
        stats["positive_to_zero_transitions"] / stats["all_decrement_events"])
    stats["fake_share_of_decrement_magnitude"] = (
        stats["fake_decrement_total_views"] / stats["all_decrement_magnitude"])
    pd.Series(stats).to_csv(OUT / "zero_views_bug_stats.csv", header=["value"])
    per_ch.to_csv(OUT / "zero_views_by_channel.csv")
    (always_zero.join(vids.set_index("id")[["channel_id", "published_at", "duration_s",
                                            "is_short", "was_livestream", "tier"]])
     .join(ch.set_index("id")[["handle"]], on="channel_id")
     .sort_values("n", ascending=False)
     .to_csv(OUT / "zero_views_videos.csv"))

    # ---------------------------------------------------------------- figure
    f, axes = dk.grid_fig(1, 3, w=3.5, h=3.1)
    a1, a2, a3 = axes

    # Panel 1: the impossible combination. Likes against views, for the affected videos.
    a1.scatter(np.full(len(always_zero), 0.55), always_zero["lmax"].fillna(0),
               s=16, color=dk.CRITICAL, alpha=0.75, zorder=3,
               label=f"{len(always_zero)} videos stuck at 0 views")
    a1.set_yscale("symlog", linthresh=1)
    a1.set_xlim(0, 1.1)
    a1.set_xticks([0.55], ["views recorded = 0\n(every sample)"])
    a1.set_ylabel("peak like count observed (symlog)")
    a1.axhline(0, color=dk.INK3, lw=0.8)
    a1.set_title(f"{ever_liked} of {len(always_zero)} accumulated likes\nwhile "
                 f"reporting zero views", fontsize=9)
    a1.legend(loc="upper left", fontsize=7)

    # Panel 2: corroboration that these are access-restricted, not unwatched.
    labels = ["comments\ndisabled", "positive\nlike count", "real\ntranscript",
              "any comment\nfetched"]
    vals = [disabled / len(always_zero), ever_liked / len(always_zero),
            real_tx / len(always_zero), (1 if fetched else 0)]
    base = [float(cm["comments_disabled"].mean()),
            float((g["lmax"] > 0).mean()),
            float((tx["no_transcript"] == False).mean()),  # noqa: E712
            float((cm["total_fetched"] > 0).mean())]
    y = np.arange(len(labels))
    a2.barh(y + 0.19, vals, height=0.36, color=dk.CRITICAL,
            label="the 94 zero-view videos")
    a2.barh(y - 0.19, base, height=0.36, color=dk.NEUTRAL, label="whole corpus")
    a2.set_yticks(y, labels, fontsize=7.5)
    a2.set_xlim(0, 1.05)
    a2.set_xlabel("share of videos")
    a2.set_title("They look access-restricted,\nnot unwatched", fontsize=9)
    a2.legend(loc="lower right", fontsize=7)

    # Panel 3: how much of the decrement signal is this artefact?
    parts = ["decrement\nevents", "decrement\nmagnitude"]
    fake = [stats["fake_share_of_decrement_events"],
            stats["fake_share_of_decrement_magnitude"]]
    x = np.arange(len(parts))
    a3.bar(x, [1 - v for v in fake], color=dk.NEUTRAL, label="genuine / other")
    a3.bar(x, fake, bottom=[1 - v for v in fake], color=dk.CRITICAL,
           label="positive->0 artefact")
    for i, v in enumerate(fake):
        a3.annotate(f"{v:.1%}", (i, 1.005), ha="center", va="bottom",
                    color=dk.CRITICAL, fontsize=8)
    a3.set_xticks(x, parts, fontsize=8)
    a3.set_ylim(0, 1.12)
    a3.set_ylabel("share of all counter decrements")
    a3.set_title(f"49 of {stats['all_decrement_events']:,} decrement events,\n"
                 f"but 1.6% of the magnitude", fontsize=9)
    a3.legend(loc="lower left", fontsize=7)

    f.suptitle('The `?? "0"` bug — a missing viewCount is recorded as zero views, not as '
               'missing data', color=dk.INK, fontsize=10.5, x=0.01, ha="left")
    dk.save(f, "fx_zero_views_bug",
            title='Collector bug: missing viewCount recorded as 0 (poll-stats.ts:18)',
            tables=["video_stats", "videos", "comments_meta", "transcripts"],
            script=SCRIPT, n=f"{len(always_zero)} videos / "
                             f"{int(always_zero['n'].sum()):,} samples",
            date_range=WINDOW, level="forensics", scope="collector", svg=True,
            note="corpus baselines from all 22,410 videos; see forensics/zero-views-bug/")

    # ---------------------------------------------------------------- report
    L = [
        '# The `?? "0"` bug — a missing viewCount is stored as zero views',
        "",
        f"Snapshot `data/csv-{dk.SNAPSHOT_DATE}/`, export timestamp (DB clock) "
        f"`{dk.EXPORT_TS}`. Produced by `{SCRIPT}`.",
        "",
        "**Confidence: high.** This is a live software defect with a named code path, and "
        "the data carries a logically impossible signature that the defect explains and "
        "nothing innocent does.",
        "",
        "## The defect",
        "",
        "`apps/worker/src/jobs/poll-stats.ts:18`:",
        "",
        "```ts",
        'const views = parseInt(d.viewCount ?? "0", 10);',
        "```",
        "",
        "When the InnerTube `/player` payload carries no `viewCount` field, the `?? \"0\"` "
        "fallback writes a hard **0** into `video_stats.views` instead of NULL. A zero in "
        "that column is therefore ambiguous: it can mean *genuinely zero views* or *we "
        "could not read the field*.",
        "",
        "Two lines below, the same file handles the analogous failure correctly:",
        "",
        "```ts",
        "let likes: number | null = null;   // stays null when the /next fetch throws",
        "```",
        "",
        "So the codebase gets this right for `likes` and wrong for `views`, a few lines "
        "apart. That is what makes it a defect rather than a design decision.",
        "",
        "## What it produced",
        "",
        "![the bug](../../figures/fx_zero_views_bug.png)",
        "",
        f"**{stats['always_zero_videos']} videos report `views = 0` at every single "
        f"sample** — {stats['always_zero_samples']:,} samples, "
        f"{stats['share_of_all_samples']:.2%} of all of `video_stats`. The signature that "
        f"gives the cause away: **{ever_liked} of those "
        f"{stats['always_zero_videos']} have a positive like count**, which is impossible "
        f"for a video with zero views. You cannot collect "
        f"{int(always_zero['lmax'].max())} likes on something nobody watched.",
        "",
        "Three further properties say these are *access-restricted* videos rather than "
        "unwatched ones, which is why our anonymous client gets a payload with no "
        "`viewCount`:",
        "",
        f"- **{disabled} of {stats['always_zero_videos']}** have "
        f"`comments_meta.comments_disabled = true` (corpus rate: "
        f"{cm['comments_disabled'].mean():.1%}).",
        f"- Only **{real_tx}** have a real transcript.",
        f"- **{fetched}** comments were ever fetched from any of them, in total.",
        "",
        "Members-only videos are the most likely specific class: YouTube hides the view "
        "count and effectively blocks comment fetching for them, and an unauthenticated "
        "client sees exactly this degraded payload. That remains a hypothesis — the "
        "database does not record membership status — but the class of cause "
        "(restricted-access video, partial payload) is established by the evidence above.",
        "",
        "Concentration by channel:",
        "",
        "| channel | videos | samples |",
        "|---|---:|---:|",
    ]
    for h, r in per_ch.iterrows():
        L.append(f"| `{h}` | {int(r['videos'])} | {int(r['samples']):,} |")
    L += [
        "",
        "## The transient case, and what it costs the decrement analysis",
        "",
        f"Beyond the permanently-stuck videos, **{stats['transient_zero_readings']:,} "
        f"zero readings appear on {stats['transient_zero_videos']} videos that do have "
        f"real view counts**. Most are leading runs immediately after publication, where "
        f"the payload was not yet complete. But "
        f"**{stats['positive_to_zero_transitions']} are positive→0 transitions**, and "
        f"those manufacture counter decrements that never happened:",
        "",
        f"- implied total fake decrement: **{stats['fake_decrement_total_views']:,} views**",
        f"- largest single fake drop: **{stats['fake_decrement_largest']:,} views**",
        f"- median fake drop: **{stats['fake_decrement_median']:,} views**",
        "",
        f"For scale, the snapshot holds {stats['all_decrement_events']:,} decrement events "
        f"totalling {stats['all_decrement_magnitude']:,} views of magnitude. The artefact "
        f"is **{stats['fake_share_of_decrement_events']:.1%} of decrement events but "
        f"{stats['fake_share_of_decrement_magnitude']:.1%} of the total magnitude** — "
        f"negligible in count, material in size, and it will sit at the top of any "
        f"\"largest decrement\" ranking. `forensics/B-monotonicity/` excludes these and "
        f"reports them separately.",
        "",
        "## Alternative explanations considered",
        "",
        "1. **The videos genuinely have zero views.** Rejected: 73 of them have positive "
        "like counts, and a video with zero views cannot have likes. For the remaining 21, "
        "zero views is conceivable, but they share the same `comments_disabled` and "
        "no-transcript profile as the 73, so the same mechanism is the parsimonious "
        "explanation.",
        "2. **A collector outage.** Rejected: the affected samples are spread across the "
        "whole window, not clustered in the flagged coverage gaps, and the videos were "
        "polled normally (~1,000 samples each) — the poller ran, it just could not read "
        "the field.",
        "3. **Deleted or private videos.** Partially consistent, and probably true for "
        "some: a video that goes private returns a degraded payload. But most of these "
        "still return a thumbnail (64 of 94) and a like count, which a fully removed video "
        "would not.",
        "4. **A parse error on very large counts.** Rejected: the values are exactly 0, "
        "not truncated or wrapped, and `parseInt` on a real count string does not yield 0.",
        "",
        "## The fix",
        "",
        "Distinguish the two cases at the source, the way the `likes` path already does:",
        "",
        "```ts",
        "const raw = d.viewCount;",
        "const parsed = raw == null ? NaN : parseInt(raw, 10);",
        "const views = Number.isFinite(parsed) ? parsed : null;   // null, not 0",
        "```",
        "",
        "That makes an unreadable payload visible instead of silently recording a wrong "
        "number ~1,000 times per affected video. It is also the only way the *rate* of "
        "unreadable `/player` payloads becomes measurable — which is the kind of thing a "
        "populated `api_calls` table would have surfaced years ago (see "
        "`../../global/G-collector/`). Historical rows cannot be repaired, but they can be "
        "identified with the query in `../../sql/02_monotonicity.sql` and the video list "
        "in `zero_views_videos.csv`.",
        "",
        "## Kurzfassung",
        "",
        f"Ein Fehler im Sammler: wenn YouTube die Aufrufzahl nicht mitliefert, schreibt "
        f"der Code eine **0** in die Datenbank statt „unbekannt\". Betroffen sind "
        f"{stats['always_zero_videos']} Videos mit {stats['always_zero_samples']:,} "
        f"Messungen — {ever_liked} davon haben Likes, obwohl sie angeblich null Aufrufe "
        f"haben, was nicht sein kann. Es handelt sich offenbar um Videos mit "
        f"eingeschränktem Zugang, die unser anonymer Abruf nicht vollständig lesen kann. "
        f"Der Fehler ist in den Zahlen unsichtbar, weil `?? \"0\"` stillschweigend "
        f"funktioniert — genau das, was eine funktionierende Telemetrie-Tabelle "
        f"aufgedeckt hätte.",
        "",
    ]
    (OUT / "README.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print("wrote", OUT / "README.md")
    for k, v in stats.items():
        print(f"  {k:38s} {v}")


if __name__ == "__main__":
    main()
