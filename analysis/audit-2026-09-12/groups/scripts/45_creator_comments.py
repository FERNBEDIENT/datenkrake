"""Creators commenting on each other's channels (companion to 41_network.py).

41_network.py links two channels when the *same audience account* comments on
both. This script asks the narrower, directed question: how often does a
tracked creator (comments.author_channel_id equal to one of the 47 channel
ids) leave a comment on another tracked channel's video? Comments on the
creator's own videos (the bulk: ~183k) are dropped; what remains is a small
directed graph (~2.4k comments, ~300 ordered pairs).

The chord diagram reuses the arc order and community colours of
g4_network_chord.png (groups/data/network_nodes.csv) so the two figures line
up. Chords are directed: each ribbon is wide at the commenting creator and
tapers to a point at the channel being commented on, and it is coloured by
the commenter's community. Width is sqrt-scaled because one pair
(haus_automation -> verdrahtet, 315 comments) would otherwise swallow the rest.

Writes:
  groups/data/creator_comment_edges.csv   directed creator -> channel counts
  groups/data/creator_comment_nodes.csv   per-channel written / received totals
  figures/g4_creator_comments_chord.png
  figures/g4_creator_comments_flow.png    writers left, receivers right (Sankey-style)
  figures/g4_creator_comments_flow.html   the same, interactive (hover, pin, filter)
  figures/g4_creator_comments_matrix.png  writers x receivers with marginal totals

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/45_creator_comments.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.colors import LogNorm
from matplotlib.patches import PathPatch, Polygon
from matplotlib.path import Path as MPath

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/45_creator_comments.py"
DATE_RANGE = "2026-05-25..2026-09-12"
MIN_COMMENTS = 3   # pairs with fewer cross-comments are listed in the CSV but not drawn


def directed_edges(ch: pd.DataFrame) -> tuple[pd.DataFrame, int]:
    c = dk.load("comments", columns=["video_id", "author_channel_id", "reply_level"])
    v = dk.load("videos", columns=["id", "channel_id"])
    cc = c.merge(v, left_on="video_id", right_on="id", how="left")
    cc = cc.dropna(subset=["channel_id", "author_channel_id"])
    ids = set(ch["id"])
    cc = cc[cc["author_channel_id"].isin(ids)]
    own = int((cc["author_channel_id"] == cc["channel_id"]).sum())
    cross = cc[cc["author_channel_id"] != cc["channel_id"]]
    slug = dict(zip(ch["id"], ch["slug"]))
    e = (cross.groupby(["author_channel_id", "channel_id"])
         .agg(comments=("video_id", "size"), videos=("video_id", "nunique"),
              replies=("reply_level", lambda s: int((s > 0).sum())))
         .reset_index()
         .rename(columns={"author_channel_id": "commenter_id", "channel_id": "target_id"}))
    e["commenter"] = e["commenter_id"].map(slug)
    e["target"] = e["target_id"].map(slug)
    e = e.sort_values("comments", ascending=False)
    return e[["commenter", "target", "comments", "videos", "replies",
              "commenter_id", "target_id"]], own


def ribbon(ax, th1, th2, w1, w2, color, alpha, R=1.0, zorder=1):
    """A quadratic-Bezier ribbon through the centre, width w1 at th1 -> w2 at th2.

    Widths are in data units (the circle has radius 1). The ribbon is built by
    offsetting the centre curve along its normal, so it tapers smoothly.
    """
    p1 = np.array([R * np.cos(th1), R * np.sin(th1)])
    p2 = np.array([R * np.cos(th2), R * np.sin(th2)])
    # Pull the control point slightly toward the chord midpoint for near-neighbours,
    # so short chords do not all collapse into the centre.
    d = np.abs((th2 - th1 + np.pi) % (2 * np.pi) - np.pi) / np.pi  # 0..1 angular distance
    ctrl = (p1 + p2) / 2 * (1 - d) * 0.6
    t = np.linspace(0, 1, 60)[:, None]
    bez = (1 - t) ** 2 * p1 + 2 * (1 - t) * t * ctrl + t ** 2 * p2
    tan = np.gradient(bez, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-12
    nrm = np.stack([-tan[:, 1], tan[:, 0]], axis=1)
    half = (w1 + (w2 - w1) * t) / 2
    left = bez + nrm * half
    right = bez - nrm * half
    poly = np.vstack([left, right[::-1]])
    ax.add_patch(Polygon(poly, closed=True, facecolor=color, edgecolor="none",
                         alpha=alpha, zorder=zorder))


def fig_chord(edges: pd.DataFrame, nodes: pd.DataFrame):
    # Same arc order as g4_network_chord: by shared-audience community, then by
    # number of distinct commenters (descending).
    nodes = nodes.sort_values(["community", "commenters"], ascending=[True, False]).reset_index(drop=True)
    n = len(nodes)
    angles = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ang = dict(zip(nodes["slug"], angles))
    comm = dict(zip(nodes["slug"], nodes["community"]))

    drawn = edges[edges["comments"] >= MIN_COMMENTS].copy()
    wmax = np.sqrt(drawn["comments"].max())
    scale = 0.075 / wmax   # widest ribbon root ~ 0.075 of the radius

    f, ax = dk.fig(9, 9)
    ax.set_xlim(-1.3, 1.3); ax.set_ylim(-1.3, 1.5)
    ax.set_aspect("equal"); ax.axis("off"); ax.grid(False)
    R = 1.0
    # Thin ribbons first so the heavy ones sit on top.
    for _, r in drawn.sort_values("comments").iterrows():
        w = np.sqrt(r["comments"]) * scale
        same = comm[r["commenter"]] == comm[r["target"]]
        color = dk.SERIES[comm[r["commenter"]] % len(dk.SERIES)]
        ribbon(ax, ang[r["commenter"]], ang[r["target"]], w, 0.0025, color,
               alpha=0.62 if same else 0.40, R=R)

    written = edges.groupby("commenter")["comments"].sum()
    received = edges.groupby("target")["comments"].sum()
    for _, nd in nodes.iterrows():
        th = ang[nd["slug"]]
        p = np.array([R * np.cos(th), R * np.sin(th)])
        out_n = int(written.get(nd["slug"], 0))
        color = dk.SERIES[nd["community"] % len(dk.SERIES)]
        # Dot area ~ comments written on other channels; channels that never
        # commented elsewhere get a hollow dot.
        if out_n > 0:
            ax.scatter(*p, s=14 + 1.1 * out_n ** 0.75, color=color,
                       edgecolors=dk.SURFACE, linewidths=0.4, zorder=3)
        else:
            ax.scatter(*p, s=16, facecolors=dk.SURFACE, edgecolors=color,
                       linewidths=0.8, zorder=3)
        rot = np.degrees(th)
        ha = "left" if -90 < rot < 90 else "right"
        rot2 = rot if ha == "left" else rot + 180
        lab = f"{nd['slug']}  {out_n}/{int(received.get(nd['slug'], 0))}"
        ax.text(p[0] * 1.08, p[1] * 1.08, lab, fontsize=5, color=dk.INK2,
                rotation=rot2, rotation_mode="anchor", ha=ha, va="center")

    ax.set_title(f"Creators commenting on other tracked channels (pairs with >= {MIN_COMMENTS} "
                 "comments), arcs ordered by shared-audience community")
    f.tight_layout()
    n_pairs = len(drawn)
    dk.save(f, "g4_creator_comments_chord",
            title="Directed chord diagram: how often each tracked creator commented on other tracked channels",
            tables=["comments", "videos"], script=SCRIPT,
            n=f"{len(nodes)} channels, {int(edges['comments'].sum())} cross-channel comments, "
              f"{n_pairs}/{len(edges)} pairs drawn",
            date_range=DATE_RANGE, level="group", scope="network",
            note="Ribbon starts wide at the commenting creator and tapers to a point at the channel commented on; "
                 "width ~ sqrt(comments); colour = commenter's community (same order and colours as g4_network_chord).\n"
                 "Label: comments written on other channels / received from other creators. Dot area ~ comments "
                 "written; hollow dot = never commented on another tracked channel.\n"
                 "Commenter = comments.author_channel_id equal to a tracked channel id; own-video comments excluded. "
                 f"Pairs with fewer than {MIN_COMMENTS} comments are in creator_comment_edges.csv but not drawn.")


def _band(ax, x0, y0a, y0b, x1, y1a, y1b, color, alpha, zorder=1):
    """A cubic-Bezier ribbon from the vertical span [y0a,y0b] at x0 to [y1a,y1b] at x1."""
    cx0, cx1 = x0 + 0.45 * (x1 - x0), x1 - 0.45 * (x1 - x0)
    verts = [(x0, y0b), (cx0, y0b), (cx1, y1b), (x1, y1b),
             (x1, y1a), (cx1, y1a), (cx0, y0a), (x0, y0a), (x0, y0b)]
    codes = [MPath.MOVETO, MPath.CURVE4, MPath.CURVE4, MPath.CURVE4,
             MPath.LINETO, MPath.CURVE4, MPath.CURVE4, MPath.CURVE4, MPath.CLOSEPOLY]
    ax.add_patch(PathPatch(MPath(verts, codes), facecolor=color, edgecolor="none",
                           alpha=alpha, zorder=zorder))


def fig_flow(edges: pd.DataFrame, nodes: pd.DataFrame):
    """Writers on the left, receivers on the right, ribbon width = comment count.

    Every one of the 298 directed pairs is drawn, so node heights add up; the only
    departure from a strict Sankey is a minimum bar height so each label stays
    readable (the ribbons inside a padded bar are still drawn at true width).
    """
    comm = dict(zip(nodes["slug"], nodes["community"]))
    written = edges.groupby("commenter")["comments"].sum().sort_values(ascending=False)
    received = edges.groupby("target")["comments"].sum().sort_values(ascending=False)
    total = float(edges["comments"].sum())
    GAP, MIN_H, BAR_W = 0.004, 0.011, 0.018

    def layout(series):
        n = len(series)
        usable = 1.0 - GAP * (n - 1)
        h = np.maximum(series.values / total * usable, MIN_H)
        h = h / h.sum() * usable          # renormalise after padding
        tops = 1.0 - np.concatenate([[0], np.cumsum(h[:-1] + GAP)])
        return {k: (t - hh, t, hh / max(series[k], 1)) for k, t, hh in zip(series.index, tops, h)}

    L = layout(written)   # slug -> (bottom, top, units per comment)
    Rr = layout(received)
    x0, x1 = 0.0, 1.0

    f, ax = dk.fig(8, 11)
    ax.set_xlim(-0.33, 1.33); ax.set_ylim(-0.01, 1.01)
    ax.axis("off"); ax.grid(False)

    # Stack ribbons inside each bar, ordered by the other end's vertical position
    # so ribbons from one node fan out without crossing each other.
    out_cursor = {k: v[1] for k, v in L.items()}
    in_cursor = {k: v[1] for k, v in Rr.items()}
    e = edges.copy()
    e["ty"] = e["target"].map(lambda k: Rr[k][1])
    e["sy"] = e["commenter"].map(lambda k: L[k][1])
    left_span, right_span = {}, {}
    for _, r in e.sort_values(["sy", "ty"], ascending=[False, False]).iterrows():
        k = r["commenter"]; w = r["comments"] * L[k][2]
        left_span[(k, r["target"])] = (out_cursor[k] - w, out_cursor[k]); out_cursor[k] -= w
    for _, r in e.sort_values(["ty", "sy"], ascending=[False, False]).iterrows():
        k = r["target"]; w = r["comments"] * Rr[k][2]
        right_span[(r["commenter"], k)] = (in_cursor[k] - w, in_cursor[k]); in_cursor[k] -= w
    for _, r in e.sort_values("comments").iterrows():
        key = (r["commenter"], r["target"])
        a0, a1 = left_span[key]; b0, b1 = right_span[key]
        c = r["comments"]
        alpha = 0.25 if c < 3 else (0.45 if c < 20 else 0.65)
        _band(ax, x0 + BAR_W, a0, a1, x1, b0, b1,
              dk.SERIES[comm[r["commenter"]] % len(dk.SERIES)], alpha)

    for k, (b, t, _) in L.items():
        col = dk.SERIES[comm[k] % len(dk.SERIES)]
        ax.add_patch(Polygon([(x0, b), (x0 + BAR_W, b), (x0 + BAR_W, t), (x0, t)],
                             facecolor=col, edgecolor="none", zorder=3))
        ax.text(x0 - 0.012, (b + t) / 2, f"{k}  {int(written[k])}", fontsize=5.6,
                color=dk.INK2, ha="right", va="center")
    for k, (b, t, _) in Rr.items():
        col = dk.SERIES[comm[k] % len(dk.SERIES)]
        ax.add_patch(Polygon([(x1, b), (x1 + BAR_W, b), (x1 + BAR_W, t), (x1, t)],
                             facecolor=col, edgecolor="none", zorder=3))
        ax.text(x1 + BAR_W + 0.012, (b + t) / 2, f"{int(received[k])}  {k}", fontsize=5.6,
                color=dk.INK2, ha="left", va="center")
    ax.text(x0 + BAR_W / 2, 1.0 + 0.006, "writes comments on ...", fontsize=7, color=dk.INK,
            ha="center", va="bottom")
    ax.text(x1 + BAR_W / 2, 1.0 + 0.006, "... other tracked channels", fontsize=7, color=dk.INK,
            ha="center", va="bottom")
    ax.set_title("Who writes on whom: creator comments on other tracked channels, "
                 "all 298 directed pairs", pad=18)
    f.tight_layout()
    dk.save(f, "g4_creator_comments_flow",
            title="Flow diagram of creator comments: commenting channel (left) to channel commented on (right)",
            tables=["comments", "videos"], script=SCRIPT,
            n=f"{len(written)} writers, {len(received)} receivers, {int(total)} comments, {len(edges)} pairs",
            date_range=DATE_RANGE, level="group", scope="network",
            note="Ribbon width = number of comments; bar height = channel total (bars shorter than a label are "
                 "padded up, the ribbons inside stay at true width).\n"
                 "Colour = commenting channel's shared-audience community. A channel appears on both sides when it "
                 "both writes and receives.\n"
                 "Own-video comments excluded. Only comments from the tracked channel id count, not from personal "
                 "second accounts.")


def write_flow_html(edges: pd.DataFrame, nodes: pd.DataFrame):
    """Interactive version of fig_flow: groups/scripts/flow_template.html + embedded JSON."""
    tpl = (Path(__file__).resolve().parent / "flow_template.html").read_text(encoding="utf-8")
    names = {}
    for c, grp in nodes.sort_values("commenters", ascending=False).groupby("community"):
        names[str(int(c))] = f"community {int(c)} ({', '.join(grp['slug'].head(3))}, ...)"
    foot = (f"src: comments+videos | snapshot {dk.SNAPSHOT_DATE} (db clock {dk.EXPORT_TS}) | "
            f"N={edges['commenter'].nunique()} writers, {edges['target'].nunique()} receivers, "
            f"{int(edges['comments'].sum())} comments, {len(edges)} pairs | {DATE_RANGE} | {SCRIPT}\n"
            "Commenter = comments.author_channel_id equal to a tracked channel id; own-video comments excluded; "
            "a creator writing from a personal second account is not counted. Bars shorter than a label are padded, "
            "the ribbons inside keep their true width. Same community colours as g4_network_chord.png.")
    data = {
        "edges": [{"s": r.commenter, "t": r.target, "c": int(r.comments), "v": int(r.videos), "r": int(r.replies)}
                  for r in edges.itertuples()],
        "nodes": [{"slug": r.slug, "community": int(r.community), "commenters": int(r.commenters)}
                  for r in nodes.itertuples()],
        "community_names": names,
        "foot": foot,
    }
    body = tpl.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
    out = dk.FIGDIR / "g4_creator_comments_flow.html"
    out.write_text('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
                   '<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>\n<body>\n'
                   + body + '\n</body>\n</html>\n', encoding="utf-8")
    print(f"wrote {out}")


def fig_matrix(edges: pd.DataFrame, nodes: pd.DataFrame):
    """Writers x receivers, log colour, every nonzero count printed, totals in the margins."""
    comm = dict(zip(nodes["slug"], nodes["community"]))
    written = edges.groupby("commenter")["comments"].sum().sort_values(ascending=False)
    received = edges.groupby("target")["comments"].sum().sort_values(ascending=False)
    rows, cols = list(written.index), list(received.index)
    M = (edges.pivot(index="commenter", columns="target", values="comments")
         .reindex(index=rows, columns=cols).fillna(0).to_numpy(dtype=float))

    f = dk.plt.figure(figsize=(10.5, 10.5))
    gs = f.add_gridspec(2, 2, width_ratios=[8, 1.3], height_ratios=[1.3, 8], wspace=0.02, hspace=0.02)
    ax = f.add_subplot(gs[1, 0]); axt = f.add_subplot(gs[0, 0], sharex=ax); axr = f.add_subplot(gs[1, 1], sharey=ax)

    masked = np.ma.masked_where(M == 0, M)
    cmap = dk.matplotlib.colormaps[dk.SEQ].copy(); cmap.set_bad(dk.PANEL)
    ax.imshow(masked, cmap=cmap, norm=LogNorm(vmin=1, vmax=M.max()), aspect="auto")
    ax.set_xticks(range(len(cols))); ax.set_yticks(range(len(rows)))
    ax.set_xticklabels(cols, rotation=90, fontsize=5.6)
    ax.set_yticklabels(rows, fontsize=5.6)
    for i in range(len(rows)):
        for j in range(len(cols)):
            v = int(M[i, j])
            if v:
                ax.text(j, i, str(v), fontsize=4.6, ha="center", va="center",
                        color=dk.INK if v < 40 else dk.SURFACE)
    ax.set_xlabel("channel commented on (sorted by comments received)")
    ax.set_ylabel("commenting channel (sorted by comments written)")
    ax.grid(False)
    for s_ in ax.spines.values():
        s_.set_visible(False)

    axt.bar(range(len(cols)), received.values, color=[dk.SERIES[comm[k] % len(dk.SERIES)] for k in cols], width=0.8)
    axt.tick_params(labelbottom=False, bottom=False)
    axt.set_ylabel("received", fontsize=7)
    for j, v in enumerate(received.values):
        axt.text(j, v, str(int(v)), fontsize=4.6, ha="center", va="bottom", color=dk.INK2)
    axr.barh(range(len(rows)), written.values, color=[dk.SERIES[comm[k] % len(dk.SERIES)] for k in rows], height=0.8)
    axr.tick_params(labelleft=False, left=False)
    axr.set_xlabel("written", fontsize=7)
    for i, v in enumerate(written.values):
        axr.text(v, i, " " + str(int(v)), fontsize=4.6, ha="left", va="center", color=dk.INK2)
    for a in (axt, axr):
        a.grid(False)
        for s_ in a.spines.values():
            s_.set_visible(False)
        a.tick_params(labelsize=6)
    axt.set_title("Creator comments on other tracked channels: who writes (rows) on whom (columns)")
    dk.save(f, "g4_creator_comments_matrix",
            title="Directed matrix of creator comments with written/received totals in the margins",
            tables=["comments", "videos"], script=SCRIPT,
            n=f"{len(rows)} writers x {len(cols)} receivers, {int(M.sum())} comments",
            date_range=DATE_RANGE, level="group", scope="network",
            note="Cell = comments written by the row channel on the column channel (log colour scale, every "
                 "nonzero count printed). Bar colour = shared-audience community. Own-video comments excluded; "
                 "only the tracked channel id is matched.")


def main():
    ch = dk.channel_map()[["id", "slug"]]
    edges, own = directed_edges(ch)
    edges.to_csv(gl.DATA_DIR / "creator_comment_edges.csv", index=False)
    nodes = pd.read_csv(gl.DATA_DIR / "network_nodes.csv")
    written = edges.groupby("commenter")["comments"].sum()
    received = edges.groupby("target")["comments"].sum()
    out = nodes[["channel_id", "slug", "community"]].copy()
    out["written_on_others"] = out["slug"].map(written).fillna(0).astype(int)
    out["received_from_creators"] = out["slug"].map(received).fillna(0).astype(int)
    out["channels_commented_on"] = out["slug"].map(edges.groupby("commenter")["target"].nunique()).fillna(0).astype(int)
    out.sort_values("written_on_others", ascending=False).to_csv(
        gl.DATA_DIR / "creator_comment_nodes.csv", index=False)
    print(f"own-video comments by creators dropped: {own}")
    print(f"cross-channel comments: {int(edges['comments'].sum())} over {len(edges)} directed pairs; "
          f"{edges['commenter'].nunique()} creators commented elsewhere, "
          f"{edges['target'].nunique()} channels received creator comments")
    print(out.head(12).to_string(index=False))
    fig_chord(edges, nodes)
    fig_flow(edges, nodes)
    write_flow_html(edges, nodes)
    fig_matrix(edges, nodes)


if __name__ == "__main__":
    main()
