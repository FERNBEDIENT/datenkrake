#!/usr/bin/env python3
"""
Similarity maps from the REAL tracker database (CSV export in data/csv/).

  py -3.11 analysis/db_plots_maps.py   # -> gallery_db_maps.png

Everything is measured data; nothing synthetic. Because sklearn/umap aren't
installed, the embedding stack is hand-rolled on numpy/scipy:
  * TF-IDF              — sparse, sublinear, L2-normalized
  * LSA                 — truncated SVD (scipy.sparse.linalg.svds)
  * t-SNE               — the van der Maaten reference algorithm in numpy
  * k-means (++ init)   — numpy
  * PPMI word vectors   — co-occurrence → PPMI → SVD

Panels:
  m1  Title landscape      — t-SNE of every video title, coloured by channel
  m2  Title-template graph — cosine-similarity network of near-duplicate titles
  m3  Comment theme map    — t-SNE + k-means of sampled comments, top terms / cluster
  m4  Smart-home concept map — PPMI+SVD word embedding of the domain vocabulary

Style: plain dark theme matching the dashboard.
"""

from __future__ import annotations

import csv
import os
import re
from collections import Counter, defaultdict

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import image as mpimg
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import svds

csv.field_size_limit(1 << 24)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(ROOT, "data", "csv")
OUT = os.path.join(ROOT, "analysis", "plots")
os.makedirs(OUT, exist_ok=True)

SEED = 0
TITLE_N = 1800      # cap for t-SNE panels (pure-numpy O(n^2))
COMMENT_N = 2000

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

# German + English + domain-generic stopwords
STOP = set("""
und der die das ist ein eine einen einem eines auch dann dass oder aber wie was wenn
ihr wir ich du sie er es man also mal nur noch schon sehr hier da wo den dem des im in
an auf mit für von zu zum zur bei aus nach vor über unter um durch ohne gegen sich nicht
kein keine ja nein so jetzt mehr immer wieder etwas ganz halt eben eigentlich mehr beim
hat habe haben wird werden kann können muss will mein meine dein euer unser am vom als
the and to of for with your you my a is in on it we this that these new how why what when
are be can will just get got make made more most all any out up off do does did not no
smart home homes test review video kanal channel heute schon gibt geht macht mehr
""".split())


def tokenize(text):
    return [w for w in re.findall(r"[a-zA-ZäöüÄÖÜß0-9]+", (text or "").lower())
            if len(w) >= 3 and w not in STOP and not w.isdigit()]


def ngramize(toks, nmax=2):
    out = list(toks)
    for n in range(2, nmax + 1):
        out += ["_".join(toks[i:i + n]) for i in range(len(toks) - n + 1)]
    return out


def rows(name):
    with open(os.path.join(CSV, name), encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


# --------------------------------------------------------------------------- #
# Hand-rolled ML
# --------------------------------------------------------------------------- #
def build_tfidf(docs, nmax=2, min_df=3, max_df_frac=0.5):
    N = len(docs)
    df = Counter()
    doc_toks = []
    for d in docs:
        t = ngramize(tokenize(d), nmax)
        doc_toks.append(t)
        for w in set(t):
            df[w] += 1
    max_df = max_df_frac * N
    kept = [w for w, c in df.items() if min_df <= c <= max_df]
    vocab = {w: i for i, w in enumerate(kept)}
    if not vocab:
        return None, {}, None
    idf = np.zeros(len(vocab))
    for w, i in vocab.items():
        idf[i] = np.log((1 + N) / (1 + df[w])) + 1.0
    indptr, indices, data = [0], [], []
    for t in doc_toks:
        c = Counter(w for w in t if w in vocab)
        for w, cnt in c.items():
            j = vocab[w]
            indices.append(j)
            data.append((1 + np.log(cnt)) * idf[j])   # sublinear tf
        indptr.append(len(indices))
    X = csr_matrix((data, indices, indptr), shape=(N, len(vocab)), dtype=np.float64)
    norms = np.sqrt(np.asarray(X.multiply(X).sum(1)).ravel())
    norms[norms == 0] = 1.0
    X = diags(1.0 / norms) @ X
    return X, vocab, idf


def lsa(X, k=50):
    k = min(k, min(X.shape) - 1)
    U, S, _ = svds(X, k=k)
    order = np.argsort(-S)
    return (U * S)[:, order]


def _x2p(D, perplexity, tol=1e-5):
    n = D.shape[0]
    P = np.zeros((n, n))
    beta = np.ones(n)
    logU = np.log(perplexity)
    for i in range(n):
        mask = np.arange(n) != i
        Di = D[i, mask]
        lo, hi = -np.inf, np.inf
        Pi = np.exp(-Di * beta[i])
        for _ in range(50):
            s = Pi.sum() or 1e-12
            H = np.log(s) + beta[i] * np.sum(Di * Pi) / s
            diff = H - logU
            if abs(diff) < tol:
                break
            if diff > 0:
                lo = beta[i]
                beta[i] = beta[i] * 2 if hi == np.inf else (beta[i] + hi) / 2
            else:
                hi = beta[i]
                beta[i] = beta[i] / 2 if lo == -np.inf else (beta[i] + lo) / 2
            Pi = np.exp(-Di * beta[i])
        Pi /= (Pi.sum() or 1e-12)
        P[i, mask] = Pi
    return P


def tsne(X, dim=2, perplexity=30, iters=500, seed=SEED):
    rng = np.random.default_rng(seed)
    X = X - X.mean(0)
    n = X.shape[0]
    perplexity = min(perplexity, max(5, (n - 1) / 3))
    sx = np.sum(X * X, 1)
    D = np.maximum(-2 * X @ X.T + sx[:, None] + sx[None, :], 0)
    np.fill_diagonal(D, 0)
    P = _x2p(D, perplexity)
    P = P + P.T
    P /= (P.sum() or 1e-12)
    P = np.maximum(P, 1e-12) * 4.0      # early exaggeration
    Y = rng.normal(0, 1e-4, (n, dim))
    iY = np.zeros_like(Y)
    gains = np.ones_like(Y)
    for it in range(iters):
        sy = np.sum(Y * Y, 1)
        num = 1.0 / (1.0 + np.maximum(-2 * Y @ Y.T + sy[:, None] + sy[None, :], 0))
        np.fill_diagonal(num, 0)
        Q = np.maximum(num / (num.sum() or 1e-12), 1e-12)
        L = (P - Q) * num
        dY = 4.0 * ((np.diag(L.sum(1)) - L) @ Y)
        mom = 0.5 if it < 250 else 0.8
        gains = np.where((dY > 0) != (iY > 0), gains + 0.2, gains * 0.8)
        gains = np.maximum(gains, 0.01)
        iY = mom * iY - 100.0 * gains * dY
        Y += iY
        Y -= Y.mean(0)
        if it == 100:
            P /= 4.0
    return Y


def kmeans(X, k, iters=60, seed=SEED):
    rng = np.random.default_rng(seed)
    n = X.shape[0]
    c0 = rng.integers(n)
    centers = [X[c0]]
    d2 = np.sum((X - X[c0]) ** 2, 1)
    for _ in range(1, k):
        j = rng.choice(n, p=d2 / (d2.sum() or 1.0))
        centers.append(X[j])
        d2 = np.minimum(d2, np.sum((X - X[j]) ** 2, 1))
    C = np.array(centers)
    lab = np.zeros(n, int)
    for _ in range(iters):
        D = np.sum((X[:, None, :] - C[None, :, :]) ** 2, 2)
        new = D.argmin(1)
        if np.array_equal(new, lab):
            break
        lab = new
        C = np.array([X[lab == c].mean(0) if np.any(lab == c) else C[c] for c in range(k)])
    return lab, C


# --------------------------------------------------------------------------- #
# Shared loads
# --------------------------------------------------------------------------- #
print("[load] videos / channels …")
VCHAN = {r["id"]: r["channel_id"] for r in rows("videos.csv")}
CTITLE = {r["id"]: (r.get("title") or r["id"])[:22] for r in rows("channels.csv")}


def channel_colors(ids):
    cmap = list(plt.get_cmap("tab20").colors) + list(plt.get_cmap("tab20b").colors)
    return {c: cmap[i % len(cmap)] for i, c in enumerate(sorted(ids))}


_SAVED = []


def save(fig, name):
    p = os.path.join(OUT, name)
    fig.savefig(p, dpi=120, bbox_inches="tight")
    plt.close(fig)
    _SAVED.append(p)
    print(f"[plot] {name}")


def tag(ax, txt):
    ax.text(0.99, 0.01, txt, transform=ax.transAxes, ha="right", va="bottom",
            fontsize=7, color="#6f9f6f", style="italic")


def canonical_titles():
    """video_id -> canonical (else last-seen) title."""
    best = {}
    for r in rows("video_titles.csv"):
        vid = r["video_id"]
        if r.get("is_canonical") == "t":
            best[vid] = r["title"]
        elif vid not in best:
            best[vid] = r["title"]
    return best


# =========================================================================== #
# m1 — Title landscape
# =========================================================================== #
def m1_title_landscape():
    titles = canonical_titles()
    items = [(v, t) for v, t in titles.items() if t and len(tokenize(t)) >= 2 and v in VCHAN]
    rng = np.random.default_rng(SEED)
    if len(items) > TITLE_N:
        idx = rng.choice(len(items), TITLE_N, replace=False)
        items = [items[i] for i in idx]
    docs = [t for _, t in items]
    chans = [VCHAN[v] for v, _ in items]
    X, vocab, _ = build_tfidf(docs, nmax=2, min_df=3)
    if X is None or X.shape[0] < 30:
        print("       too few titles"); return
    print(f"       title TF-IDF {X.shape}, LSA+t-SNE on {X.shape[0]} titles …")
    Z = lsa(X, 50)
    Y = tsne(Z, perplexity=30, iters=500)
    cmap = channel_colors(set(chans))
    fig, ax = plt.subplots(figsize=(10, 7.2))
    for c in sorted(set(chans)):
        m = np.array([ch == c for ch in chans])
        ax.scatter(Y[m, 0], Y[m, 1], s=14, color=cmap[c], alpha=0.75,
                   edgecolors="none", label=CTITLE.get(c, c))
    ax.set_title("Title landscape — t-SNE of TF-IDF title vectors (proximity = similar wording)")
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    ax.legend(fontsize=6, ncol=2, loc="upper left", framealpha=0.15,
              markerscale=1.4, title="channel")
    tag(ax, f"real · {len(docs)} titles · {len(vocab)} terms")
    fig.tight_layout()
    save(fig, "db_m1_title_landscape.png")


# =========================================================================== #
# m2 — Title-template similarity network
# =========================================================================== #
def m2_title_templates(thresh=0.6):
    try:
        import networkx as nx
    except Exception:
        return
    titles = canonical_titles()
    items = [(v, t) for v, t in titles.items() if t and len(tokenize(t)) >= 2 and v in VCHAN]
    rng = np.random.default_rng(SEED)
    if len(items) > 2600:
        idx = rng.choice(len(items), 2600, replace=False)
        items = [items[i] for i in idx]
    docs = [t for _, t in items]
    chans = [VCHAN[v] for v, _ in items]
    X, _, _ = build_tfidf(docs, nmax=2, min_df=2)
    if X is None:
        print("       no title vocab"); return
    # Lexical cosine on the L2-normalized TF-IDF itself (not LSA): selective for
    # genuine near-duplicate / templated titles rather than vague topical overlap.
    S = np.asarray((X @ X.T).todense())
    np.fill_diagonal(S, 0.0)
    iu = np.argwhere(np.triu(S >= thresh, 1))
    if len(iu) == 0:
        print("       no title pairs above threshold"); return
    G = nx.Graph()
    for a, b in iu:
        G.add_edge(int(a), int(b), weight=float(S[a, b]))
    deg = dict(G.degree())
    cmap = channel_colors(set(chans))
    pos = nx.spring_layout(G, seed=SEED, k=0.5)
    fig, ax = plt.subplots(figsize=(10, 7.2))
    nx.draw_networkx_edges(G, pos, ax=ax, edge_color="#343a42", alpha=0.5, width=0.6)
    nodes = list(G.nodes())
    nx.draw_networkx_nodes(
        G, pos, ax=ax, nodelist=nodes,
        node_color=[cmap[chans[n]] for n in nodes],
        node_size=[20 + 18 * deg[n] for n in nodes],
        edgecolors="#0d0f12", linewidths=0.3)
    # label the hubs (recurring title formats)
    hubs = sorted(nodes, key=lambda n: -deg[n])[:10]
    for n in hubs:
        ax.annotate(docs[n][:34], pos[n], fontsize=6, color=FG, alpha=0.9)
    comps = nx.number_connected_components(G)
    ax.set_title(f"Title-template network — {G.number_of_nodes()} titles in {comps} "
                 f"reuse clusters (cosine ≥ {thresh})")
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False); ax.axis("off")
    tag(ax, f"real · {len(docs)} titles sampled")
    fig.tight_layout()
    save(fig, "db_m2_title_templates.png")


# =========================================================================== #
# m3 — Comment theme map
# =========================================================================== #
def m3_comment_themes(k=8):
    rng = np.random.default_rng(SEED)
    pool = []
    for r in rows("comments.csv"):
        t = r.get("text") or ""
        if 25 <= len(t) <= 600 and len(tokenize(t)) >= 4:
            pool.append(t)
            if len(pool) >= 60000:
                break
    if len(pool) < 200:
        print("       too few comments"); return
    sample = [pool[i] for i in rng.choice(len(pool), min(COMMENT_N, len(pool)), replace=False)]
    X, vocab, _ = build_tfidf(sample, nmax=1, min_df=5, max_df_frac=0.4)
    if X is None or X.shape[0] < 50:
        print("       comment vocab too small"); return
    print(f"       comment TF-IDF {X.shape}, LSA+t-SNE+k-means on {X.shape[0]} comments …")
    Z = lsa(X, 50)
    lab, _ = kmeans(Z, k)
    Y = tsne(Z, perplexity=30, iters=500)
    inv = {i: w for w, i in vocab.items()}
    Xc = X.tocsc()
    top_terms = []
    for c in range(k):
        members = np.where(lab == c)[0]
        if len(members) == 0:
            top_terms.append("—"); continue
        mean = np.asarray(X[members].mean(0)).ravel()
        top = mean.argsort()[::-1][:4]
        top_terms.append(", ".join(inv[t] for t in top))
    fig, ax = plt.subplots(figsize=(10, 7.2))
    cmap = plt.get_cmap("tab10")
    for c in range(k):
        m = lab == c
        ax.scatter(Y[m, 0], Y[m, 1], s=12, color=cmap(c % 10), alpha=0.7,
                   edgecolors="none", label=f"{c+1}: {top_terms[c]}")
    ax.set_title("Comment theme map — t-SNE of comment TF-IDF, colour = k-means cluster")
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    ax.legend(fontsize=6.5, loc="upper left", framealpha=0.15, title="cluster: top terms")
    tag(ax, f"real · {X.shape[0]} comments · {len(vocab)} terms")
    fig.tight_layout()
    save(fig, "db_m3_comment_themes.png")


# =========================================================================== #
# m4 — Smart-home concept map (PPMI word embedding)
# =========================================================================== #
def m4_concept_map(top_v=180):
    # documents = titles + sampled comments
    docs = [t for t in canonical_titles().values() if t]
    rng = np.random.default_rng(SEED)
    cpool = []
    for r in rows("comments.csv"):
        t = r.get("text") or ""
        if 25 <= len(t) <= 600:
            cpool.append(t)
            if len(cpool) >= 40000:
                break
    if cpool:
        docs += [cpool[i] for i in rng.choice(len(cpool), min(8000, len(cpool)), replace=False)]
    freq = Counter()
    doc_sets = []
    for d in docs:
        toks = set(tokenize(d))
        doc_sets.append(toks)
        freq.update(toks)
    vocab = [w for w, _ in freq.most_common(top_v)]
    if len(vocab) < 30:
        print("       concept vocab too small"); return
    idx = {w: i for i, w in enumerate(vocab)}
    V = len(vocab)
    M = np.zeros((V, V))
    for s in doc_sets:
        present = [idx[w] for w in s if w in idx]
        for a in range(len(present)):
            for b in range(a + 1, len(present)):
                M[present[a], present[b]] += 1
                M[present[b], present[a]] += 1
    print(f"       concept co-occurrence {M.shape}, PPMI+SVD+t-SNE …")
    total = M.sum() or 1.0
    pi = M.sum(1) / total
    with np.errstate(divide="ignore", invalid="ignore"):
        pmi = np.log((M / total) / np.outer(pi, pi))
    ppmi = np.nan_to_num(np.maximum(pmi, 0.0))
    d = min(50, V - 1)
    U, Sv, _ = svds(csr_matrix(ppmi), k=d)
    vec = U * np.sqrt(np.maximum(Sv, 0))
    Y = tsne(vec, perplexity=15, iters=600)
    f = np.array([freq[w] for w in vocab], float)
    fig, ax = plt.subplots(figsize=(11, 8))
    sizes = 30 + 300 * (np.log1p(f) / np.log1p(f.max()))
    ax.scatter(Y[:, 0], Y[:, 1], s=sizes, color=ACCENT[0], alpha=0.35, edgecolors="none")
    for i, w in enumerate(vocab):
        ax.annotate(w, (Y[i, 0], Y[i, 1]), fontsize=7 + 3 * (np.log1p(f[i]) / np.log1p(f.max())),
                    color=FG, ha="center", va="center")
    ax.set_title("Smart-home concept map — PPMI+SVD word embedding (nearby words co-occur)")
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    tag(ax, f"real · {V} terms · {len(docs)} docs")
    fig.tight_layout()
    save(fig, "db_m4_concept_map.png")


# --------------------------------------------------------------------------- #
def contact_sheet():
    if not _SAVED:
        return
    imgs = [mpimg.imread(p) for p in _SAVED]
    n = len(imgs); cols = 2; r = (n + cols - 1) // cols
    fig, axes = plt.subplots(r, cols, figsize=(13, 5.0 * r))
    for ax, im, p in zip(np.array(axes).ravel(), imgs, _SAVED):
        ax.imshow(im); ax.set_title(os.path.basename(p), fontsize=8); ax.axis("off")
    for ax in np.array(axes).ravel()[n:]:
        ax.axis("off")
    fig.suptitle("Smart-Home YouTube tracker — similarity maps (REAL data)", fontsize=15)
    fig.tight_layout(rect=(0, 0, 1, 0.985))
    fig.savefig(os.path.join(OUT, "gallery_db_maps.png"), dpi=90, bbox_inches="tight")
    plt.close(fig)
    print(f"[plot] gallery_db_maps.png ({n} panels)")


def main():
    m1_title_landscape()
    m2_title_templates()
    m3_comment_themes()
    m4_concept_map()
    contact_sheet()
    print(f"\nDone. {len(_SAVED)} PNGs in {OUT}")


if __name__ == "__main__":
    main()
