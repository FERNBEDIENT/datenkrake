"""Family F1 (text) -- NMF topic model over the German transcript corpus.

Corpus: `transcript_docs.parquet` (built by 70_00_cache.py), lang == 'de'
(all 12,711 usable transcripts are German -- there is no other language in
this snapshot), filtered to >=50 words (below that, a transcript is mostly
auto-caption noise on a short/music-heavy video and contributes near-empty
TF-IDF rows). n=11,978 documents fed to the vectoriser.

TF-IDF: unigrams + bigrams, a manually curated German stopword list (scikit-
learn ships no German list; no `nltk`/`stop-words` package is installed per
the audit's package policy), min_df=5, max_df=0.5, max_features=6000,
sublinear_tf=True.

k selection: NMF has no principled likelihood-based selection the way LDA has
perplexity. Reported honestly: reconstruction error (Frobenius norm of the
residual) over k in {6,8,10,12,15,20,25}, plus mean top-10-word Jaccard
overlap between topics at each k (a coherence-adjacent proxy -- lower overlap
means topics are more distinct). The chosen k is an elbow-plus-distinctness
judgment call, stated as such, not a statistically optimal k.
"""
from __future__ import annotations

import re
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.decomposition import NMF
from sklearn.feature_extraction.text import TfidfVectorizer

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
CACHE = OUT / "cache"
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_60_transcript_topics.py"
SEED = 20260912
MIN_WORDS = 50

# Manually curated German stopword list (function words, fillers, deictics,
# modal/auxiliary verbs, discourse markers common in spoken YouTube German).
# Not exhaustive -- see dead_ends.md: no validated German stopword list ships
# with any installed package, so recall on rare inflected forms is imperfect.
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


def main():
    docs = pd.read_parquet(CACHE / "transcript_docs.parquet")
    docs = docs[(docs["lang"] == "de") & (docs["word_count"] >= MIN_WORDS)].copy()
    docs = docs.reset_index(drop=True)
    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})
    docs = docs.merge(ch, on="channel_id", how="left")
    print(f"docs fed to TF-IDF: n={len(docs)} (word_count>={MIN_WORDS})")

    vec = TfidfVectorizer(
        stop_words=list(STOPWORDS_DE), token_pattern=r"[a-zA-ZäöüßÄÖÜ]{3,}",
        ngram_range=(1, 2), min_df=5, max_df=0.5, max_features=6000, sublinear_tf=True,
    )
    X = vec.fit_transform(docs["plain_text"].str.lower())
    vocab = np.array(vec.get_feature_names_out())
    print(f"TF-IDF matrix: {X.shape}")

    # ---- k selection: reconstruction error + topic-distinctness -----------
    ks = [6, 8, 10, 12, 15, 20, 25]
    sel_rows = []
    models = {}
    for k in ks:
        m = NMF(n_components=k, init="nndsvda", random_state=SEED, max_iter=400, beta_loss="frobenius")
        W = m.fit_transform(X)
        models[k] = (m, W)
        top_word_sets = []
        for t in range(k):
            top_idx = np.argsort(m.components_[t])[::-1][:10]
            top_word_sets.append(set(vocab[top_idx]))
        pairs = list(combinations(range(k), 2))
        jaccards = [len(top_word_sets[a] & top_word_sets[b]) / len(top_word_sets[a] | top_word_sets[b])
                    for a, b in pairs] if pairs else [0.0]
        sel_rows.append(dict(k=k, reconstruction_err=m.reconstruction_err_,
                              mean_topic_overlap=float(np.mean(jaccards))))
        print(f"k={k:2d}  recon_err={m.reconstruction_err_:.2f}  mean_top10_overlap={np.mean(jaccards):.3f}")
    sel_df = pd.DataFrame(sel_rows)
    sel_df.to_csv(CACHE / "nmf_k_selection.csv", index=False)

    # elbow: pick k with the largest drop in the *rate* of error decrease,
    # subject to mean topic overlap staying below 0.15 (topics still distinct).
    err = sel_df["reconstruction_err"].values
    rate = -np.diff(err) / err[:-1]
    ok = sel_df["mean_topic_overlap"].values < 0.15
    candidates = [i + 1 for i in range(len(rate)) if ok[i + 1]]
    chosen_i = candidates[np.argmin(rate[np.array(candidates) - 1])] if candidates else len(ks) - 1
    K = ks[chosen_i]
    print(f"chosen k={K} (elbow in reconstruction-error decrease rate, topic-overlap<0.15 gate)")

    m, W = models[K]
    H = m.components_
    docs["topic"] = W.argmax(axis=1)
    docs["topic_weight"] = W.max(axis=1)

    topic_words = []
    for t in range(K):
        top_idx = np.argsort(H[t])[::-1][:12]
        words = vocab[top_idx].tolist()
        topic_words.append(dict(topic=t, n_docs=int((docs["topic"] == t).sum()),
                                 top_words=", ".join(words)))
    tw_df = pd.DataFrame(topic_words).sort_values("n_docs", ascending=False)
    tw_df.to_csv(CACHE / "nmf_topic_words.csv", index=False)
    print(tw_df.to_string(index=False))

    docs[["video_id", "channel_id", "handle", "published_at", "topic", "topic_weight"]].to_csv(
        CACHE / "nmf_doc_topics.csv", index=False)

    # ================= FIGURE 1: k-selection curves =========================
    f, axes = dk.grid_fig(1, 2, w=4.3, h=4.0)
    ax = axes[0]
    ax.plot(sel_df["k"], sel_df["reconstruction_err"], color=dk.SERIES[0], marker="o")
    ax.axvline(K, color=dk.WARN, linestyle="--", linewidth=1, label=f"chosen k={K}")
    ax.set_xlabel("k (number of topics)")
    ax.set_ylabel("Frobenius reconstruction error")
    ax.set_title("NMF reconstruction error vs k")
    ax.legend(fontsize=7.5)
    ax = axes[1]
    ax.plot(sel_df["k"], sel_df["mean_topic_overlap"], color=dk.SERIES[2], marker="o")
    ax.axhline(0.15, color=dk.INK3, linestyle=":", linewidth=1, label="distinctness gate 0.15")
    ax.axvline(K, color=dk.WARN, linestyle="--", linewidth=1)
    ax.set_xlabel("k (number of topics)")
    ax.set_ylabel("mean pairwise top-10-word Jaccard overlap")
    ax.set_title("Topic distinctness vs k")
    ax.legend(fontsize=7.5)
    f.suptitle("NMF k selection: reconstruction error and topic distinctness (no likelihood-based "
               "criterion exists for NMF)", color=dk.INK, fontsize=9.5)
    f.tight_layout(rect=[0, 0, 1, 0.92])
    dk.save(f, "f1_nmf_k_selection", "NMF k selection: reconstruction error and topic distinctness",
            tables=["transcripts"], script=SCRIPT, n=len(docs), date_range=DATE_RANGE, level="global",
            note="k chosen by elbow in the error-decrease rate among k with mean topic overlap<0.15. "
                 "This is a judgment call, not a statistically optimal k -- NMF has no perplexity/"
                 "likelihood criterion the way LDA does.")

    # ================= FIGURE 2: ranked-bar, top words of the 8 biggest topics
    top8 = tw_df.head(8)
    f, axes = dk.grid_fig(2, 4, w=2.9, h=2.6)
    for ax, (_, row) in zip(axes.ravel(), top8.iterrows()):
        words = row["top_words"].split(", ")[:8][::-1]
        y = np.arange(len(words))
        ax.barh(y, np.arange(len(words), 0, -1), color=dk.SERIES[0], height=0.7)
        ax.set_yticks(y)
        ax.set_yticklabels(words, fontsize=7)
        ax.set_xticks([])
        ax.set_title(f"topic {row['topic']} (n={row['n_docs']})", fontsize=8)
    f.suptitle(f"Top words per NMF topic (k={K}), 8 largest topics by document count -- German, "
               "verbatim", color=dk.INK, fontsize=9.5)
    f.tight_layout(rect=[0, 0, 1, 0.93])
    dk.save(f, "f1_nmf_topic_top_words", f"Top words per NMF topic (k={K}), 8 largest topics",
            tables=["transcripts"], script=SCRIPT, n=len(docs), date_range=DATE_RANGE, level="global",
            note="Bar length is rank order (longest = highest TF-IDF loading), not a shared scale "
                 "across panels -- read as ranked lists, not magnitudes.")

    # ================= FIGURE 3: streamgraph, topic share over time =========
    docs["month"] = docs["published_at"].dt.to_period("M")
    months = sorted(docs["month"].dropna().unique())
    share = pd.crosstab(docs["month"], docs["topic"], normalize="index").reindex(months).fillna(0.0)
    order = share.sum().sort_values(ascending=False).index.tolist()
    x = np.arange(len(months))
    ys = [share[t].values for t in order]
    colors = [dk.SERIES[i % len(dk.SERIES)] for i in range(len(order))]
    f, ax = dk.fig(11.0, 6.0)
    ax.stackplot(x, *ys, labels=[f"topic {t}" for t in order], colors=colors, baseline="wiggle",
                 linewidth=0.3, edgecolor=dk.SURFACE)
    step = max(1, len(months) // 14)
    ax.set_xticks(x[::step])
    ax.set_xticklabels([str(m) for m in months[::step]], rotation=45, ha="right", fontsize=7)
    ax.set_yticks([])
    ax.set_ylabel("topic share of that month's transcribed videos")
    ax.set_title(f"NMF topic share over publication time, k={K} (streamgraph)")
    ax.legend(loc="upper left", ncol=5, fontsize=6.5, bbox_to_anchor=(0.0, -0.18))
    f.tight_layout()
    dk.save(f, "f1_nmf_topic_streamgraph", f"NMF topic share over time, k={K}, streamgraph",
            tables=["transcripts"], script=SCRIPT, n=len(docs), date_range=DATE_RANGE, level="global",
            note="Dominant topic (argmax of W) per document, by publication month. Early sparse "
                 "months carry the same low-n caveat as the title term streamgraph.")

    # ================= FIGURE 4: small multiples, per-group topic share =====
    gr = dk.groups()
    dims = gr["dimension"].unique().tolist()
    f, axes = dk.grid_fig(2, 3, w=3.4, h=2.8)
    for ax, dim in zip(axes.ravel(), dims):
        sub_map = gr[gr["dimension"] == dim].set_index("channel_id")["group"]
        d2 = docs.copy()
        d2["group"] = d2["channel_id"].map(sub_map)
        d2 = d2.dropna(subset=["group"])
        top_topics = d2["topic"].value_counts().head(5).index.tolist()
        piv = pd.crosstab(d2["group"], d2["topic"], normalize="index")
        piv = piv.reindex(columns=top_topics, fill_value=0)
        piv.plot(kind="bar", stacked=True, ax=ax, color=[dk.SERIES[i] for i in range(len(top_topics))],
                 legend=False, width=0.8)
        ax.set_title(dim, fontsize=8)
        ax.set_ylabel("share", fontsize=7)
        ax.set_xlabel("")
        ax.tick_params(axis="x", labelrotation=45, labelsize=6)
    f.suptitle("Top-5-topic share by a-priori group (small multiples)", color=dk.INK, fontsize=9.5)
    f.tight_layout(rect=[0, 0, 1, 0.94])
    dk.save(f, "f1_nmf_topic_share_by_group", "Top-5-topic share by a-priori group",
            tables=["transcripts"], script=SCRIPT, n=len(docs), date_range=DATE_RANGE, level="group",
            note="Each panel's top-5 topics computed within that dimension's member videos; "
                 "'other' topics omitted from the stack for readability.")

    print("wrote 4 figures; NMF csvs in cache/")


if __name__ == "__main__":
    main()
