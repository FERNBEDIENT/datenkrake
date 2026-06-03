#!/usr/bin/env python3
"""
Advanced, multi-table analyses from the REAL tracker DB (data/csv/).
Companion to db_plots.py / db_plots_extra.py — these *join* many tables into
single composite views and use heavier methods (clustering, PCA, MDS, KDE,
community detection).

  py -3.11 analysis/db_plots_advanced.py   -> gallery_db_advanced.png

Panels:
  a1  Channel fingerprint CLUSTERMAP — 11 metrics × 23 channels, z-scored,
        with row+column dendrograms.  joins: videos, video_stats, video_titles,
        comments, channel_stats.
  a2  Channel-style PCA BIPLOT — same fingerprint matrix projected to 2 PCs,
        metric loadings as arrows, point size = subscribers.
  a3  Thumbnail PERCEPTUAL-HASH MAP — classical MDS on 64-bit phash Hamming
        distance, colour = channel, size = log views.  joins: thumbnails,
        videos, video_stats, channels.
  a4  Upload-cadence RIDGELINE — per-channel publish-date density over the
        catalogue history.  joins: videos, channels.
  a5  Audience-overlap COMMUNITY MAP — channel Jaccard similarity on shared
        commenters, MDS layout + greedy-modularity communities.  joins:
        comments, videos, channels.
  a6  A/B variant FEATURE SCORECARD — for the real multi-bundle videos, title +
        thumbnail features per bundle vs served share.  joins: video_variants,
        video_titles, thumbnails.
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
import matplotlib.dates as mdates
from matplotlib import image as mpimg
from scipy.cluster.hierarchy import linkage, dendrogram
from scipy.stats import gaussian_kde

csv.field_size_limit(1 << 24)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSVD = os.path.join(ROOT, "data", "csv")
OUT = os.path.join(ROOT, "analysis", "plots")
os.makedirs(OUT, exist_ok=True)

BG = "#14161a"; FG = "#d6d9dd"; GRID = "#2a2e35"
ACCENT = ["#5ea0e0", "#e0915e", "#76c47a", "#c47ab8", "#d6c45e", "#7ad6d0", "#d67a7a", "#9a7ad6"]
plt.rcParams.update({
    "figure.facecolor": BG, "axes.facecolor": BG, "savefig.facecolor": BG,
    "axes.edgecolor": GRID, "axes.labelcolor": FG, "text.color": FG,
    "xtick.color": FG, "ytick.color": FG, "grid.color": GRID,
    "axes.grid": True, "grid.alpha": 0.3, "font.size": 9,
    "axes.titlesize": 11, "figure.titlesize": 14,
    "axes.spines.top": False, "axes.spines.right": False, "font.family": "DejaVu Sans",
})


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


def gini(x):
    x = np.sort(np.asarray(x, dtype=float))
    n = x.size
    if n < 2 or x.sum() == 0:
        return 0.0
    return (2 * np.sum((np.arange(1, n + 1)) * x) / (n * x.sum())) - (n + 1) / n


def cmds(D, k=2):
    """Classical multidimensional scaling: distance matrix -> k coords."""
    D = np.asarray(D, dtype=float)
    n = D.shape[0]
    J = np.eye(n) - np.ones((n, n)) / n
    B = -0.5 * J @ (D ** 2) @ J
    w, V = np.linalg.eigh(B)
    idx = np.argsort(w)[::-1][:k]
    L = np.sqrt(np.clip(w[idx], 0, None))
    return V[:, idx] * L


# --------------------------------------------------------------------------- #
# Load
# --------------------------------------------------------------------------- #
print("[load] videos / channels / stats …")
VCHAN, DUR, PUB, SHORT = {}, {}, {}, {}
for r in rows("videos.csv"):
    VCHAN[r["id"]] = r["channel_id"]
    DUR[r["id"]] = int(r["duration_s"]) if r["duration_s"] else None
    PUB[r["id"]] = parse_ts(r["published_at"])
    SHORT[r["id"]] = r["is_short"] == "t"
CTITLE = {r["id"]: (r.get("title") or r["id"]) for r in rows("channels.csv")}

STATS = defaultdict(list)
for r in rows("video_stats.csv"):
    if r["views"]:
        t = parse_ts(r["observed_at"])
        if t:
            STATS[r["video_id"]].append((t, int(r["views"])))
for v in STATS.values():
    v.sort()
LATEST = {k: v[-1][1] for k, v in STATS.items() if v}

print("[load] titles / thumbnails / variants …")
N_TITLES = Counter()
TITLE_TEXT = {}            # title_id -> text
CANON_LEN = {}             # video -> canonical title length
for r in rows("video_titles.csv"):
    N_TITLES[r["video_id"]] += 1
    TITLE_TEXT[r["id"]] = r["title"] or ""
    if r["is_canonical"] == "t" or r["video_id"] not in CANON_LEN:
        CANON_LEN[r["video_id"]] = len(r["title"] or "")

THUMB = {}                 # thumb_id -> dict
for r in rows("thumbnails.csv"):
    THUMB[r["id"]] = {
        "video": r["video_id"],
        "phash": r["phash"].replace("\\x", "").replace("\\\\x", ""),
        "bytes": int(r["bytes"]) if r["bytes"] else None,
        "slot": r["custom_slot"],
    }

VARIANTS = defaultdict(list)
for r in rows("video_variants.csv"):
    VARIANTS[r["video_id"]].append({
        "title_id": r["title_id"], "thumb_id": r["thumbnail_id"],
        "slot": r["custom_slot"], "n": int(r["observation_n"] or 1),
    })

print("[load] comments (streaming) …")
chan_ccount = Counter(); chan_hearted = Counter(); chan_likesum = Counter()
chan_commenters = defaultdict(set)
for r in rows("comments.csv"):
    vid = r["video_id"]; ch = VCHAN.get(vid)
    if not ch:
        continue
    chan_ccount[ch] += 1
    if r["is_hearted"] == "t":
        chan_hearted[ch] += 1
    if r["like_count"]:
        chan_likesum[ch] += int(r["like_count"])
    a = r["author_channel_id"]
    if a:
        chan_commenters[ch].add(a)

CHANS = sorted({c for c in VCHAN.values()})
# latest subs
SUBS = {}
for r in rows("channel_stats.csv"):
    if r["subscribers"]:
        t = parse_ts(r["observed_at"]); c = r["channel_id"]
        if c not in SUBS or t > SUBS[c][0]:
            SUBS[c] = (t, int(r["subscribers"]))
SUBS = {c: v[1] for c, v in SUBS.items()}

_SAVED = []


def save(fig, name):
    p = os.path.join(OUT, name)
    fig.savefig(p, dpi=120, bbox_inches="tight")
    plt.close(fig)
    _SAVED.append(p)
    print(f"[plot] {name}")


def short_label(cid):
    return (CTITLE.get(cid, cid) or cid)[:18]


# --------------------------------------------------------------------------- #
# Build the channel fingerprint matrix (shared by a1 + a2)
# --------------------------------------------------------------------------- #
def build_fingerprint():
    vids_by_chan = defaultdict(list)
    for vid, ch in VCHAN.items():
        vids_by_chan[ch].append(vid)
    metrics = ["subscribers", "videos", "median_views", "view_gini", "pct_shorts",
               "median_dur_min", "title_len", "comments_per_1k", "hearted_%",
               "ab_rate_%", "uploads_per_mo"]
    rowsm, labels = [], []
    for ch in CHANS:
        vids = vids_by_chan[ch]
        if len(vids) < 5 or ch not in SUBS:
            continue
        views = [LATEST[v] for v in vids if v in LATEST and LATEST[v] > 0]
        durs = [DUR[v] for v in vids if DUR.get(v)]
        shorts = np.mean([SHORT.get(v, False) for v in vids])
        tlens = [CANON_LEN[v] for v in vids if v in CANON_LEN]
        ab = np.mean([N_TITLES.get(v, 1) > 1 for v in vids])
        dates = [PUB[v] for v in vids if PUB.get(v)]
        if dates:
            span_mo = max(1e-6, (max(dates) - min(dates)).days / 30.4)
            upm = len(vids) / span_mo
        else:
            upm = np.nan
        tot_views = sum(views) if views else 0
        cpm = 1000 * chan_ccount.get(ch, 0) / tot_views if tot_views else 0
        hr = 100 * chan_hearted.get(ch, 0) / max(1, chan_ccount.get(ch, 0))
        rowsm.append([
            SUBS[ch], len(vids), np.median(views) if views else 0,
            gini(views) if views else 0, 100 * shorts,
            (np.median(durs) / 60) if durs else 0,
            np.median(tlens) if tlens else 0, cpm, hr, 100 * ab, upm,
        ])
        labels.append(ch)
    M = np.array(rowsm, dtype=float)
    # log-scale the skewed magnitude columns before z-scoring
    for j in [0, 1, 2]:
        M[:, j] = np.log10(M[:, j] + 1)
    mu = np.nanmean(M, axis=0); sd = np.nanstd(M, axis=0); sd[sd == 0] = 1
    Z = (M - mu) / sd
    Z = np.nan_to_num(Z)
    return Z, M, labels, metrics


def a1_clustermap():
    Z, M, labels, metrics = build_fingerprint()
    Zr = linkage(Z, method="ward")
    Zc = linkage(Z.T, method="ward")
    m, k = Z.shape
    fig = plt.figure(figsize=(12.5, 9))
    gs = fig.add_gridspec(2, 3, width_ratios=[1.1, 6, 0.25], height_ratios=[1.1, 6],
                          wspace=0.02, hspace=0.02)
    ax_col = fig.add_subplot(gs[0, 1])
    dc = dendrogram(Zc, ax=ax_col, color_threshold=0,
                    link_color_func=lambda _: "#7a8088", no_labels=True)
    ax_col.axis("off")
    ax_row = fig.add_subplot(gs[1, 0])
    dr = dendrogram(Zr, ax=ax_row, orientation="left", color_threshold=0,
                    link_color_func=lambda _: "#7a8088", no_labels=True)
    ax_row.axis("off")
    ro = dr["leaves"]; co = dc["leaves"]
    Zord = Z[np.ix_(ro, co)]
    ax = fig.add_subplot(gs[1, 1])
    im = ax.imshow(Zord, origin="lower", aspect="auto", cmap="coolwarm", vmin=-2.2, vmax=2.2,
                   extent=[0, 10 * k, 0, 10 * m])
    ax.set_xticks([10 * i + 5 for i in range(k)])
    ax.set_xticklabels([metrics[c] for c in co], rotation=45, ha="right", fontsize=8)
    ax.set_yticks([10 * i + 5 for i in range(m)])
    ax.set_yticklabels([short_label(labels[r]) for r in ro], fontsize=8)
    ax.grid(False)
    for i in range(m):
        for j in range(k):
            v = Zord[i, j]
            ax.text(10 * j + 5, 10 * i + 5, f"{v:.1f}", ha="center", va="center",
                    fontsize=6, color="#111" if abs(v) > 1.3 else FG)
    cax = fig.add_subplot(gs[1, 2])
    cb = fig.colorbar(im, cax=cax); cb.set_label("z-score", color=FG)
    plt.setp(plt.getp(cb.ax, "yticklabels"), color=FG)
    fig.suptitle("Channel fingerprint clustermap — 11 metrics × %d channels (joined across 5 tables)" % m)
    save(fig, "db_a1_clustermap.png")


def a2_pca_biplot():
    Z, M, labels, metrics = build_fingerprint()
    U, S, Vt = np.linalg.svd(Z, full_matrices=False)
    var = S ** 2 / np.sum(S ** 2)
    scores = U[:, :2] * S[:2]
    load = Vt[:2].T  # k x 2
    # scale loadings to score range for a readable biplot
    sc = 0.9 * np.max(np.abs(scores)) / np.max(np.abs(load))
    subs = np.array([M[i, 0] for i in range(len(labels))])  # log10 subs
    sizes = 60 + 600 * (subs - subs.min()) / (np.ptp(subs) + 1e-9)
    fig, ax = plt.subplots(figsize=(10.5, 8))
    ax.axhline(0, color=GRID, lw=1); ax.axvline(0, color=GRID, lw=1)
    ax.scatter(scores[:, 0], scores[:, 1], s=sizes, color=ACCENT[0], alpha=0.7, edgecolors="#0d0f12", zorder=3)
    for i, lab in enumerate(labels):
        ax.annotate(short_label(lab), (scores[i, 0], scores[i, 1]), fontsize=8,
                    xytext=(4, 4), textcoords="offset points", color=FG)
    for j, mname in enumerate(metrics):
        ax.arrow(0, 0, load[j, 0] * sc, load[j, 1] * sc, color=ACCENT[1],
                 alpha=0.8, head_width=0.06 * sc, length_includes_head=True, zorder=2)
        ax.text(load[j, 0] * sc * 1.12, load[j, 1] * sc * 1.12, mname, color=ACCENT[3],
                fontsize=8, ha="center", va="center")
    ax.set_xlabel(f"PC1 ({var[0]*100:.0f}% var)")
    ax.set_ylabel(f"PC2 ({var[1]*100:.0f}% var)")
    ax.set_title("Channel-style PCA biplot — point size = subscribers, arrows = metric loadings")
    ax.text(0.99, 0.02, "real · 5-table fingerprint", transform=ax.transAxes, ha="right",
            va="bottom", fontsize=7, color="#6f9f6f", style="italic")
    fig.tight_layout()
    save(fig, "db_a2_pca_biplot.png")


def a3_phash_map():
    ids, codes, chans, views = [], [], [], []
    for tid, t in THUMB.items():
        h = t["phash"]
        if len(h) < 16:
            continue
        try:
            code = int(h[:16], 16)
        except ValueError:
            continue
        ch = VCHAN.get(t["video"])
        if ch is None:
            continue
        ids.append(tid); codes.append(code); chans.append(ch)
        views.append(LATEST.get(t["video"], 0))
    codes = np.array(codes, dtype=np.uint64)
    n = len(codes)
    if n < 5:
        return
    D = np.zeros((n, n))
    for i in range(n):
        x = codes[i] ^ codes
        # popcount per element
        D[i] = [int(v).bit_count() for v in x]
    coords = cmds(D, 2)
    # jitter identical points slightly
    coords = coords + np.random.default_rng(0).normal(0, 0.15, coords.shape)
    views = np.array(views, dtype=float)
    sizes = 12 + 90 * (np.log10(views + 1) / max(1e-9, np.log10(views + 1).max()))
    top_ch = [c for c, _ in Counter(chans).most_common(8)]
    cmap = {c: ACCENT[i] for i, c in enumerate(top_ch)}
    fig, ax = plt.subplots(figsize=(10.5, 8))
    for c in top_ch:
        m = np.array([ch == c for ch in chans])
        ax.scatter(coords[m, 0], coords[m, 1], s=sizes[m], color=cmap[c],
                   alpha=0.75, edgecolors="none", label=short_label(c))
    other = np.array([ch not in top_ch for ch in chans])
    if other.any():
        ax.scatter(coords[other, 0], coords[other, 1], s=sizes[other], color="#4a4f57",
                   alpha=0.5, edgecolors="none", label="other")
    ax.legend(fontsize=7, framealpha=0.2, ncol=2, loc="upper right")
    ax.set_title("Thumbnail perceptual-hash map (MDS on 64-bit Hamming distance)\n"
                 "nearby = visually similar · size = log views · colour = channel")
    ax.set_xlabel("MDS-1"); ax.set_ylabel("MDS-2")
    ax.text(0.01, 0.02, f"real · {n} thumbnails", transform=ax.transAxes,
            fontsize=7, color="#6f9f6f", style="italic")
    fig.tight_layout()
    save(fig, "db_a3_phash_map.png")


def a4_ridgeline():
    by_chan = defaultdict(list)
    for vid, ch in VCHAN.items():
        ts = PUB.get(vid)
        if ts is not None:
            by_chan[ch].append(mdates.date2num(ts))
    rowsd = [(ch, np.array(v)) for ch, v in by_chan.items() if len(v) >= 12]
    rowsd.sort(key=lambda x: np.median(x[1]))
    if not rowsd:
        return
    alld = np.concatenate([v for _, v in rowsd])
    xs = np.linspace(alld.min(), alld.max(), 400)
    fig, ax = plt.subplots(figsize=(11, 0.62 * len(rowsd) + 2))
    step = 1.15
    for i, (ch, v) in enumerate(rowsd):
        try:
            kde = gaussian_kde(v, bw_method=0.25)
            d = kde(xs); d = d / d.max()
        except Exception:
            continue
        base = i * step
        col = ACCENT[i % len(ACCENT)]
        ax.fill_between(xs, base, base + d, color=col, alpha=0.7, lw=0)
        ax.plot(xs, base + d, color="#0d0f12", lw=0.6)
        ax.text(alld.min(), base + 0.1, f"{short_label(ch)}  (n={len(v)})", fontsize=7, va="bottom")
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_minor_locator(mdates.MonthLocator((1, 4, 7, 10)))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_yticks([]); ax.set_ylim(-0.3, len(rowsd) * step + 1.1)
    ax.set_title("Upload-cadence ridgeline — when each channel published its catalogue")
    ax.grid(axis="x", alpha=0.3)
    ax.text(0.99, 0.01, "real · publish dates", transform=ax.transAxes, ha="right",
            fontsize=7, color="#6f9f6f", style="italic")
    fig.tight_layout()
    save(fig, "db_a4_ridgeline.png")


def a5_community_map():
    try:
        from networkx.algorithms.community import greedy_modularity_communities
        import networkx as nx
    except Exception:
        return
    chans = [c for c in CHANS if len(chan_commenters[c]) >= 20]
    n = len(chans)
    if n < 3:
        return
    S = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n):
            a, b = chan_commenters[chans[i]], chan_commenters[chans[j]]
            u = len(a | b)
            jac = len(a & b) / u if u else 0.0
            S[i, j] = S[j, i] = jac
    D = 1 - S
    np.fill_diagonal(D, 0)
    coords = cmds(D, 2)
    G = nx.Graph()
    G.add_nodes_from(range(n))
    for i in range(n):
        for j in range(i + 1, n):
            if S[i, j] > 0.02:
                G.add_edge(i, j, weight=S[i, j])
    try:
        comms = list(greedy_modularity_communities(G, weight="weight"))
    except Exception:
        comms = [set(range(n))]
    comm_of = {}
    for ci, com in enumerate(comms):
        for node in com:
            comm_of[node] = ci
    fig, ax = plt.subplots(figsize=(10.5, 8))
    for i in range(n):
        for j in range(i + 1, n):
            if S[i, j] > 0.02:
                ax.plot([coords[i, 0], coords[j, 0]], [coords[i, 1], coords[j, 1]],
                        color="#3a4049", alpha=min(0.9, S[i, j] * 6), lw=0.4 + S[i, j] * 14, zorder=1)
    sizes = np.array([len(chan_commenters[c]) for c in chans], dtype=float)
    sizes = 120 + 1400 * sizes / sizes.max()
    cols = [ACCENT[comm_of.get(i, 0) % len(ACCENT)] for i in range(n)]
    ax.scatter(coords[:, 0], coords[:, 1], s=sizes, color=cols, edgecolors="#0d0f12", zorder=3, alpha=0.9)
    for i, c in enumerate(chans):
        ax.annotate(short_label(c), (coords[i, 0], coords[i, 1]), fontsize=8,
                    xytext=(4, 4), textcoords="offset points", color=FG)
    ax.set_title("Audience-overlap community map — Jaccard similarity of shared commenters\n"
                 f"MDS layout · {len(comms)} communities (colour) · size = distinct commenters")
    ax.set_xlabel("MDS-1"); ax.set_ylabel("MDS-2")
    ax.text(0.01, 0.02, "real · commenter sets", transform=ax.transAxes,
            fontsize=7, color="#6f9f6f", style="italic")
    fig.tight_layout()
    save(fig, "db_a5_community_map.png")


def _title_feats(text):
    letters = [c for c in text if c.isalpha()]
    caps = sum(1 for c in letters if c.isupper())
    return {
        "chars": len(text),
        "CAPS %": 100 * caps / max(1, len(letters)),
        "has #": 1.0 if re.search(r"\d", text) else 0.0,
        "has ?": 1.0 if "?" in text else 0.0,
        "has !": 1.0 if "!" in text else 0.0,
    }


def a6_variant_scorecard():
    multi = []
    for vid, bundles in VARIANTS.items():
        tids = {b["title_id"] for b in bundles}
        if len(tids) >= 2:
            multi.append((vid, bundles))
    multi.sort(key=lambda x: -sum(b["n"] for b in x[1]))
    multi = multi[:6]
    if not multi:
        return
    feat_cols = ["served %", "chars", "CAPS %", "has #", "has ?", "has !", "thumb KB"]
    fig, axes = plt.subplots(2, 3, figsize=(15, 8))
    for ax, (vid, bundles) in zip(axes.ravel(), multi):
        bundles = sorted(bundles, key=lambda b: -b["n"])
        total = sum(b["n"] for b in bundles)
        rowsf, ylabels = [], []
        for b in bundles:
            tt = TITLE_TEXT.get(b["title_id"], "")
            f = _title_feats(tt)
            kb = (THUMB.get(b["thumb_id"], {}).get("bytes") or 0) / 1024
            rowsf.append([100 * b["n"] / total, f["chars"], f["CAPS %"],
                          f["has #"], f["has ?"], f["has !"], kb])
            slot = b["slot"] or "–"
            ylabels.append(f"[{slot}] {tt[:30]}" + ("…" if len(tt) > 30 else ""))
        Araw = np.array(rowsf, dtype=float)
        # per-column normalize for colour
        col = Araw.copy()
        for j in range(col.shape[1]):
            c = col[:, j]; rng = c.max() - c.min()
            col[:, j] = (c - c.min()) / rng if rng > 0 else 0.5
        im = ax.imshow(col, aspect="auto", cmap="viridis", vmin=0, vmax=1)
        ax.set_xticks(range(len(feat_cols)))
        ax.set_xticklabels(feat_cols, rotation=40, ha="right", fontsize=7)
        ax.set_yticks(range(len(ylabels)))
        ax.set_yticklabels(ylabels, fontsize=7)
        ax.grid(False)
        for i in range(Araw.shape[0]):
            for j in range(Araw.shape[1]):
                val = Araw[i, j]
                txt = ("✓" if val else "·") if feat_cols[j].startswith("has") else (
                    f"{val:.0f}" if val >= 10 else f"{val:.1f}")
                ax.text(j, i, txt, ha="center", va="center", fontsize=6.5,
                        color="#111" if col[i, j] > 0.55 else "#eee")
        win = int(np.argmax(Araw[:, 0]))
        ax.set_title(f"{vid}  ·  served winner: bundle {win+1}", fontsize=9)
    for ax in axes.ravel()[len(multi):]:
        ax.axis("off")
    fig.suptitle("A/B variant feature scorecard — real multi-bundle videos (served % = YouTube's deal rate)")
    fig.tight_layout(rect=(0, 0, 1, 0.96))
    save(fig, "db_a6_variant_scorecard.png")


def contact_sheet():
    if not _SAVED:
        return
    imgs = [mpimg.imread(p) for p in _SAVED]
    n = len(imgs); cols = 2; r_ = (n + cols - 1) // cols
    fig, axes = plt.subplots(r_, cols, figsize=(13, 5.0 * r_))
    for ax, im, p in zip(np.array(axes).ravel(), imgs, _SAVED):
        ax.imshow(im); ax.set_title(os.path.basename(p), fontsize=8); ax.axis("off")
    for ax in np.array(axes).ravel()[n:]:
        ax.axis("off")
    fig.suptitle("Smart-Home YouTube tracker — REAL database, advanced multi-table analyses", fontsize=15)
    fig.tight_layout(rect=(0, 0, 1, 0.99))
    fig.savefig(os.path.join(OUT, "gallery_db_advanced.png"), dpi=85, bbox_inches="tight")
    plt.close(fig)
    print(f"[plot] gallery_db_advanced.png ({n} panels)")


def main():
    a1_clustermap()
    a2_pca_biplot()
    a3_phash_map()
    a4_ridgeline()
    a5_community_map()
    a6_variant_scorecard()
    contact_sheet()
    print(f"\nDone. {len(_SAVED)} PNGs in {OUT}")


if __name__ == "__main__":
    main()
