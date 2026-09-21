"""Build the chart index and thumbnails for the ONLYOFFICE chart plugin.

Reads (never writes) the audit's figure library:
  figures/simple/manifest.csv          one row per export; the LAST row per path is current
  data-snapshot/metric_census.csv      metric id -> German label, unit, table, chart form
  data-snapshot/video_selection.csv    video id -> channel id, views, rank in channel
  data-snapshot/channel_features.csv   channel id -> handle, title and the a-priori groups
  data-snapshot/cx-cache/corpus_refs.json   corpus reference per metric (for the ranking)
and the deck's house style (talk/tokens.json) and geometry (talk/deck_lib.py), plus
  plugin/data/curation.json            charts the team pinned
  data/channel_values.json             the channel's own value per cx_ chart (build_channel_values.py)

Writes dist/:
  index.json      one compact, versioned index of every chart offered, with filter labels,
                  claim, family and Aussagekraft score (ranking.py)
  version.json    just the version, polled by the panel after login
  thumbs/*.webp   one 320 px thumbnail per chart (from the mit-hinweisen variant)
  SHA256SUMS      full hashes of every shipped PNG, for `sha256sum -c` on the server
  build_report.json   gaps in the metadata, and the ranking (weights, inputs of the top charts)

The build fails if any shipped PNG is missing or its sha256[:16] differs from the index, and
if a table or chart form turns up that has no German filter label yet.

    .venv-analysis/Scripts/python.exe talk/onlyoffice-chart-plugin/build_index.py
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import inspect
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
TALK = HERE.parent
ROOT = TALK.parent
AUDIT = ROOT / "analysis" / "audit-2026-09-12"
sys.path.insert(0, str(HERE))
import ranking  # noqa: E402

SCHEMA = 3
VARIANTS = ("mit-hinweisen", "ohne-hinweise")
THUMB_W = 320
CURRENT = {"gx": "g", "cx": "c", "vx": "v"}
LEGACY = {"ch", "gl", "b", "fx", "f1"}
LEVEL_NAMES = {"g": "Alle Kanäle", "c": "Kanal", "v": "Video", "a": "Ältere Abbildungen"}
EMU_PER_IN = 914400

# ---- filter labels (German). Every table and chart form in the index needs an entry here.
TOPICS = [
    ("views", "Aufrufe und Likes", ["video_stats", "channel_stats", "channel_stats_purged_20260619"]),
    ("videos", "Videos und Kanäle", ["videos", "channels", "channel_posts", "video_descriptions", "video_music"]),
    ("comments", "Kommentare", ["comments", "comments_meta", "analysis_comments_video", "analysis_comments_channel"]),
    ("speech", "Sprache und Untertitel", ["transcripts", "analysis_video", "analysis_channel"]),
    ("thumbs", "Titel und Vorschaubilder", ["thumbnails", "thumbnail_features", "video_variants", "video_titles"]),
    ("ads", "Werbung und Sponsoren", ["video_ad_segments", "analysis_llm_sponsor"]),
    ("llm", "Sprachmodell-Auswertung", ["analysis_llm_video"]),
    ("playback", "Wiedergabe", ["video_heatmap", "video_storyboard"]),
    ("network", "Netzwerk der Kanäle", ["analysis_network"]),
    ("kiosk", "Kiosk", ["kiosk_scores", "kiosk_seen"]),
]
FORMS = {
    "hist": "Histogramm (Verteilung)",
    "rate_hist": "Verteilung je 1.000",
    "bars": "Balken",
    "share_bar": "Anteilsbalken",
    "ranked_strings": "Rangliste von Wörtern",
    "ccdf": "„Wie viele erreichen mindestens so viel“",
    "timeline": "Zeitverlauf",
    "trajectory": "Verlauf eines Videos",
    "position": "Stelle in der Laufzeit",
    "hexbin": "Dichtefeld",
    "ecdf_groups": "Gruppenvergleich",
    "scatter": "Punktwolke",
    "stacked_area": "Flächen übereinander",
    "heatmap": "Kreuztabelle",
    # Older figures have no metric and so no form. Not "": that is the "no filter" value.
    "none": "nicht zugeordnet (ältere Abbildung)",
}
KINDS = {
    "aufrufe": "Aufrufe im Verlauf",
    "likes": "Likes im Verlauf",
    "kommentare": "Neue Kommentare",
    "wiedergabe": "Wiedergabe-Intensität",
    "werbung": "Werbeblöcke",
}
# Channel groups as defined in scripts/00_recon.py (a-priori partitions, not clusters).
GROUPS = [
    ("grp_size", "Kanalgröße (Abonnenten)", [
        ("size_under3k", "bis 3.000"), ("size_3k_10k", "3.001 bis 10.000"),
        ("size_10k_30k", "10.001 bis 30.000"), ("size_30k_100k", "30.001 bis 100.000"),
        ("size_over100k", "über 100.000")]),
    ("grp_format", "Anteil Shorts", [
        ("format_shorts_heavy", "mindestens 50 %"), ("format_mixed", "15 bis 50 %"),
        ("format_longform", "unter 15 %")]),
    ("grp_cadence", "Uploads pro Woche", [
        ("cadence_dormant", "bis 0,5"), ("cadence_weekly", "über 0,5 bis 2"),
        ("cadence_frequent", "über 2 bis 6"), ("cadence_firehose", "über 6")]),
    ("grp_livestream", "Anteil Livestreams", [
        ("stream_heavy", "mindestens 25 %"), ("stream_some", "5 bis 25 %"), ("stream_rare", "unter 5 %")]),
    ("grp_sponsor", "Videos mit Sponsor (geprüfte)", [
        ("sponsor_heavy", "mindestens 50 %"), ("sponsor_some", "15 bis 50 %"),
        ("sponsor_light", "unter 15 %"), ("sponsor_unknown", "nicht geprüft")]),
    ("grp_cohort", "Erfasst seit", []),       # values filled from the data (one per start date)
]

# The part of a video headline after the title, per chart kind.
VIDEO_SUFFIX = re.compile(
    r"^(?P<title>.*): (Aufrufe im Verlauf dieses Videos|Likes im Verlauf dieses Videos|"
    r"Neue Kommentare, während wir zusahen|Wo Werbeblöcke über die Videolänge liegen|"
    r"Wiedergabe-Intensität über die Laufzeit)$")


class BuildError(SystemExit):
    pass


def fail(msg, items=()):
    items = list(items)
    lines = ["", "BUILD FAILED: " + msg]
    lines += ["  " + str(i) for i in items[:40]]
    if len(items) > 40:
        lines.append("  ... and %d more" % (len(items) - 40))
    raise BuildError("\n".join(lines))


def read_csv(path):
    with path.open(encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def sha256_file(path):
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def to_int(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def geometry():
    """Figure box and source line exactly as deck_lib.s_figure places them."""
    sys.path.insert(0, str(TALK))
    import deck_lib as D

    src = inspect.getsource(D.s_figure)

    def grab(pattern):
        m = re.search(pattern, src)
        if not m:
            fail("deck_lib.s_figure no longer matches the expected layout: " + pattern)
        return m.group(1)

    cap_y = float(grab(r"cap_y = Inches\(([\d.]+)\)"))
    box_y = float(grab(r"box_x, box_y = MARGIN, Inches\(([\d.]+)\)"))
    gap = float(grab(r"cap_y - box_y - Inches\(([\d.]+)\)"))
    cap_h = float(grab(r"textbox\(slide, MARGIN, cap_y, CONTENT_W, Inches\(([\d.]+)\)\)"))
    cap_pt = int(grab(r"write\(tf, provenance\(figname\) or figname, (\d+), INK3"))

    inch = lambda v: int(round(v * EMU_PER_IN))
    fig = [int(D.MARGIN), inch(box_y), int(D.CONTENT_W), inch(cap_y) - inch(box_y) - inch(gap)]
    source = [int(D.MARGIN), inch(cap_y), int(D.CONTENT_W), inch(cap_h)]
    return {
        "slide": [int(D.W), int(D.H)],
        "figure_box": fig,
        "source_box": source,
        "rule_y": int(D.RULE_Y),
        "source_pt": cap_pt,
        "source_font": D.T["font_display"],
        "source_color": D.T["ink3"],
        "surface": D.T["surface"],
    }


def make_thumb(job):
    src, dst = job
    with Image.open(src) as im:
        im.load()
        h = max(1, round(im.height * THUMB_W / im.width))
        im.resize((THUMB_W, h), Image.LANCZOS).save(dst, "WEBP", quality=82, method=6)
    return dst


def family_of(stem, level, metric, scope, kind):
    """One key per chart idea: the same quantity for different channels or videos."""
    if level in ("g", "c") and metric:
        return "m:" + metric
    if level == "v":
        return "v:" + kind
    if stem.startswith("ch_") and scope and stem.startswith("ch_%s_" % scope):
        return "ch:" + stem[len("ch_%s_" % scope):]
    return "a:" + stem


def load_channel_values(path, manifest, refs, report):
    """data/channel_values.json, if it was computed from the current manifest and references."""
    if not path.exists():
        report["ranking_notes"].append("data/channel_values.json missing: channel deviation from claims only")
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    import build_channel_values as bcv
    if data.get("digest") != bcv.inputs_digest(manifest, refs):
        report["ranking_notes"].append(
            "data/channel_values.json is stale (run build_channel_values.py): channel deviation from claims only")
        return {}
    return data.get("values", {})


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--simple", type=Path, default=AUDIT / "figures" / "simple",
                    help="figures/simple directory (manifest.csv + the two variant folders)")
    ap.add_argument("--snapshot", type=Path, default=AUDIT / "data-snapshot")
    ap.add_argument("--titles", type=Path, default=HERE / "data" / "video_titles.csv",
                    help="optional video_id,title CSV with full titles for search")
    ap.add_argument("--values", type=Path, default=HERE / "data" / "channel_values.json")
    ap.add_argument("--curation", type=Path, default=HERE / "plugin" / "data" / "curation.json")
    ap.add_argument("--out", type=Path, default=HERE / "dist")
    ap.add_argument("--no-thumbs", action="store_true")
    args = ap.parse_args(argv)
    simple, out = args.simple, args.out

    # ---- manifest: last row per path is the one that matches the file on disk
    last = {}
    for row in read_csv(simple / "manifest.csv"):
        last[row["figure"]] = row

    census = {r["id"]: r for r in read_csv(args.snapshot / "metric_census.csv")}
    channels = {r["channel_id"]: r for r in read_csv(args.snapshot / "channel_features.csv")}
    by_handle = {r["handle"]: r for r in channels.values()}
    selection = {r["video_id"]: r for r in read_csv(args.snapshot / "video_selection.csv")}
    refs_path = args.snapshot / "cx-cache" / "corpus_refs.json"
    corpus_refs = json.loads(refs_path.read_text(encoding="utf-8"))
    curation = json.loads(args.curation.read_text(encoding="utf-8"))
    pinned = set(curation.get("pinned", []))
    full_titles = {}
    if args.titles.exists():
        full_titles = {r["video_id"]: r["title"] for r in read_csv(args.titles)}
    table_topic = {t: code for code, _, tables in TOPICS for t in tables}

    # ---- group the rows into charts (one chart = the two variants of one file name)
    charts = {}
    unknown = []
    for path, row in last.items():
        variant, name = path.split("/", 1)
        if variant not in VARIANTS:
            unknown.append(path)
            continue
        stem = name[:-4]
        prefix = stem.split("_", 1)[0]
        if prefix in CURRENT:
            level = CURRENT[prefix]
        elif prefix in LEGACY:
            level = "a"
        else:
            unknown.append(path)
            continue
        charts.setdefault(stem, {"level": level, "rows": {}})["rows"][variant] = row
    if unknown:
        fail("manifest rows with an unknown variant or prefix", unknown)
    single = [s for s, c in charts.items() if len(c["rows"]) != 2]
    if single:
        fail("charts that do not exist in both variants", single)
    unknown_pins = sorted(pinned - set(charts))
    if unknown_pins:
        fail("curation.json pins charts that are not in the library", unknown_pins)

    # ---- verify every shipped file against the index (sha256[:16])
    missing, mismatched, sums = [], [], []
    for stem in sorted(charts):
        for variant, row in charts[stem]["rows"].items():
            f = simple / variant / (stem + ".png")
            if not f.exists():
                missing.append(f)
                continue
            full = sha256_file(f)
            if full[:16] != row["sha256"]:
                mismatched.append("%s/%s.png  manifest %s  file %s"
                                  % (variant, stem, row["sha256"], full[:16]))
            sums.append("%s  png/%s/%s.png" % (full, variant, stem))
    if missing:
        fail("%d shipped PNG files are missing" % len(missing), missing)
    if mismatched:
        fail("%d shipped PNG files do not match their manifest sha256" % len(mismatched),
             mismatched)
    extra = sorted({"%s/%s" % (v, p.name) for v in VARIANTS for p in (simple / v).glob("*.png")}
                   - set(last))
    if extra:
        fail("PNG files on disk without a manifest row (would ship unindexed)", extra)

    # ---- video titles from headlines, shared across the charts of one video
    head_titles = {}
    for stem, c in charts.items():
        if c["level"] != "v":
            continue
        m = VIDEO_SUFFIX.match(c["rows"]["mit-hinweisen"]["headline"])
        vid = c["rows"]["mit-hinweisen"]["scope"]
        if m and m.group("title").strip():
            head_titles.setdefault(vid, m.group("title").strip())

    # ---- tables
    metric_ids, metric_rows = {}, []
    channel_ids, channel_rows = {}, []
    text_ids, text_rows = {}, []
    report = {"empty_headline": [], "empty_footer": [], "empty_caveat": [], "empty_claim": [],
              "unknown_metric": [], "unknown_channel": [], "footer_n_below_rule": [],
              "ranking_notes": []}
    channel_values = load_channel_values(args.values, simple / "manifest.csv", refs_path, report)
    unmapped_tables, unmapped_forms, cohorts = set(), set(), set()
    group_dims = [g[0] for g in GROUPS]

    def metric_ix(mid):
        if not mid:
            return -1
        if mid not in metric_ids:
            c = census.get(mid)
            if c is None:
                return None
            metric_ids[mid] = len(metric_rows)
            metric_rows.append([mid, c["label"], c["unit"]])
        return metric_ids[mid]

    def channel_ix(handle):
        if not handle:
            return -1
        if handle not in channel_ids:
            c = by_handle.get(handle)
            if c is None:
                return None
            channel_ids[handle] = len(channel_rows)
            channel_rows.append([handle, c["title"]] + [c.get(d, "") for d in group_dims])
            cohorts.add(c.get("grp_cohort", ""))
        return channel_ids[handle]

    def text_ix(t):
        if not t:
            return -1
        if t not in text_ids:
            text_ids[t] = len(text_rows)
            text_rows.append(t)
        return text_ids[t]

    order = {"g": 0, "c": 1, "v": 2, "a": 3}
    out_rows, ranked = [], []
    source_of_dev = {"registry": 0, "claim": 0, "none": 0}
    for stem in sorted(charts, key=lambda s: (order[charts[s]["level"]], s.lower())):
        c = charts[stem]
        m, o = c["rows"]["mit-hinweisen"], c["rows"]["ohne-hinweise"]
        level = c["level"]
        for k in ("headline", "caveat", "footer"):
            if m[k] != o[k]:
                fail("variants disagree on %s for %s" % (k, stem))
        if not m["headline"].strip():
            report["empty_headline"].append(stem)
        if not m["footer"].strip():
            report["empty_footer"].append(stem)
        if not m["caveat"].strip():
            report["empty_caveat"].append(stem)
        if not m["claim"].strip():
            report["empty_claim"].append(stem)

        mi = metric_ix(m["metric"])
        if mi is None:
            report["unknown_metric"].append(stem)
            mi = -1
        cen = census.get(m["metric"], {})
        table = cen.get("table") or (m["source_tables"].split() or [""])[0]
        form = (cen.get("chart_form", "") if cen else "") or "none"
        if table not in table_topic:
            unmapped_tables.add(table)
        if form not in FORMS:
            unmapped_forms.add(form)

        video, title, handle, kind, views, rank = "", "", "", "", 0, 0
        if level == "v":
            video = m["scope"]
            sel = selection.get(video, {})
            handle = channels.get(sel.get("channel_id", ""), {}).get("handle", "")
            title = full_titles.get(video) or head_titles.get(video, "")
            kind = stem.rsplit("_", 1)[1]
            if kind not in KINDS:
                fail("unknown video chart kind", [stem])
            views, rank = to_int(sel.get("views")), to_int(sel.get("rank_in_channel"))
            if kind == "wiedergabe":
                n = re.search(r"· ([\d.]+) Abschnitte ·", m["footer"])
                if n and int(n.group(1).replace(".", "")) < 20:
                    report["footer_n_below_rule"].append("%s: %s" % (stem, m["footer"]))
        elif level == "c" or stem.startswith("ch_"):
            handle = m["scope"]
        ci = channel_ix(handle)
        if ci is None:
            report["unknown_channel"].append("%s (%s)" % (stem, handle))
            ci = -1

        # ---- Aussagekraft
        cv = channel_values.get(stem) if level == "c" else None
        score, words, parts = ranking.score_audit({
            "level": level, "name": stem, "metric": m["metric"], "table": table,
            "path": cen.get("path", ""), "label": cen.get("label", ""), "form": form,
            "n": to_int(m["n"]), "claim": m["claim"], "caveat": m["caveat"], "kind": kind,
            "rank": rank, "corpus_ref": corpus_refs.get(m["metric"]),
            "channel_level": str(cen.get("channel_level", "")).lower() in ("true", "1"),
            "channel_ref": cv["ref"] if cv else None, "curated": stem in pinned,
        })
        if level == "c":
            src = (parts.get("_inputs") or {}).get("source", "none")
            source_of_dev[src] = source_of_dev.get(src, 0) + 1
        ranked.append((score, stem, words, parts))

        out_rows.append([
            stem, level, mi, ci, video, title,
            m["headline"], text_ix(m["caveat"]), m["footer"],
            int(m["px_w"]), int(m["px_h"]), m["sha256"], o["sha256"],
            table, form, to_int(m["n"]), views, rank, kind,
            m["claim"], family_of(stem, level, m["metric"], m["scope"], kind),
            score, text_ix("; ".join(words)),
        ])

    if unmapped_tables:
        fail("tables without a topic label in TOPICS", sorted(unmapped_tables))
    if unmapped_forms:
        fail("chart forms without a label in FORMS", sorted(unmapped_forms))

    def cohort_label(code):
        d = code.replace("cohort_", "")
        return "%s.%s.%s" % (d[6:8], d[4:6], d[0:4]) if len(d) == 8 else code

    groups = []
    for dim, label, values in GROUPS:
        if dim == "grp_cohort":
            values = [(c, cohort_label(c)) for c in sorted(x for x in cohorts if x)]
        groups.append([dim, label, [list(v) for v in values]])

    body = {
        "schema": SCHEMA,
        "levels": LEVEL_NAMES,
        "geometry": geometry(),
        "columns": ["name", "level", "metric", "channel", "video", "video_title", "headline",
                    "caveat", "footer", "px_w", "px_h", "sha_mit", "sha_ohne",
                    "table", "form", "n", "views", "rank", "kind",
                    "claim", "family", "score", "words"],
        "channel_columns": ["handle", "title"] + group_dims,
        "facets": {
            "topics": [[code, label] for code, label, _ in TOPICS],
            "table_topic": table_topic,
            "forms": FORMS,
            "kinds": KINDS,
            "groups": groups,
        },
        "ranking": {"weights": ranking.WEIGHTS,
                    "thresholds": {"high": ranking.REL_HIGH, "low": ranking.REL_LOW,
                                   "strong": ranking.REL_STRONG}},
        "metrics": metric_rows,
        "channels": channel_rows,
        "texts": text_rows,
        "charts": out_rows,
    }
    digest = hashlib.sha256(json.dumps(body, ensure_ascii=False, sort_keys=True)
                            .encode("utf-8")).hexdigest()[:10]
    stand = re.search(r"Stand (\d{4}-\d{2}-\d{2})", out_rows[0][8])
    body = {"version": "%s-%s" % (stand.group(1) if stand else "undatiert", digest), **body}

    ranked.sort(key=lambda r: -r[0])
    top_by_level = {}
    for score, stem, words, parts in ranked:
        lv = charts[stem]["level"]
        if len(top_by_level.setdefault(lv, [])) < 10:
            top_by_level[lv].append({"name": stem, "score": score, "words": words,
                                     "parts": parts})
    report["ranking"] = {"weights": ranking.WEIGHTS, "deviation_source": source_of_dev,
                         "top_by_level": top_by_level}

    out.mkdir(parents=True, exist_ok=True)
    (out / "index.json").write_text(json.dumps(body, ensure_ascii=False, separators=(",", ":")),
                                    encoding="utf-8")
    (out / "version.json").write_text(json.dumps({"version": body["version"]}), encoding="utf-8")
    (out / "SHA256SUMS").write_text("\n".join(sums) + "\n", encoding="utf-8")
    (out / "build_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1,
                                                      default=str), encoding="utf-8")
    # Every chart's score parts, for test/ranking_report.mjs (not shipped to the server).
    (out / "ranking_parts.json").write_text(json.dumps(
        {stem: {"score": score, "words": words, "parts": parts} for score, stem, words, parts in ranked},
        ensure_ascii=False, separators=(",", ":"), default=str), encoding="utf-8")

    # ---- thumbnails, rebuilt only when the source hash changed
    thumbs = out / "thumbs"
    thumbs.mkdir(exist_ok=True)
    stamp_file = out / "thumbs.json"
    stamps = json.loads(stamp_file.read_text()) if stamp_file.exists() else {}
    jobs = []
    if not args.no_thumbs:
        for row in out_rows:
            stem, sha = row[0], row[11]
            dst = thumbs / (stem + ".webp")
            if stamps.get(stem) != sha or not dst.exists():
                jobs.append((str(simple / "mit-hinweisen" / (stem + ".png")), str(dst)))
                stamps[stem] = sha
        if jobs:
            with ProcessPoolExecutor() as pool:
                for _ in pool.map(make_thumb, jobs, chunksize=16):
                    pass
        wanted = {r[0] + ".webp" for r in out_rows}
        for f in thumbs.glob("*.webp"):
            if f.name not in wanted:
                f.unlink()
                stamps.pop(f.stem, None)
        stamp_file.write_text(json.dumps(stamps, sort_keys=True))

    counts = {lv: sum(1 for r in out_rows if r[1] == lv) for lv in order}
    thumb_bytes = sum(f.stat().st_size for f in thumbs.glob("*.webp"))
    print("version        ", body["version"])
    print("charts         ", counts, "total", len(out_rows))
    print("png verified   ", len(sums))
    print("index.json     ", (out / "index.json").stat().st_size, "bytes")
    print("thumbs         ", len(list(thumbs.glob("*.webp"))), "files,", thumb_bytes, "bytes",
          "(%d rebuilt)" % len(jobs))
    print("report         ", {k: len(v) for k, v in report.items() if isinstance(v, list)})
    print("ranking weights", json.dumps(ranking.WEIGHTS))
    print("deviation from ", source_of_dev)
    for note in report["ranking_notes"]:
        print("ranking note   ", note)
    for lv in ("g", "c", "v", "a"):
        print("top %s:" % lv, ", ".join("%s (%.2f)" % (t["name"], t["score"])
                                        for t in top_by_level.get(lv, [])[:5]))


if __name__ == "__main__":
    main()
