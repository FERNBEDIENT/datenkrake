"""Family F1 (text) -- self-repetition / formulaicness per channel.

Two measures:
1. MTLD (Measure of Textual Lexical Diversity, McCarthy & Jarvis 2010):
   forward+backward mean factor count at a TTR threshold of 0.72, implemented
   directly (no package ships it here). Roughly length-invariant, unlike raw
   type-token ratio -- reported per video, summarised per channel.
2. Cross-video self-similarity within a channel: cosine similarity on the
   TF-IDF matrix built in 70_60 (re-vectorised here at document level, same
   vocabulary policy) between all video pairs of the same channel. Channels
   with more than 250 transcripts are randomly sampled down to 250 videos
   (seeded) before the O(n^2) pairwise computation -- documented, not silently
   capped.

Figure: dendrogram + clustermap of channel text similarity -- built from
per-channel centroid TF-IDF vectors (mean of member documents' TF-IDF rows),
cosine distance, average-linkage hierarchical clustering. No seaborn is
installed, so the clustermap (heatmap reordered to the dendrogram leaf order,
dendrogram panel above) is assembled directly with
scipy.cluster.hierarchy + matplotlib gridspec.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import dendrogram, linkage, leaves_list
from scipy.spatial.distance import squareform
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from f1_util import stable_seed  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
CACHE = OUT / "cache"
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_80_self_repetition.py"
MIN_N_FIT = 30
MIN_WORDS = 50
SEED = 20260912
SAMPLE_CAP = 250

# same stopword policy as 70_60, kept in sync deliberately
STOPWORDS_DE = set("""
aber alle als also am an andere auf aus bei bin bis bisschen bist da damit
dann das dass dein deine dem den der des dessen die dies diese dieser dieses
doch dort du durch ein eine einem einen einer eines einfach er es euer eure
für ganz genau gibt gut habe haben hab hallo halt hat hatte hatten hattest
hattet heute hey hier hin hinter ich ihr ihre im immer in ist ja jede jedem
jeden jeder jedes jener jetzt kann kannst kein keine können könnt leute
machen mal man mehr mein meine meinen mit muss musst müssen müsst nach
nachdem natürlich ne nein nicht noch nun nur ob obwohl oder okay quasi schon
sehr sein seine sich sie sind so solche soll sollen sollst sollt sonst
soweit sowie und uns unser unsere unter viel vom von vor wann warum was
weiter weitere weiß welche wenn wer werde werden werdet weshalb wie wieso
wieder will wir wird wirst wo woher wohin würde würden zu zum zur über auch
video kanal folge willkommen click klick abonniert abonnieren kommentar
kommentare beschreibung link description subscribe channel gucken schauen
mega richtig einfach mal genau also nochmal nochmals bissl bzw etc ok yo
""".split())


def mtld(words, ttr_threshold=0.72):
    """MTLD, McCarthy & Jarvis (2010). Mean of forward and backward passes."""
    def _one_pass(seq):
        if len(seq) < 10:
            return np.nan
        factors = 0
        types = set()
        n = 0
        for w in seq:
            types.add(w)
            n += 1
            ttr = len(types) / n
            if ttr <= ttr_threshold:
                factors += 1
                types = set()
                n = 0
        if n > 0:
            partial = 1 - (len(types) / n - ttr_threshold) / (1 - ttr_threshold) if n else 0
            factors += np.clip(partial, 0, 1)
        return len(seq) / factors if factors > 0 else float(len(seq))

    fwd = _one_pass(words)
    bwd = _one_pass(words[::-1])
    if np.isnan(fwd) or np.isnan(bwd):
        return np.nan
    return (fwd + bwd) / 2


def main():
    docs = pd.read_parquet(CACHE / "transcript_docs.parquet")
    docs = docs[docs["word_count"] >= MIN_WORDS].copy()
    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})
    docs = docs.merge(ch, on="channel_id", how="left")
    print(f"docs n={len(docs)}")

    # ---- 1. MTLD per video -------------------------------------------------
    import re
    tok_re = re.compile(r"[a-zA-ZäöüßÄÖÜ]{2,}")
    docs["mtld"] = docs["plain_text"].str.lower().map(
        lambda t: mtld(tok_re.findall(t)))
    docs[["video_id", "handle", "word_count", "mtld"]].to_csv(CACHE / "mtld_per_video.csv", index=False)

    chan_mtld = docs.groupby("handle")["mtld"].agg(["median", "count"])
    chan_mtld = chan_mtld[chan_mtld["count"] >= MIN_N_FIT].sort_values("median")
    print(f"MTLD: channels fit={len(chan_mtld)}, global median={docs['mtld'].median():.1f}")

    # ================= FIGURE 1: dot-and-whisker, MTLD per channel ==========
    boot = docs.groupby("handle")["mtld"].apply(
        lambda s: dk.boot_ci(s.dropna().values, stat=np.median, n=1500, seed=stable_seed(s.name)))
    boot_df = pd.DataFrame(boot.tolist(), index=boot.index, columns=["pt", "lo", "hi"])
    chan_mtld = chan_mtld.join(boot_df)
    f, ax = dk.fig(8.0, 9.5)
    y = np.arange(len(chan_mtld))
    xerr_lo = np.clip(chan_mtld["pt"] - chan_mtld["lo"], 0, None)
    xerr_hi = np.clip(chan_mtld["hi"] - chan_mtld["pt"], 0, None)
    ax.errorbar(chan_mtld["pt"], y, xerr=[xerr_lo, xerr_hi], fmt="o", color=dk.SERIES[5],
                ecolor=dk.GRID, elinewidth=1.1, markersize=4, capsize=2)
    ax.set_yticks(y)
    ax.set_yticklabels(chan_mtld.index, fontsize=6.5)
    ax.set_xlabel("median MTLD per video, 95% bootstrap CI (higher = more lexically diverse)")
    ax.set_title(f"Lexical diversity (MTLD) per channel (n>={MIN_N_FIT} transcripts)")
    dk.save(f, "f1_mtld_per_channel", "Lexical diversity (MTLD) per channel",
            tables=["transcripts"], script=SCRIPT, n=int(chan_mtld["count"].sum()), date_range=DATE_RANGE,
            level="channel", note=f"Gate n>={MIN_N_FIT}. MTLD = McCarthy & Jarvis (2010), TTR "
                                   "threshold 0.72, mean of forward/backward passes.")

    # ---- 2 & figure: cross-video self-similarity + channel dendrogram/clustermap
    vec = TfidfVectorizer(stop_words=list(STOPWORDS_DE), token_pattern=r"[a-zA-ZäöüßÄÖÜ]{3,}",
                           min_df=5, max_df=0.5, max_features=6000, sublinear_tf=True)
    X = vec.fit_transform(docs["plain_text"].str.lower())
    print(f"self-sim TF-IDF matrix: {X.shape}")

    rng = np.random.default_rng(SEED)
    rows = []
    for handle, idx in docs.groupby("handle").indices.items():
        if len(idx) < MIN_N_FIT:
            continue
        use = idx if len(idx) <= SAMPLE_CAP else rng.choice(idx, size=SAMPLE_CAP, replace=False)
        sub = X[use]
        sim = cosine_similarity(sub)
        iu = np.triu_indices_from(sim, k=1)
        vals = sim[iu]
        rows.append(dict(handle=handle, n_videos=len(idx), n_pairs_sampled=len(vals),
                          median_cosine=float(np.median(vals)), mean_cosine=float(np.mean(vals))))
    selfsim_df = pd.DataFrame(rows).sort_values("median_cosine", ascending=False)
    selfsim_df.to_csv(CACHE / "self_similarity_per_channel.csv", index=False)
    print(f"self-similarity: channels fit={len(selfsim_df)}")
    print(f"most formulaic (highest median cosine): "
          f"{selfsim_df.iloc[0]['handle']}={selfsim_df.iloc[0]['median_cosine']:.3f}")
    print(f"least formulaic: {selfsim_df.iloc[-1]['handle']}={selfsim_df.iloc[-1]['median_cosine']:.3f}")

    # ================= FIGURE 2: lollipop, self-similarity per channel ======
    f, ax = dk.fig(8.0, 9.5)
    y = np.arange(len(selfsim_df))
    ax.hlines(y, 0, selfsim_df["median_cosine"], color=dk.GRID, linewidth=1)
    ax.scatter(selfsim_df["median_cosine"], y, color=dk.SERIES[6], s=22, zorder=3)
    ax.set_yticks(y)
    ax.set_yticklabels(selfsim_df["handle"], fontsize=6.5)
    ax.set_xlabel("median pairwise TF-IDF cosine similarity, within-channel video pairs")
    ax.set_title(f"Cross-video self-similarity per channel (n>={MIN_N_FIT} transcripts, sampled to "
                 f"<={SAMPLE_CAP} videos/channel)")
    dk.save(f, "f1_self_similarity_per_channel", "Cross-video self-similarity per channel",
            tables=["transcripts"], script=SCRIPT, n=int(selfsim_df["n_videos"].sum()), date_range=DATE_RANGE,
            level="channel", note=f"Gate n>={MIN_N_FIT} transcripts/channel; channels with more than "
                                   f"{SAMPLE_CAP} are randomly sampled (seed {SEED}) before the O(n^2) "
                                   "pairwise cosine computation. Higher = more formulaic.")

    # ---- channel centroid similarity for dendrogram + clustermap -----------
    chan_centroid = {}
    for handle, idx in docs.groupby("handle").indices.items():
        if len(idx) < MIN_N_FIT:
            continue
        chan_centroid[handle] = np.asarray(X[idx].mean(axis=0)).ravel()
    handles = sorted(chan_centroid.keys())
    C = np.vstack([chan_centroid[h] for h in handles])
    sim = cosine_similarity(C)
    dist = 1 - sim
    np.fill_diagonal(dist, 0)
    dist = (dist + dist.T) / 2
    condensed = squareform(dist, checks=False)
    Z = linkage(condensed, method="average")
    order = leaves_list(Z)
    ordered_handles = [handles[i] for i in order]
    sim_ord = sim[np.ix_(order, order)]

    import matplotlib.pyplot as plt
    f = plt.figure(figsize=(9.5, 9.5))
    gs = f.add_gridspec(2, 2, width_ratios=[1, 5], height_ratios=[1, 5], wspace=0.02, hspace=0.02)
    ax_top = f.add_subplot(gs[0, 1])
    ax_hm = f.add_subplot(gs[1, 1])
    ax_lab = f.add_subplot(gs[1, 0])
    ax_top.set_facecolor(dk.PANEL)
    with_dendro_color = dk.SERIES[0]
    dendrogram(Z, ax=ax_top, no_labels=True, color_threshold=0, above_threshold_color=with_dendro_color)
    ax_top.set_xticks([])
    ax_top.set_yticks([])
    for spine in ax_top.spines.values():
        spine.set_visible(False)
    off_diag = sim_ord[~np.eye(len(sim_ord), dtype=bool)]
    vmin, vmax = np.percentile(off_diag, [2, 98])
    im = ax_hm.imshow(sim_ord, cmap=dk.SEQ, aspect="auto", vmin=vmin, vmax=vmax)
    ax_hm.set_xticks(range(len(ordered_handles)))
    ax_hm.set_xticklabels(ordered_handles, rotation=90, fontsize=5.5)
    ax_hm.set_yticks([])
    ax_lab.axis("off")
    for i, h in enumerate(ordered_handles):
        ax_lab.text(1.0, 1 - (i + 0.5) / len(ordered_handles), h, ha="right", va="center",
                    fontsize=5.5, color=dk.INK2, transform=ax_lab.transAxes)
    cbar = f.colorbar(im, ax=[ax_hm, ax_top], fraction=0.02, pad=0.01)
    cbar.set_label("centroid TF-IDF cosine similarity", fontsize=7.5)
    f.suptitle(f"Channel text-similarity dendrogram + clustermap (n={len(handles)} channels, "
               "average-linkage, cosine distance on TF-IDF centroids)", color=dk.INK, fontsize=9.5, y=0.99)
    dk.save(f, "f1_channel_text_dendrogram_clustermap", "Channel text-similarity dendrogram + clustermap",
            tables=["transcripts"], script=SCRIPT, n=len(handles), date_range=DATE_RANGE, level="channel",
            note=f"Gate n>={MIN_N_FIT} transcripts/channel. Centroid = mean TF-IDF vector over a "
                 "channel's transcripts; distance = 1 - cosine similarity; average linkage. Colour "
                 f"scale clipped to the 2nd-98th percentile of off-diagonal similarity "
                 f"[{vmin:.2f},{vmax:.2f}] for contrast -- all channels share a smart-home-German "
                 "vocabulary core, so raw similarity is uniformly high (diagonal=1.0).")

    print("wrote 3 figures")


if __name__ == "__main__":
    main()
