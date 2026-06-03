#!/usr/bin/env python3
"""
Plots from the REAL tracker database (CSV export in data/csv/).

  py -3.11 analysis/db_plots.py

Every panel here is built from measured data exported from the live Postgres
(no synthetic data):

  video_stats   60.9k rows  — views over time (likes/comments not yet collected)
  videos         8.6k rows  — published_at, duration, channel, tier
  video_variants  434 rows  — real A/B title+thumbnail bundles (observation_n = served share)
  video_titles   8.9k rows  — every title observed (corpus text)
  comments       279k rows  — author_channel_id, like_count (audience graph)
  channel_stats  1006 rows  — subscriber / total-view snapshots
  channels         23 tracked

Output: PNGs + gallery_db.png in analysis/plots/.
Style: plain dark theme matching the dashboard.
"""

from __future__ import annotations

import csv
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import image as mpimg
from scipy.cluster.hierarchy import linkage, fcluster
from scipy.signal import savgol_filter

csv.field_size_limit(1 << 24)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(ROOT, "data", "csv")
OUT = os.path.join(ROOT, "analysis", "plots")
os.makedirs(OUT, exist_ok=True)

BG = "#14161a"; FG = "#d6d9dd"; GRID = "#2a2e35"
ACCENT = ["#5ea0e0", "#e0915e", "#76c47a", "#c47ab8", "#d6c45e", "#7ad6d0"]
plt.rcParams.update({
    "figure.facecolor": BG, "axes.facecolor": BG, "savefig.facecolor": BG,
    "axes.edgecolor": GRID, "axes.labelcolor": FG, "text.color": FG,
    "xtick.color": FG, "ytick.color": FG, "grid.color": GRID,
    "axes.grid": True, "grid.alpha": 0.35, "font.size": 9,
    "axes.titlesize": 11, "figure.titlesize": 13,
    "axes.spines.top": False, "axes.spines.right": False, "font.family": "DejaVu Sans",
})

GERMAN_STOP = set("""
und der die das ist ein eine einen einem eines auch dann dass oder aber wie was wenn
ihr wir ich du sie er es man also mal nur noch schon sehr hier da wo den dem des im in
an auf mit für von zu zum zur bei aus nach vor über unter um durch ohne gegen sich nicht
kein keine ja nein so jetzt mehr immer wieder etwas ganz halt eben eigentlich the and to
of for with your you my a is in on it i we this that these new test review home smart
""".split())


def parse_ts(s: str):
    if not s:
        return None
    s = s.strip()
    # "2026-05-25 20:09:49.549+00"  ->  fromisoformat-friendly
    s = s.replace(" ", "T")
    s = re.sub(r"([+-]\d{2})$", r"\1:00", s)  # +00 -> +00:00
    try:
        return datetime.fromisoformat(s)
    except ValueError:
        return None


def rows(name):
    with open(os.path.join(CSV, name), encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


# --------------------------------------------------------------------------- #
# Load core tables
# --------------------------------------------------------------------------- #
print("[load] videos / channels …")
VIDEO_CHANNEL = {}
DURATION = {}
PUBLISHED = {}
IS_SHORT = {}
for r in rows("videos.csv"):
    VIDEO_CHANNEL[r["id"]] = r["channel_id"]
    DURATION[r["id"]] = int(r["duration_s"]) if r["duration_s"] else None
    PUBLISHED[r["id"]] = parse_ts(r["published_at"])
    IS_SHORT[r["id"]] = r["is_short"] == "t"

CHANNEL_TITLE = {}
for r in rows("channels.csv"):
    CHANNEL_TITLE[r["id"]] = (r.get("title") or r["id"])[:24]

print("[load] video_stats …")
STATS = defaultdict(list)  # video_id -> [(ts, views)]
for r in rows("video_stats.csv"):
    if not r["views"]:
        continue
    t = parse_ts(r["observed_at"])
    if t:
        STATS[r["video_id"]].append((t, int(r["views"])))
for v in STATS.values():
    v.sort()
LATEST_VIEWS = {vid: pts[-1][1] for vid, pts in STATS.items() if pts}
print(f"       {len(LATEST_VIEWS)} videos with view history")

_SAVED = []


def save(fig, name):
    p = os.path.join(OUT, name)
    fig.savefig(p, dpi=120, bbox_inches="tight")
    plt.close(fig)
    _SAVED.append(p)
    print(f"[plot] {name}")


def tag(ax, txt):
    ax.text(0.99, 0.02, txt, transform=ax.transAxes, ha="right", va="bottom",
            fontsize=7, color="#6f9f6f", style="italic")


# =========================================================================== #
def plot_view_tail():
    v = np.array([x for x in LATEST_VIEWS.values() if x > 0], dtype=float)
    vs = np.sort(v)
    ccdf = 1.0 - np.arange(vs.size) / vs.size
    cum = np.cumsum(vs) / vs.sum()
    p = np.arange(1, vs.size + 1) / vs.size
    gini = 1 - 2 * np.trapezoid(cum, p)
    top1 = vs[int(0.99 * vs.size):].sum() / vs.sum()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4.4))
    ax1.loglog(vs, ccdf, color=ACCENT[0], lw=2)
    ax1.set_title("View-count CCDF (log–log)"); ax1.set_xlabel("views ≥ x"); ax1.set_ylabel("P(V ≥ x)")
    tag(ax1, f"real · {vs.size} videos")
    ax2.plot([0, 1], [0, 1], color=GRID, ls="--")
    ax2.plot(np.concatenate([[0], p]), np.concatenate([[0], cum]), color=ACCENT[2], lw=2)
    ax2.fill_between(np.concatenate([[0], p]), np.concatenate([[0], cum]),
                     np.concatenate([[0], p]), color=ACCENT[2], alpha=0.15)
    ax2.set_title(f"Lorenz curve · Gini = {gini:.3f} · top 1% = {top1*100:.0f}% of views")
    ax2.set_xlabel("cumulative share of videos"); ax2.set_ylabel("cumulative share of views")
    tag(ax2, f"real · {vs.size} videos")
    fig.suptitle("View inequality across all tracked videos")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_01_view_tail.png")


def plot_growth_archetypes():
    G = 20
    mats, vids = [], []
    for vid, pts in STATS.items():
        if len(pts) < 10:
            continue
        t = np.array([(ts - pts[0][0]).total_seconds() for ts, _ in pts], dtype=float)
        y = np.array([v for _, v in pts], dtype=float)
        if t[-1] <= 0 or y.max() - y.min() < 1:
            continue
        gt = np.linspace(0, t[-1], G)
        gy = np.interp(gt, t, y)
        gy = (gy - gy.min()) / (gy.max() - gy.min())
        mats.append(gy); vids.append(vid)
    M = np.array(mats)
    if len(M) < 8:
        print("       too few dense series for archetypes"); return
    k = 4
    lab = fcluster(linkage(M, method="ward"), k, criterion="maxclust")
    hrs = np.linspace(0, 1, G)
    fig, axes = plt.subplots(2, 2, figsize=(9, 6.5))
    fig.suptitle(f"View-growth archetypes — {len(M)} densely-polled videos (first ~3 days, normalized)")
    for ci, ax in zip(range(1, k + 1), axes.ravel()):
        mem = M[lab == ci]
        for m in mem:
            ax.plot(hrs, m, color=ACCENT[ci % len(ACCENT)], alpha=0.12, lw=0.7)
        if len(mem):
            ax.plot(hrs, mem.mean(0), color="#ffffff", lw=2)
        ax.set_title(f"cluster {ci}  (n={len(mem)})")
        ax.set_xlabel("fraction of observation window"); ax.set_ylabel("views (norm.)")
        tag(ax, "real")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_02_growth_archetypes.png")


def plot_ab_variants():
    by_video = defaultdict(list)
    for r in rows("video_variants.csv"):
        by_video[r["video_id"]].append({
            "title_id": r["title_id"], "thumb": r["thumbnail_id"],
            "slot": r["custom_slot"], "n": int(r["observation_n"] or 1),
        })
    titles = {r["id"]: r["title"] for r in rows("video_titles.csv")}
    counts = Counter(len(v) for v in by_video.values())
    multi = sorted([(vid, vs) for vid, vs in by_video.items() if len(vs) >= 2],
                   key=lambda x: -sum(b["n"] for b in x[1]))
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.8), gridspec_kw={"width_ratios": [1, 1.5]})
    ks = sorted(counts)
    ax1.bar([str(k) for k in ks], [counts[k] for k in ks], color=ACCENT[0])
    for k in ks:
        ax1.text(str(k), counts[k], str(counts[k]), ha="center", va="bottom", fontsize=8)
    ax1.set_title("Bundles per video under A/B test")
    ax1.set_xlabel("# (title, thumbnail) bundles"); ax1.set_ylabel("videos")
    tag(ax1, f"real · {len(by_video)} videos")
    # showcase the most-served multi-bundle video: served share per bundle
    if multi:
        vid, vs = multi[0]
        vs = sorted(vs, key=lambda b: -b["n"])
        total = sum(b["n"] for b in vs)
        shares = [b["n"] / total for b in vs]
        labels = []
        for i, b in enumerate(vs):
            t = titles.get(b["title_id"], f"title {b['title_id']}")
            labels.append((t[:38] + "…") if len(t) > 39 else t)
        ypos = np.arange(len(vs))[::-1]
        bars = ax2.barh(ypos, shares, color=[ACCENT[i % len(ACCENT)] for i in range(len(vs))])
        for i, (b, s) in enumerate(zip(vs, shares)):
            ax2.text(s, ypos[i], f"  {s*100:.0f}%  (n={b['n']}, slot {b['slot'] or '–'})",
                     va="center", fontsize=8)
        ax2.set_yticks(ypos); ax2.set_yticklabels(labels, fontsize=8)
        ax2.set_xlim(0, max(shares) * 1.35)
        ax2.set_title(f"Served share per bundle — video {vid}\n(share = how often YouTube dealt it = algo preference)")
        ax2.set_xlabel("share of observations")
        tag(ax2, "real")
    fig.suptitle("Real A/B title+thumbnail bundles captured from anonymous search")
    fig.tight_layout(rect=(0, 0, 1, 0.93))
    save(fig, "db_03_ab_variants.png")


def plot_publishing_heatmap():
    grid = np.zeros((7, 24))
    n = 0
    for vid, ts in PUBLISHED.items():
        if ts is None:
            continue
        grid[ts.weekday(), ts.hour] += 1
        n += 1
    fig, ax = plt.subplots(figsize=(9.5, 4.2))
    im = ax.imshow(grid, aspect="auto", cmap="magma", origin="lower")
    ax.set_yticks(range(7)); ax.set_yticklabels(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    ax.set_xticks(range(0, 24, 2)); ax.set_xlabel("hour of day (UTC)")
    cb = fig.colorbar(im, ax=ax); cb.set_label("uploads", color=FG)
    plt.setp(plt.getp(cb.ax, "yticklabels"), color=FG)
    pd, ph = np.unravel_index(np.argmax(grid), grid.shape)
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    ax.set_title(f"Publishing heatmap — {n} videos · peak {days[pd]} {ph:02d}:00 UTC")
    ax.grid(False)
    tag(ax, f"real · {n} videos")
    fig.tight_layout()
    save(fig, "db_04_publishing_heatmap.png")


def plot_duration():
    longs = np.array([d for vid, d in DURATION.items() if d and not IS_SHORT.get(vid)], dtype=float)
    shorts = np.array([d for vid, d in DURATION.items() if d and IS_SHORT.get(vid)], dtype=float)
    alld = np.array([d for d in DURATION.values() if d and d > 0], dtype=float)
    fig, ax = plt.subplots(figsize=(9.5, 4.6))
    bins = np.logspace(0, np.log10(max(alld.max(), 10)), 40)
    ax.hist(longs, bins=bins, color=ACCENT[0], alpha=0.8, label=f"long-form (n={longs.size})")
    if shorts.size:
        ax.hist(shorts, bins=bins, color=ACCENT[1], alpha=0.8, label=f"shorts (n={shorts.size})")
    ax.set_xscale("log")
    ax.axvline(60, color=GRID, ls="--", lw=1)
    ax.set_xlabel("duration (seconds, log)"); ax.set_ylabel("videos")
    ax.set_title("Video duration distribution — shorts vs long-form")
    ax.legend(fontsize=8, framealpha=0.2)
    tag(ax, f"real · {alld.size} videos")
    fig.tight_layout()
    save(fig, "db_05_duration.png")


def plot_channel_landscape():
    latest = {}
    for r in rows("channel_stats.csv"):
        if not r["subscribers"]:
            continue
        t = parse_ts(r["observed_at"])
        cid = r["channel_id"]
        if cid not in latest or t > latest[cid][0]:
            latest[cid] = (t, int(r["subscribers"]))
    items = sorted(latest.items(), key=lambda x: x[1][1])
    if not items:
        print("       no channel_stats subs"); return
    labels = [CHANNEL_TITLE.get(c, c) for c, _ in items]
    subs = [s for _, (_, s) in items]
    vids_per = Counter(VIDEO_CHANNEL.values())
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 5.2), gridspec_kw={"width_ratios": [1.2, 1]})
    y = np.arange(len(items))
    ax1.barh(y, subs, color=ACCENT[0])
    ax1.set_yticks(y); ax1.set_yticklabels(labels, fontsize=7)
    ax1.set_xscale("log"); ax1.set_xlabel("subscribers (log)")
    ax1.set_title("Channel size")
    tag(ax1, f"real · {len(items)} channels")
    nvid = [vids_per.get(c, 0) for c, _ in items]
    ax2.scatter(nvid, subs, color=ACCENT[2], s=30)
    ax2.set_xscale("log"); ax2.set_yscale("log")
    ax2.set_xlabel("videos tracked (log)"); ax2.set_ylabel("subscribers (log)")
    ax2.set_title("Catalogue size vs audience")
    tag(ax2, "real")
    fig.suptitle("Competitive landscape of tracked channels")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_06_channel_landscape.png")


def plot_title_zipf():
    counts = Counter()
    seen = set()
    for r in rows("video_titles.csv"):
        if r["video_id"] in seen and r["is_canonical"] != "t":
            pass
        for w in re.findall(r"[a-zA-Zäöüß]+", (r["title"] or "").lower()):
            if len(w) < 3 or w in GERMAN_STOP:
                continue
            counts[w] += 1
    if not counts:
        return
    freqs = np.array(sorted(counts.values(), reverse=True), dtype=float)
    ranks = np.arange(1, freqs.size + 1)
    m = min(400, freqs.size)
    coef = np.polyfit(np.log10(ranks[:m]), np.log10(freqs[:m]), 1)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4.4))
    ax1.loglog(ranks, freqs, ".", color=ACCENT[0], ms=4, alpha=0.6)
    ax1.loglog(ranks[:m], 10 ** coef[1] * ranks[:m] ** coef[0], color="#fff", lw=1.5,
               label=f"slope s = {-coef[0]:.2f}")
    ax1.legend(fontsize=8, framealpha=0.2)
    ax1.set_title("Zipf's law on video-title vocabulary"); ax1.set_xlabel("rank"); ax1.set_ylabel("frequency")
    tag(ax1, "real · titles")
    top = counts.most_common(18)[::-1]
    ax2.barh([w for w, _ in top], [c for _, c in top], color=ACCENT[3])
    ax2.set_title("Top title keywords (stopwords removed)"); ax2.set_xlabel("count")
    tag(ax2, "real · titles")
    fig.suptitle("What the channels name their videos")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_07_title_zipf.png")


def plot_commenter_network():
    try:
        import networkx as nx
    except Exception:
        return
    # commenters (author_channel_id) per tracked channel; comments-per-author for superfans
    chan_commenters = defaultdict(set)
    author_count = Counter()
    print("[load] comments.csv (streaming) …")
    n = 0
    for r in rows("comments.csv"):
        a = r["author_channel_id"]
        if not a:
            continue
        ch = VIDEO_CHANNEL.get(r["video_id"])
        if ch:
            chan_commenters[ch].add(a)
        author_count[a] += 1
        n += 1
    print(f"       {n} comments, {len(author_count)} distinct commenters")
    chans = [c for c in chan_commenters if chan_commenters[c]]
    G = nx.Graph()
    for c in chans:
        G.add_node(c, size=len(chan_commenters[c]))
    for i in range(len(chans)):
        for j in range(i + 1, len(chans)):
            shared = len(chan_commenters[chans[i]] & chan_commenters[chans[j]])
            if shared >= 3:
                G.add_edge(chans[i], chans[j], weight=shared)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.6), gridspec_kw={"width_ratios": [1.4, 1]})
    if G.number_of_edges():
        pos = nx.spring_layout(G, seed=7, weight="weight", k=0.9)
        w = np.array([G[u][v]["weight"] for u, v in G.edges()], dtype=float)
        nx.draw_networkx_edges(G, pos, ax=ax1, width=0.5 + 4 * w / w.max(), edge_color="#3a4049", alpha=0.6)
        deg = np.array([G.nodes[nd]["size"] for nd in G.nodes()], dtype=float)
        nx.draw_networkx_nodes(G, pos, ax=ax1, node_color=ACCENT[0],
                               node_size=120 + 1200 * deg / deg.max(), edgecolors="#0d0f12")
        nx.draw_networkx_labels(G, pos, labels={c: CHANNEL_TITLE.get(c, c) for c in G.nodes()},
                                font_color=FG, font_size=7, ax=ax1)
    ax1.set_title("Shared-commenter network (edge = ≥3 commenters in common)")
    ax1.axis("off"); tag(ax1, "real")
    # superfans
    top = author_count.most_common(15)[::-1]
    ax2.barh(range(len(top)), [c for _, c in top], color=ACCENT[4])
    ax2.set_yticks(range(len(top)))
    ax2.set_yticklabels([(a[:14]) for a, _ in top], fontsize=7)
    ax2.set_title("Most prolific commenters (by channel id)")
    ax2.set_xlabel("comments")
    tag(ax2, f"real · {len(author_count)} commenters")
    fig.suptitle("Audience overlap & superfans")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_08_commenter_network.png")


def _phash_int(s):
    if not s:
        return None
    s = s.strip()
    if s.startswith("\\x"):
        s = s[2:]
    try:
        return int(s, 16)
    except ValueError:
        return None


def plot_thumbnail_phash(max_hamming=10):
    try:
        import networkx as nx
    except Exception:
        return
    nodes = []
    for r in rows("thumbnails.csv"):
        h = _phash_int(r.get("phash"))
        ch = VIDEO_CHANNEL.get(r.get("video_id"))
        if h is not None and ch:
            nodes.append((r["id"], h, ch))
    if len(nodes) < 10:
        print("       too few thumbnails for phash graph"); return
    G = nx.Graph()
    for tid, _, ch in nodes:
        G.add_node(tid, channel=ch)
    for i in range(len(nodes)):
        hi = nodes[i][1]
        for j in range(i + 1, len(nodes)):
            if bin(hi ^ nodes[j][1]).count("1") <= max_hamming:
                G.add_edge(nodes[i][0], nodes[j][0])
    chan_list = sorted({ch for _, _, ch in nodes})
    cidx = {c: i for i, c in enumerate(chan_list)}
    iso = [n for n in G.nodes() if G.degree(n) == 0]
    clusters = nx.number_connected_components(G) - len(iso)
    pos = nx.spring_layout(G, seed=11, k=0.4)
    fig, ax = plt.subplots(figsize=(9, 6.8))
    nx.draw_networkx_edges(G, pos, ax=ax, edge_color="#3a4049", alpha=0.6, width=0.8)
    colors = [ACCENT[cidx[G.nodes[n]["channel"]] % len(ACCENT)] for n in G.nodes()]
    nx.draw_networkx_nodes(G, pos, ax=ax, node_color=colors, node_size=45,
                           edgecolors="#0d0f12", linewidths=0.4)
    ax.set_title(f"Thumbnail near-duplicate graph (Hamming ≤ {max_hamming}) — "
                 f"{clusters} reuse clusters among {len(nodes)} thumbnails")
    ax.axis("off")
    from matplotlib.lines import Line2D
    handles = [Line2D([0], [0], marker="o", color="none",
                      markerfacecolor=ACCENT[cidx[c] % len(ACCENT)], markersize=7,
                      label=CHANNEL_TITLE.get(c, c)) for c in chan_list[:8]]
    ax.legend(handles=handles, fontsize=7, loc="lower left", framealpha=0.2, ncol=2, title="channel")
    tag(ax, f"real · {len(nodes)} thumbnails")
    fig.tight_layout()
    save(fig, "db_09_thumbnail_phash.png")


def plot_changepoint_variant():
    if not STATS:
        return
    vid, pts = max(STATS.items(), key=lambda kv: len(kv[1]))
    if len(pts) < 25:
        print("       best video too sparse for changepoint"); return
    t0 = pts[0][0]
    hrs = np.array([(t - t0).total_seconds() / 3600 for t, _ in pts], dtype=float)
    views = np.array([v for _, v in pts], dtype=float)
    rate = np.clip(np.gradient(views, np.maximum(hrs, 1e-6)), 0, None)
    cp = int(np.argmax(np.abs(np.cumsum(rate - rate.mean()))))
    swaps = []
    for r in rows("video_variants.csv"):
        if r["video_id"] == vid:
            ft = parse_ts(r.get("first_seen_at"))
            if ft and (ft - t0).total_seconds() >= 0:
                swaps.append((ft - t0).total_seconds() / 3600)
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9, 6), sharex=True)
    ax1.plot(hrs, views, color=ACCENT[0], lw=2)
    ax1.axvline(hrs[cp], color="#76c47a", ls=":", lw=1.5, label="detected changepoint")
    for i, sw in enumerate(swaps):
        ax1.axvline(sw, color="#e0915e", ls="--", lw=1.2, label="variant first seen" if i == 0 else None)
    ax1.set_title(f"Cumulative views — video {vid}"); ax1.set_ylabel("views")
    ax1.legend(loc="upper left", fontsize=8, framealpha=0.2); tag(ax1, f"real · {len(pts)} obs")
    win = min(len(rate) if len(rate) % 2 else len(rate) - 1, 11)
    smooth = savgol_filter(rate, win, 2) if win >= 5 else rate
    ax2.plot(hrs, rate, color="#9aa0a6", lw=0.9, alpha=0.6)
    ax2.plot(hrs, smooth, color=ACCENT[0], lw=2)
    ax2.axvline(hrs[cp], color="#76c47a", ls=":", lw=1.5)
    for sw in swaps:
        ax2.axvline(sw, color="#e0915e", ls="--", lw=1.2)
    ax2.set_title("View-rate (raw + smoothed)"); ax2.set_xlabel("hours since first observation")
    ax2.set_ylabel("views / hour"); tag(ax2, f"real · {len(pts)} obs")
    fig.suptitle("Changepoint detection joined to logged variant swaps")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_10_changepoint_variant.png")


def plot_title_features():
    vel = {}
    for vid, pts in STATS.items():
        if len(pts) < 3:
            continue
        h = (pts[-1][0] - pts[0][0]).total_seconds() / 3600
        if h < 6:
            continue
        d = (pts[-1][1] - pts[0][1]) / h
        if d >= 0:
            vel[vid] = d
    canon = {}
    for r in rows("video_titles.csv"):
        if r.get("is_canonical") == "t":
            canon[r["video_id"]] = r.get("title", "")
    data = []
    for vid, v in vel.items():
        ttl = canon.get(vid)
        if not ttl:
            continue
        letters = [c for c in ttl if c.isalpha()]
        caps = sum(c.isupper() for c in letters) / (len(letters) or 1)
        data.append(({
            "length (chars)": len(ttl), "word count": len(ttl.split()),
            "has number": 1.0 if re.search(r"\d", ttl) else 0.0,
            "has '?'": 1.0 if "?" in ttl else 0.0,
            "has '!'": 1.0 if "!" in ttl else 0.0,
            "ALL-CAPS ratio": caps,
            "has '|' / ':'": 1.0 if re.search(r"[|:]", ttl) else 0.0,
        }, v))
    if len(data) < 40:
        print("       too few titled videos with velocity"); return
    y = np.array([np.log1p(v) for _, v in data])
    names = list(data[0][0].keys())
    corrs = []
    for nm in names:
        x = np.array([d[0][nm] for d in data], dtype=float)
        corrs.append(0.0 if x.std() == 0 else float(np.corrcoef(x, y)[0, 1]))
    order = np.argsort(corrs)
    fig, ax = plt.subplots(figsize=(8.5, 4.6))
    cs = [corrs[i] for i in order]
    ax.barh([names[i] for i in order], cs, color=[ACCENT[2] if c >= 0 else ACCENT[1] for c in cs])
    ax.axvline(0, color=GRID, lw=1)
    ax.set_title("Title features vs log view-velocity (Pearson r)")
    ax.set_xlabel("correlation with views/hour")
    tag(ax, f"real · {len(data)} videos")
    fig.tight_layout()
    save(fig, "db_11_title_features.png")


def contact_sheet():
    if not _SAVED:
        return
    imgs = [mpimg.imread(p) for p in _SAVED]
    n = len(imgs); cols = 2; rows_ = (n + cols - 1) // cols
    fig, axes = plt.subplots(rows_, cols, figsize=(13, 4.2 * rows_))
    for ax, im, p in zip(np.array(axes).ravel(), imgs, _SAVED):
        ax.imshow(im); ax.set_title(os.path.basename(p), fontsize=8); ax.axis("off")
    for ax in np.array(axes).ravel()[n:]:
        ax.axis("off")
    fig.suptitle("Smart-Home YouTube tracker — REAL database analysis gallery", fontsize=15)
    fig.tight_layout(rect=(0, 0, 1, 0.985))
    fig.savefig(os.path.join(OUT, "gallery_db.png"), dpi=90, bbox_inches="tight")
    plt.close(fig)
    print(f"[plot] gallery_db.png ({n} panels)")


def main():
    plot_view_tail()
    plot_growth_archetypes()
    plot_ab_variants()
    plot_publishing_heatmap()
    plot_duration()
    plot_channel_landscape()
    plot_title_zipf()
    plot_commenter_network()
    plot_thumbnail_phash()
    plot_changepoint_variant()
    plot_title_features()
    contact_sheet()
    print(f"\nDone. {len(_SAVED)} PNGs in {OUT}")


if __name__ == "__main__":
    main()
