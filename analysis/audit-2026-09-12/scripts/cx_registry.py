"""Every measured quantity in the snapshot, as one list.

This is the list the census writes out and the three chart drivers render from, so
a metric cannot be charted without appearing in the census and cannot appear in
the census without something being able to draw it (CHART_COVERAGE_BRIEF.md
sections 1 and 8).

Two halves:

* **Declared** -- the columns of the 23 plain tables, and the mechanical
  reductions of them a chart needs (a text length, a row count per video, a
  lifetime, a rate, a position in the runtime). Each is written out by hand,
  because each needs a German name and because half of them need a caveat that
  changes what the chart means.
* **Generated** -- the 269 scalar paths inside the six JSON `data` blobs, plus
  their ranked-string and per-minute-series keys. Their form and status come from
  the mechanical rules in `cx_metrics` and their German names from `cx_labels`,
  so adding a key to the pipeline shows up here without anyone editing this file.

`level` is the entity ONE value is measured on -- not where the chart goes. A
metric with one value per channel has `level="channel"` and gets exactly one
corpus chart of 47 values; it cannot have a per-channel chart, because n would be
1. `channel=True` marks the metrics that additionally get a chart per channel;
see COVERAGE.md for why that is a declared subset and not all of them.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

import numpy as np
import pandas as pd

import cx_labels as L
import cx_metrics as cx


# ============================================================== the spec type

@dataclass
class Metric:
    id: str                       # census key and the manifest's `metric` column
    table: str                    # the table the census files it under
    path: str                     # column name or JSON key path
    label: str                    # German noun for the quantity, as the axis reads
    unit: str                     # German unit, or "" if the label carries it
    kind: str                     # payload shape: values/cats/times/...
    level: str                    # entity one value is measured on
    tables: list                  # provenance, for the footer and the manifest
    fetch: Callable               # (ctx) -> canonical payload DataFrame
    form: str = ""                # filled mechanically where left empty
    caveat: str = ""              # the one sentence that changes what it means
    status: str = "charted"       # charted / gated / skipped
    reason: str = ""              # required whenever status is not charted
    channel: bool = False         # also gets one chart per channel
    entity_unit: str = "Videos"   # what N counts, in German
    rate: tuple | None = None     # (numerator, denominator, factor) -> per 1,000
    axes: tuple | None = None     # German names for the x and y of a pair metric
    video_only: bool = False      # has a chart per video, and none above it
    note: str = ""                # free remark, recorded in the manifest


def _id(table: str, path: str) -> str:
    """A filesystem-safe, unique metric id: `videos__duration_s`."""
    return f"{table}__{path}".replace(".", "_").replace("-", "_")


# ======================================================== payload assembly

def _own(ctx, index, level):
    """The channel each entity belongs to, for the per-channel split."""
    idx = pd.Index(index)
    if level == "channel":
        return pd.Series(idx.to_numpy(), index=idx, dtype="object")
    if level == "video":
        return pd.Series(cx_v2ch(ctx).reindex(idx).to_numpy(), index=idx,
                         dtype="object")
    if level == "comment":
        # Two hops. The first version looked comment ids up directly in the
        # video -> channel table, which matches nothing, so every comment came out
        # with no channel and all 47 channel charts of comment likes were
        # silently gated at n = 0.
        vids = ctx.c2v.reindex(idx).to_numpy()
        return pd.Series(cx_v2ch(ctx).reindex(vids).to_numpy(), index=idx,
                         dtype="object")
    if level == "post":
        return pd.Series(ctx.p2ch.reindex(idx).to_numpy(), index=idx,
                         dtype="object")
    return pd.Series([pd.NA] * len(idx), index=idx, dtype="object")


def cx_v2ch(ctx):
    return ctx.v2ch


def values(ctx, s: pd.Series, level: str) -> pd.DataFrame:
    s = pd.to_numeric(s, errors="coerce").dropna()
    return pd.DataFrame({"value": s.to_numpy(),
                         "channel_id": _own(ctx, s.index, level).to_numpy()},
                        index=s.index)


def cats(ctx, s: pd.Series, level: str) -> pd.DataFrame:
    s = s.dropna().astype("string")
    return pd.DataFrame({"cat": s.to_numpy(),
                         "channel_id": _own(ctx, s.index, level).to_numpy()},
                        index=s.index)


def times(ctx, s: pd.Series, level: str) -> pd.DataFrame:
    s = s.dropna()
    return pd.DataFrame({"t": s.to_numpy(),
                         "channel_id": _own(ctx, s.index, level).to_numpy()},
                        index=s.index)


def times_cat(ctx, t: pd.Series, c: pd.Series, level: str) -> pd.DataFrame:
    d = pd.DataFrame({"t": t, "cat": c.astype("string")}).dropna()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d


def pairs(ctx, x: pd.Series, y: pd.Series, level: str) -> pd.DataFrame:
    d = pd.DataFrame({"x": pd.to_numeric(x, errors="coerce"),
                      "y": pd.to_numeric(y, errors="coerce")}).dropna()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d


def cross(ctx, a: pd.Series, b: pd.Series, level: str) -> pd.DataFrame:
    """Two category labels per entity.

    An ordered Categorical is passed through unchanged: a weekday axis that runs
    Dienstag, Donnerstag, Freitag, Mittwoch is every label correct and the chart
    useless, and only the column's own order can fix that.
    """
    def keep(x):
        return x if isinstance(x.dtype, pd.CategoricalDtype) else x.astype("string")

    d = pd.DataFrame({"a": keep(a), "b": keep(b)}).dropna()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d


def strings(ctx, df: pd.DataFrame, level: str) -> pd.DataFrame:
    """df must carry `s` and `n`, indexed by the entity."""
    d = df.dropna(subset=["s"]).copy()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d[["s", "n", "channel_id"]]


def positions(ctx, df: pd.DataFrame, level="video") -> pd.DataFrame:
    """df must carry `pos` (0..100) and `w`, indexed by video_id."""
    d = df.dropna(subset=["pos"]).copy()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d[["pos", "w", "channel_id"]]


def groups(ctx, v: pd.Series, g: pd.Series, level: str) -> pd.DataFrame:
    """One number per entity plus the group it belongs to, for the step curves.

    The brief's form for "continuous, compared across <= 4 groups" -- overlaid
    "share at or below" curves, never a box plot, because the audience does not
    read them. Groups beyond the fourth are dropped rather than folded together:
    an "everything else" curve of unrelated things is not a distribution.
    """
    d = pd.DataFrame({"value": pd.to_numeric(v, errors="coerce"),
                      "cat": g.astype("string")}).dropna()
    keep = d["cat"].value_counts()
    keep = keep[keep >= cx.N_GROUP].head(4).index
    d = d[d["cat"].isin(keep)]
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d


def profile(ctx, df: pd.DataFrame, level="video") -> pd.DataFrame:
    """df must carry `pos` (0..100) and `value`, indexed by video_id."""
    d = df.dropna(subset=["pos", "value"]).copy()
    d["channel_id"] = _own(ctx, d.index, level).to_numpy()
    return d[["pos", "value", "channel_id"]]


# ==================================================== the declared metrics

VIDEO = "Videos"
CHAN = "Kanäle"
KOMM = "Kommentare"

_SPECS: list[Metric] = []


def _m(table, path, label, unit, kind, level, tables, fetch, **kw):
    _SPECS.append(Metric(id=_id(table, path), table=table, path=path, label=label,
                         unit=unit, kind=kind, level=level, tables=tables,
                         fetch=fetch, **kw))


def _skip(table, path, label, reason, *, level="video", tables=None):
    _SPECS.append(Metric(id=_id(table, path), table=table, path=path, label=label,
                         unit="", kind="values", level=level,
                         tables=tables or [table], fetch=lambda ctx: None,
                         status="skipped", reason=reason))


def _len(s: pd.Series) -> pd.Series:
    return s.astype("string").str.len().astype("float64")


def _hours(a: pd.Series, b: pd.Series) -> pd.Series:
    return (a - b).dt.total_seconds() / 3600.0


def _per_video_count(ctx, table, col="video_id") -> pd.Series:
    t = ctx.table(table)
    return t.groupby(col).size().astype("float64")


def _declare_videos():
    T, tb = "videos", ["videos"]
    _m(T, "duration_s", "Videolänge", "Sekunden", "values", "video", tb,
       lambda c: values(c, c.vl["duration_s"], "video"),
       caveat=cx.CAV_DURATION, channel=True, entity_unit=VIDEO)
    _m(T, "is_short", "Short oder langes Video", "Videos", "cats", "video", tb,
       lambda c: cats(c, c.vl["is_short"].map({True: "Short",
                                               False: "langes Video"}), "video"),
       entity_unit=VIDEO)
    _m(T, "was_livestream", "Aufzeichnung eines Livestreams", "Videos", "cats",
       "video", tb,
       lambda c: cats(c, c.vl["was_livestream"].map(
           {True: "war ein Livestream", False: "normales Video"}), "video"),
       entity_unit=VIDEO)
    _m(T, "tier", "Wie oft wir das Video abgefragt haben", "Videos", "cats",
       "video", tb,
       lambda c: cats(c, c.vl["tier"].map(
           {"hot": "alle 5 Minuten", "warm": "jede Stunde",
            "cool": "alle 6 Stunden", "cold": "einmal am Tag"}), "video"),
       caveat=cx.CAV_TIER, channel=True, entity_unit=VIDEO)
    _m(T, "published_at", "Veröffentlichungen im Zeitverlauf", "Videos", "times",
       "video", tb, lambda c: times(c, c.vl["published_at"], "video"),
       channel=True, entity_unit=VIDEO)
    _m(T, "first_seen_at", "Wann wir das Video zum ersten Mal gesehen haben",
       "Videos", "times", "video", tb,
       lambda c: times(c, c.vl["first_seen_at"], "video"), entity_unit=VIDEO)
    _m(T, "last_polled_at", "Wann wir das Video zuletzt abgefragt haben", "Videos",
       "times", "video", tb, lambda c: times(c, c.vl["last_polled_at"], "video"),
       entity_unit=VIDEO)
    _m(T, "age_d", "Alter des Videos beim Datenstand", "Tage", "values", "video",
       tb, lambda c: values(c, c.vl["age_d"], "video"), entity_unit=VIDEO)
    _m(T, "tracking_lag_d", "Tage zwischen Veröffentlichung und erster Messung",
       "Tage", "values", "video", tb,
       lambda c: values(c, c.vl["tracking_lag_d"], "video"),
       caveat=("Bei der Aufnahme eines Kanals wurde sein Archiv nachgeladen, "
               "deshalb liegt der Wert bei alten Videos bei Jahren."),
       entity_unit=VIDEO)
    _m(T, "published_hour_x_weekday", "Wochentag und Uhrzeit der Veröffentlichung",
       "Videos", "cross", "video", tb,
       lambda c: cross(c, _weekday(c.vl["published_at"]),
                       _hourband(c.vl["published_at"]), "video"),
       channel=True, entity_unit=VIDEO)
    _m(T, "published_at_x_is_short", "Veröffentlichungen, getrennt nach Videoart",
       "Videos", "times_cat", "video", tb,
       lambda c: times_cat(c, c.vl["published_at"],
                           c.vl["is_short"].map({True: "Shorts",
                                                 False: "lange Videos"}), "video"),
       entity_unit=VIDEO)
    _m(T, "search_query.len", "Länge der Suchanfrage, über die wir es fanden",
       "Zeichen", "values", "video", tb,
       lambda c: values(c, _len(c.vl["search_query"]), "video"),
       caveat=("Die Suchanfrage ist Kanaltitel plus Videotitel, also fast für "
               "jedes Video anders — die Länge ist die einzige Größe darin."),
       entity_unit=VIDEO)
    _m(T, "videos_per_channel", "Videos pro Kanal", "Videos", "values", "channel",
       tb, lambda c: values(c, c.vl.groupby("channel_id").size().astype("float64"),
                            "channel"), entity_unit=CHAN)
    _skip(T, "uploaded_at", "Zeitpunkt des Uploads",
          "in allen 22.410 Zeilen identisch mit published_at — dieselbe Zahl "
          "zweimal, keine zweite Messgröße")
    _skip(T, "search_query", "Suchanfrage, über die wir das Video fanden",
          "22.293 verschiedene Werte bei 22.410 Videos: eine Kennung, keine "
          "Kategorie — stattdessen ist ihre Länge erfasst")


_WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag",
             "Samstag", "Sonntag"]
_HOURBANDS = [f"{h}-{h + 3} Uhr" for h in range(0, 24, 4)]


def _weekday(s: pd.Series) -> pd.Series:
    v = s.dt.dayofweek.map(lambda i: _WEEKDAYS[int(i)] if pd.notna(i) else None)
    # A Series, not a bare Categorical: the bare one dropped the video-id index,
    # so no row found its channel and all 47 channel heatmaps gated at n = 0.
    return pd.Series(pd.Categorical(v, categories=_WEEKDAYS, ordered=True),
                     index=s.index)


def _hourband(s: pd.Series) -> pd.Series:
    """Six four-hour bands, so the heatmap keeps to the brief's 8-tick cap."""
    lo = (s.dt.hour // 4) * 4
    v = lo.map(lambda h: f"{int(h)}-{int(h) + 3} Uhr" if pd.notna(h) else None)
    return pd.Series(pd.Categorical(v, categories=_HOURBANDS, ordered=True),
                     index=s.index)


def _declare_channels():
    T, tb = "channels", ["channels"]
    _m(T, "description.len", "Länge der Kanalbeschreibung", "Zeichen", "values",
       "channel", tb,
       lambda c: values(c, _len(c.channels.set_index("id")["description"]),
                        "channel"), entity_unit=CHAN)
    _m(T, "title.len", "Länge des Kanalnamens", "Zeichen", "values", "channel", tb,
       lambda c: values(c, _len(c.channels.set_index("id")["title"]), "channel"),
       entity_unit=CHAN)
    _m(T, "handle.len", "Länge des @-Namens", "Zeichen", "values", "channel", tb,
       lambda c: values(c, _len(c.channels.set_index("id")["handle"]), "channel"),
       entity_unit=CHAN)
    _m(T, "has_avatar", "Kanalbild gespeichert", "Kanäle", "cats", "channel", tb,
       lambda c: cats(c, c.channels.set_index("id")["avatar_path"].notna().map(
           {True: "Kanalbild vorhanden", False: "kein Kanalbild"}), "channel"),
       entity_unit=CHAN)
    _m(T, "has_banner", "Kanalbanner gespeichert", "Kanäle", "cats", "channel", tb,
       lambda c: cats(c, c.channels.set_index("id")["banner_path"].notna().map(
           {True: "Banner vorhanden", False: "kein Banner"}), "channel"),
       entity_unit=CHAN)
    _m(T, "inserted_at", "Wann die Kanäle in die Beobachtung kamen", "Kanäle",
       "times", "channel", tb,
       lambda c: times(c, c.channels.set_index("id")["inserted_at"], "channel"),
       entity_unit=CHAN)
    _skip(T, "country", "Land des Kanals",
          "Spalte im Datensatz vollständig leer (0 von 47 Kanälen)",
          level="channel")
    _skip(T, "created_at", "Gründungsdatum des Kanals",
          "Spalte im Datensatz vollständig leer (0 von 47 Kanälen)",
          level="channel")


def _declare_video_stats():
    T, tb = "video_stats", ["video_stats"]
    _m(T, "views_latest", "Aufrufe", "Aufrufe", "values", "video", tb,
       lambda c: values(c, c.vl["views"], "video"), form="ccdf",
       caveat=cx.CAV_ROUNDING, channel=True, entity_unit=VIDEO)
    _m(T, "likes_latest", "Likes", "Likes", "values", "video", tb,
       lambda c: values(c, c.vl["likes"], "video"), form="ccdf",
       caveat=("Bei 4,5 % der Messungen fehlt die Like-Zahl, weil der Abruf "
               "fehlschlug — das sind keine null Likes."),
       entity_unit=VIDEO)
    _m(T, "likes_per_1k", "Likes je 1.000 Aufrufe", "", "values", "video", tb,
       lambda c: values(c, c.vl["likes_per_1k"] / 1000.0, "video"),
       rate=("Likes", "Aufrufe", 1000), channel=True, entity_unit=VIDEO)
    _m(T, "views_per_day", "Aufrufe pro Tag während der Beobachtung", "Aufrufe",
       "values", "video", tb, lambda c: values(c, c.vl["views_per_day"], "video"),
       caveat=cx.CAV_BLACKOUT, entity_unit=VIDEO)
    _m(T, "n_samples", "Messpunkte pro Video", "Messpunkte", "values", "video", tb,
       lambda c: values(c, c.vl["n_samples"], "video"), caveat=cx.CAV_TIER,
       entity_unit=VIDEO)
    _m(T, "median_gap_h", "Typischer Abstand zwischen zwei Messungen", "Stunden",
       "values", "video", tb, lambda c: values(c, c.vl["median_gap_h"], "video"),
       caveat=cx.CAV_TIER, entity_unit=VIDEO)
    _m(T, "span_h", "Beobachtungsdauer pro Video", "Stunden", "values", "video",
       tb, lambda c: values(c, c.vl["span_h"], "video"), caveat=cx.CAV_BLACKOUT,
       entity_unit=VIDEO)
    _m(T, "views_vs_likes", "Aufrufe und Likes zusammen", "", "pairs", "video", tb,
       lambda c: pairs(c, c.vl["views"], c.vl["likes"], "video"),
       axes=("Aufrufe", "Likes"), channel=True, entity_unit=VIDEO)
    # Measured per sample, so there is nothing to draw above video level: the
    # corpus "distribution of views over time" is just views (charted above) and
    # the per-day sample count (charted above). One video's own curve is the only
    # honest form, which is why these two are the set's only video-only metrics.
    # The payload these two return is every sample of the column, which is what
    # the census measures to say how much of the quantity exists. It is NOT what
    # gets drawn: scripts/98_video_charts.py builds one frame per video, because
    # "all 3.8 million view readings on one pair of axes" is not a chart.
    _m(T, "views_over_time", "Aufrufe im Verlauf", "Aufrufe", "traj", "video", tb,
       lambda c: values(c, _all_samples(c, "views"), "sample"),
       form="trajectory", video_only=True,
       caveat=cx.CAV_ROUNDING + " " + cx.CAV_TIER, entity_unit="Messpunkte")
    _m(T, "likes_over_time", "Likes im Verlauf", "Likes", "traj", "video", tb,
       lambda c: values(c, _all_samples(c, "likes"), "sample"),
       form="trajectory", video_only=True,
       caveat=("Bei 4,5 % der Messungen fehlt die Like-Zahl, weil der Abruf "
               "fehlschlug — das sind keine null Likes."),
       entity_unit="Messpunkte")
    _m(T, "views_by_videoart", "Aufrufe, verglichen nach Videoart", "Aufrufe",
       "groups", "video", tb + ["videos"],
       lambda c: groups(c, c.vl["views"], _videoart(c.vl), "video"),
       caveat=cx.CAV_ROUNDING, entity_unit=VIDEO)
    _m(T, "views_by_tier", "Aufrufe, verglichen nach Abfragehäufigkeit", "Aufrufe",
       "groups", "video", tb + ["videos"],
       lambda c: groups(c, c.vl["views"], c.vl["tier"].map(
           {"hot": "alle 5 Minuten", "warm": "jede Stunde",
            "cool": "alle 6 Stunden", "cold": "einmal am Tag"}), "video"),
       caveat=cx.CAV_TIER, entity_unit=VIDEO)
    _m(T, "likes_per_1k_by_videoart",
       "Likes je 1.000 Aufrufe, verglichen nach Videoart", "", "groups", "video",
       tb + ["videos"],
       lambda c: groups(c, c.vl["likes_per_1k"], _videoart(c.vl), "video"),
       entity_unit=VIDEO)
    _m(T, "observed_at", "Messungen pro Tag", "Messungen", "times", "sample", tb,
       lambda c: times(c, _sample_times(c), "sample"), caveat=cx.CAV_BLACKOUT,
       entity_unit="Messungen")
    _skip(T, "comments", "Kommentarzahl von YouTube",
          "Spalte im Datensatz vollständig leer (0 von 3.779.942 Messungen) — "
          "Kommentarzahlen in diesem Bericht sind immer unsere Abrufabdeckung")


def _videoart(vl: pd.DataFrame) -> pd.Series:
    """Short / long video / recorded livestream, as three mutually exclusive labels.

    `is_short` and `was_livestream` are separate flags, and 0 videos carry both in
    this snapshot, so one label per video is a relabelling and not a choice.
    """
    out = pd.Series("langes Video", index=vl.index, dtype="object")
    out[vl["was_livestream"].fillna(False).to_numpy()] = "Livestream-Aufzeichnung"
    out[vl["is_short"].fillna(False).to_numpy()] = "Short"
    return out


def _all_samples(ctx, col: str) -> pd.Series:
    """One column of video_stats, every row, indexed positionally."""
    vs = ctx.table("video_stats", columns=[col])
    s = vs[col]
    s.index = pd.RangeIndex(len(s))
    return s


def _sample_times(ctx) -> pd.Series:
    """Every video_stats observation timestamp, as its own entity.

    Read from the cached video_latest? No: the per-day count of observations is
    the collector's own pulse and needs every row, not the first and last. This is
    the one metric that loads the 3.8-million-row column.
    """
    vs = ctx.table("video_stats", columns=["observed_at"])
    s = vs["observed_at"]
    s.index = pd.RangeIndex(len(s))
    return s


def _declare_channel_stats():
    T, tb = "channel_stats", ["channel_stats"]
    _m(T, "subscribers_latest", "Abonnenten", "Abonnenten", "values", "channel",
       tb, lambda c: values(c, c.channel_latest["subscribers"], "channel"),
       caveat=("YouTube zeigt Abonnentenzahlen nur auf etwa drei Stellen "
               "gerundet an."), entity_unit=CHAN)
    _m(T, "video_count_latest", "Videos laut Kanalseite", "Videos", "values",
       "channel", tb,
       lambda c: values(c, c.channel_latest["video_count"], "channel"),
       entity_unit=CHAN)
    _m(T, "subs_per_day", "Neue Abonnenten pro Tag", "Abonnenten", "values",
       "channel", tb,
       lambda c: values(c, c.channel_latest["subs_per_day"], "channel"),
       caveat=cx.CAV_BLACKOUT, entity_unit=CHAN)
    _m(T, "videos_added", "Neue Videos während der Beobachtung", "Videos", "values",
       "channel", tb,
       lambda c: values(c, c.channel_latest["videos_added"], "channel"),
       entity_unit=CHAN)
    _m(T, "n_samples", "Messpunkte pro Kanal", "Messpunkte", "values", "channel",
       tb, lambda c: values(c, c.channel_latest["n_samples"], "channel"),
       entity_unit=CHAN)
    _m(T, "subs_vs_videos", "Abonnenten und Videozahl zusammen", "", "pairs",
       "channel", tb,
       lambda c: pairs(c, c.channel_latest["subscribers"],
                       c.channel_latest["video_count"], "channel"),
       axes=("Abonnenten", "Videos laut Kanalseite"), entity_unit=CHAN)
    _skip(T, "total_views", "Gesamtaufrufe des Kanals",
          "Spalte im Datensatz vollständig leer (0 von 1.026.109 Messungen)",
          level="channel")


def _declare_comments():
    T, tb = "comments", ["comments"]
    cav = cx.CAV_COMMENTS

    def col(name):
        return lambda c: values(c, c.comments.set_index("id")[name], "comment")

    _m(T, "like_count", "Likes auf einem Kommentar", "Likes", "values", "comment",
       tb, col("like_count"), form="ccdf", caveat=cav, channel=True,
       entity_unit=KOMM)
    _m(T, "reply_count", "Antworten auf einen Kommentar", "Antworten", "values",
       "comment", tb, col("reply_count"), form="ccdf", caveat=cav,
       entity_unit=KOMM)
    _m(T, "text_len", "Länge eines Kommentars", "Zeichen", "values", "comment", tb,
       col("text_len"), caveat=cav, entity_unit=KOMM)
    _m(T, "observation_n", "Wie oft wir denselben Kommentar gesehen haben", "Male",
       "values", "comment", tb, col("observation_n"), caveat=cav,
       entity_unit=KOMM)
    _m(T, "lifetime_h", "Zeitspanne, in der ein Kommentar sichtbar blieb",
       "Stunden", "values", "comment", tb, col("lifetime_h"), caveat=cav,
       entity_unit=KOMM)
    _m(T, "rank_snapshot", "Platz des Kommentars in der YouTube-Sortierung",
       "Platz", "values", "comment", tb, col("rank_snapshot"),
       caveat=("Nur für Kommentare der obersten Ebene erfasst (437.726 von "
               "802.502); YouTube sortiert nach eigenen Regeln."),
       entity_unit=KOMM)
    _m(T, "reply_level", "Kommentar oder Antwort", "Kommentare", "cats", "comment",
       tb, lambda c: cats(c, c.comments.set_index("id")["reply_level"].map(
           {0: "eigener Kommentar", 1: "Antwort darauf"}), "comment"),
       caveat=cav, entity_unit=KOMM)
    _m(T, "author_is_creator", "Vom Kanal selbst geschrieben", "Kommentare", "cats",
       "comment", tb,
       lambda c: cats(c, c.comments.set_index("id")["author_is_creator"].map(
           {True: "vom Kanal", False: "von Zuschauenden"}), "comment"),
       caveat=cav, entity_unit=KOMM)
    _m(T, "author_is_verified", "Von einem bestätigten Konto geschrieben",
       "Kommentare", "cats", "comment", tb,
       lambda c: cats(c, c.comments.set_index("id")["author_is_verified"].map(
           {True: "bestätigtes Konto", False: "normales Konto"}), "comment"),
       caveat=cav, entity_unit=KOMM)
    _m(T, "is_hearted", "Vom Kanal mit Herz markiert", "Kommentare", "cats",
       "comment", tb,
       lambda c: cats(c, c.comments.set_index("id")["is_hearted"].map(
           {True: "Herz vom Kanal", False: "kein Herz"}), "comment"),
       caveat=cav, entity_unit=KOMM)
    _m(T, "published_time_text", "Altersangabe, die YouTube am Kommentar zeigt",
       "Kommentare", "cats", "comment", tb,
       lambda c: cats(c, c.comments.set_index("id")["published_time_text"],
                      "comment"),
       caveat=("YouTube nennt nur „vor 3 Monaten“, kein Datum — deshalb ist das "
               "eine Textangabe und kein Zeitpunkt."), entity_unit=KOMM)
    _m(T, "first_seen_at", "Wann wir einen Kommentar zuerst sahen", "Kommentare",
       "times", "comment", tb,
       lambda c: times(c, c.comments.set_index("id")["first_seen_at"], "comment"),
       caveat=cav, entity_unit=KOMM)
    _m(T, "likes_vs_len", "Länge und Likes eines Kommentars zusammen", "", "pairs",
       "comment", tb,
       lambda c: pairs(c, c.comments.set_index("id")["text_len"],
                       c.comments.set_index("id")["like_count"], "comment"),
       axes=("Zeichen im Kommentar", "Likes auf dem Kommentar"), caveat=cav,
       entity_unit=KOMM)
    _m(T, "per_video_count", "Abgerufene Kommentare pro Video", "Kommentare",
       "values", "video", tb,
       lambda c: values(c, c.comment_per_video.set_index("video_id")["n_comments"]
                        .astype("float64"), "video"), form="ccdf", caveat=cav,
       channel=True, entity_unit=VIDEO)
    _m(T, "unique_authors_per_video", "Verschiedene Schreibende pro Video",
       "Personen", "values", "video", tb,
       lambda c: values(c, c.comment_per_video.set_index("video_id")
                        ["unique_authors"].astype("float64"), "video"),
       form="ccdf", caveat=cav, entity_unit=VIDEO)
    _m(T, "per_author_count", "Kommentare pro schreibender Person", "Kommentare",
       "values", "author", tb,
       lambda c: values(c, c.comment_per_author.set_index("author_channel_id")
                        ["n_comments"].astype("float64"), "author"), form="ccdf",
       caveat=cav, entity_unit="Personen")
    _m(T, "videos_per_author", "Kanäle-Videos, unter denen dieselbe Person schrieb",
       "Videos", "values", "author", tb,
       lambda c: values(c, c.comment_per_author.set_index("author_channel_id")
                        ["n_videos"].astype("float64"), "author"), form="ccdf",
       caveat=cav, entity_unit="Personen")


def _declare_comments_meta():
    T, tb = "comments_meta", ["comments_meta"]
    _m(T, "total_fetched", "Abgerufene Kommentare pro Video", "Kommentare",
       "values", "video", tb,
       lambda c: values(c, c.table(T).set_index("video_id")["total_fetched"]
                        .astype("float64"), "video"), form="ccdf",
       caveat=cx.CAV_COMMENTS, channel=True, entity_unit=VIDEO)
    _m(T, "comments_disabled", "Kommentare abgeschaltet", "Videos", "cats", "video",
       tb, lambda c: cats(c, c.table(T).set_index("video_id")["comments_disabled"]
                          .map({True: "Kommentare aus", False: "Kommentare an"}),
                          "video"), caveat=cx.CAV_COMMENTS, entity_unit=VIDEO)
    _m(T, "last_fetched_at", "Wann wir die Kommentare zuletzt holten", "Videos",
       "times", "video", tb,
       lambda c: times(c, c.table(T).set_index("video_id")["last_fetched_at"],
                       "video"), caveat=cx.CAV_COMMENTS, entity_unit=VIDEO)


def _declare_thumbnails():
    T, tb = "thumbnails", ["thumbnails"]
    _m(T, "bytes", "Dateigröße des Vorschaubilds", "Bytes", "values", "thumb", tb,
       lambda c: values(c, c.table(T).set_index("id")["bytes"].astype("float64"),
                        "thumb"), entity_unit="Vorschaubilder")
    _m(T, "geometry", "Bildgröße des Vorschaubilds", "Vorschaubilder", "cats",
       "thumb", tb,
       lambda c: cats(c, (c.table(T).set_index("id")["width"].astype(str) + " x "
                          + c.table(T).set_index("id")["height"].astype(str)),
                      "thumb"), entity_unit="Vorschaubilder")
    _m(T, "observation_n", "Wie oft dasselbe Vorschaubild gesehen wurde", "Male",
       "values", "thumb", tb,
       lambda c: values(c, c.table(T).set_index("id")["observation_n"]
                        .astype("float64"), "thumb"), entity_unit="Vorschaubilder")
    _m(T, "lifetime_h", "Wie lange ein Vorschaubild stehen blieb", "Stunden",
       "values", "thumb", tb,
       lambda c: values(c, _hours(c.table(T).set_index("id")["last_seen_at"],
                                 c.table(T).set_index("id")["first_seen_at"]),
                        "thumb"), entity_unit="Vorschaubilder")
    _m(T, "custom_slot", "Platz in der A/B-Rotation", "Vorschaubilder", "cats",
       "thumb", tb,
       lambda c: cats(c, c.table(T).set_index("id")["custom_slot"].map(
           {1.0: "Platz 1", 2.0: "Platz 2", 3.0: "Platz 3"}), "thumb"),
       caveat=("Nur 466 von 23.599 Vorschaubildern haben einen Platz — nur bei "
               "diesen lief eine Rotation."), entity_unit="Vorschaubilder")
    _m(T, "per_video_count", "Verschiedene Vorschaubilder pro Video",
       "Vorschaubilder", "values", "video", tb,
       lambda c: values(c, _per_video_count(c, T), "video"), caveat=cx.CAV_PHASH,
       channel=True, entity_unit=VIDEO)
    _m(T, "distinct_phash_per_video", "Wirklich verschiedene Bilder pro Video",
       "Bilder", "values", "video", tb,
       lambda c: values(c, c.table(T).groupby("video_id")["phash"].nunique()
                        .astype("float64"), "video"), caveat=cx.CAV_PHASH,
       entity_unit=VIDEO)
    _m(T, "bytes_vs_pixels", "Dateigröße und Bildfläche zusammen", "", "pairs",
       "thumb", tb,
       lambda c: pairs(c, (c.table(T).set_index("id")["width"]
                           * c.table(T).set_index("id")["height"]),
                       c.table(T).set_index("id")["bytes"], "thumb"),
       axes=("Bildfläche (Bildpunkte)", "Dateigröße (Bytes)"),
       entity_unit="Vorschaubilder")
    _m(T, "first_seen_at", "Wann Vorschaubilder erfasst wurden", "Vorschaubilder",
       "times", "thumb", tb,
       lambda c: times(c, c.table(T).set_index("id")["first_seen_at"], "thumb"),
       entity_unit="Vorschaubilder")


def _declare_titles_descriptions():
    T, tb = "video_titles", ["video_titles"]
    _m(T, "title.len", "Länge eines Videotitels", "Zeichen", "values", "title", tb,
       lambda c: values(c, _len(c.table(T).set_index("id")["title"]), "title"),
       entity_unit="Titel")
    _m(T, "is_canonical", "Aktuell gültiger Titel", "Titel", "cats", "title", tb,
       lambda c: cats(c, c.table(T).set_index("id")["is_canonical"].map(
           {True: "aktueller Titel", False: "früherer Titel"}), "title"),
       entity_unit="Titel")
    _m(T, "observation_n", "Wie oft derselbe Titel gesehen wurde", "Male", "values",
       "title", tb,
       lambda c: values(c, c.table(T).set_index("id")["observation_n"]
                        .astype("float64"), "title"), entity_unit="Titel")
    _m(T, "lifetime_h", "Wie lange ein Titel stehen blieb", "Stunden", "values",
       "title", tb,
       lambda c: values(c, _hours(c.table(T).set_index("id")["last_seen_at"],
                                 c.table(T).set_index("id")["first_seen_at"]),
                        "title"), entity_unit="Titel")
    _m(T, "per_video_count", "Verschiedene Titel pro Video", "Titel", "values",
       "video", tb, lambda c: values(c, _per_video_count(c, T), "video"),
       entity_unit=VIDEO)

    D, db = "video_descriptions", ["video_descriptions"]
    _m(D, "description.len", "Länge einer Videobeschreibung", "Zeichen", "values",
       "description", db,
       lambda c: values(c, _len(c.table(D).set_index("id")["description"]),
                        "description"), entity_unit="Beschreibungen")
    _m(D, "lifetime_h", "Wie lange eine Beschreibung stehen blieb", "Stunden",
       "values", "description", db,
       lambda c: values(c, _hours(c.table(D).set_index("id")["last_seen_at"],
                                 c.table(D).set_index("id")["first_seen_at"]),
                        "description"), entity_unit="Beschreibungen")
    _m(D, "per_video_count", "Verschiedene Beschreibungen pro Video",
       "Beschreibungen", "values", "video", db,
       lambda c: values(c, _per_video_count(c, D), "video"), entity_unit=VIDEO)
    _m(D, "first_seen_at", "Wann Beschreibungen erfasst wurden", "Beschreibungen",
       "times", "description", db,
       lambda c: times(c, c.table(D).set_index("id")["first_seen_at"],
                       "description"), entity_unit="Beschreibungen")


def _declare_variants():
    T, tb = "video_variants", ["video_variants"]
    _m(T, "per_video_count", "Titel-und-Bild-Bündel pro Video", "Bündel", "values",
       "video", tb, lambda c: values(c, _per_video_count(c, T), "video"),
       caveat=("Ein Bündel ist eine gesehene Kombination aus Titel und "
               "Vorschaubild; mehr als eines heißt, YouTube hat abgewechselt."),
       channel=True, entity_unit=VIDEO)
    _m(T, "observation_n", "Wie oft dasselbe Bündel gesehen wurde", "Male",
       "values", "variant", tb,
       lambda c: values(c, c.table(T).set_index("id")["observation_n"]
                        .astype("float64"), "variant"), entity_unit="Bündel")
    _m(T, "lifetime_h", "Wie lange ein Bündel ausgespielt wurde", "Stunden",
       "values", "variant", tb,
       lambda c: values(c, _hours(c.table(T).set_index("id")["last_seen_at"],
                                 c.table(T).set_index("id")["first_seen_at"]),
                        "variant"), entity_unit="Bündel")
    _m(T, "custom_slot", "Platz des Bündels in der Rotation", "Bündel", "cats",
       "variant", tb,
       lambda c: cats(c, c.table(T).set_index("id")["custom_slot"].map(
           {1.0: "Platz 1", 2.0: "Platz 2", 3.0: "Platz 3"}), "variant"),
       entity_unit="Bündel")
    _m(T, "first_seen_at", "Wann Bündel erfasst wurden", "Bündel", "times",
       "variant", tb,
       lambda c: times(c, c.table(T).set_index("id")["first_seen_at"], "variant"),
       entity_unit="Bündel")


def _declare_transcripts():
    T, tb = "transcripts", ["transcripts"]
    _m(T, "no_transcript", "Untertitel vorhanden", "Videos", "cats", "video", tb,
       lambda c: cats(c, c.table(T).set_index("video_id")["no_transcript"].map(
           {True: "keine Untertitel", False: "Untertitel vorhanden"}), "video"),
       channel=True, entity_unit=VIDEO)
    _m(T, "is_generated", "Untertitel automatisch erzeugt", "Videos", "cats",
       "video", tb,
       lambda c: cats(c, c.table(T).set_index("video_id")["is_generated"].map(
           {True: "automatisch erzeugt", False: "selbst geschrieben"}), "video"),
       entity_unit=VIDEO)
    _m(T, "is_translated", "Untertitel übersetzt", "Videos", "cats", "video", tb,
       lambda c: cats(c, c.table(T).set_index("video_id")["is_translated"].map(
           {True: "übersetzt", False: "in der Originalsprache"}), "video"),
       entity_unit=VIDEO)
    _m(T, "fetched_at", "Wann Untertitel geholt wurden", "Videos", "times", "video",
       tb, lambda c: times(c, c.table(T).set_index("video_id")["fetched_at"],
                           "video"), entity_unit=VIDEO)
    _m(T, "n_segments", "Untertitelzeilen pro Video", "Zeilen", "values", "video",
       tb, lambda c: values(c, c.transcript_docs.set_index("video_id")
                            ["n_segments"].astype("float64"), "video"),
       entity_unit=VIDEO)
    _m(T, "word_count", "Gesprochene Wörter pro Video", "Wörter", "values", "video",
       tb, lambda c: values(c, c.transcript_docs.set_index("video_id")
                            ["word_count"].astype("float64"), "video"),
       entity_unit=VIDEO)
    _m(T, "char_count", "Zeichen im Untertiteltext", "Zeichen", "values", "video",
       tb, lambda c: values(c, c.transcript_docs.set_index("video_id")
                            ["char_count"].astype("float64"), "video"),
       entity_unit=VIDEO)
    _m(T, "transcript_span_s", "Laufzeit laut Untertiteln", "Sekunden", "values",
       "video", tb,
       lambda c: values(c, c.transcript_docs.set_index("video_id")
                        ["transcript_span_s"].astype("float64"), "video"),
       entity_unit=VIDEO)
    _skip(T, "lang", "Sprache der Untertitel",
          "nur ein Wert („de“) bei allen 12.711 vorhandenen Untertiteln — die "
          "aussagekräftige Aufteilung ist, ob überhaupt Untertitel da sind")


def _declare_heatmap():
    T, tb = "video_heatmap", ["video_heatmap"]
    _m(T, "duration_ms", "Laufzeit laut Wiedergabekurve", "Sekunden", "values",
       "video", tb,
       lambda c: values(c, c.heatmap_per.set_index("video_id")["duration_ms"]
                        / 1000.0, "video"), entity_unit=VIDEO)
    _m(T, "n_markers", "Abschnitte in der Wiedergabekurve", "Abschnitte", "values",
       "video", tb,
       lambda c: values(c, c.heatmap_per.set_index("video_id")["n_markers"]
                        .astype("float64"), "video"), entity_unit=VIDEO)
    _m(T, "peak_pos_pct", "Stelle, die am häufigsten wiedergegeben wird",
       "Prozent der Laufzeit", "values", "video", tb,
       lambda c: values(c, c.heatmap_per.set_index("video_id")["peak_pos_pct"],
                        "video"), caveat=cx.CAV_HEATMAP, entity_unit=VIDEO)
    _m(T, "mean_score", "Mittlere Höhe der Wiedergabekurve", "0 bis 1",
       "values", "video", tb,
       lambda c: values(c, c.heatmap_per.set_index("video_id")["mean_score"],
                        "video"), caveat=cx.CAV_HEATMAP, entity_unit=VIDEO)
    _m(T, "retention_profile", "Wiedergabe-Intensität über die Laufzeit",
       "0 bis 1", "profile", "video", tb,
       lambda c: profile(c, c.heatmap.set_index("video_id")), channel=True,
       caveat=cx.CAV_HEATMAP, entity_unit=VIDEO,
       note=("id keeps the historical name 'retention'; the quantity is relative "
             "replay intensity, see CAV_HEATMAP"))
    _m(T, "captured_at", "Wann Wiedergabekurven geholt wurden", "Videos", "times",
       "video", tb,
       lambda c: times(c, c.heatmap_per.set_index("video_id")["captured_at"],
                       "video"), entity_unit=VIDEO)


def _declare_ads():
    T, tb = "video_ad_segments", ["video_ad_segments"]

    def per_seg(col):
        return lambda c: values(c, c.ad_segments.set_index("video_id")[col],
                                "video")

    _m(T, "duration_ms", "Laufzeit des Videos mit Werbeblock", "Sekunden", "values",
       "video", tb,
       lambda c: values(c, c.ad_segments.drop_duplicates("video_id")
                        .set_index("video_id")["duration_ms"] / 1000.0, "video"),
       entity_unit=VIDEO)
    _m(T, "start_pct", "Wo der Werbeblock im Video beginnt", "Prozent", "values",
       "video", tb, per_seg("start_pct"), entity_unit="Werbeblöcke")
    _m(T, "len_s", "Länge eines Werbeblocks", "Sekunden", "values", "video", tb,
       per_seg("len_s"),
       caveat=("Bei Blöcken, die nur aus dem Untertiteltext erkannt wurden, "
               "fehlt das Ende — deren Länge ist nicht messbar und fehlt hier."),
       entity_unit="Werbeblöcke")
    _m(T, "category", "Art des Werbeblocks", "Werbeblöcke", "cats", "video", tb,
       lambda c: cats(c, L.de_values(T, "category", c.ad_segments
                                     .set_index("video_id")["category"]), "video"),
       entity_unit="Werbeblöcke")
    _m(T, "source", "Woher der Werbeblock bekannt ist", "Werbeblöcke", "cats",
       "video", tb,
       lambda c: cats(c, L.de_values(T, "source", c.ad_segments
                                     .set_index("video_id")["source"]), "video"),
       entity_unit="Werbeblöcke")
    _m(T, "has_segment", "Werbeblock gefunden oder nicht", "Videos", "cats",
       "video", tb,
       lambda c: cats(c, c.table(T).set_index("video_id")["segments"]
                      .map(lambda b: "Werbeblock gefunden"
                           if b and b.strip() not in ("", "[]") else
                           "nachgesehen, keiner gefunden"), "video"),
       caveat=("367 der 785 nachgesehenen Videos haben eine leere Liste — das "
               "heißt nachgesehen und nichts gefunden, nicht ungeprüft."),
       entity_unit=VIDEO)
    _m(T, "segments_per_video", "Werbeblöcke pro Video", "Werbeblöcke", "values",
       "video", tb,
       lambda c: values(c, c.ad_segments.groupby("video_id").size()
                        .astype("float64"), "video"), entity_unit=VIDEO)
    _m(T, "position_density", "Wo Werbeblöcke über die Videolänge liegen",
       "Werbeblöcke", "positions", "video", tb,
       lambda c: positions(c, c.ad_segments.assign(pos=c.ad_segments["start_pct"],
                                                   w=1.0).set_index("video_id")),
       channel=True, entity_unit="Werbeblöcke")
    _m(T, "captured_at", "Wann Werbeblöcke erfasst wurden", "Videos", "times",
       "video", tb,
       lambda c: times(c, c.ad_segments.drop_duplicates("video_id")
                       .set_index("video_id")["captured_at"], "video"),
       entity_unit=VIDEO)


def _declare_storyboard():
    T, tb = "video_storyboard", ["video_storyboard"]

    def ix(c):
        return c.table(T).assign(key=lambda d: d["video_id"] + "#"
                                 + d["level"].astype(str)).set_index("key")

    _m(T, "level", "Auflösungsstufe der Vorschaustreifen", "Streifen", "cats",
       "storyboard", tb,
       lambda c: cats(c, ix(c)["level"].map(lambda v: f"Stufe {int(v)}"),
                      "storyboard"),
       caveat=("Stufe 0 mit 0 x 0 Bildpunkten und 0 Blättern sind 177 "
               "Platzhalterzeilen ohne Streifen."), entity_unit="Streifen")
    _m(T, "frame_geometry", "Bildgröße eines Einzelbilds", "Streifen", "cats",
       "storyboard", tb,
       lambda c: cats(c, (ix(c)["frame_width"].astype(str) + " x "
                          + ix(c)["frame_height"].astype(str)), "storyboard"),
       entity_unit="Streifen")
    _m(T, "grid", "Raster eines Blattes", "Streifen", "cats", "storyboard", tb,
       lambda c: cats(c, (ix(c)["cols"].astype(str) + " x "
                          + ix(c)["rows"].astype(str)), "storyboard"),
       entity_unit="Streifen")
    _m(T, "interval_ms", "Abstand zwischen zwei Vorschaubildern", "Sekunden",
       "values", "storyboard", tb,
       lambda c: values(c, ix(c)["interval_ms"] / 1000.0, "storyboard"),
       entity_unit="Streifen")
    _m(T, "total_frames", "Einzelbilder im Vorschaustreifen", "Bilder", "values",
       "storyboard", tb,
       lambda c: values(c, ix(c)["total_frames"].astype("float64"), "storyboard"),
       entity_unit="Streifen")
    _m(T, "sheet_count", "Blätter im Vorschaustreifen", "Blätter", "values",
       "storyboard", tb,
       lambda c: values(c, ix(c)["sheet_count"].astype("float64"), "storyboard"),
       entity_unit="Streifen")
    _m(T, "captured_at", "Wann Vorschaustreifen erfasst wurden", "Streifen",
       "times", "storyboard", tb,
       lambda c: times(c, ix(c)["captured_at"], "storyboard"),
       entity_unit="Streifen")


def _declare_music_posts():
    T, tb = "video_music", ["video_music"]
    _m(T, "tracks_per_video", "Lizenzierte Musiktitel pro Video", "Titel", "values",
       "video", tb,
       lambda c: values(c, c.music.groupby("video_id").size().astype("float64"),
                        "video"), entity_unit=VIDEO)
    _m(T, "top_artists", "Häufigste Musikschaffende", "Videos", "strings", "video",
       tb, lambda c: strings(c, c.music.assign(s=c.music["artist"], n=1.0)
                             .set_index("video_id"), "video"), entity_unit=VIDEO)
    _m(T, "top_titles", "Häufigste Musiktitel", "Videos", "strings", "video", tb,
       lambda c: strings(c, c.music.assign(s=c.music["title"], n=1.0)
                         .set_index("video_id"), "video"), entity_unit=VIDEO)
    _m(T, "captured_at", "Wann Musikangaben erfasst wurden", "Videos", "times",
       "video", tb,
       lambda c: times(c, c.music.drop_duplicates("video_id")
                       .set_index("video_id")["captured_at"], "video"),
       entity_unit=VIDEO)

    P, pb = "channel_posts", ["channel_posts"]

    def px(c):
        return c.posts.set_index("id")

    _m(P, "posts_per_channel", "Beiträge pro Kanal", "Beiträge", "values",
       "channel", pb,
       lambda c: values(c, c.posts.groupby("channel_id").size().astype("float64"),
                        "channel"), entity_unit=CHAN)
    _m(P, "text_len", "Länge eines Beitrags", "Zeichen", "values", "post", pb,
       lambda c: values(c, px(c)["text_len"].astype("float64"), "post"),
       entity_unit="Beiträge")
    _m(P, "votes", "Stimmen bei einer Umfrage im Beitrag", "Stimmen", "values",
       "post", pb, lambda c: values(c, px(c)["votes"], "post"),
       caveat=("YouTube zeigt die Stimmenzahl als Text; hier sind daraus die "
               "Ziffern gelesen."), entity_unit="Beiträge")
    _m(P, "has_poll", "Beitrag mit Umfrage", "Beiträge", "cats", "post", pb,
       lambda c: cats(c, px(c)["has_poll"].map({True: "mit Umfrage",
                                                False: "ohne Umfrage"}), "post"),
       entity_unit="Beiträge")
    _m(P, "has_images", "Beitrag mit Bild", "Beiträge", "cats", "post", pb,
       lambda c: cats(c, px(c)["has_images"].map({True: "mit Bild",
                                                  False: "ohne Bild"}), "post"),
       entity_unit="Beiträge")
    _m(P, "has_video", "Beitrag mit Video", "Beiträge", "cats", "post", pb,
       lambda c: cats(c, px(c)["has_video"].map({True: "mit Video",
                                                 False: "ohne Video"}), "post"),
       entity_unit="Beiträge")
    _m(P, "n_images", "Bilder in einem Beitrag", "Bilder", "values", "post", pb,
       lambda c: values(c, px(c)["n_images"].astype("float64"), "post"),
       entity_unit="Beiträge")
    _m(P, "published_text", "Altersangabe, die YouTube am Beitrag zeigt",
       "Beiträge", "cats", "post", pb,
       lambda c: cats(c, px(c)["published_text"], "post"),
       caveat=("YouTube nennt nur „vor 3 Monaten“, kein Datum — deshalb ist das "
               "eine Textangabe und kein Zeitpunkt."), entity_unit="Beiträge")
    _m(P, "captured_at", "Wann Beiträge erfasst wurden", "Beiträge", "times",
       "post", pb, lambda c: times(c, px(c)["captured_at"], "post"),
       entity_unit="Beiträge")


def _declare_purged_and_kiosk():
    T, tb = "channel_stats_purged_20260619", ["channel_stats_purged_20260619"]
    _m(T, "rows_per_channel", "Gelöschte Messzeilen pro Kanal", "Zeilen", "values",
       "channel", tb,
       lambda c: values(c, c.table(T).groupby("channel_id").size()
                        .astype("float64"), "channel"),
       caveat=("Diese 193 Zeilen wurden am 19. Juni 2026 aus channel_stats "
               "entfernt und getrennt aufbewahrt."), entity_unit=CHAN)
    _m(T, "subscribers", "Abonnenten in den gelöschten Zeilen", "Abonnenten",
       "values", "row", tb,
       lambda c: values(c, c.table(T)["subscribers"].astype("float64")
                        .set_axis(pd.RangeIndex(len(c.table(T)))), "row"),
       entity_unit="Zeilen")
    _m(T, "observed_at", "Wann die gelöschten Zeilen gemessen wurden", "Zeilen",
       "times", "row", tb,
       lambda c: times(c, c.table(T)["observed_at"]
                       .set_axis(pd.RangeIndex(len(c.table(T)))), "row"),
       entity_unit="Zeilen")

    K, kb = "kiosk_scores", ["kiosk_scores"]
    _m(K, "score", "Punkte in einer Kioskrunde", "Punkte", "values", "round", kb,
       lambda c: values(c, c.table(K).set_index("id")["score"].astype("float64"),
                        "round"),
       caveat="Nur 42 gespielte Runden von sechs Personen insgesamt.",
       entity_unit="Runden")
    _m(K, "game", "Gespielte Kioskspiele", "Runden", "cats", "round", kb,
       lambda c: cats(c, L.de_values(K, "game",
                                     c.table(K).set_index("id")["game"]), "round"),
       caveat="Nur 42 gespielte Runden von sechs Personen insgesamt.",
       entity_unit="Runden")
    _m(K, "played_at", "Wann am Kiosk gespielt wurde", "Runden", "times", "round",
       kb, lambda c: times(c, c.table(K).set_index("id")["played_at"], "round"),
       caveat="Nur 42 gespielte Runden von sechs Personen insgesamt.",
       entity_unit="Runden")
    S, sb = "kiosk_seen", ["kiosk_seen"]
    _m(S, "game", "Kioskspiele nach gezeigten Aufgaben", "Aufgaben", "cats",
       "row", sb,
       lambda c: cats(c, L.de_values(S, "game", c.table(S)["game"]
                                     .set_axis(pd.RangeIndex(len(c.table(S))))),
                      "row"),
       caveat="343 gezeigte Aufgaben, von sechs Personen insgesamt.",
       entity_unit="Aufgaben")
    _m(S, "seen_at", "Wann Kioskaufgaben gezeigt wurden", "Aufgaben", "times",
       "row", sb,
       lambda c: times(c, c.table(S)["seen_at"]
                       .set_axis(pd.RangeIndex(len(c.table(S)))), "row"),
       caveat="343 gezeigte Aufgaben, von sechs Personen insgesamt.",
       entity_unit="Aufgaben")

    # Gated, not skipped: the data exists, in too few rows to draw. Filing these
    # as skipped put a minimum-N reason under the wrong status.
    for tbl, path, label, n in (("kiosk_players", "code",
                                 "Angemeldete Kioskspielende", 6),
                                ("kiosk_balances", "balance",
                                 "Spielguthaben am Kiosk", 3)):
        _SPECS.append(Metric(
            id=_id(tbl, path), table=tbl, path=path, label=label, unit="",
            kind="values", level="player", tables=[tbl], fetch=lambda c: None,
            status="gated",
            reason=f"nur {n} Zeilen, Mindestanzahl für eine Verteilung ist "
                   f"{cx.N_DIST}"))
    _skip("api_calls", "*", "Protokoll der API-Aufrufe",
          "Tabelle leer (0 Zeilen) — kein Code schreibt sie; die Abrufgesundheit "
          "ist nur über die Zeitstempel der Messungen zu sehen",
          level="row", tables=["api_calls"])
    _skip("sponsor_quiz_config", "*", "Einstellungen des Sponsorenquiz",
          "Tabelle leer (0 Zeilen)", level="row", tables=["sponsor_quiz_config"])


def _declare_network():
    T, tb = "analysis_network", ["analysis_network"]

    def nodes(c):
        import json
        rows = []
        an = c.table(T)
        for scope, _g, blob in an.itertuples(index=False):
            try:
                d = json.loads(blob) if isinstance(blob, str) else {}
            except (ValueError, TypeError):
                d = {}
            rows.append((scope, scope.split(":")[0], len(d.get("nodes") or []),
                         len(d.get("edges") or []),
                         len(d.get("communities") or [])))
        return pd.DataFrame(rows, columns=["scope", "family", "n_nodes", "n_edges",
                                           "n_comm"]).set_index("scope")

    _m(T, "n_nodes", "Knoten in einer Netzwerkkarte", "Knoten", "values", "scope",
       tb, lambda c: values(c, nodes(c)["n_nodes"].astype("float64"), "scope"),
       entity_unit="Karten")
    _m(T, "n_edges", "Verbindungen in einer Netzwerkkarte", "Verbindungen",
       "values", "scope", tb,
       lambda c: values(c, nodes(c)["n_edges"].astype("float64"), "scope"),
       entity_unit="Karten")
    _m(T, "n_communities", "Gruppen in einer Netzwerkkarte", "Gruppen", "values",
       "scope", tb, lambda c: values(c, nodes(c)["n_comm"].astype("float64"),
                                     "scope"), entity_unit="Karten")
    _m(T, "family", "Art der Netzwerkkarte", "Karten", "cats", "scope", tb,
       lambda c: cats(c, L.de_values(T, "family", nodes(c)["family"]), "scope"),
       entity_unit="Karten")


# ============================================== the generated JSON metrics

def _json_level(table: str) -> str:
    ent = cx.ENTITY_OF[table]
    return {"video_id": "video", "channel_id": "channel",
            "brand_key": "brand", "scope": "scope"}[ent]


_JSON_ENTITY_UNIT = {"video": VIDEO, "channel": CHAN, "brand": "Marken",
                     "scope": "Karten"}
# Two mismatches measured against the plain tables (COVERAGE.md, "Was in den
# JSON-Feldern nicht stimmt"). Both describe the shape, not a cause: the blob does
# not say why it counted differently, and guessing would be inventing provenance.
_CAV_TRANSCRIPT_ONLY = ("Ausgewertet sind nur Videos mit Untertiteln: 12.711 von "
                        "22.410.")
_CAV_COMMENT_BLOB = ("Diese Auswertung zählt andere Kommentare als die "
                     "Kommentartabelle: nur bei 21,8 % der Videos stimmt die Zahl "
                     "überein, meist ist sie kleiner.")
_JSON_CAVEAT = {
    "analysis_llm_video": cx.CAV_LLM,
    "analysis_llm_sponsor": cx.CAV_LLM_SPONSOR,
    "analysis_comments_video": cx.CAV_COMMENTS + " " + _CAV_COMMENT_BLOB,
    "analysis_comments_channel": cx.CAV_COMMENTS + " " + _CAV_COMMENT_BLOB,
    "analysis_video": _CAV_TRANSCRIPT_ONLY,
    "analysis_channel": _CAV_TRANSCRIPT_ONLY,
}
# Metrics inside the blobs that additionally get one chart per channel. Declared,
# not derived: see COVERAGE.md on why the channel level is a chosen subset.
_JSON_PER_CHANNEL = {
    "analysis_video.wordsPerMinute", "analysis_video.fillerRate",
    "analysis_comments_video.commentCount", "thumbnail_features.brightness",
}
# Sentence-derived metrics. Auto-generated German subtitles carry almost no
# punctuation, so "sentences" are whatever the segmenter could find: the corpus
# median is 5 sentences for a 7-minute video. These still get charted -- they are
# real numbers in the table -- but the caveat has to say what they measure, or the
# chart reads as a statement about how the person speaks.
_SENTENCE_CAVEAT = ("Automatische Untertitel enthalten kaum Satzzeichen, deshalb "
                    "misst dieser Wert die Interpunktion im Untertiteltext und "
                    "nicht, wie jemand spricht.")
_SENTENCE_PATHS = {"sentenceCount", "avgSentenceLengthWords", "fleschGerman",
                   "questionDensityPer100Sent",
                   "sentenceLengthDistribution.short",
                   "sentenceLengthDistribution.medium",
                   "sentenceLengthDistribution.long",
                   "sentenceLengthDistribution.veryLong"}


def _json_specs(ctx) -> list[Metric]:
    """Every scalar path in the six blob tables, classified mechanically."""
    out = []
    for table in cx.ENTITY_OF:
        if table == "analysis_network":
            continue          # hand-declared above: its blob is a graph, not a row
        df = ctx.json_scalars(table)
        ent = cx.ENTITY_OF[table]
        level = _json_level(table)
        seen: dict = {}
        for col in sorted(c for c in df.columns if c != ent):
            s = df[col]
            kind_col = cx.col_kind(s)
            sm = cx.summarize(s)
            lab = L.label_for(table, col)
            status, reason = "charted", ""
            full = f"{table}.{col}"
            if full in cx.EXPLICIT_SKIP:
                status, reason = "skipped", cx.EXPLICIT_SKIP[full]
            elif sm["n_non_null"] == 0:
                status, reason = "skipped", cx.SKIP_EMPTY
            # The gate comes before every shape rule. A key present in one row has
            # exactly one distinct value, and checking "constant" first filed 64
            # schema-drift keys as constants -- a reason that was simply untrue.
            elif sm["n_non_null"] < cx.N_DIST:
                status, reason = "gated", (
                    f"nur {sm['n_non_null']} von {sm['n_rows']} Zeilen tragen "
                    f"diesen Schlüssel, Mindestanzahl ist {cx.N_DIST}")
            elif sm["n_distinct"] <= 1:
                status, reason = "skipped", cx.SKIP_CONST
            elif cx.saturated_top_list(col, s):
                status, reason = "skipped", cx.SKIP_TRUNC
            elif col.split(".")[-1] in cx._BOOKKEEPING:
                status, reason = "skipped", cx.SKIP_BOOK
            elif kind_col == "str" and sm["n_distinct"] > 40:
                status, reason = "skipped", cx.SKIP_FREETEXT
            elif (dup := cx.duplicate_of(df, col, seen)):
                status, reason = "skipped", f"identisch mit {dup} in derselben Tabelle"
            elif lab is None:
                status, reason = "skipped", (
                    "kein deutscher Name vergeben — der Schlüssel kam nach dem "
                    "Erstellen von cx_labels.py hinzu")

            label, unit, rate = lab if lab else (col, "", None)
            cav = _JSON_CAVEAT.get(table, "")
            if col in _SENTENCE_PATHS:
                cav = (cav + " " + _SENTENCE_CAVEAT).strip()
            payload = "values" if kind_col in ("num", "bool") else "cats"
            if kind_col == "bool":
                payload = "cats"
            form = "" if status != "charted" else cx.auto_form(
                kind_col, s, n_distinct=sm["n_distinct"])
            if rate is not None and form in ("hist", "ccdf"):
                form = "rate_hist"

            out.append(Metric(
                id=_id(table, col), table=table, path=col, label=label, unit=unit,
                kind=payload, level=level, tables=[table],
                fetch=_json_fetch(table, col, payload, level),
                form=form, caveat=cav, status=status, reason=reason,
                channel=full in _JSON_PER_CHANNEL,
                entity_unit=_JSON_ENTITY_UNIT[level], rate=rate))
    return out


def _json_fetch(table, col, payload, level):
    def fetch(ctx):
        df = ctx.json_scalars(table).set_index(cx.ENTITY_OF[table])
        s = df[col]
        if payload == "values":
            if isinstance(s.dtype, pd.BooleanDtype):
                s = s.astype("float64")
            return values(ctx, s, level)
        if isinstance(s.dtype, pd.BooleanDtype):
            s = s.map({True: "ja", False: "nein"})
        return cats(ctx, L.de_values(table, col, s), level)
    return fetch


def _string_specs(ctx) -> list[Metric]:
    """The ranked-string keys named in cx_labels.STRING_LABELS, plus the rest as
    skipped rows so the census accounts for every list key in the blobs."""
    out = []
    for table in cx.ENTITY_OF:
        if table == "analysis_network":
            continue
        js = ctx.json_strings(table)
        if js.empty:
            continue
        ent = cx.ENTITY_OF[table]
        level = _json_level(table)
        for key, grp in js.groupby("key", sort=True):
            full = f"{table}.{key}"
            lab = L.STRING_LABELS.get(full)
            n_ent = int(grp[ent].nunique())
            # Same ordering as the scalar keys: thin before unreadable.
            if n_ent < cx.N_DIST:
                out.append(Metric(
                    id=_id(table, key + ".strings"), table=table,
                    path=key + "[]", label=(lab[0] if lab else key),
                    unit=(lab[1] if lab else ""), kind="strings", level=level,
                    tables=[table], fetch=_strings_fetch(table, key, level),
                    status="gated", reason=(
                        f"nur {n_ent} {_JSON_ENTITY_UNIT[level]} tragen diese "
                        f"Liste, Mindestanzahl ist {cx.N_DIST}"),
                    entity_unit=_JSON_ENTITY_UNIT[level]))
                continue
            if lab is None:
                out.append(Metric(
                    id=_id(table, key + ".strings"), table=table,
                    path=key + "[]", label=key, unit="", kind="strings",
                    level=level, tables=[table], fetch=lambda c: None,
                    status="skipped", reason=(
                        "Textliste, deren Einträge als Zeilenbeschriftung nicht "
                        "lesbar sind (Namen, Satzfragmente oder Bezeichner)"),
                    entity_unit=_JSON_ENTITY_UNIT[level]))
                continue
            status, reason = "charted", ""
            if n_ent < cx.N_DIST:
                status, reason = "gated", (
                    f"nur {n_ent} {_JSON_ENTITY_UNIT[level]} tragen diese Liste, "
                    f"Mindestanzahl ist {cx.N_DIST}")
            out.append(Metric(
                id=_id(table, key + ".strings"), table=table, path=key + "[]",
                label=lab[0], unit=lab[1], kind="strings", level=level,
                tables=[table], fetch=_strings_fetch(table, key, level),
                form="" if status != "charted" else "ranked_strings",
                caveat=(_JSON_CAVEAT.get(table, "") + (
                    " Die Emojis sind auf Deutsch benannt, weil die Schriftart "
                    "des Bildsatzes keine Emoji-Zeichen darstellen kann."
                    if key == "topEmojis" else "")).strip(),
                status=status, reason=reason,
                entity_unit=_JSON_ENTITY_UNIT[level]))
    return out


def _strings_fetch(table, key, level):
    def fetch(ctx):
        js = ctx.json_strings(table)
        sub = js[js["key"] == key].set_index(cx.ENTITY_OF[table])
        if key == "topEmojis":
            # Named in German, because the set's font draws every emoji as an
            # empty box. See cx_labels.EMOJI_DE.
            sub = sub.assign(s=L.de_emoji(sub["s"]))
        return strings(ctx, sub, level)
    return fetch


def _profile_specs(ctx) -> list[Metric]:
    out = []
    for full, (label, unit) in L.PROFILE_LABELS.items():
        table, key = full.split(".", 1)
        level = _json_level(table)
        out.append(Metric(
            id=_id(table, key + ".profile"), table=table, path=key + "[]",
            label=label, unit=unit, kind="profile", level=level, tables=[table],
            fetch=_profile_fetch(table, key, level), form="position",
            caveat=("Die Werte je Minute sind auf die Videolänge in Prozent "
                    "umgerechnet, damit kurze und lange Videos vergleichbar sind."),
            channel=(key == "tokensPerMinute"),
            entity_unit=_JSON_ENTITY_UNIT[level]))
    return out


def _profile_fetch(table, key, level):
    def fetch(ctx):
        jp = ctx.json_profiles(table)
        sub = jp[jp["key"] == key].set_index(cx.ENTITY_OF[table])
        return profile(ctx, sub, level)
    return fetch


# =============================================================== assembly

def build(ctx) -> list[Metric]:
    """The full registry. Deterministic: same snapshot, same list, same order."""
    _SPECS.clear()
    _declare_videos()
    _declare_channels()
    _declare_video_stats()
    _declare_channel_stats()
    _declare_comments()
    _declare_comments_meta()
    _declare_thumbnails()
    _declare_titles_descriptions()
    _declare_variants()
    _declare_transcripts()
    _declare_heatmap()
    _declare_ads()
    _declare_storyboard()
    _declare_music_posts()
    _declare_purged_and_kiosk()
    _declare_network()
    out = list(_SPECS) + _json_specs(ctx) + _string_specs(ctx) + _profile_specs(ctx)
    ids = [m.id for m in out]
    dups = {i for i in ids if ids.count(i) > 1}
    if dups:
        raise ValueError(f"duplicate metric ids in the registry: {sorted(dups)}")
    return out
