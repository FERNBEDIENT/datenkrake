#!/usr/bin/env python3
"""
More plots from the REAL tracker database (CSV export in data/csv/).
Companion to db_plots.py — eight additional analyses.

  py -3.11 analysis/db_plots_extra.py   -> gallery_db_extra.png

Panels:
  e1  Trending now — view-velocity (views/hour) leaderboard + curves
  e2  Benford's law on view counts (naturalness check, chi-square)
  e3  Comment-like heavy tail (CCDF) + engagement vitals
  e4  Title churn — how often videos change/A-B their titles
  e5  Engagement scaling — views vs comments (log–log) + per-channel funnel
  e6  Spearman correlation heatmap across video metrics
  e7  Video age vs views — the long-tail accumulation / decay
  e8  Title brand co-occurrence network (which products get named together)
"""

from __future__ import annotations

import csv
import os
import re
from collections import Counter, defaultdict
from datetime import datetime

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import image as mpimg
from scipy.stats import spearmanr

csv.field_size_limit(1 << 24)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSVD = os.path.join(ROOT, "data", "csv")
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

STOP = set("""
und der die die das ist ein eine einen einem auch dann dass oder aber wie was wenn ihr wir
ich du sie er es man also mal nur noch schon sehr hier da wo den dem des im in an auf mit
für von zu zum zur bei aus nach vor über unter um durch ohne gegen sich nicht kein keine
the and to of for with your you my a is in on it i we this that new test review home smart
home｜｜ vs your im so do des per den dein
""".split())


def parse_ts(s):
    if not s:
        return None
    s = s.strip().replace(" ", "T")
    s = re.sub(r"([+-]\d{2})$", r"\1:00", s)
    try:
        return datetime.fromisoformat(s)
    except ValueError:
        return None


def rows(name):
    with open(os.path.join(CSVD, name), encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


# --------------------------------------------------------------------------- #
print("[load] videos / channels …")
VCHAN, DUR, PUB, SHORT = {}, {}, {}, {}
for r in rows("videos.csv"):
    VCHAN[r["id"]] = r["channel_id"]
    DUR[r["id"]] = int(r["duration_s"]) if r["duration_s"] else None
    PUB[r["id"]] = parse_ts(r["published_at"])
    SHORT[r["id"]] = r["is_short"] == "t"
CTITLE = {r["id"]: (r.get("title") or r["id"])[:22] for r in rows("channels.csv")}

print("[load] video_stats …")
STATS = defaultdict(list)
for r in rows("video_stats.csv"):
    if r["views"]:
        t = parse_ts(r["observed_at"])
        if t:
            STATS[r["video_id"]].append((t, int(r["views"])))
for v in STATS.values():
    v.sort()
LATEST = {k: v[-1][1] for k, v in STATS.items() if v}
NOW = max((v[-1][0] for v in STATS.values() if v), default=None)

print("[load] comments aggregates …")
CCOUNT = Counter()          # per video comment count
CLIKES_SUM = Counter()      # per video sum of comment likes
LIKE_SAMPLE = []            # like_counts for CCDF
hearted = creator = verified = total_c = 0
chan_ccount = Counter()
for r in rows("comments.csv"):
    vid = r["video_id"]
    CCOUNT[vid] += 1
    lk = int(r["like_count"]) if r["like_count"] else 0
    CLIKES_SUM[vid] += lk
    LIKE_SAMPLE.append(lk)
    if r["is_hearted"] == "t":
        hearted += 1
    if r["author_is_creator"] == "t":
        creator += 1
    if r["author_is_verified"] == "t":
        verified += 1
    ch = VCHAN.get(vid)
    if ch:
        chan_ccount[ch] += 1
    total_c += 1
LIKE_SAMPLE = np.array(LIKE_SAMPLE)
print(f"       {total_c} comments aggregated")

_SAVED = []


def save(fig, name):
    p = os.path.join(OUT, name)
    fig.savefig(p, dpi=120, bbox_inches="tight")
    plt.close(fig)
    _SAVED.append(p)
    print(f"[plot] {name}")


def tag(ax, txt="real"):
    ax.text(0.99, 0.02, txt, transform=ax.transAxes, ha="right", va="bottom",
            fontsize=7, color="#6f9f6f", style="italic")


# =========================================================================== #
def e1_trending():
    """View velocity (views/hour) from the polling window — the HOT-tier signal."""
    vel = []
    curves = {}
    for vid, pts in STATS.items():
        if len(pts) < 8:
            continue
        h = np.array([(t - pts[0][0]).total_seconds() / 3600 for t, _ in pts])
        y = np.array([v for _, v in pts], dtype=float)
        if h[-1] < 6:
            continue
        slope = np.polyfit(h, y, 1)[0]  # views per hour
        vel.append((slope, vid))
        curves[vid] = (h, y)
    vel.sort(reverse=True)
    top = vel[:12]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.2), gridspec_kw={"width_ratios": [1, 1.2]})
    labels = [f"{CTITLE.get(VCHAN.get(v),'?')[:16]} · {v[:6]}" for _, v in top][::-1]
    vals = [s for s, _ in top][::-1]
    ax1.barh(range(len(top)), vals, color=ACCENT[1])
    ax1.set_yticks(range(len(top))); ax1.set_yticklabels(labels, fontsize=7)
    ax1.set_xlabel("views / hour (fit over window)")
    ax1.set_title("Trending now — fastest-accelerating videos")
    tag(ax1, f"real · {len(vel)} dense series")
    for i, (s, vid) in enumerate(top[:6]):
        h, y = curves[vid]
        ax2.plot(h, (y - y[0]) / 1000, color=ACCENT[i % len(ACCENT)], lw=1.8,
                 label=f"{vid[:7]} (+{s/1000:.1f}k/h)")
    ax2.set_xlabel("hours since first observation"); ax2.set_ylabel("views gained (thousands)")
    ax2.set_title("Top-6 view accumulation during the ~3-day window")
    ax2.legend(fontsize=7, framealpha=0.2)
    tag(ax2)
    fig.suptitle("View velocity — the signal that promotes a video to the HOT poll tier")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_e1_trending.png")


def e2_benford():
    v = np.array([x for x in LATEST.values() if x > 0], dtype=float)
    fd = np.array([int(str(int(x))[0]) for x in v])
    obs = np.array([(fd == d).mean() for d in range(1, 10)])
    exp = np.log10(1 + 1 / np.arange(1, 10))
    chi = (((obs - exp) * len(v)) ** 2 / (exp * len(v))).sum()
    fig, ax = plt.subplots(figsize=(8.5, 4.8))
    x = np.arange(1, 10)
    ax.bar(x - 0.18, obs, width=0.36, color=ACCENT[0], label="observed")
    ax.plot(x, exp, "o-", color=ACCENT[1], lw=2, ms=7, label="Benford expected")
    ax.set_xticks(x); ax.set_xlabel("leading digit of view count"); ax.set_ylabel("share")
    ax.set_title(f"Benford's law on view counts — χ² = {chi:.1f}  (organic ≈ follows the curve)")
    ax.legend(fontsize=9, framealpha=0.2)
    tag(ax, f"real · {len(v)} videos")
    fig.tight_layout()
    save(fig, "db_e2_benford.png")


def e3_comment_likes():
    lk = LIKE_SAMPLE[LIKE_SAMPLE > 0]
    ls = np.sort(lk)
    ccdf = 1.0 - np.arange(ls.size) / ls.size
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.6), gridspec_kw={"width_ratios": [1.3, 1]})
    ax1.loglog(ls, ccdf, color=ACCENT[0], lw=2)
    ax1.set_xlabel("comment likes ≥ x"); ax1.set_ylabel("P(likes ≥ x)")
    ax1.set_title(f"Comment-like heavy tail — top comment got {int(LIKE_SAMPLE.max())} likes")
    tag(ax1, f"real · {lk.size} liked comments")
    vitals = [
        ("hearted by creator", hearted / total_c),
        ("creator-authored", creator / total_c),
        ("verified author", verified / total_c),
        ("zero likes", (LIKE_SAMPLE == 0).mean()),
        ("≥10 likes", (LIKE_SAMPLE >= 10).mean()),
    ]
    yp = np.arange(len(vitals))[::-1]
    ax2.barh(yp, [v for _, v in vitals], color=ACCENT[2])
    for i, (lab, val) in enumerate(vitals):
        ax2.text(val, yp[i], f"  {val*100:.1f}%", va="center", fontsize=8)
    ax2.set_yticks(yp); ax2.set_yticklabels([l for l, _ in vitals], fontsize=8)
    ax2.set_xlim(0, max(v for _, v in vitals) * 1.3)
    ax2.set_title("Comment engagement vitals")
    tag(ax2, f"real · {total_c} comments")
    fig.suptitle("Audience engagement in the comment section")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_e3_comment_likes.png")


def e4_title_churn():
    per_video = Counter()
    per_video_canon = Counter()
    vid_titles = defaultdict(list)
    for r in rows("video_titles.csv"):
        per_video[r["video_id"]] += 1
        if r["is_canonical"] == "t":
            per_video_canon[r["video_id"]] += 1
        vid_titles[r["video_id"]].append(r["title"])
    dist = Counter(per_video.values())
    # churn by channel: share of a channel's videos that have >1 title
    chan_total = Counter()
    chan_churn = Counter()
    for vid, n in per_video.items():
        ch = VCHAN.get(vid)
        if not ch:
            continue
        chan_total[ch] += 1
        if n > 1:
            chan_churn[ch] += 1
    rates = [(chan_churn[c] / chan_total[c], chan_total[c], c) for c in chan_total if chan_total[c] >= 20]
    rates.sort(reverse=True)
    rates = rates[:12]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.6))
    ks = sorted(dist)
    ax1.bar([str(k) for k in ks], [dist[k] for k in ks], color=ACCENT[3])
    ax1.set_yscale("log")
    ax1.set_xlabel("# distinct titles observed for a video"); ax1.set_ylabel("videos (log)")
    ax1.set_title("Title churn — most videos keep one title, some A/B several")
    tag(ax1, f"real · {sum(dist.values())} videos")
    yp = np.arange(len(rates))[::-1]
    ax2.barh(yp, [r[0] for r in rates], color=ACCENT[1])
    ax2.set_yticks(yp)
    ax2.set_yticklabels([f"{CTITLE.get(c,c)} (n={n})" for _, n, c in rates], fontsize=7)
    ax2.set_xlabel("share of videos with >1 title")
    ax2.set_title("Which channels rework titles the most")
    tag(ax2)
    fig.suptitle("Title experimentation across the catalogue")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_e4_title_churn.png")


def e5_engagement_scaling():
    xs, ys = [], []
    for vid, views in LATEST.items():
        c = CCOUNT.get(vid, 0)
        if views > 0 and c > 0:
            xs.append(views); ys.append(c)
    xs = np.array(xs, dtype=float); ys = np.array(ys, dtype=float)
    lx, ly = np.log10(xs), np.log10(ys)
    slope, inter = np.polyfit(lx, ly, 1)
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.6))
    ax1.scatter(xs, ys, s=10, color=ACCENT[0], alpha=0.35, edgecolors="none")
    gx = np.logspace(lx.min(), lx.max(), 50)
    ax1.plot(gx, 10 ** inter * gx ** slope, color="#fff", lw=2, label=f"slope = {slope:.2f}")
    ax1.set_xscale("log"); ax1.set_yscale("log")
    ax1.set_xlabel("views"); ax1.set_ylabel("comments captured")
    ax1.set_title("Engagement scaling — comments vs views")
    ax1.legend(fontsize=8, framealpha=0.2)
    tag(ax1, f"real · {xs.size} videos")
    # per-channel comments per 1k views (funnel)
    chan_views = Counter(); chan_comments = Counter()
    for vid, views in LATEST.items():
        ch = VCHAN.get(vid)
        if ch and views > 0:
            chan_views[ch] += views
            chan_comments[ch] += CCOUNT.get(vid, 0)
    funnel = [(1000 * chan_comments[c] / chan_views[c], c) for c in chan_views if chan_views[c] > 5000]
    funnel.sort(reverse=True); funnel = funnel[:12]
    yp = np.arange(len(funnel))[::-1]
    ax2.barh(yp, [f[0] for f in funnel], color=ACCENT[2])
    ax2.set_yticks(yp); ax2.set_yticklabels([CTITLE.get(c, c) for _, c in funnel], fontsize=7)
    ax2.set_xlabel("comments captured per 1,000 views")
    ax2.set_title("Comment intensity by channel")
    tag(ax2)
    fig.suptitle("How engagement scales with reach")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "db_e5_engagement_scaling.png")


def e6_spearman():
    n_titles = Counter(r["video_id"] for r in rows("video_titles.csv"))
    n_thumbs = Counter(r["video_id"] for r in rows("thumbnails.csv"))
    # canonical title length per video
    tlen = {}
    for r in rows("video_titles.csv"):
        if r["is_canonical"] == "t" or r["video_id"] not in tlen:
            tlen[r["video_id"]] = len(r["title"] or "")
    cols = {"views": [], "duration": [], "comments": [], "comment_likes": [],
            "n_titles": [], "n_thumbs": [], "title_len": [], "age_days": []}
    for vid, views in LATEST.items():
        if views <= 0 or PUB.get(vid) is None or NOW is None:
            continue
        cols["views"].append(views)
        cols["duration"].append(DUR.get(vid) or np.nan)
        cols["comments"].append(CCOUNT.get(vid, 0))
        cols["comment_likes"].append(CLIKES_SUM.get(vid, 0))
        cols["n_titles"].append(n_titles.get(vid, 1))
        cols["n_thumbs"].append(n_thumbs.get(vid, 0))
        cols["title_len"].append(tlen.get(vid, np.nan))
        cols["age_days"].append((NOW - PUB[vid]).total_seconds() / 86400)
    keys = list(cols)
    M = np.array([cols[k] for k in keys], dtype=float)
    k = len(keys)
    corr = np.full((k, k), np.nan)
    for i in range(k):
        for j in range(k):
            a, b = M[i], M[j]
            m = np.isfinite(a) & np.isfinite(b)
            if m.sum() >= 30:
                corr[i, j] = spearmanr(a[m], b[m]).correlation
    fig, ax = plt.subplots(figsize=(7.8, 6.6))
    im = ax.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
    ax.set_xticks(range(k)); ax.set_xticklabels(keys, rotation=45, ha="right", fontsize=8)
    ax.set_yticks(range(k)); ax.set_yticklabels(keys, fontsize=8)
    for i in range(k):
        for j in range(k):
            if np.isfinite(corr[i, j]):
                ax.text(j, i, f"{corr[i,j]:.2f}", ha="center", va="center",
                        fontsize=7, color="#111" if abs(corr[i, j]) > 0.5 else FG)
    cb = fig.colorbar(im, ax=ax, fraction=0.046); cb.set_label("Spearman ρ", color=FG)
    plt.setp(plt.getp(cb.ax, "yticklabels"), color=FG)
    ax.set_title("Spearman rank correlation across video metrics")
    ax.grid(False)
    tag(ax, f"real · {int(np.isfinite(M[0]).sum())} videos")
    fig.tight_layout()
    save(fig, "db_e6_spearman.png")


def e7_age_decay():
    xs, ys, cs = [], [], []
    for vid, views in LATEST.items():
        ts = PUB.get(vid)
        if ts is None or NOW is None or views <= 0:
            continue
        age = (NOW - ts).total_seconds() / 86400
        if age <= 0:
            continue
        xs.append(age); ys.append(views); cs.append(SHORT.get(vid, False))
    xs = np.array(xs); ys = np.array(ys); cs = np.array(cs)
    fig, ax = plt.subplots(figsize=(9.5, 5))
    ax.scatter(xs[~cs], ys[~cs], s=9, color=ACCENT[0], alpha=0.35, edgecolors="none", label="long-form")
    if cs.any():
        ax.scatter(xs[cs], ys[cs], s=9, color=ACCENT[1], alpha=0.5, edgecolors="none", label="shorts")
    # median trend in log-age bins
    lab = np.log10(xs)
    bins = np.linspace(lab.min(), lab.max(), 16)
    bi = np.digitize(lab, bins)
    bx, by = [], []
    for b in range(1, len(bins)):
        m = bi == b
        if m.sum() >= 10:
            bx.append(10 ** ((bins[b - 1] + bins[b]) / 2)); by.append(np.median(ys[m]))
    ax.plot(bx, by, color="#fff", lw=2.2, label="median")
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("video age (days, log)"); ax.set_ylabel("current views (log)")
    ax.set_title("View accumulation vs age — older catalogue carries the long tail")
    ax.legend(fontsize=8, framealpha=0.2)
    tag(ax, f"real · {xs.size} videos")
    fig.tight_layout()
    save(fig, "db_e7_age_decay.png")


def e8_title_network():
    try:
        import networkx as nx
    except Exception:
        return
    seen = set()
    pair = Counter()
    word = Counter()
    for r in rows("video_titles.csv"):
        if r["video_id"] in seen:
            continue
        seen.add(r["video_id"])
        toks = [w for w in re.findall(r"[a-zA-Zäöüß0-9]+", (r["title"] or "").lower())
                if len(w) >= 4 and w not in STOP]
        uniq = list(dict.fromkeys(toks))
        for w in uniq:
            word[w] += 1
        for i in range(len(uniq)):
            for j in range(i + 1, len(uniq)):
                a, b = sorted((uniq[i], uniq[j]))
                pair[(a, b)] += 1
    top_words = {w for w, _ in word.most_common(45)}
    edges = [(a, b, n) for (a, b), n in pair.items() if a in top_words and b in top_words and n >= 4]
    edges.sort(key=lambda e: -e[2])
    edges = edges[:60]
    G = nx.Graph()
    for a, b, n in edges:
        G.add_edge(a, b, weight=n)
    fig, ax = plt.subplots(figsize=(10, 7.5))
    if G.number_of_edges():
        pos = nx.spring_layout(G, seed=3, weight="weight", k=0.85)
        w = np.array([G[u][v]["weight"] for u, v in G.edges()], dtype=float)
        nx.draw_networkx_edges(G, pos, ax=ax, width=0.4 + 3 * w / w.max(), edge_color="#343a42", alpha=0.6)
        deg = np.array([word[n] for n in G.nodes()], dtype=float)
        nx.draw_networkx_nodes(G, pos, ax=ax, node_color=ACCENT[5],
                               node_size=120 + 1400 * deg / deg.max(), edgecolors="#0d0f12")
        nx.draw_networkx_labels(G, pos, font_color=FG, font_size=8, ax=ax)
    ax.set_title("Title vocabulary co-occurrence — the smart-home topic/brand map")
    ax.axis("off")
    tag(ax)
    fig.tight_layout()
    save(fig, "db_e8_title_network.png")


def contact_sheet():
    if not _SAVED:
        return
    imgs = [mpimg.imread(p) for p in _SAVED]
    n = len(imgs); cols = 2; r_ = (n + cols - 1) // cols
    fig, axes = plt.subplots(r_, cols, figsize=(13, 4.4 * r_))
    for ax, im, p in zip(np.array(axes).ravel(), imgs, _SAVED):
        ax.imshow(im); ax.set_title(os.path.basename(p), fontsize=8); ax.axis("off")
    for ax in np.array(axes).ravel()[n:]:
        ax.axis("off")
    fig.suptitle("Smart-Home YouTube tracker — REAL database analysis (extra gallery)", fontsize=15)
    fig.tight_layout(rect=(0, 0, 1, 0.985))
    fig.savefig(os.path.join(OUT, "gallery_db_extra.png"), dpi=90, bbox_inches="tight")
    plt.close(fig)
    print(f"[plot] gallery_db_extra.png ({n} panels)")


def main():
    e1_trending()
    e2_benford()
    e3_comment_likes()
    e4_title_churn()
    e5_engagement_scaling()
    e6_spearman()
    e7_age_decay()
    e8_title_network()
    contact_sheet()
    print(f"\nDone. {len(_SAVED)} PNGs in {OUT}")


if __name__ == "__main__":
    main()
