"""The metric registry behind the coverage figure set (CHART_COVERAGE_BRIEF.md).

One place declares every measured quantity in the snapshot; four thin drivers read
it, so the census and the charts can never disagree:

  92_metric_census.py   -> data-snapshot/metric_census.csv   (the inventory)
  94_corpus_charts.py   -> figures/simple/**/gx_*            (one per metric)
  95_channel_charts.py  -> figures/simple/**/cx_<slug>_*     (per channel)
  98_video_charts.py    -> figures/simple/**/vx_<video_id>_* (per video)

Why a registry and not two independent walks of the database: the acceptance check
in the brief's section 8 requires that every census row marked `charted` has a
figure naming it. Two walks drift; one list cannot. `Metric.id` is both the census
key and the `metric=` column of figures/simple/manifest.csv.

**Nothing here analyses anything.** Every metric is a column, a JSON key, or a
mechanical reduction of one (a length, a count, a lifetime, a share). No model is
fitted, no threshold is chosen, no p-value is computed. Where a quantity cannot be
measured honestly the metric is still registered, with `status` set to `gated` or
`skipped` and a reason -- an uncharted metric with a written reason is the point of
the census, not a gap in it.

The name has no number prefix on purpose: 92/94/95/98 need to `import` it, and a
module whose name starts with a digit is not importable. Same reason `ch_common.py`
carries the shared code for `ch_batch1..4.py`.

## Payload shape

Every `Metric.fetch(ctx)` returns ONE DataFrame indexed by the entity the metric is
measured on (video id / channel id / comment id), with a `channel_id` column so the
channel level is a filter rather than a re-derivation, plus the columns its kind
needs:

  values     value                 a number per entity
  cats       cat                   a category label per entity
  times      t                     a timestamp per entity
  times_cat  t, cat                a timestamp plus a category per entity
  pairs      x, y                  two numbers per entity
  cross      a, b                  two category labels per entity
  strings    s, n                  a string and its count (many rows per entity)
  positions  pos, w                a position in 0..100 % of a video, and a weight
  profile    pos, value            a value at a position in 0..100 % of a video

## Hard constraints carried from the brief (section 6)

* `channel_stats.total_views`, `channels.country`, `channels.created_at` and
  `video_stats.comments` are 100 % NULL. They are registered as `skipped`.
* Comment counts are our fetch coverage, never YouTube's counter. Every metric
  derived from `comments` or `comments_meta` carries CAV_COMMENTS.
* `videos.duration_s` is NULL for 95.2 % of Shorts and 0 % of long-form, so every
  duration-conditioned metric carries CAV_DURATION and is a long-form metric.
* LLM output is model output, not measurement: CAV_LLM names the models.
* The collector blackout is masked out of every per-day and per-rate metric, never
  interpolated across.
"""
from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

# The collector blackout, verbatim from ch_common.py -- masked, never interpolated.
BLACKOUT = (pd.Timestamp("2026-08-07 00:00", tz="UTC"),
            pd.Timestamp("2026-08-15 14:00", tz="UTC"))
BLACKOUT_H = 207
WINDOW = "2026-05-25..2026-09-12"
# The DB clock at export, so "how old is this video" is measured against the
# snapshot rather than against whenever this script happens to run.
SNAPSHOT_TS = pd.Timestamp(dk.EXPORT_TS).tz_convert("UTC")

AUDIT = dk.AUDIT
CACHE = dk.AUDIT / "data-snapshot" / "cx-cache"
CENSUS = dk.AUDIT / "data-snapshot" / "metric_census.csv"
F1_CACHE = dk.AUDIT / "global" / "F1-text" / "cache"

# ---------------------------------------------------------------- minimum N gates
# Brief section 6: a gate, not a suggestion. Under it the census records the reason
# and nothing is drawn.
N_DIST = 20        # any distribution chart
N_GROUP = 20       # per-group comparison, per group
N_CORR = 30        # anything showing two variables together

# ------------------------------------------------------------------- the caveats
CAV_COMMENTS = ("Kommentarzahlen sind unsere Abrufabdeckung, nicht YouTubes "
                "Zähler — YouTubes Kommentarspalte ist im Datensatz vollständig leer.")
CAV_DURATION = ("Videolänge fehlt bei 95,2 % der Shorts und bei keinem langen "
                "Video: das ist praktisch eine Auswertung nur der langen Videos.")
CAV_LLM = ("Von einem Sprachmodell eingeordnet (deepseek-chat-v3.1 bei 873, "
           "claude-haiku-4-5 bei 17 Videos), nicht gemessen.")
CAV_LLM_SPONSOR = ("Von einem Sprachmodell eingeordnet, nicht gemessen; "
                   "beschreibt die Einordnung des Modells, nicht die Marke.")
CAV_BLACKOUT = ("Die Messlücke vom 7. bis 15. August 2026 (207 Stunden ohne "
                "Abrufe) ist ausgespart, nicht geschätzt.")
CAV_TIER = ("Wie oft ein Video abgefragt wurde, hängt von seinem Alter ab — "
            "je Video verfügbare Messpunkte, kein gleichmäßiges Raster.")
CAV_ROUNDING = ("YouTube rundet und verzögert die öffentlichen Zähler; gezeigt "
                "wird der angezeigte Zählerstand, nicht die Wahrheit dahinter.")
CAV_HEATMAP = ("YouTubes Kurve „Am häufigsten wiedergegeben“, auf den "
               "meistgesehenen Moment desselben Videos skaliert (dort = 1). Sie "
               "zeigt, wo im Video mehr wiederholt wird, nicht, wie viele noch "
               "zuschauen.")
CAV_PHASH = ("Thumbnail-Wechsel heißt: eine andere Bilddatei an derselben Stelle — "
             "auch eine Neukodierung desselben Bildes zählt mit.")


# ============================================================ the data context

class Ctx:
    """Lazily loaded, memoised snapshot access plus the derived frames.

    Every derived frame is cached as Parquet under data-snapshot/cx-cache/ so that
    the four drivers pay for the 3.8-million-row video_stats reduction once. Delete
    the directory to force a rebuild; nothing else reads it.
    """

    def __init__(self, rebuild: bool = False):
        self._c: dict[str, object] = {}
        self.rebuild = rebuild
        CACHE.mkdir(parents=True, exist_ok=True)

    # -- plumbing ----------------------------------------------------------
    def _memo(self, key: str, build: Callable[[], object]):
        if key not in self._c:
            self._c[key] = build()
        return self._c[key]

    def _pq(self, key: str, build: Callable[[], pd.DataFrame]) -> pd.DataFrame:
        def _b():
            p = CACHE / (key + ".parquet")
            if p.exists() and not self.rebuild:
                return pd.read_parquet(p)
            df = build()
            tmp = p.with_suffix(".tmp.parquet")
            df.to_parquet(tmp, index=False, compression="zstd")
            tmp.replace(p)
            return df
        return self._memo(key, _b)

    def table(self, name: str, columns=None) -> pd.DataFrame:
        return self._memo(f"t:{name}:{columns}", lambda: dk.load(name, columns=columns))

    # -- the entity spines -------------------------------------------------
    @property
    def channels(self) -> pd.DataFrame:
        return self._memo("channels", dk.channel_map)

    @property
    def slug_of(self) -> dict:
        return self._memo("slug_of", lambda: dict(
            zip(self.channels["id"], self.channels["slug"])))

    @property
    def handle_of(self) -> dict:
        return self._memo("handle_of", lambda: dict(
            zip(self.channels["id"], self.channels["handle"].fillna(
                self.channels["id"]))))

    @property
    def videos(self) -> pd.DataFrame:
        return self.table("videos")

    @property
    def v2ch(self) -> pd.Series:
        """video_id -> channel_id. The join key for every channel-level split."""
        return self._memo("v2ch", lambda: self.videos.set_index("id")["channel_id"])

    @property
    def c2v(self) -> pd.Series:
        """comment id -> video_id, the first hop of a comment's channel lookup."""
        return self._memo("c2v", lambda: self.comments.set_index("id")["video_id"])

    @property
    def p2ch(self) -> pd.Series:
        """post id -> channel_id; channel_posts carries its channel directly."""
        return self._memo("p2ch", lambda: self.table("channel_posts")
                          .set_index("id")["channel_id"])

    @property
    def title_of(self) -> dict:
        """video_id -> its current title, for a headline a reader can place.

        A video-level headline that begins "AFTqlvp2AUk:" tells a reader nothing;
        the canonical title does. Falls back to the most recently seen title for
        the few videos with no canonical row.
        """
        def build():
            t = self.table("video_titles")
            t = t.sort_values(["video_id", "is_canonical", "last_seen_at"])
            return dict(zip(t["video_id"], t["title"]))     # last row wins
        return self._memo("title_of", build)

    def owner(self, index) -> pd.Series:
        """channel_id for a video-id index, aligned and as a plain object Series."""
        return pd.Series(self.v2ch.reindex(pd.Index(index)).to_numpy(),
                         index=pd.Index(index), dtype="object")

    # -- the derived frames ------------------------------------------------
    @property
    def video_latest(self) -> pd.DataFrame:
        """Per video: the last observed counters, plus how we watched it.

        `span_h` subtracts the blackout hours that fall inside the observation
        window, so the per-day rates below are views per hour we were actually
        looking, not views per wall-clock hour (brief section 6).
        """
        def build():
            vs = dk.load("video_stats", columns=["video_id", "observed_at",
                                                 "views", "likes"])
            vs = vs.sort_values(["video_id", "observed_at"])
            g = vs.groupby("video_id", sort=True)
            out = pd.DataFrame({
                "n_samples": g.size(),
                "first_obs": g["observed_at"].first(),
                "last_obs": g["observed_at"].last(),
                "views": g["views"].last(),
                "views_first": g["views"].first(),
                "likes": g["likes"].last(),
                "likes_first": g["likes"].first(),
                "n_likes_null": g["likes"].apply(lambda s: int(s.isna().sum())),
            }).reset_index()
            # median gap between consecutive samples, per video
            d = vs.copy()
            d["gap_h"] = (d.groupby("video_id")["observed_at"].diff()
                          .dt.total_seconds() / 3600.0)
            gap = (d.dropna(subset=["gap_h"]).groupby("video_id")["gap_h"]
                   .median().rename("median_gap_h").reset_index())
            out = out.merge(gap, on="video_id", how="left")
            lo, hi = BLACKOUT
            ov = ((out["last_obs"].clip(upper=hi) - out["first_obs"].clip(lower=lo))
                  .dt.total_seconds() / 3600.0).clip(lower=0)
            out["span_h"] = ((out["last_obs"] - out["first_obs"]).dt.total_seconds()
                             / 3600.0 - ov).clip(lower=0)
            out["views_gained"] = out["views"] - out["views_first"]
            out["views_per_day"] = np.where(
                out["span_h"] > 24, out["views_gained"] / out["span_h"] * 24, np.nan)
            out["likes_per_1k"] = np.where(
                out["views"] > 0, out["likes"] / out["views"] * 1000.0, np.nan)
            return out
        return self._pq("video_latest", build)

    @property
    def vl(self) -> pd.DataFrame:
        """video_latest joined to videos, indexed by video_id. The workhorse."""
        def build():
            v = self.videos.rename(columns={"id": "video_id"})
            m = v.merge(self.video_latest, on="video_id", how="left")
            m["age_d"] = ((SNAPSHOT_TS - m["published_at"]).dt.total_seconds()
                          / 86400.0)
            m["tracking_lag_d"] = ((m["first_seen_at"] - m["published_at"])
                                   .dt.total_seconds() / 86400.0)
            m["upload_publish_lag_s"] = ((m["published_at"] - m["uploaded_at"])
                                         .dt.total_seconds())
            return m.set_index("video_id")
        return self._memo("vl", build)

    @property
    def channel_latest(self) -> pd.DataFrame:
        def build():
            cs = dk.load("channel_stats")
            cs = cs.sort_values(["channel_id", "observed_at"])
            g = cs.groupby("channel_id", sort=True)
            out = pd.DataFrame({
                "n_samples": g.size(),
                "first_obs": g["observed_at"].first(),
                "last_obs": g["observed_at"].last(),
                "subscribers": g["subscribers"].last(),
                "subs_first": g["subscribers"].first(),
                "video_count": g["video_count"].last(),
                "video_count_first": g["video_count"].first(),
            }).reset_index()
            lo, hi = BLACKOUT
            ov = ((out["last_obs"].clip(upper=hi) - out["first_obs"].clip(lower=lo))
                  .dt.total_seconds() / 3600.0).clip(lower=0)
            out["span_h"] = ((out["last_obs"] - out["first_obs"]).dt.total_seconds()
                             / 3600.0 - ov).clip(lower=0)
            out["subs_per_day"] = np.where(
                out["span_h"] > 24,
                (out["subscribers"] - out["subs_first"]) / out["span_h"] * 24, np.nan)
            out["videos_added"] = out["video_count"] - out["video_count_first"]
            return out
        # `_pq` caches with index=False, so `build` must leave channel_id as a
        # column and the index is set after the read. Returning it indexed here
        # silently dropped the key on the second run, when the cache was warm.
        return self._memo("channel_latest", lambda: self._pq(
            "channel_latest", build).set_index("channel_id"))

    @property
    def comments(self) -> pd.DataFrame:
        def build():
            c = dk.load("comments")
            c["text_len"] = c["text"].str.len().astype("float64")
            c["lifetime_h"] = ((c["last_seen_at"] - c["first_seen_at"])
                               .dt.total_seconds() / 3600.0)
            return c
        return self._memo("comments", build)

    @property
    def comment_per_video(self) -> pd.DataFrame:
        def build():
            c = self.comments
            g = c.groupby("video_id")
            return pd.DataFrame({
                "n_comments": g.size(),
                "unique_authors": g["author_channel_id"].nunique(),
                "n_replies": g["reply_level"].apply(lambda s: int((s > 0).sum())),
                "n_hearted": g["is_hearted"].sum(),
                "n_creator": g["author_is_creator"].sum(),
                "n_verified": g["author_is_verified"].sum(),
                "total_likes": g["like_count"].sum(),
            }).reset_index()
        return self._pq("comment_per_video", build)

    @property
    def comment_per_author(self) -> pd.DataFrame:
        def build():
            c = self.comments.dropna(subset=["author_channel_id"])
            g = c.groupby("author_channel_id")
            return pd.DataFrame({
                "n_comments": g.size(),
                "n_videos": g["video_id"].nunique(),
                "total_likes": g["like_count"].sum(),
            }).reset_index()
        return self._pq("comment_per_author", build)

    # -- per-video JSON-ish payloads --------------------------------------
    @property
    def heatmap(self) -> pd.DataFrame:
        """Per heatmap: marker count, peak position, and the mean retention curve.

        `markers` are equal-width slices of the runtime with a 0..1 score, so a
        position in per cent of the runtime is just the slice midpoint over the
        total -- no model, no resampling.
        """
        def build():
            hm = dk.load("video_heatmap")
            rows, curves = [], []
            for vid, cap, dur, blob in hm.itertuples(index=False):
                try:
                    ms = json.loads(blob) if isinstance(blob, str) else []
                except (ValueError, TypeError):
                    ms = []
                if not ms:
                    rows.append((vid, cap, dur, 0, np.nan, np.nan, np.nan))
                    continue
                sc = np.array([float(m.get("score") or 0) for m in ms])
                st = np.array([float(m.get("startMs") or 0) for m in ms])
                wd = np.array([float(m.get("durationMs") or 0) for m in ms])
                total = max(float(dur or 0), float((st + wd).max()))
                pos = (st + wd / 2) / total * 100.0 if total > 0 else st * np.nan
                rows.append((vid, cap, dur, len(ms), float(pos[sc.argmax()]),
                             float(sc.mean()), float(sc.min())))
                curves.append(pd.DataFrame({"video_id": vid, "pos": pos,
                                            "value": sc}))
            per = pd.DataFrame(rows, columns=["video_id", "captured_at",
                                              "duration_ms", "n_markers",
                                              "peak_pos_pct", "mean_score",
                                              "min_score"])
            cur = (pd.concat(curves, ignore_index=True) if curves
                   else pd.DataFrame(columns=["video_id", "pos", "value"]))
            per.to_parquet(CACHE / "heatmap_per.parquet", index=False,
                           compression="zstd")
            return cur
        cur = self._pq("heatmap_curves", build)
        self._c["heatmap_per"] = pd.read_parquet(CACHE / "heatmap_per.parquet")
        return cur

    @property
    def heatmap_per(self) -> pd.DataFrame:
        if "heatmap_per" not in self._c:
            self.heatmap
        return self._c["heatmap_per"]

    @property
    def ad_segments(self) -> pd.DataFrame:
        """One row per sponsor segment, positioned in per cent of the runtime.

        `endMs` is NULL on transcript-derived segments (the transcript says where a
        read starts, not where it ends), so `len_s` is NaN for those rather than
        guessed -- the brief bans filled-in data.
        """
        def build():
            ads = dk.load("video_ad_segments")
            out = []
            for vid, cap, dur, blob in ads.itertuples(index=False):
                try:
                    segs = json.loads(blob) if isinstance(blob, str) else []
                except (ValueError, TypeError):
                    segs = []
                for s in segs or []:
                    st = s.get("startMs")
                    en = s.get("endMs")
                    d = float(dur or 0)
                    out.append({
                        "video_id": vid, "captured_at": cap, "duration_ms": d,
                        "start_pct": (float(st) / d * 100.0
                                      if st is not None and d > 0 else np.nan),
                        "end_pct": (float(en) / d * 100.0
                                    if en is not None and d > 0 else np.nan),
                        "len_s": ((float(en) - float(st)) / 1000.0
                                  if en is not None and st is not None else np.nan),
                        "category": s.get("category") or "",
                        "source": s.get("source") or "",
                    })
            return pd.DataFrame(out, columns=["video_id", "captured_at",
                                              "duration_ms", "start_pct",
                                              "end_pct", "len_s", "category",
                                              "source"])
        return self._pq("ad_segments", build)

    @property
    def music(self) -> pd.DataFrame:
        def build():
            mu = dk.load("video_music")
            out = []
            for vid, cap, blob in mu.itertuples(index=False):
                try:
                    tr = json.loads(blob) if isinstance(blob, str) else []
                except (ValueError, TypeError):
                    tr = []
                for t in tr or []:
                    out.append({"video_id": vid, "captured_at": cap,
                                "artist": (t.get("artist") or "").strip(),
                                "title": (t.get("title") or "").strip(),
                                "album": (t.get("album") or "").strip()})
            return pd.DataFrame(out, columns=["video_id", "captured_at", "artist",
                                              "title", "album"])
        return self._pq("music", build)

    @property
    def posts(self) -> pd.DataFrame:
        def build():
            p = dk.load("channel_posts")
            txt, poll, img, vid, nimg = [], [], [], [], []
            for blob in p["data"]:
                try:
                    d = json.loads(blob) if isinstance(blob, str) else {}
                except (ValueError, TypeError):
                    d = {}
                t = d.get("text") or ""
                txt.append(len(t))
                poll.append(d.get("poll") is not None)
                imgs = d.get("images") or []
                img.append(bool(imgs))
                nimg.append(len(imgs))
                vid.append(d.get("video") is not None)
            out = p.drop(columns=["data"]).copy()
            out["text_len"] = txt
            out["has_poll"] = poll
            out["has_images"] = img
            out["n_images"] = nimg
            out["has_video"] = vid
            out["votes"] = (p["votes_text"].fillna("").astype(str)
                            .str.replace(r"[^\d]", "", regex=True)
                            .replace("", np.nan).astype(float))
            return out
        return self._pq("posts", build)

    @property
    def transcript_docs(self) -> pd.DataFrame:
        """Family F1's transcript cache -- word/char/segment counts per video.

        Read-only. `transcripts.segments` is a 144 MB blob that 70_00_cache.py
        already parsed once; re-parsing it here would be a second source of truth
        for the same numbers.
        """
        def build():
            p = F1_CACHE / "transcript_docs.parquet"
            if not p.exists():
                return pd.DataFrame(columns=["video_id", "word_count", "char_count",
                                             "n_segments", "transcript_span_s"])
            return pd.read_parquet(p, columns=["video_id", "word_count",
                                               "char_count", "n_segments",
                                               "transcript_span_s"])
        return self._memo("transcript_docs", build)

    def video_series(self, video_ids) -> pd.DataFrame:
        """video_stats for a named set of videos, sorted, with hours since first.

        Loads the 3.8-million-row table once per process and filters, rather than
        indexing it 400 times: the filter is two seconds and the repeated scan was
        the whole runtime of the video level.
        """
        ids = set(map(str, video_ids))
        key = f"vseries:{len(ids)}:{hash(frozenset(ids)) & 0xffffffff}"

        def build():
            vs = dk.load("video_stats", columns=["video_id", "observed_at",
                                                 "views", "likes"])
            vs = vs[vs["video_id"].isin(ids)].sort_values(["video_id",
                                                           "observed_at"])
            first = vs.groupby("video_id")["observed_at"].transform("first")
            vs["h"] = (vs["observed_at"] - first).dt.total_seconds() / 3600.0
            return vs
        return self._memo(key, build)

    # -- the flattened JSON blobs -----------------------------------------
    def json_scalars(self, table: str) -> pd.DataFrame:
        """Flattened scalar view of a `data` blob table, indexed by its entity."""
        return self._pq(f"json_{table}", lambda: _flatten_table(table))

    def json_strings(self, table: str) -> pd.DataFrame:
        """Long-form (entity, key, s, n) view of the string-list keys in a blob."""
        return self._pq(f"jstr_{table}", lambda: _flatten_strings(table))

    def json_profiles(self, table: str) -> pd.DataFrame:
        """Long-form (entity, key, pos, value) view of the numeric-list keys."""
        return self._pq(f"jprof_{table}", lambda: _flatten_profiles(table))

    def json_schema(self, table: str) -> pd.DataFrame:
        """Per-key coverage of a blob table: how many rows carry it, and as what."""
        return self._pq(f"jschema_{table}", lambda: _blob_schema(table))


# ====================================================== JSON blob flattening

ENTITY_OF = {"analysis_video": "video_id", "analysis_channel": "channel_id",
             "analysis_comments_video": "video_id",
             "analysis_comments_channel": "channel_id",
             "analysis_llm_video": "video_id", "analysis_llm_sponsor": "brand_key",
             "thumbnail_features": "video_id", "analysis_network": "scope"}

# A list of dicts is a ranked string list when it has one label field and one
# count field. These are the field names the pipeline actually used -- read off
# the blobs, not guessed.
_LABEL_KEYS = ["phrase", "word", "token", "filler", "emoji", "handle", "artist",
               "name", "brand", "author", "label", "hex", "product"]
_COUNT_KEYS = ["n", "total", "count", "comments", "videos", "likes", "size",
               "weight", "frac", "score", "len", "mentionCount", "praiseCount",
               "hapaxCount"]
# Blob keys that are pipeline bookkeeping rather than a measurement.
_BOOKKEEPING = {"generatedAt", "scope", "title", "featuresVersion", "phase",
                "videoId", "id", "channelId", "brand", "promotedProduct"}


def _iter_blobs(table: str):
    df = dk.load(table)
    ent = ENTITY_OF[table]
    for row in df.itertuples(index=False):
        raw = getattr(row, "data")
        try:
            d = json.loads(raw) if isinstance(raw, str) else (raw or {})
        except (ValueError, TypeError):
            d = {}
        if isinstance(d, dict):
            yield getattr(row, ent), d


def _scalar(v):
    """A JSON value as a number/bool/short string, or None if it is not a scalar."""
    if v is None or isinstance(v, (list, dict)):
        return None
    return v


def _flatten_table(table: str) -> pd.DataFrame:
    """One level into dicts: `sentiment` -> `sentiment.score`, `sentiment.positive`.

    Deeper nesting is deliberately NOT flattened -- it is recorded by
    `_blob_schema` so the report can say what was left, and everything two levels
    down in these blobs is a list of strings anyway (`comments.praise`,
    `creator.claimsMade`), which is the `strings` payload, not a scalar.
    """
    ent = ENTITY_OF[table]
    rows = []
    for eid, d in _iter_blobs(table):
        flat = {ent: eid}
        for k, v in d.items():
            s = _scalar(v)
            if s is not None:
                flat[k] = s
            elif isinstance(v, dict):
                for k2, v2 in v.items():
                    s2 = _scalar(v2)
                    if s2 is not None:
                        flat[f"{k}.{k2}"] = s2
                    elif isinstance(v2, list):
                        flat[f"{k}.{k2}.count"] = len(v2)
            elif isinstance(v, list):
                flat[f"{k}.count"] = len(v)
        rows.append(flat)
    df = _normalize_cols(pd.DataFrame(rows), ent)
    # Long free text is not a scalar metric; its length is. Keep both, so the
    # census can chart the length and skip the text itself with a reason.
    for c in list(df.columns):
        if c == ent or not isinstance(df[c].dtype, pd.StringDtype):
            continue
        ln = df[c].str.len()
        # Only for genuinely free text. A short category label that happens to be
        # long in one row (`priceSentiment` is usually "mixed", once a sentence)
        # is a category, and the length of a category label measures nothing.
        if float(ln.max() or 0) > 60 and int(df[c].nunique(dropna=True)) > 40:
            df[f"{c}.len"] = ln.astype("float64")
    return df


def _normalize_cols(df: pd.DataFrame, ent: str) -> pd.DataFrame:
    """One dtype per flattened column, so the cache is Parquet-writable.

    These blobs mix types within a single key across rows -- `creator.
    negativeAspectsMentioned` is a bool in one row and a string in another, and
    pyarrow refuses the column outright. Mixed always loses to `string`: a column
    that is sometimes a number and sometimes a word is not a number, and coercing
    it to one would invent data. The census records what each column became.
    """
    for c in df.columns:
        if c == ent:
            df[c] = df[c].astype("string")
            continue
        vals = [v for v in df[c] if v is not None and v is not pd.NA
                and not (isinstance(v, float) and np.isnan(v))]
        if vals and all(isinstance(v, bool) for v in vals):
            df[c] = df[c].astype("boolean")
        elif vals and all(isinstance(v, (int, float)) and not isinstance(v, bool)
                          for v in vals):
            df[c] = pd.to_numeric(df[c], errors="coerce").astype("float64")
        else:
            df[c] = df[c].map(_as_string).astype("string")
    return df


def _as_string(v):
    """str(v), but a missing value stays missing.

    `str(float("nan"))` is the four-character string "nan", and a column of those
    reads as 890 rows of data where there were 2. That bug made every one-row
    schema-drift key in analysis_llm_video look fully populated, which is exactly
    the wrong answer in a census.
    """
    if v is None or v is pd.NA:
        return None
    if isinstance(v, float) and np.isnan(v):
        return None
    return str(v)


def _flatten_strings(table: str) -> pd.DataFrame:
    """The ranked-string keys, long form: one row per (entity, key, string, count)."""
    ent = ENTITY_OF[table]
    out = []
    for eid, d in _iter_blobs(table):
        for k, v in d.items():
            if not isinstance(v, list) or not v:
                continue
            for s, n in _string_items(v):
                out.append((eid, k, s, n))
        # one level deeper: description.callsToAction, comments.praise, ...
        for k, v in d.items():
            if not isinstance(v, dict):
                continue
            for k2, v2 in v.items():
                if isinstance(v2, list) and v2:
                    for s, n in _string_items(v2):
                        out.append((eid, f"{k}.{k2}", s, n))
    return pd.DataFrame(out, columns=[ent, "key", "s", "n"])


def _string_items(v: list):
    """(string, count) pairs from a JSON list, or nothing if it holds no strings."""
    head = v[0]
    if isinstance(head, str):
        for s in v:
            if isinstance(s, str) and s.strip():
                yield s.strip()[:80], 1.0
        return
    if not isinstance(head, dict):
        return
    lab = next((k for k in _LABEL_KEYS if k in head), None)
    if lab is None:
        if "a" in head and "b" in head:          # co-occurrence pairs
            cnt = next((k for k in _COUNT_KEYS if k in head), None)
            for d in v:
                if isinstance(d, dict) and d.get("a") and d.get("b"):
                    yield (f"{d['a']} + {d['b']}",
                           float(d.get(cnt) or 1) if cnt else 1.0)
        return
    cnt = next((k for k in _COUNT_KEYS if k in head and k != lab), None)
    for d in v:
        if not isinstance(d, dict):
            continue
        s = d.get(lab)
        if not isinstance(s, str) or not s.strip():
            continue
        try:
            n = float(d.get(cnt)) if cnt is not None and d.get(cnt) is not None else 1.0
        except (TypeError, ValueError):
            n = 1.0
        yield s.strip()[:80], n


def _flatten_profiles(table: str) -> pd.DataFrame:
    """The numeric-list keys, as a value at a position in 0..100 % of the video.

    `tokensPerMinute` and `sentimentPerMinute` are per-minute series, one entry per
    minute of runtime. They are NOT the scalars the brief's inventory implies -- see
    COVERAGE.md. Charting them as a mean shape over the normalised runtime is the
    only honest corpus-level form: videos have different lengths, so minute 7 of a
    9-minute video and minute 7 of a 40-minute video are not the same place.
    """
    ent = ENTITY_OF[table]
    out = []
    for eid, d in _iter_blobs(table):
        for k, v in d.items():
            if not isinstance(v, list) or len(v) < 3:
                continue
            if not all(isinstance(x, (int, float)) and not isinstance(x, bool)
                       for x in v):
                continue
            pos = (np.arange(len(v)) + 0.5) / len(v) * 100.0
            for p, x in zip(pos, v):
                out.append((eid, k, float(p), float(x)))
    return pd.DataFrame(out, columns=[ent, "key", "pos", "value"])


def _blob_schema(table: str) -> pd.DataFrame:
    """How many rows carry each blob key, and the JSON types it took.

    This is what makes the report's schema-drift section evidence rather than an
    impression: `analysis_llm_sponsor.creator` has 30 distinct sub-keys of which 8
    appear in nearly every row and 22 in exactly one.
    """
    rows: dict[str, dict] = {}

    def note(path, v, kind_extra=""):
        r = rows.setdefault(path, {"path": path, "n_rows": 0, "types": {},
                                   "dict_keys": set()})
        r["n_rows"] += 1
        t = type(v).__name__ + kind_extra
        r["types"][t] = r["types"].get(t, 0) + 1
        if isinstance(v, list) and v and isinstance(v[0], dict):
            r["dict_keys"].add(",".join(sorted(v[0])))

    n_total = 0
    for _eid, d in _iter_blobs(table):
        n_total += 1
        for k, v in d.items():
            note(k, v)
            if isinstance(v, dict):
                for k2, v2 in v.items():
                    note(f"{k}.{k2}", v2)
    out = []
    for path, r in rows.items():
        out.append({"table": table, "path": path, "n_rows": r["n_rows"],
                    "n_total": n_total,
                    "types": ";".join(f"{k}={v}" for k, v in
                                      sorted(r["types"].items(),
                                             key=lambda kv: -kv[1])),
                    "list_dict_keysets": " | ".join(sorted(r["dict_keys"]))})
    return pd.DataFrame(out).sort_values(["table", "path"]).reset_index(drop=True)


# ================================================== mechanical classification
# Brief section 4: "Fill chart_form in the census mechanically from this table,
# then implement one renderer per form." Everything below is a rule applied to
# measured coverage, never a judgement about an individual metric -- so the census
# is reproducible and the reasons are auditable.

SKIP_EMPTY = "Spalte im Datensatz vollständig leer"
SKIP_CONST = "konstant über alle Zeilen — es gibt keine Verteilung zu zeigen"
SKIP_TRUNC = ("Länge einer bei fester Obergrenze abgeschnittenen Top-Liste — "
              "misst die Pipeline, nicht das Video")
SKIP_FREETEXT = "Freitext, keine Kategorie — stattdessen ist die Textlänge erfasst"
SKIP_BOOK = "Buchhaltung der Verarbeitungskette, keine Messgröße am Gegenstand"
SKIP_SNIPPET = ("Länge eines von der Verarbeitungskette auf ~180 Zeichen "
                "zugeschnittenen Ausschnitts, nicht die Länge im Video")

# Paths the mechanical rules cannot see through, each with the reason written out.
# `opener`/`closer` are the first and last ~180 characters of the transcript, so
# their length is the cut, not the video. Keeping this list short and explicit is
# better than bending a rule until it happens to exclude them.
EXPLICIT_SKIP = {
    "analysis_video.opener.len": SKIP_SNIPPET,
    "analysis_video.closer.len": SKIP_SNIPPET,
}


def heavy_tailed(v: pd.Series) -> bool:
    """Does this quantity span three or more decades above its own middle?

    The brief's test for "heavy-tailed (views, likes, comment counts)", made
    mechanical: non-negative, a positive middle, and a maximum at least 1,000x it.
    Those are exactly the quantities where a histogram puts 99 % of the data in
    the first bar and a "how many reached at least" curve does not.
    """
    v = pd.to_numeric(v, errors="coerce").dropna()
    if len(v) < N_DIST or (v < 0).any():
        return False
    p50 = float(v.median())
    return p50 > 0 and float(v.max()) / p50 >= 1000.0


def saturated_top_list(name: str, v: pd.Series) -> bool:
    """A `<key>.count` column pinned at a small maximum is the pipeline's top-N."""
    if not name.endswith(".count"):
        return False
    v = pd.to_numeric(v, errors="coerce").dropna()
    if v.empty:
        return False
    mx = float(v.max())
    return mx <= 40 and float((v == mx).mean()) >= 0.5


def col_kind(s: pd.Series) -> str:
    """num / bool / str, from the dtype rather than from the values.

    Reading it off the values got 0/1 integer columns classified as booleans,
    because in Python `0 == False`.
    """
    if isinstance(s.dtype, pd.BooleanDtype) or pd.api.types.is_bool_dtype(s):
        return "bool"
    if pd.api.types.is_datetime64_any_dtype(s):
        return "time"
    if pd.api.types.is_numeric_dtype(s):
        return "num"
    return "str"


def summarize(s: pd.Series) -> dict:
    """The census's coverage columns for one column of values."""
    n = len(s)
    nn = int(s.notna().sum())
    out = {"dtype": col_kind(s), "n_rows": n, "n_non_null": nn,
           "null_rate": round(1 - nn / n, 6) if n else 1.0,
           "n_distinct": int(s.nunique(dropna=True)),
           "min": "", "p50": "", "max": ""}
    if out["dtype"] in ("num", "bool") and nn:
        v = pd.to_numeric(s.dropna().astype("float64"), errors="coerce").dropna()
        if len(v):
            out["min"] = f"{v.min():.6g}"
            out["p50"] = f"{v.median():.6g}"
            out["max"] = f"{v.max():.6g}"
    elif out["dtype"] == "time" and nn:
        t = s.dropna()
        out["min"] = str(t.min())[:19]
        out["p50"] = str(t.median())[:19]
        out["max"] = str(t.max())[:19]
    return out


def small_count(s: pd.Series, *, n_distinct: int) -> bool:
    """Is this a handful of whole numbers rather than a continuous quantity?

    A histogram of "how many sponsor mentions this video had" with values 0..5 and
    a 70 % zero share is a single tall bar and four slivers, and the bin edges land
    between the integers. A bar per value is the same data, readable. So a column
    whose values are whole numbers in a span of at most 20, or that takes at most
    12 values at all, is charted as a categorical breakdown.
    """
    v = pd.to_numeric(s, errors="coerce").dropna()
    if v.empty or n_distinct <= 1:
        return False
    if n_distinct <= 12:
        return True
    whole = bool(np.all(np.isclose(v, np.round(v))))
    return whole and n_distinct <= 15 and float(v.max() - v.min()) <= 20


def auto_form(kind: str, s: pd.Series, *, n_distinct: int) -> str:
    """The chart form for a column, straight from the brief's shape table."""
    if kind == "num":
        if small_count(s, n_distinct=n_distinct):
            return "bars"
        return "ccdf" if heavy_tailed(s) else "hist"
    if kind == "bool":
        return "share_bar"
    if kind == "time":
        return "timeline"
    return "share_bar" if n_distinct <= 4 else "bars"


# The payload shape settles the form for everything that is not a single column
# of numbers; only `values` and `cats` still need the shape test below. Keeping
# this separate from `auto_form` is what stops a two-variable metric from being
# graded as if it were one (which it was, first time round: every `pairs` metric
# came out of the census as a histogram).
_FORM_FOR_KIND = {"times": "timeline", "times_cat": "stacked_area",
                  "cross": "heatmap", "strings": "ranked_strings",
                  "positions": "position", "profile": "position",
                  "groups": "ecdf_groups", "traj": "trajectory"}


def form_for_kind(kind: str, n: int) -> str | None:
    """The renderer a payload kind forces, or None when the values decide."""
    if kind == "pairs":
        # Brief section 4: hexbin above 500 points, scatter at or below it.
        return "hexbin" if n > 500 else "scatter"
    return _FORM_FOR_KIND.get(kind)


def duplicate_of(df: pd.DataFrame, col: str, seen: dict) -> str | None:
    """Is this column byte-identical to one already registered from the table?

    Four copy-paste duplicates got into this audit's first pass, and the blobs
    carry their own: `vocabularyGrowth.count` equals `videoCount` in all 47 rows.
    Charting the same numbers twice under two names is the kind of thing a
    coverage job produces by default.

    Exact equality only. `uniqueLoggedAuthorChannels` looks like a copy of
    `uniqueAuthors` and agrees in 2,003 of 2,004 rows -- but not the last one
    (233 against 232), so it is a near-duplicate, stays charted, and is named in
    COVERAGE.md rather than silently dropped here.
    """
    s = df[col]
    key = None
    try:
        v = s.dropna()
        key = (len(v), str(pd.util.hash_pandas_object(v, index=True).sum()))
    except TypeError:
        return None
    if key in seen:
        return seen[key]
    seen[key] = col
    return None


# Row counts of the tables a metric can live in, so the census's `n_rows` is "how
# many rows could have carried a value" rather than "how many did".
_ROWS_FOR_LEVEL = {"video": "videos", "channel": "channels",
                   "comment": "comments"}


def row_count_for(ctx, m) -> int:
    """How many rows of the metric's own table exist, charted or not."""
    try:
        t = ctx.table(m.table)
        return int(len(t))
    except Exception:                       # noqa: BLE001 - a derived-only metric
        return 0


def load_render_lib():
    """Import `93_render_lib.py`, whose name a plain `import` cannot reach.

    The brief names the renderer module `93_render_lib.py`, and a module whose
    name starts with a digit is not a legal identifier. It is registered in
    sys.modules under a legal alias before being executed, because `@dataclass`
    looks its own class's module up there and fails with an unhelpful
    AttributeError when it is missing.
    """
    import importlib.util
    name = "cx_render_lib"
    if name in sys.modules:
        return sys.modules[name]
    path = Path(__file__).resolve().parent / "93_render_lib.py"
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod
