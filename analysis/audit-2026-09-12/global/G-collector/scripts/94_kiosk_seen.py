"""Family G / Part 2 follow-up: kiosk_seen (343 rows) and kiosk_balances (3 rows).

Requested by the coordinator's Done-criterion check: every table in PLAN.md's table
list must appear in an analysis or be explicitly justified as uninformative.
kiosk_seen turns out to be the most informative kiosk table available (it is the
only record of how much content a player got through, not just what they scored);
kiosk_balances at n=3 is a short functional-justification case.

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/G-collector/scripts/94_kiosk_seen.py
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
SCRIPT = "global/G-collector/scripts/94_kiosk_seen.py"

kseen = dk.load("kiosk_seen")
ks = dk.load("kiosk_scores")
kp = dk.load("kiosk_players")
kb = dk.load("kiosk_balances")
videos = dk.load("videos", columns=["id"])
vv = dk.load("video_variants", columns=["video_id"])

DATE_RANGE_K = f"{kseen['seen_at'].min().date()}..{kseen['seen_at'].max().date()}"
kp_name = kp.set_index("code")["name"]

# =====================================================================
# kiosk_seen -- Route A
# =====================================================================

# ---- items seen per player per game ----
per_pg = kseen.groupby(["player_code", "game"])["item_id"].nunique().reset_index(
    name="distinct_items_seen")
per_pg["name"] = per_pg["player_code"].map(kp_name).fillna("(unregistered code)")
per_pg.to_csv(OUT / "kiosk_seen_per_player_game.csv", index=False)
print("distinct items seen per player x game:")
print(per_pg.sort_values("distinct_items_seen", ascending=False).to_string(index=False))

# ---- engagement depth: items seen vs plays recorded, per game ----
seen_by_game = kseen.groupby("game")["item_id"].agg(rows="size", distinct="nunique")
plays_by_game = ks.groupby("game").size().rename("plays")
depth = seen_by_game.join(plays_by_game, how="outer").fillna(0)
depth["items_per_play"] = depth["rows"] / depth["plays"].replace(0, np.nan)
depth.to_csv(OUT / "kiosk_seen_vs_plays_by_game.csv")
print("\nitems-seen vs plays-recorded, by game (engagement depth; NaN = never scored, "
      "e.g. friedhof is browse-only):")
print(depth.to_string())

# ---- pool-exhaustion check: how close did anyone get to running out of fresh items? ----
# Natural item universes we can actually verify from the snapshot:
#   boerse / aufrufe / kanal / sponsoren -> item_id is a videos.id (verified: 100% match
#     for every row in these games) -> upper-bound pool = the 22,410-video corpus (the
#     true in-app candidate set is almost certainly a curated subset, so this is a
#     ceiling, not the real denominator -- stated as such).
#   varianten -> item_id is also a videos.id, but only videos with a captured A/B
#     variant are playable -> pool = video_variants distinct video_id = 7,823.
#   verbindungen -> item_id is a "c<n>:cat|cat|..." curated-group string
#     (apps/api/src/connections-groups.ts, CONNECTION_GROUPS, ~196 entries) -> pool is
#     on that order, not exactly countable 1:1 from this snapshot alone.
#   preise / friedhof -> item_id is "<videoId>::<Name>", evidently a small curated
#     product list; pool size not recoverable from the DB snapshot.
POOL = {
    "boerse": (len(videos), "corpus videos (ceiling, true pool is almost certainly smaller)"),
    "aufrufe": (len(videos), "corpus videos (ceiling)"),
    "kanal": (len(videos), "corpus videos (ceiling)"),
    "sponsoren": (len(videos), "corpus videos (ceiling)"),
    "varianten": (int(vv["video_id"].nunique()), "videos with a captured A/B variant"),
    "verbindungen": (196, "connections-groups.ts CONNECTION_GROUPS entries, approximate"),
}
print("\npool-exhaustion check (max distinct items any single player saw in a game, "
      "vs an estimated pool size):")
rows = []
for game, (pool, pool_note) in POOL.items():
    sub = per_pg[per_pg["game"] == game]
    if not len(sub):
        continue
    max_seen = int(sub["distinct_items_seen"].max())
    rows.append({"game": game, "max_items_seen_by_one_player": max_seen,
                 "estimated_pool": pool, "pool_note": pool_note,
                 "share_of_pool": max_seen / pool})
    print(f"  {game}: max {max_seen} items by one player, vs ~{pool} ({pool_note}) "
          f"-> {max_seen/pool*100:.1f}% of pool")
pool_df = pd.DataFrame(rows)
pool_df.to_csv(OUT / "kiosk_seen_pool_exhaustion.csv", index=False)
print("\n-> nobody came close to exhausting any game's item pool at this N; the "
      "anti-repeat mechanism (kiosk_seen's job) was never actually put under load.")

# ---- session-burst distribution ----
sess = pd.read_csv(OUT / "kiosk_sessions.csv", parse_dates=["start", "end"])
tol = pd.Timedelta(minutes=30)
kseen_sorted = kseen.sort_values("seen_at").reset_index(drop=True)
assigned = np.full(len(kseen_sorted), -1)
for i, row in sess.iterrows():
    m = (kseen_sorted["seen_at"] >= row["start"] - tol) & (kseen_sorted["seen_at"] <= row["end"] + tol)
    assigned[m.to_numpy() & (assigned == -1)] = i
kseen_sorted["session_id"] = assigned
in_session = int((assigned >= 0).sum())
print(f"\n{in_session}/{len(kseen_sorted)} kiosk_seen rows ({in_session/len(kseen_sorted)*100:.0f}%) "
      f"fall within +/-30min of one of the 14 kiosk_scores session bursts; "
      f"{len(kseen_sorted) - in_session} fall outside any of them (seen without a "
      "matching scored play nearby -- e.g. browsing without finishing a round).")
by_session = kseen_sorted.groupby("session_id").size()
by_session.to_csv(OUT / "kiosk_seen_by_session.csv")
print(by_session.to_string())

# ---- ONE figure: waffle of kiosk_seen rows by game (mirrors g_kiosk_waffle_games) ----
game_counts = kseen["game"].value_counts()
n_total = int(game_counts.sum())
ncols = 18
nrows = int(np.ceil(n_total / ncols))
cells = []
for g, c in game_counts.items():
    cells += [g] * c
cells += [None] * (nrows * ncols - len(cells))
grid = np.array(cells, dtype=object).reshape(nrows, ncols)

# Same colour-per-game as g_kiosk_waffle_games for the 6 scored games, plus two more
# SERIES slots for the browse-only games (preise, friedhof) that never got a score row.
game_list_scores = list(dk.load("kiosk_scores")["game"].value_counts().index)
color_for = {g: dk.SERIES[i % len(dk.SERIES)] for i, g in enumerate(game_list_scores)}
next_slot = len(game_list_scores)
for g in game_counts.index:
    if g not in color_for:
        color_for[g] = dk.SERIES[next_slot % len(dk.SERIES)]
        next_slot += 1

f, ax = dk.fig(w=10.5, h=4.2)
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
handles = [mpatches.Patch(color=color_for[g], label=f"{g} (n={game_counts[g]})")
           for g in game_counts.index]
ax.legend(handles=handles, loc="upper center", bbox_to_anchor=(0.5, -0.02), ncol=2, fontsize=7)
ax.set_title(f"Kiosk items shown by game, one cell = one kiosk_seen row (N={n_total})")
f.tight_layout()
dk.save(f, "g_kiosk_waffle_seen",
        title="Waffle chart: kiosk_seen rows by game (items shown, not just scored plays)",
        tables=["kiosk_seen"], script=SCRIPT, n=n_total, date_range=DATE_RANGE_K,
        level="global", scope="kiosk",
        note="343 rows total across all players/games/time -- a census, not a sample. "
             "boerse dominates (184/343) because the guest identity ground through 163 "
             "distinct Video-Boerse videos alone, far short of the corpus's 22,410 videos.")

# =====================================================================
# kiosk_balances -- Route B (n=3, explicit justification)
# =====================================================================
print("\nkiosk_balances: 3 rows -- n too small for any distributional claim. What the "
      "3 rows DO support (a functional statement, not a statistical one): the table is "
      "keyed on (player_code, game) with no device/session column, so a balance is "
      "attached to a player identity, not a physical kiosk terminal -- confirming the "
      "Video-Boerse depot is designed to follow a badge across kiosk units rather than "
      "reset per-device, per the schema comment in packages/db/src/schema.ts. The data "
      "cannot independently confirm two different physical terminals were actually used "
      "(no device_id is recorded), only that the design does not preclude it. It would "
      "take a device/terminal identifier in kiosk_balances or kiosk_scores to turn this "
      "from a design statement into a measured one.")

print("\nwrote kiosk_seen waffle + pool-exhaustion + session-distribution outputs")
