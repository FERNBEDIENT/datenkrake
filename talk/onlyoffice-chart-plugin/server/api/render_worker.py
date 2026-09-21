"""Render worker of datenkrake-charts-api: custom charts in the audit's house style.

Exactly one of these runs, as a long-lived child of server.mjs (matplotlib keeps global state,
so charts are drawn one after another). The protocol is one JSON object per line: commands on
stdin, answers on stdout. Everything else (warnings, logs) goes to stderr.

  {"cmd": "catalog"}                        -> {"type": "catalog", "metrics": [...]}
  {"cmd": "render", "id": ..., "params": ...} -> {"type": "result", "id": ..., "status": "done" | "refused" | "error", ...}
  {"cmd": "stats"}                          -> {"type": "stats", "rss_mb": ...}

The audit pipeline is used unchanged and read-only: cx_registry builds the metric, its fetch()
gives the payload, the rows are selected like 95_channel_charts.py / 98_video_charts.py select
them, and 93_render_lib.render() draws. Only dk.save_simple's destination is redirected at
runtime (dk.SIMPLE_DIR, dk.SIMPLE_MANIFEST) to a scratch folder of this service, and its
footer starts with "Eigene Abbildung" instead of "Datenkrake-Audit". Nothing under analysis/
is written; test/render_isolation.py proves it.

Environment:
  DK_AUDIT_SCRIPTS  analysis/audit-2026-09-12/scripts of a copy of the repo (read-only)
  DK_OUT            output root, one folder per chart: <id>/mit-hinweisen.png, ohne-hinweise.png, thumb.webp
  DK_STATE          writable scratch folder of the service (tmp/, manifest.csv)
"""
from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import os
import shutil
import sys
import time
import traceback
from pathlib import Path

PROTO = sys.stdout
sys.stdout = sys.stderr          # anything the audit code prints must not reach the protocol

SCRIPTS = Path(os.environ.get("DK_AUDIT_SCRIPTS", "/srv/datenkrake/analysis/audit-2026-09-12/scripts"))
OUT = Path(os.environ.get("DK_OUT", "/out/custom"))
STATE = Path(os.environ.get("DK_STATE", "/state"))
SCRIPT_TAG = "Eigene Abbildung (datenkrake-charts-api)"
RENDER_VERSION = 1
THUMB_W = 320
MAX_SERIES = 4
VIDEO_KIND = {
    "video_stats__views_over_time": "aufrufe",
    "video_stats__likes_over_time": "likes",
    "video_heatmap__retention_profile": "wiedergabe",
    "video_ad_segments__position_density": "werbung",
    "comments__first_seen_at": "kommentare",
}
CHANNEL_SCOPE_LEVELS = {"video", "comment", "post"}

G = {}                             # loaded modules and data


class Refuse(Exception):
    def __init__(self, code, message, **extra):
        super().__init__(message)
        self.code, self.message, self.extra = code, message, extra


def send(obj):
    PROTO.write(json.dumps(obj, ensure_ascii=False, default=str) + "\n")
    PROTO.flush()


def rss_mb():
    try:
        with open("/proc/self/status") as fh:
            for line in fh:
                if line.startswith("VmRSS:"):
                    return round(int(line.split()[1]) / 1024)
    except OSError:
        pass
    try:
        import psutil
        return round(psutil.Process().memory_info().rss / 1e6)
    except Exception:  # noqa: BLE001
        return None


def num_de(n):
    return f"{int(n):,}".replace(",", ".")


# ------------------------------------------------------------------------ loading

def load():
    t0 = time.time()
    sys.path.insert(0, str(SCRIPTS))
    import matplotlib
    matplotlib.use("Agg")
    import pandas as pd
    import dk
    import cx_metrics as cx
    import cx_registry as reg

    # The two globals save_simple reads at call time; set per job in render().
    dk.SIMPLE_DIR = STATE / "tmp"
    dk.SIMPLE_MANIFEST = STATE / "tmp" / "manifest.csv"
    audit_footer = dk._simple_footer

    def footer(tables, n, n_unit):
        text = audit_footer(tables, n, n_unit)
        return text.replace("Datenkrake-Audit", "Eigene Abbildung", 1)

    dk._simple_footer = footer
    dk.simple_style(lang="de")
    rl = cx.load_render_lib()
    ctx = cx.Ctx()
    specs = {m.id: m for m in reg.build(ctx)}
    census = {r["id"]: r for r in csv.DictReader(cx.CENSUS.open(encoding="utf-8"))}
    refs = json.loads((cx.CACHE / "corpus_refs.json").read_text(encoding="utf-8"))
    ch = ctx.channels
    handles = ch["handle"].fillna(ch["id"])
    spec98 = importlib.util.spec_from_file_location("cx_video_charts", SCRIPTS / "98_video_charts.py")
    v98 = importlib.util.module_from_spec(spec98)
    sys.modules["cx_video_charts"] = v98
    spec98.loader.exec_module(v98)
    G.update(pd=pd, dk=dk, cx=cx, reg=reg, rl=rl, ctx=ctx, specs=specs, census=census, refs=refs,
             v98=v98, id_of=dict(zip(handles, ch["id"])), handle_of=dict(zip(ch["id"], handles)))
    return round(time.time() - t0, 1)


def memo(key, build):
    if key not in G:
        G[key] = build()
    return G[key]


# ------------------------------------------------------------------------ catalog

def scopes_for(spec, row):
    """Which scopes and forms the registry allows for a metric."""
    form = row["chart_form"]
    if spec.video_only or spec.id in VIDEO_KIND and spec.video_only:
        return {"video": [form]}
    out = {"all": [form]}
    if spec.level in CHANNEL_SCOPE_LEVELS:
        native = ["hexbin", "scatter"] if spec.kind == "pairs" else [form]
        out["channel"] = native
        out["group"] = native
        if spec.kind == "values":
            out["channels"] = ["ecdf_groups"]
            out["groups"] = ["ecdf_groups"]
            out["channel_vs_group"] = ["ecdf_groups"]
    if spec.id in VIDEO_KIND:
        out["video"] = ["trajectory" if VIDEO_KIND[spec.id] in ("aufrufe", "likes") else
                        "timeline" if VIDEO_KIND[spec.id] == "kommentare" else "position"]
    return out


def catalog():
    specs, census = G["specs"], G["census"]
    out = []
    for mid, row in census.items():
        spec = specs.get(mid)
        item = {"id": mid, "label": row["label"], "unit": row["unit"], "table": row["table"],
                "level": row["level"], "form": row["chart_form"], "status": row["status"],
                "reason": row["reason"], "caveat": row["caveat"]}
        if spec is not None and row["status"] == "charted":
            item.update(kind=spec.kind, entity_unit=spec.entity_unit, scopes=scopes_for(spec, row),
                        rate=bool(spec.rate))
        out.append(item)
    return out


# ------------------------------------------------------------------------ rendering

def need_for(kind):
    cx = G["cx"]
    return cx.N_CORR if kind in ("pairs", "cross") else cx.N_DIST


def channel_ids(handles):
    ids = []
    for h in handles:
        cid = G["id_of"].get(h)
        if cid is None:
            raise Refuse("channel", "Den Kanal „%s“ gibt es im Datenstand nicht." % h)
        ids.append(cid)
    return ids


def env(spec, **kw):
    return G["rl"].Env(spec=spec, name="chart", n_unit=spec.entity_unit, script=SCRIPT_TAG, **kw)


def gate(n, need, what):
    if n < need:
        raise Refuse("gate", "%s: nur %s Werte, mindestens %s nötig. Einen größeren Umfang wählen."
                     % (what, num_de(n), num_de(need)), n=int(n), need=int(need))


def groups_payload(spec, payload, series):
    """[(label, channel ids)] -> payload for ecdf_groups (value, cat, channel_id)."""
    pd = G["pd"]
    k = spec.rate[2] if spec.rate else 1
    parts, counts = [], []
    for label, ids in series:
        sub = payload[payload["channel_id"].isin(ids)]
        counts.append({"label": label, "n": int(len(sub))})
        parts.append(pd.DataFrame({"value": sub["value"].to_numpy(dtype="float64") * k,
                                   "cat": label, "channel_id": sub["channel_id"].to_numpy()},
                                  index=sub.index))
    short = [c for c in counts if c["n"] < G["cx"].N_GROUP]
    if short:
        raise Refuse("gate", "Zu wenige Werte für den Vergleich: " + ", ".join(
            "%s hat %s (mindestens %s)" % (c["label"], num_de(c["n"]), G["cx"].N_GROUP) for c in short),
            counts=counts, need=G["cx"].N_GROUP)
    return pd.concat(parts), counts


def render_scoped(spec, row, p):
    cx, rl, refs = G["cx"], G["rl"], G["refs"]
    scope, form, kind = p["scope"], row["chart_form"], spec.kind
    allowed = scopes_for(spec, row)
    if scope not in allowed and not (scope == "channel" and p.get("compare") == "group" and "channel_vs_group" in allowed):
        if spec.level == "channel":
            raise Refuse("scope", "„%s“ hat einen Wert je Kanal. Für einen Kanal oder eine Gruppe gibt es "
                                  "keine Verteilung; nur „Alle Kanäle“ ist möglich." % spec.label)
        raise Refuse("scope", "Für „%s“ ist dieser Umfang nicht möglich. Möglich: %s."
                     % (spec.label, ", ".join(sorted(allowed))))
    payload = spec.fetch(G["ctx"])
    if payload is None or not len(payload):
        raise Refuse("empty", "Für diese Messgröße gibt es keine Werte.")
    need = need_for(kind)
    label = p.get("label") or ""

    if scope == "all":
        gate(len(payload), need, "Alle Kanäle")
        e = env(spec, level="global", scope="", ref=None, note="Umfang: alle Kanäle")
        rl.render(form, e, payload)
        return {"form": form, "level": "g", "scope_label": "Alle Kanäle"}

    if scope in ("channel", "group") and p.get("compare") != "group":
        ids = channel_ids(p["channels"])
        sub = payload[payload["channel_id"].isin(ids)]
        gate(len(sub), need, label)
        f = cx.form_for_kind("pairs", len(sub)) if kind == "pairs" else form
        compare = p.get("compare", "corpus")
        ref = refs.get(spec.id) if compare == "corpus" else None
        note = "Umfang: %s%s" % (label, " gegen Gesamtbestand" if ref else "")
        e = env(spec, level="channel", scope=label, ref=ref, note=note, display=label)
        rl.render(f, e, sub)
        return {"form": f, "level": "c" if scope == "channel" else "g", "scope_label": label}

    # comparisons of several series: only one number per entity can be compared this way
    if kind != "values":
        raise Refuse("form", "Einen Vergleich mehrerer Kanäle oder Gruppen gibt es nur für Messgrößen mit "
                             "einer Zahl je Eintrag; „%s“ ist eine andere Datenform." % spec.label)
    series = p["series"]
    if not 2 <= len(series) <= MAX_SERIES:
        raise Refuse("series", "Ein Vergleich braucht 2 bis %d Kanäle oder Gruppen." % MAX_SERIES)
    resolved = [(s["label"], channel_ids(s["channels"])) for s in series]
    if scope == "channel" and p.get("compare") == "group":
        own = set(resolved[0][1])
        resolved[1] = (resolved[1][0], [c for c in resolved[1][1] if c not in own])
    pay, counts = groups_payload(spec, payload, resolved)
    e = env(spec, level="global", scope="", ref=None, note="Vergleich: " + " / ".join(s[0] for s in resolved),
            display=label)
    G["rl"].render("ecdf_groups", e, pay)
    return {"form": "ecdf_groups", "level": "g", "scope_label": label, "counts": counts}


def video_stats_all():
    def build():
        dk = G["dk"]
        vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
        return vs.sort_values(["video_id", "observed_at"]).reset_index(drop=True)
    return memo("video_stats_all", build)


def render_video(spec, row, p):
    pd, ctx, rl, v98 = G["pd"], G["ctx"], G["rl"], G["v98"]
    kind = VIDEO_KIND.get(spec.id)
    if not kind:
        raise Refuse("scope", "Für ein einzelnes Video gibt es nur: Aufrufe im Verlauf, Likes im Verlauf, "
                              "Wiedergabe-Intensität, Werbeblöcke, neue Kommentare.")
    vid = p["video"]
    cid = ctx.v2ch.get(vid)
    if cid is None or (isinstance(cid, float) and cid != cid):
        raise Refuse("video", "Das Video „%s“ gibt es im Datenstand nicht." % vid)
    handle = str(G["handle_of"].get(cid, cid))
    series = comments = hm = ads = None
    if kind in ("aufrufe", "likes"):
        vs = video_stats_all()
        s = vs[vs["video_id"] == vid].copy()
        s["h"] = (s["observed_at"] - s["observed_at"].min()).dt.total_seconds() / 3600.0
        series = s
        col = "views" if kind == "aufrufe" else "likes"
        gate(int(s[col].notna().sum()), v98.MIN_SAMPLES, "Messpunkte dieses Videos")
    elif kind == "wiedergabe":
        hm = ctx.heatmap[ctx.heatmap["video_id"] == vid]
        gate(len(hm), v98.MIN_MARKERS, "Abschnitte der Wiedergabekurve")
    elif kind == "werbung":
        ads = ctx.ad_segments[ctx.ad_segments["video_id"] == vid]
        if ads.empty or ads["start_pct"].isna().all():
            raise Refuse("gate", "Für dieses Video ist kein Werbeblock bekannt.", n=0, need=1)
    else:
        arr = memo("arrivals", lambda: v98.comment_arrivals(ctx))
        comments = arr[arr["video_id"] == vid]
        gate(len(comments), v98.MIN_COMMENTS, "Kommentare, die während der Beobachtung dazukamen")
    chrefs = memo("channel_refs", lambda: v98.channel_refs(rl, ctx, G["specs"]))
    raw = str(ctx.title_of.get(vid, "") or "")
    title = (raw[:38].rstrip() + " …") if len(raw) > 40 else raw
    ok = v98.draw(rl, ctx, G["specs"], None, kind, vid, {"channel_id": cid}, series, comments, hm, ads,
                  chrefs.get(str(cid), {}), handle, title)
    if not ok:
        raise Refuse("gate", "Für dieses Video reichen die Daten nicht für diese Abbildung.")
    return {"form": {"aufrufe": "trajectory", "likes": "trajectory", "kommentare": "timeline"}.get(kind, "position"),
            "level": "v", "scope_label": title or vid, "channel": handle, "video_title": raw}


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def render(job):
    t0 = time.time()
    jid, p = job["id"], job["params"]
    spec = G["specs"].get(p.get("metric"))
    row = G["census"].get(p.get("metric"))
    if spec is None or row is None:
        raise Refuse("metric", "Diese Messgröße gibt es nicht.")
    if row["status"] != "charted":
        raise Refuse("metric", "„%s“ hat kein Bild: %s" % (row["label"], row["reason"]))
    tmp = STATE / "tmp" / jid
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    G["dk"].SIMPLE_DIR = tmp
    G["dk"].SIMPLE_MANIFEST = tmp / "manifest.csv"
    try:
        info = render_video(spec, row, p) if p["scope"] == "video" else render_scoped(spec, row, p)
        rows = {r["variant"]: r for r in csv.DictReader((tmp / "manifest.csv").open(encoding="utf-8"))}
        final = OUT / jid
        stage = OUT / (jid + ".tmp")
        shutil.rmtree(stage, ignore_errors=True)
        stage.mkdir(parents=True)
        shas = {}
        for variant in ("mit-hinweisen", "ohne-hinweise"):
            pngs = sorted((tmp / variant).glob("*.png"))
            if len(pngs) != 1:
                raise RuntimeError("expected one %s image, found %d" % (variant, len(pngs)))
            dst = stage / (variant + ".png")
            shutil.copyfile(pngs[0], dst)
            shas[variant] = sha256(dst)
        from PIL import Image
        with Image.open(stage / "mit-hinweisen.png") as im:
            im.load()
            h = max(1, round(im.height * THUMB_W / im.width))
            im.resize((THUMB_W, h), Image.LANCZOS).save(stage / "thumb.webp", "WEBP", quality=82, method=6)
        shutil.rmtree(final, ignore_errors=True)
        stage.rename(final)
        m = rows["mit-hinweisen"]
        service_manifest = STATE / "manifest.csv"
        new = not service_manifest.exists()
        with service_manifest.open("a", encoding="utf-8", newline="") as fh:
            fields = ["job"] + list(m.keys())
            wr = csv.DictWriter(fh, fieldnames=fields)
            if new:
                wr.writeheader()
            for r in rows.values():
                wr.writerow({"job": jid, **r})
        return dict(info, type="result", id=jid, status="done", headline=m["headline"], caveat=m["caveat"],
                    footer=m["footer"], claim=m["claim"], n=int(m["n"]), px_w=int(m["px_w"]), px_h=int(m["px_h"]),
                    sha_mit=shas["mit-hinweisen"][:16], sha_ohne=shas["ohne-hinweise"][:16],
                    sha256_mit=shas["mit-hinweisen"], sha256_ohne=shas["ohne-hinweise"],
                    label=spec.label, unit=spec.unit, table=spec.table, metric=spec.id,
                    render_version=RENDER_VERSION, ms=round((time.time() - t0) * 1000), rss_mb=rss_mb())
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        import matplotlib.pyplot as plt
        plt.close("all")


def main():
    STATE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    try:
        load_s = load()
    except Exception as exc:  # noqa: BLE001
        traceback.print_exc()
        send({"type": "fatal", "error": "%s: %s" % (type(exc).__name__, exc)})
        return 1
    send({"type": "ready", "load_s": load_s, "rss_mb": rss_mb(), "render_version": RENDER_VERSION})
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        cmd = msg.get("cmd")
        try:
            if cmd == "catalog":
                send({"type": "catalog", "metrics": catalog()})
            elif cmd == "stats":
                send({"type": "stats", "rss_mb": rss_mb()})
            elif cmd == "render":
                try:
                    send(render(msg))
                except Refuse as r:
                    send(dict(r.extra, type="result", id=msg.get("id"), status="refused", code=r.code, message=r.message))
            elif cmd == "quit":
                break
        except Exception as exc:  # noqa: BLE001
            traceback.print_exc()
            send({"type": "result", "id": msg.get("id"), "status": "error",
                  "message": "Die Abbildung ließ sich nicht zeichnen (%s)." % type(exc).__name__})
    return 0


if __name__ == "__main__":
    sys.exit(main())
