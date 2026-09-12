"""Part 1.2 + 1.3 -- the topic a-priori dimension, and the cohort confound check.

Topic groups (recon could not do this cheaply): TF-IDF centroid per channel
over transcript text, hierarchical (Ward) clustering, k chosen by silhouette.
Cross-checked against analysis_llm_video's per-video `topics` list, which is a
frozen 2026-06-07..09 backfill covering 34/47 channels (890/22410 videos,
3.97%) -- quantified explicitly because it is nowhere near full coverage.

Cohort confound: grp_cohort is the onboarding wave, not a behaviour group.
Later waves have systematically shorter tracked history and archive depth.
Shown here as an explicit correlation so downstream group reports do not
mistake a cohort effect for a behaviour effect.

Writes:
  groups/channel_groups_topic.csv          long-format topic dimension
  groups/data/topic_terms.csv              top terms per topic cluster
  groups/data/topic_llm_validation.csv     per-channel TF-IDF vs LLM overlap
  groups/data/cohort_confound.csv          cohort-wave vs behaviour metrics
  figures/g4_topic_dendrogram.png
  figures/g4_topic_silhouette.png
  figures/g4_cohort_confound.png

Run: .venv-analysis/Scripts/python analysis/audit-2026-09-12/groups/scripts/40_topic_groups.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import dendrogram, fcluster, linkage
from scipy.spatial.distance import squareform
from scipy.stats import kruskal
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import silhouette_score

sys.path.insert(0, str(Path(__file__).resolve().parent))
import grouplib as gl  # noqa: E402
dk = gl.dk

SCRIPT = "analysis/audit-2026-09-12/groups/scripts/40_topic_groups.py"
DATE_RANGE = "2026-05-25..2026-09-12"


def extract_text(segments_json: str) -> str:
    try:
        segs = json.loads(segments_json)
    except Exception:
        return ""
    return " ".join(s.get("text", "") for s in segs if isinstance(s, dict))


def build_transcript_docs() -> tuple[pd.DataFrame, dict]:
    """Per-channel concatenated transcript text + per-video text (for coverage)."""
    tr = dk.load("transcripts", columns=["video_id", "segments", "no_transcript"])
    ok = tr[tr["no_transcript"] == False].copy()  # noqa: E712
    vids = dk.load("videos", columns=["id", "channel_id"])
    ok = ok.merge(vids, left_on="video_id", right_on="id", how="left")
    ok["text"] = ok["segments"].apply(extract_text)
    per_video_n = ok.groupby("channel_id")["video_id"].nunique()
    docs = ok.groupby("channel_id")["text"].apply(lambda s: " ".join(s)).reset_index()
    docs.columns = ["channel_id", "doc"]
    return docs, per_video_n.to_dict()


def topic_clustering(feat: pd.DataFrame):
    docs, cov = build_transcript_docs()
    feat = feat.merge(docs, on="channel_id", how="left")
    feat["doc"] = feat["doc"].fillna("")
    n_videos_used = sum(cov.values())

    vec = TfidfVectorizer(tokenizer=gl.tokenize, lowercase=False,
                           min_df=2, max_df=0.85, max_features=4000)
    X = vec.fit_transform(feat["doc"]).toarray()
    terms = np.array(vec.get_feature_names_out())

    # Cosine distance, for silhouette scoring and reporting.
    from sklearn.metrics.pairwise import cosine_distances
    D = cosine_distances(X)
    D = (D + D.T) / 2
    np.fill_diagonal(D, 0)

    # Average-linkage on cosine distance chains almost every run: it peels off
    # one low-volume channel at a time (46/1, 44/2/1, 42/2/2/1, ...) instead of
    # forming groups, because a handful of channels have far shorter transcript
    # corpora (fewer videos) and sit at the periphery of a fairly uniform TF-IDF
    # cloud. Ward linkage on the (L2-normalised) TF-IDF rows directly resists
    # that chaining and gives balanced clusters -- used here instead, with
    # silhouette still scored against the cosine distance matrix so the
    # criterion matches the geometry that actually differentiates topics.
    Z = linkage(X, method="ward")

    sil = {}
    for k in range(2, 10):
        labels = fcluster(Z, k, criterion="maxclust")
        if len(set(labels)) < 2:
            continue
        sil[k] = silhouette_score(D, labels, metric="precomputed")
    best_k = max(sil, key=sil.get)
    labels = fcluster(Z, best_k, criterion="maxclust")
    feat = feat.copy()
    feat["topic_cluster"] = labels

    # Label each cluster with its top-6 centroid TF-IDF terms.
    cluster_labels = {}
    for c in sorted(set(labels)):
        idx = np.where(labels == c)[0]
        centroid = X[idx].mean(axis=0)
        top = terms[np.argsort(centroid)[::-1][:6]]
        cluster_labels[c] = "topic_" + "-".join(top[:3])
    feat["grp_topic"] = feat["topic_cluster"].map(cluster_labels)

    term_rows = []
    for c in sorted(set(labels)):
        idx = np.where(labels == c)[0]
        centroid = X[idx].mean(axis=0)
        top = terms[np.argsort(centroid)[::-1][:15]]
        term_rows.append({"topic_cluster": c, "grp_topic": cluster_labels[c],
                           "n_channels": len(idx), "top_terms": ", ".join(top)})
    pd.DataFrame(term_rows).to_csv(gl.DATA_DIR / "topic_terms.csv", index=False)

    return feat, Z, sil, best_k, n_videos_used, len(cov), vec, X, terms


def llm_validation(feat_topic: pd.DataFrame, vec, X, terms):
    """Per-channel Jaccard overlap between the TF-IDF top terms and the
    analysis_llm_video `topics` field, for the 34/47 channels that field
    covers at all."""
    lv = dk.load("analysis_llm_video")
    vids = dk.load("videos", columns=["id", "channel_id"])
    lv = lv.merge(vids, left_on="video_id", right_on="id", how="left")

    def get_topics(data_json):
        try:
            d = json.loads(data_json)
            return [t.lower() for t in d.get("topics", []) if isinstance(t, str)]
        except Exception:
            return []

    lv["topics"] = lv["data"].apply(get_topics)
    llm_by_channel = lv.groupby("channel_id")["topics"].apply(
        lambda lists: [t for lst in lists for t in lst])

    rows = []
    for i, r in feat_topic.iterrows():
        cid = r["channel_id"]
        tfidf_top = set(t.lower() for t in
                         terms[np.argsort(X[i])[::-1][:15]] if X[i].sum() > 0)
        llm_terms = llm_by_channel.get(cid, [])
        if not llm_terms:
            rows.append({"channel_id": cid, "slug": r["slug"], "llm_covered": False,
                         "n_llm_videos": 0, "jaccard": np.nan})
            continue
        # loose overlap: an LLM topic phrase counts as a hit if any of its
        # words appears in the TF-IDF top terms (phrases vs single tokens).
        llm_words = set()
        for t in llm_terms:
            llm_words.update(gl.tokenize(t))
        inter = tfidf_top & llm_words
        union = tfidf_top | llm_words
        jac = len(inter) / len(union) if union else np.nan
        rows.append({"channel_id": cid, "slug": r["slug"], "llm_covered": True,
                     "n_llm_videos": len(llm_terms), "jaccard": jac})
    val = pd.DataFrame(rows)
    val.to_csv(gl.DATA_DIR / "topic_llm_validation.csv", index=False)
    return val


def plot_dendrogram(Z, labels, sil, best_k):
    f, ax = dk.fig(9, 5.5)
    dendrogram(Z, labels=list(labels), leaf_rotation=90, leaf_font_size=6,
               color_threshold=Z[-(best_k - 1), 2] if best_k > 1 else 0,
               ax=ax, above_threshold_color=dk.NEUTRAL)
    for coll in ax.collections:
        pass
    ax.set_title(f"Topic dendrogram (transcript TF-IDF, Ward linkage, k={best_k})")
    ax.set_ylabel("Ward linkage distance")
    ax.tick_params(axis="x", labelsize=6)
    f.tight_layout()
    dk.save(f, "g4_topic_dendrogram",
            title="Channel topic clustering from transcript TF-IDF centroids",
            tables=["transcripts", "videos"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_topic")

    f2, ax2 = dk.fig(6, 4)
    ks = sorted(sil.keys())
    ax2.plot(ks, [sil[k] for k in ks], marker="o", color=dk.SERIES[0])
    ax2.axvline(best_k, color=dk.WARN, linestyle="--", linewidth=1,
                label=f"chosen k={best_k}")
    ax2.set_xlabel("k (cluster count)")
    ax2.set_ylabel("mean silhouette (cosine distance)")
    ax2.set_title("Topic cluster count selection")
    ax2.legend()
    f2.tight_layout()
    dk.save(f2, "g4_topic_silhouette",
            title="Silhouette score by k for the topic clustering",
            tables=["transcripts", "videos"], script=SCRIPT, n="47 channels",
            date_range=DATE_RANGE, level="group", scope="grp_topic")


def cohort_confound(feat: pd.DataFrame):
    """grp_cohort correlates with archive depth / history length by
    construction (later waves were onboarded later, so they have shorter
    tracked_since spans and, since archive backfill runs at onboarding, less
    time for velocity to accumulate). Quantified with Kruskal-Wallis + eta^2
    per metric, plus the raw scatter against onboarding date."""
    # archive_span_days and total `videos` reflect a channel's whole YouTube
    # history (backfilled once at onboarding), so they are not the confound.
    # The real confound is *how much of the 110-day observation window* a
    # channel had to accumulate window-native uploads and stats samples --
    # uploads_in_window and stats_samples scale close to deterministically
    # with days-since-onboarding. median_views/subscribers are included as a
    # check that the "obvious" behaviour metrics are comparatively unaffected.
    metrics = ["uploads_in_window", "stats_samples", "samples_per_video",
               "median_views", "subscribers"]
    f = feat.copy()
    f["tracked_since_days"] = (f["tracked_since"] - f["tracked_since"].min()).dt.total_seconds() / 86400
    export_ts = pd.Timestamp(dk.EXPORT_TS)
    f["days_observed"] = (export_ts - f["tracked_since"]).dt.total_seconds() / 86400
    rows = []
    for m in metrics:
        groups = [g[m].dropna().values for _, g in f.groupby("grp_cohort") if g[m].notna().sum() >= 1]
        groups = [g for g in groups if len(g) >= 1]
        if len(groups) < 2 or f[m].notna().sum() < 5:
            rows.append({"metric": m, "H": np.nan, "p": np.nan, "eta2": np.nan,
                         "n_groups": len(groups), "note": "n too small"})
            continue
        try:
            H, p = kruskal(*groups)
        except ValueError:
            rows.append({"metric": m, "H": np.nan, "p": np.nan, "eta2": np.nan,
                         "n_groups": len(groups), "note": "kruskal failed (ties/degenerate)"})
            continue
        n = sum(len(g) for g in groups)
        k = len(groups)
        eta2 = (H - k + 1) / (n - k) if n > k else np.nan  # epsilon-squared approx
        # Spearman of the metric against days_observed (continuous version of
        # the same onboarding-wave confound), as a monotone-direction check.
        rho = f[[m, "days_observed"]].dropna().corr(method="spearman").iloc[0, 1] \
            if f[m].notna().sum() >= 5 else np.nan
        rows.append({"metric": m, "H": H, "p": p, "eta2": eta2, "n_groups": k,
                     "spearman_vs_days_observed": rho, "note": ""})
    conf = pd.DataFrame(rows)
    reject, q = dk.bh_fdr(conf["p"].values)
    conf["q_bh"] = q
    conf["reject_bh"] = reject
    conf.to_csv(gl.DATA_DIR / "cohort_confound.csv", index=False)

    # Small multiples: each metric vs onboarding wave, waves ordered by date.
    order = sorted(f["grp_cohort"].unique(), key=lambda g: g.replace("cohort_", ""))
    fig, axes = dk.grid_fig(1, len(metrics), w=2.7, h=3.6)
    for ax, m in zip(axes, metrics):
        data = [f.loc[f["grp_cohort"] == g, m].dropna().values for g in order]
        n_per = [len(d) for d in data]
        bp = ax.boxplot(data, positions=range(len(order)), widths=0.6,
                         patch_artist=True, showfliers=True,
                         medianprops=dict(color=dk.INK), flierprops=dict(
                             markersize=2, markeredgecolor=dk.INK3))
        for patch in bp["boxes"]:
            patch.set_facecolor(dk.SERIES[0])
            patch.set_alpha(0.55)
            patch.set_edgecolor(dk.INK2)
        ax.set_xticks(range(len(order)))
        ax.set_xticklabels([g.replace("cohort_2026", "") for g in order],
                            rotation=90, fontsize=6)
        ax.set_title(m, fontsize=8)
        top = ax.get_ylim()[1]
        for i, npt in enumerate(n_per):
            ax.text(i, top, f"n={npt}", fontsize=5, color=dk.INK3,
                    ha="center", va="bottom")
        ax.set_ylim(top=top * 1.12)
    fig.suptitle("grp_cohort is an onboarding-wave confound, not a behaviour group",
                  color=dk.INK, fontsize=10, x=0.02, ha="left")
    fig.tight_layout(rect=[0, 0.09, 1, 0.90])
    dk.save(fig, "g4_cohort_confound",
            title="Behaviour metrics by onboarding wave (grp_cohort) -- confound check",
            tables=["channels", "videos", "video_stats", "channel_stats"], script=SCRIPT,
            n="47 channels", date_range=DATE_RANGE, level="group", scope="grp_cohort",
            note="Kruskal-Wallis eta^2 and BH-FDR q in groups/data/cohort_confound.csv")
    return conf


def main():
    feat = gl.channel_features_base()
    feat_topic, Z, sil, best_k, n_videos_used, n_channels_cov, vec, X, terms = topic_clustering(feat)

    long = gl.long_groups_frame(feat_topic, "grp_topic", "grp_topic")
    long.to_csv(gl.GROUPS_DIR / "channel_groups_topic.csv", index=False)
    print(f"topic groups: k={best_k}, coverage {n_videos_used} transcript videos "
          f"across {n_channels_cov} channels")
    print(feat_topic["grp_topic"].value_counts())

    val = llm_validation(feat_topic, vec, X, terms)
    covered = val["llm_covered"].sum()
    print(f"LLM cross-check: {covered}/47 channels have any analysis_llm_video coverage "
          f"(890/22410 videos = {890/22410:.1%} of the corpus, frozen 2026-06-07..09); "
          f"median term-overlap Jaccard among covered = {val['jaccard'].median():.3f}")

    plot_dendrogram(Z, feat_topic["slug"].values, sil, best_k)

    conf = cohort_confound(feat)
    print("cohort confound (Kruskal-Wallis eta^2, BH-FDR q):")
    print(conf[["metric", "eta2", "q_bh", "reject_bh"]])


if __name__ == "__main__":
    main()
