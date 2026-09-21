"""Aussagekraft: one score per chart, so the panel can put the charts that say something first.

Every weight is in WEIGHTS below and nowhere else. build_index.py calls score_audit() for
each audit chart and writes the weights into index.json, so the panel and the API score app,
Grafana and custom charts and add team signals with the same numbers.

The score is a sum of these parts (all inputs are read from existing files, nothing is
re-derived from the data):

  deviation     channel charts: how far the channel's value is from the corpus value,
                |ln(channel / corpus)| / ln 2, so a factor of two scores 1, capped at
                deviation_cap. The channel value comes from data/channel_values.json
                (computed with the audit registry by build_channel_values.py); where that
                has nothing, the numbers in the chart's claim are used instead.
                Video charts: the same against the channel, parsed from the claim.
  top_differs   category, word and cross-table charts: the channel's most common value is
                not the corpus's most common value.
  support       log10(n) / 4, capped at 1 (10.000 data points = 1).
  near_gate     n below twice the minimum the chart was drawn with (20, or 30 for pairs).
  comparison    the claim compares with the corpus or the channel.
  corpus_chart  gx_ charts: the reference every channel chart is compared with.
  artefact      the chart measures the collector or the punctuation of the subtitles
                rather than the channels (see COVERAGE.md).
  model_output  numbers classified by a language model.
  video_rank    video charts: 1 for the channel's most viewed video, 0 from rank 20.
  legacy        older figures (hidden unless asked for).
  curated       pinned in plugin/data/curation.json.
  app_*         app and Grafana screenshots have no n and no claim: a base score, more for
                pages pinned in curation.json, less for collector monitoring.
  team_*        favourites and inserts by the team, capped (applied at runtime).

The wording thresholds for "über/unter dem Gesamtbestand" are the ones 93_render_lib.py
uses for its claims (rel > 1.15, rel < 0.87). "deutlich" means a factor of two.
"""
from __future__ import annotations

import math
import re

WEIGHTS = {
    "deviation": 3.0,
    "deviation_cap": 1.5,
    "top_differs": 1.5,
    "support": 1.5,
    "near_gate": -1.0,
    "comparison": 1.0,
    "corpus_chart": 1.5,
    "channel_level": 1.0,
    "artefact": -2.5,
    "model_output": -0.3,
    "video_rank": 1.0,
    "legacy": -1.5,
    "curated": 4.0,
    "app_base": 1.5,
    "app_curated": 2.5,
    "app_monitor": -1.0,
    "custom_base": 2.0,
    "team_favorite": 0.5,
    "team_insert": 0.25,
    "team_cap": 1.5,
    # "Empfohlen" on the start page: the best chart of a topic is only shown from this score on
    # (without it, topics like Kiosk or collector monitoring offered bookkeeping charts).
    "recommend_min": 3.0,
}

# Wording thresholds: the first two are 93_render_lib.py's, the last is the factor two above.
REL_HIGH, REL_LOW, REL_STRONG = 1.15, 0.87, 2.0

GATE = {"hexbin": 30, "scatter": 30, "heatmap": 30}
GATE_DEFAULT = 20

# Timestamps of our own collector (93_render_lib.OUR_CLOCK) and other pipeline bookkeeping.
BOOKKEEPING_PATHS = {
    "observed_at", "first_seen_at", "last_seen_at", "captured_at", "fetched_at",
    "last_fetched_at", "last_polled_at", "inserted_at", "played_at", "seen_at",
    "observation_n", "n_samples", "median_gap_h", "span_h", "tier", "rank_snapshot",
    "search_query.len", "tracking_lag_d", "transcript_span_s", "duration_ms",
    "n_markers", "tokensPerMinute.count",
}
BOOKKEEPING_TABLES = {"video_storyboard", "kiosk_scores", "kiosk_seen",
                      "channel_stats_purged_20260619", "analysis_network"}
SENTENCE_CAVEAT = "misst dieser Wert die Interpunktion"

_NUM = r"(-?−?[\d.]+(?:,\d+)?)"


def de_num(s: str) -> float | None:
    """A number as dk.num writes it: 1.234,5 / −3 / 0,96."""
    s = s.replace("−", "-").strip()
    if not re.fullmatch(r"-?[\d.]+(,\d+)?", s):
        return None
    try:
        return float(s.replace(".", "").replace(",", "."))
    except ValueError:
        return None


def need_for(form: str) -> int:
    return GATE.get(form, GATE_DEFAULT)


def _rel(ch, corp):
    if ch is None or corp is None:
        return None
    try:
        ch, corp = float(ch), float(corp)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(ch) and math.isfinite(corp)) or corp == 0:
        return None
    if ch == 0:
        return 0.0
    if (ch < 0) != (corp < 0):
        return None
    return ch / corp


def dev_from_rel(rel):
    if rel is None:
        return 0.0
    if rel <= 0:
        return WEIGHTS["deviation_cap"]
    return min(abs(math.log(rel)) / math.log(2), WEIGHTS["deviation_cap"])


def rel_words(rel, parent="Gesamtbestand"):
    where = "dem Gesamtbestand" if parent == "Gesamtbestand" else "dem Kanal"
    if rel is None:
        return ""
    if rel >= REL_STRONG:
        return "deutlich über " + where
    if rel > REL_HIGH:
        return "über " + where
    if rel <= 1 / REL_STRONG:
        return "deutlich unter " + where
    if rel < REL_LOW:
        return "unter " + where
    return "etwa wie der Gesamtbestand" if parent == "Gesamtbestand" else "etwa wie im Kanal"


# ------------------------------------------------------------------ comparisons


def channel_comparison(form: str, corp: dict, ch: dict):
    """(deviation, top_differs, words, inputs) for a channel chart, from two reference dicts
    of the shape 93_render_lib.reference() writes."""
    corp, ch = corp or {}, ch or {}
    inputs = {}
    if form == "position" and corp.get("curve") and ch.get("curve"):
        a = [x for x in ch["curve"]]
        b = [x for x in corp["curve"]]
        pairs = [(x, y) for x, y in zip(a, b) if x is not None and y is not None
                 and math.isfinite(x) and math.isfinite(y)]
        if pairs:
            mean_b = sum(abs(y) for _, y in pairs) / len(pairs)
            l1 = sum(abs(x - y) for x, y in pairs) / len(pairs)
            if mean_b > 0:
                d = min(math.log(1 + l1 / mean_b) / math.log(2), WEIGHTS["deviation_cap"])
                inputs["curve_l1_rel"] = round(l1 / mean_b, 3)
                words = ("deutlich anderer Verlauf als im Gesamtbestand" if d >= 1 else
                         "anderer Verlauf als im Gesamtbestand" if d >= 0.2 else
                         "Verlauf wie im Gesamtbestand")
                return d, False, words, inputs
    if form in ("bars", "share_bar", "stacked_area") and corp.get("top_cat") is not None:
        differs = ch.get("top_cat") is not None and str(ch["top_cat"]) != str(corp["top_cat"])
        shares = ch.get("shares") or {}
        ch_share = shares.get(str(corp["top_cat"]))
        if ch_share is None and ch.get("top_cat") == corp.get("top_cat"):
            ch_share = ch.get("top_share")
        rel = _rel(ch_share, corp.get("top_share")) if ch_share is not None else None
        if rel is None and "p50" in corp and "p50" in ch:
            rel = _rel(ch["p50"], corp["p50"])
        inputs.update(top_cat=corp.get("top_cat"), channel_top=ch.get("top_cat"), rel=rel)
        words = "häufigster Wert anders als im Gesamtbestand" if differs else rel_words(rel)
        return dev_from_rel(rel), differs, words, inputs
    if form == "ranked_strings":
        differs = bool(ch.get("top_string")) and ch.get("top_string") != corp.get("top_string")
        inputs.update(top_string=corp.get("top_string"), channel_top=ch.get("top_string"))
        return 0.0, differs, ("anderer Spitzenreiter als im Gesamtbestand" if differs else ""), inputs
    if form == "heatmap":
        differs = bool(ch.get("top_cell")) and ch.get("top_cell") != corp.get("top_cell")
        inputs.update(top_cell=corp.get("top_cell"), channel_top=ch.get("top_cell"))
        return 0.0, differs, ("andere häufigste Kombination als im Gesamtbestand" if differs else ""), inputs
    key = "mean_per_bucket" if form == "timeline" else "p50"
    rel = _rel(ch.get(key), corp.get(key))
    inputs.update(key=key, channel=ch.get(key), corpus=corp.get(key), rel=rel)
    return dev_from_rel(rel), False, rel_words(rel), inputs


CLAIM_CHANNEL = [
    (re.compile(r"Die Mitte liegt bei " + _NUM + r", also (?:höher|niedriger) als im Gesamtbestand \(" + _NUM + r"\)"), (1, 2)),
    (re.compile(r"Die Mitte liegt bei " + _NUM + r" — etwa wie im Gesamtbestand \(" + _NUM + r"\)"), (1, 2)),
    (re.compile(r"Typisch sind hier " + _NUM + r" .* im Gesamtbestand " + _NUM + r"\."), (1, 2)),
    (re.compile(r"ist hier " + _NUM + r" % — im Gesamtbestand (?:auch|dagegen) " + _NUM + r" %"), (1, 2)),
    (re.compile(r"trifft auf " + _NUM + r" % zu — im Gesamtbestand " + _NUM + r" %"), (1, 2)),
    (re.compile(r"channel median ([\d.]+) .*vs corpus median ([\d.]+)"), (1, 2)),
]


def claim_rel(claim: str):
    """The channel/corpus ratio from a claim, where the claim states both numbers."""
    for rx, (a, b) in CLAIM_CHANNEL:
        m = rx.search(claim or "")
        if m:
            x, y = m.group(a), m.group(b)
            if rx.pattern.startswith("channel median"):
                return _rel(float(x), float(y))
            return _rel(de_num(x), de_num(y))
    if "anders als im Gesamtbestand" in (claim or "") or "dagegen" in (claim or ""):
        return None
    return None


def video_comparison(kind: str, claim: str):
    """(deviation, words, inputs) for a vx_ chart, from its claim."""
    claim = claim or ""
    if kind in ("aufrufe", "likes"):
        m = re.search(_NUM + r" \S+ dazu in " + _NUM + r" Tagen — ein typisches Video dieses Kanals: " + _NUM, claim)
        if m:
            rel = _rel(de_num(m.group(1)), de_num(m.group(3)))
            return dev_from_rel(rel), rel_words(rel, "Kanal"), {"rel": rel}
    if kind == "wiedergabe":
        m = re.search(r"Bei der Hälfte der Laufzeit: " + _NUM + r" — dieser Kanal: " + _NUM, claim)
        if m:
            rel = _rel(de_num(m.group(1)), de_num(m.group(2)))
            return dev_from_rel(rel) * 0.5, rel_words(rel, "Kanal"), {"rel": rel}
    if kind == "werbung":
        m = re.search(r"der erste bei " + _NUM + r" % der Laufzeit — in diesem Kanal üblicherweise bei " + _NUM + r" %", claim)
        if m:
            a, b = de_num(m.group(1)), de_num(m.group(2))
            if a is not None and b is not None:
                diff = a - b
                words = ("früher als üblich im Kanal" if diff <= -10 else
                         "später als üblich im Kanal" if diff >= 10 else "wie üblich im Kanal")
                return min(abs(diff) / 25.0, WEIGHTS["deviation_cap"]), words, {"diff_points": round(diff, 1)}
    return 0.0, "", {}


# ------------------------------------------------------------------------ score


def is_artefact(table: str, path: str, label: str, caveat: str):
    if SENTENCE_CAVEAT in (caveat or ""):
        return "misst die Zeichensetzung der Untertitel"
    last = (path or "").split("[")[0]
    if table in BOOKKEEPING_TABLES or last in BOOKKEEPING_PATHS or last.split(".")[-1] in BOOKKEEPING_PATHS \
            or (label or "").startswith(("Wann ", "Wie oft wir")):
        return "misst eher die Erfassung"
    return ""


def score_audit(c: dict) -> tuple[float, list[str], dict]:
    """c: level, name, metric, table, path, label, form, n, claim, caveat, kind, rank,
    corpus_ref, channel_ref (dict or None), curated (bool)."""
    W = WEIGHTS
    parts, words = {}, []
    level, form, n = c["level"], c.get("form") or "", int(c.get("n") or 0)

    if c.get("curated"):
        parts["curated"] = W["curated"]
        words.append("empfohlen")

    if level == "c":
        d, differs, w, inputs = 0.0, False, "", {}
        if c.get("channel_ref"):
            d, differs, w, inputs = channel_comparison(form, c.get("corpus_ref"), c["channel_ref"])
            inputs["source"] = "registry"
        if not w:
            rel = claim_rel(c.get("claim"))
            if rel is not None:
                d, w, inputs = dev_from_rel(rel), rel_words(rel), {"rel": rel, "source": "claim"}
        parts["deviation"] = round(W["deviation"] * d, 3)
        if differs:
            parts["top_differs"] = W["top_differs"]
        if w:
            words.append(w)
        parts["_inputs"] = inputs
    elif level == "v":
        d, w, inputs = video_comparison(c.get("kind") or "", c.get("claim"))
        parts["deviation"] = round(W["deviation"] * d, 3)
        if w:
            words.append(w)
        rank = int(c.get("rank") or 0)
        if rank:
            parts["video_rank"] = round(W["video_rank"] * max(0.0, 1 - (rank - 1) / 20), 3)
        parts["_inputs"] = inputs
    elif level == "g":
        parts["corpus_chart"] = W["corpus_chart"]
        if c.get("channel_level"):
            parts["channel_level"] = W["channel_level"]
    elif level == "a":
        parts["legacy"] = W["legacy"]
        rel = claim_rel(c.get("claim"))
        if rel is not None:
            parts["deviation"] = round(W["deviation"] * dev_from_rel(rel), 3)
            words.append(rel_words(rel))

    if n:
        parts["support"] = round(W["support"] * min(math.log10(max(n, 1)) / 4, 1.0), 3)
        need = need_for(form)
        if level != "v" or c.get("kind") != "werbung":
            if n < 2 * need:
                parts["near_gate"] = W["near_gate"]
                words.append("wenige Datenpunkte")
    claim = c.get("claim") or ""
    if any(k in claim for k in ("Gesamtbestand", "dieser Kanal", "diesem Kanal", "vs corpus")):
        parts["comparison"] = W["comparison"]
    art = is_artefact(c.get("table") or "", c.get("path") or "", c.get("label") or "", c.get("caveat") or "")
    if art and not c.get("curated"):
        parts["artefact"] = W["artefact"]
        words.append(art)
    if "Sprachmodell" in (c.get("caveat") or ""):
        parts["model_output"] = W["model_output"]
    total = round(sum(v for k, v in parts.items() if not k.startswith("_")), 2)
    return total, [w for w in words if w][:2], parts
