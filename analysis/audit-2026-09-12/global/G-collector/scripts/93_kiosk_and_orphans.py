"""Family G / Part 2 (kiosk human-interaction tables) and Part 3 (tables no other
family owns): analysis_* cache staleness/coverage, channel_posts, comments_meta.

kiosk_players=6, kiosk_scores=42, kiosk_seen=343, kiosk_balances=3: real but tiny N.
This script is deliberately conservative about what it claims from N=42.

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/G-collector/scripts/93_kiosk_and_orphans.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.patches as mpatches

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

FAM = Path(__file__).resolve().parents[1]
OUT = FAM / "data"
OUT.mkdir(parents=True, exist_ok=True)
SCRIPT = "global/G-collector/scripts/93_kiosk_and_orphans.py"

# =====================================================================
# PART 2 — kiosk
# =====================================================================

kp = dk.load("kiosk_players")
ks = dk.load("kiosk_scores").sort_values("played_at")
kseen = dk.load("kiosk_seen")
kb = dk.load("kiosk_balances")

DATE_RANGE_K = f"{ks['played_at'].min().date()}..{ks['played_at'].max().date()}"

# ---- data-quality note on player identity, before any per-player claim ----
played_codes = set(ks["player_code"])
never_played = kp.loc[~kp["code"].isin(played_codes), ["code", "name", "created_at"]]
print("kiosk_players who registered but have zero kiosk_scores rows:")
print(never_played.to_string(index=False))

# ---------------------------------------------------------- waffle: games played

game_counts = ks["game"].value_counts()
game_counts.to_csv(OUT / "kiosk_games_played.csv")
n_total = int(game_counts.sum())
ncols = 7
nrows = int(np.ceil(n_total / ncols))
cells = []
for g, c in game_counts.items():
    cells += [g] * c
cells += [None] * (nrows * ncols - len(cells))
grid = np.array(cells, dtype=object).reshape(nrows, ncols)

f, ax = dk.fig(w=6.5, h=6.5)
game_list = list(game_counts.index)
color_for = {g: dk.SERIES[i % len(dk.SERIES)] for i, g in enumerate(game_list)}
for r in range(nrows):
    for c in range(ncols):
        g = grid[r, c]
        y = nrows - 1 - r
        if g is None:
            ax.add_patch(mpatches.Rectangle((c, y), 0.92, 0.92, facecolor=dk.GRID, edgecolor="none"))
        else:
            ax.add_patch(mpatches.Rectangle((c, y), 0.92, 0.92, facecolor=color_for[g], edgecolor="none"))
ax.set_xlim(0, ncols)
ax.set_ylim(0, nrows)
ax.set_aspect("equal")
ax.set_xticks([])
ax.set_yticks([])
for spine in ax.spines.values():
    spine.set_visible(False)
handles = [mpatches.Patch(color=color_for[g], label=f"{g} (n={game_counts[g]})") for g in game_list]
ax.legend(handles=handles, loc="upper center", bbox_to_anchor=(0.5, -0.02), ncol=2, fontsize=7)
ax.set_title(f"Kiosk plays by game, one cell = one play (N={n_total})")
f.tight_layout()
dk.save(f, "g_kiosk_waffle_games",
        title="Waffle chart: kiosk_scores rows by game", tables=["kiosk_scores"],
        script=SCRIPT, n=n_total, date_range=DATE_RANGE_K, level="global", scope="kiosk",
        note="N=42 total plays across all games and all time -- read as a census, not a sample.")

# ------------------------------------------------------------ bullet: per player

kp_name = kp.set_index("code")["name"]
per_player = ks.groupby("player_code").agg(
    plays=("id", "size"), games=("game", "nunique"),
    first_play=("played_at", "min"), last_play=("played_at", "max")).reset_index()
per_player["name"] = per_player["player_code"].map(kp_name).fillna("(unregistered code)")
per_player = per_player.sort_values("plays")
per_player.to_csv(OUT / "kiosk_per_player.csv", index=False)

f, ax = dk.fig(w=8.5, h=4.0)
y = np.arange(len(per_player))
ax.barh(y, per_player["plays"], color=dk.SERIES[0], height=0.5, label="plays (bar)")
ax.scatter(per_player["games"], y, color=dk.WARN, s=60, zorder=3, marker="|", linewidth=2.5,
           label="distinct games (marker)")
labels = [f"{r.name[:24]}  ({r.player_code[:18]}{'...' if len(r.player_code) > 18 else ''})"
          for r in per_player.itertuples()]
ax.set_yticks(y)
ax.set_yticklabels(labels, fontsize=7)
ax.set_xlabel("count")
ax.set_title("Per-player kiosk activity: total plays (bar) vs distinct games tried (marker)")
ax.legend(fontsize=7, loc="lower right")
f.tight_layout()
dk.save(f, "g_kiosk_bullet_players",
        title="Bullet-style chart: per-player play count vs distinct games tried",
        tables=["kiosk_scores", "kiosk_players"], script=SCRIPT, n=len(per_player),
        date_range=DATE_RANGE_K, level="global", scope="kiosk",
        note="6 registered players total; 'guest' pools every anonymous play, so it is not one "
             "physical person. 'fds' (name 'df') registered but has zero plays, omitted here.")

# ------------------------------------------------------------ session structure

f, ax = dk.fig(w=10, h=2.6)
for i, g in enumerate(game_list):
    sub = ks[ks["game"] == g]
    ax.scatter(sub["played_at"], [0] * len(sub), color=color_for[g], s=28, label=g, zorder=3)
ax.set_yticks([])
ax.set_xlabel("played_at (UTC)")
ax.set_title("Every kiosk_scores row on the timeline -- session bursts, not steady traffic")
ax.legend(fontsize=6.5, ncol=4, loc="upper center", bbox_to_anchor=(0.5, -0.35))
f.tight_layout()
dk.save(f, "g_kiosk_session_rug",
        title="Kiosk plays on the observation timeline (rug plot, coloured by game)",
        tables=["kiosk_scores"], script=SCRIPT, n=n_total, date_range=DATE_RANGE_K,
        level="global", scope="kiosk",
        note="Activity falls into ~8 tight bursts (minutes-to-an-hour wide) across 10 weeks, "
             "not continuous traffic -- consistent with a low-footfall kiosk or short demo/test "
             "sessions rather than sustained public use. [speculative]")

gap_min = ks["played_at"].diff().dt.total_seconds() / 60
session_id = (gap_min > 90).cumsum()
sessions = ks.groupby(session_id).agg(n_plays=("id", "size"), start=("played_at", "min"),
                                        end=("played_at", "max"),
                                        players=("player_code", lambda s: sorted(set(s))))
sessions["span_min"] = (sessions["end"] - sessions["start"]).dt.total_seconds() / 60
sessions.to_csv(OUT / "kiosk_sessions.csv", index=False)
print(f"\n{len(sessions)} session bursts (>90 min idle = new session):")
print(sessions[["n_plays", "start", "span_min", "players"]].to_string(index=False))

# ---------------------------------------------------------------- balances

kb2 = kb.copy()
kb2["name"] = kb2["player_code"].map(kp_name).fillna("(unregistered)")
kb2.to_csv(OUT / "kiosk_balances.csv", index=False)
print("\nkiosk_balances (Video-Boerse depot, whole euros):")
print(kb2[["name", "player_code", "game", "balance", "updated_at"]].to_string(index=False))

print(
    "\nsponsor_quiz_config: 0 rows. Per the schema comment in packages/db/src/schema.ts "
    "('A sponsor with no row counts as enabled...') and apps/api/src/sponsors-config.ts "
    "(the SPONSORS whitelist, 59 brands), zero rows means nobody has ever saved a "
    "customised selection through the admin UI -- the sponsor quiz kiosk game has been "
    "running with the full default whitelist enabled for its entire life, unmodified."
)

# =====================================================================
# PART 3 — orphan tables
# =====================================================================

DATE_RANGE = "2026-05-25..2026-09-12"

videos = dk.load("videos", columns=["id", "channel_id"])
n_videos = len(videos)
n_channels = videos["channel_id"].nunique()

orphan_rows = []


def add(table, generated_col, n_rows, covers, denom, denom_label, note):
    orphan_rows.append({"table": table, "n_rows": n_rows, "covers_n": covers,
                         "denom": denom, "denom_label": denom_label,
                         "coverage_pct": covers / denom * 100 if denom else np.nan, "note": note})


av = dk.load("analysis_video")
add("analysis_video", "generated_at", len(av), av["video_id"].nunique(), n_videos, "videos",
    f"generated_at spans {av['generated_at'].min()}..{av['generated_at'].max()} (continuously "
    "updated alongside the transcript-analysis job, not a one-off backfill)")

ach = dk.load("analysis_channel")
add("analysis_channel", "generated_at", len(ach), ach["channel_id"].nunique(), n_channels, "channels",
    f"generated_at spans only {ach['generated_at'].min()}..{ach['generated_at'].max()} -- all 47 "
    "rows within ~10 min of the snapshot export, matching scheduler.ts's 'channel aggregates "
    "every ~10 min' cadence: this is a rolling cache, effectively always fresh.")

acc = dk.load("analysis_comments_channel")
add("analysis_comments_channel", "generated_at", len(acc), acc["channel_id"].nunique(), n_channels,
    "channels", f"generated_at spans {acc['generated_at'].min()}..{acc['generated_at'].max()}, "
    "same rolling ~10-min cadence as analysis_channel.")

acv = dk.load("analysis_comments_video")
cm = dk.load("comments_meta")
eligible_comment_videos = int((cm["comments_disabled"] == False).sum())  # noqa: E712
add("analysis_comments_video", "generated_at", len(acv), acv["video_id"].nunique(),
    eligible_comment_videos, "videos with comments_disabled=false",
    f"generated_at spans {acv['generated_at'].min()}..{acv['generated_at'].max()} (continuously "
    f"updated); covers {acv['video_id'].nunique()}/{eligible_comment_videos} comment-eligible "
    "videos so far -- a backlog, not a backfill freeze.")

alv = dk.load("analysis_llm_video")
add("analysis_llm_video", "generated_at", len(alv), alv["video_id"].nunique(), n_videos, "videos",
    f"generated_at spans ONLY {alv['generated_at'].min()}..{alv['generated_at'].max()} (about 2.5 "
    "days) -- a frozen one-off manual backfill (per project memory: 'manual backfill-llm runner, "
    "not scheduled'), never run again since. Coverage is fixed at 890/22410 and can only fall "
    "further behind as the corpus grows.")

als = dk.load("analysis_llm_sponsor")
add("analysis_llm_sponsor", "generated_at", len(als), len(als), len(als), "brand_key rows (itself)",
    f"generated_at is a SINGLE instant: {als['generated_at'].min()}..{als['generated_at'].max()} "
    "(same day, 19-minute span) -- one-shot batch job, never rerun. 201 brand_key values vs 59 "
    "curated brands in apps/api/src/sponsors-config.ts SPONSORS -- this table is keyed on raw "
    "detected brand mentions, a broader and different set than the curated whitelist (other "
    "families' territory to interpret further).")

an = dk.load("analysis_network")
an["prefix"] = an["scope"].str.split(":").str[0]
add("analysis_network", "generated_at", len(an), an["scope"].nunique(), 147, "scope keys",
    f"generated_at spans {an['generated_at'].min()}..{an['generated_at'].max()} -- ALL 147 rows "
    "generated within about 41 minutes on the snapshot export day itself (2026-09-12), in tension "
    "with the project memory note that MAPS_ENABLED=0 currently (network/map recompute gated off "
    "for memory). Either the flag was briefly re-enabled to refresh maps for this audit, or this "
    "generation predates the current disablement -- not resolvable from the snapshot alone. "
    "[speculative] Scopes: " + ", ".join(f"{k}={v}" for k, v in an["prefix"].value_counts().items()))

add("comments_meta", "last_fetched_at", len(cm), len(cm), n_videos, "videos",
    f"1 row per video by construction (100% coverage); last_fetched_at spans "
    f"{cm['last_fetched_at'].min()}..{cm['last_fetched_at'].max()}, continuously refreshed. Not a "
    "derived cache like the analysis_* tables -- fetch-progress bookkeeping.")

orphans = pd.DataFrame(orphan_rows)
orphans.to_csv(OUT / "orphan_tables_staleness.csv", index=False)
print("\norphan-table staleness/coverage:")
for _, r in orphans.iterrows():
    print(f"- {r['table']}: {r['n_rows']} rows, covers {r['covers_n']}/{r['denom']} {r['denom_label']} "
          f"({r['coverage_pct']:.1f}%)")

# ---- staleness timeline figure ----
f, ax = dk.fig(w=9.5, h=4.0)
tbl_order = ["analysis_video", "analysis_channel", "analysis_comments_channel",
             "analysis_comments_video", "analysis_llm_video", "analysis_llm_sponsor",
             "analysis_network", "comments_meta"]
gen_ranges = {
    "analysis_video": (av["generated_at"].min(), av["generated_at"].max()),
    "analysis_channel": (ach["generated_at"].min(), ach["generated_at"].max()),
    "analysis_comments_channel": (acc["generated_at"].min(), acc["generated_at"].max()),
    "analysis_comments_video": (acv["generated_at"].min(), acv["generated_at"].max()),
    "analysis_llm_video": (alv["generated_at"].min(), alv["generated_at"].max()),
    "analysis_llm_sponsor": (als["generated_at"].min(), als["generated_at"].max()),
    "analysis_network": (an["generated_at"].min(), an["generated_at"].max()),
    "comments_meta": (cm["last_fetched_at"].min(), cm["last_fetched_at"].max()),
}
cov_pct = orphans.set_index("table")["coverage_pct"]
for i, t in enumerate(tbl_order):
    lo, hi = gen_ranges[t]
    is_frozen = t in ("analysis_llm_video", "analysis_llm_sponsor")
    color = dk.CRITICAL if is_frozen else dk.SERIES[0]
    if (hi - lo) < pd.Timedelta(hours=6):
        ax.scatter([hi], [i], color=color, s=45, zorder=4)
    else:
        ax.plot([lo, hi], [i, i], color=color, linewidth=6, solid_capstyle="butt")
    ax.text(hi, i, f"  {cov_pct[t]:.0f}% coverage", va="center", fontsize=7, color=dk.INK2)
ax.set_yticks(range(len(tbl_order)))
ax.set_yticklabels(tbl_order, fontsize=8)
ax.axvline(pd.Timestamp(dk.EXPORT_TS), color=dk.INK3, linewidth=0.8, linestyle=":", label="snapshot export")
ax.set_xlabel("generated_at range")
ax.set_title("Derived-cache staleness: generated_at span vs corpus coverage")
ax.legend(fontsize=7)
f.tight_layout()
dk.save(f, "g_orphan_tables_staleness",
        title="analysis_* cache tables: generated_at span and corpus coverage",
        tables=tbl_order, script=SCRIPT, n=int(orphans["n_rows"].sum()), date_range=DATE_RANGE,
        level="global", scope="collector",
        note="red bars = frozen one-off backfills (analysis_llm_video, analysis_llm_sponsor); "
             "blue bars = continuously/rolling-updated caches. % = row coverage of the relevant corpus.")

# ---- channel_posts: honestly inferable pieces ----
cp = dk.load("channel_posts")
cp_channels = cp["channel_id"].nunique()
rel = cp["published_text"].value_counts()
votes = pd.to_numeric(cp["votes_text"], errors="coerce")
print(f"\nchannel_posts: {len(cp)} rows from {cp_channels}/{n_channels} channels use the Community "
      f"Posts tab at all. published_text is a relative-age string at capture time (top values: "
      f"{dict(rel.head(3))}), not an absolute date -- cannot recover exact publish timestamps. "
      f"votes_text parses numerically for {votes.notna().mean()*100:.0f}% of rows "
      f"(median {votes.median():.0f}, max {votes.max():.0f}); the rest are non-numeric poll labels.")
cp_summary = pd.DataFrame({
    "channel_id": cp["channel_id"], "votes": votes,
}).groupby("channel_id")["votes"].agg(["count", "median", "max"])
cp_summary.to_csv(OUT / "channel_posts_summary.csv")

f, ax = dk.fig(w=7, h=4.5)
top_rel = rel.head(12)
ax.barh(top_rel.index[::-1], top_rel.to_numpy()[::-1], color=dk.SERIES[0])
ax.set_xlabel("channel_posts rows")
ax.set_title(f"channel_posts.published_text (relative-age string at capture), top 12 of "
             f"{rel.shape[0]} values")
ax.tick_params(axis="y", labelsize=7)
f.tight_layout()
dk.save(f, "g_channel_posts_published_text",
        title="channel_posts published_text distribution (relative-time strings)",
        tables=["channel_posts"], script=SCRIPT, n=len(cp), date_range=DATE_RANGE,
        level="global", scope="collector",
        note=f"{cp_channels}/{n_channels} channels have >=1 captured post; published_text is "
             "relative to captured_at, not an absolute publish date.")

print("\nwrote kiosk waffle/bullet/session figures + orphan-table staleness figure + channel_posts figure")
