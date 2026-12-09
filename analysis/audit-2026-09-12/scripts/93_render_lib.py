"""One renderer per chart form in CHART_COVERAGE_BRIEF.md section 4.

Fourteen functions, no per-metric special cases. Each takes the same two things --
an `Env` (which metric, which level, which scope, and the corpus reference to
compare against) and a payload DataFrame in the canonical shape `cx_registry`
produces -- and returns the saved figure. The form is chosen in the census, not
here: a renderer never decides whether it is the right renderer.

    hist            continuous, one value per entity
    ccdf            heavy-tailed: "how many reached at least this much"
    rate_hist       a rate, as whole units per 1,000
    ecdf_groups     the same quantity compared across <= 4 groups
    bars            a categorical breakdown, or a handful of whole numbers
    share_bar       a share of a whole, as one stacked bar
    ranked_strings  a ranked list of strings
    timeline        a count over time, one series
    stacked_area    a count over time, <= 4 series
    trajectory      one entity's own path over time
    hexbin          two continuous variables, more than 500 points
    scatter         two continuous variables, 500 or fewer
    heatmap         two categorical dimensions
    position        a place inside a video, over 0..100 % of its runtime

Three rules hold across all fourteen, and they are what make 3,000 charts one
comparable set rather than 3,000 unrelated pictures:

1. **Everything drawn is German** -- axis labels, tick labels, legends, callouts,
   number format. Titles and caveats are metadata, written into the PNG and the
   manifest by `dk.save_simple`, never onto the image.
2. **Every non-corpus chart carries its parent's reference**, as one labelled line
   (or one grey curve, where the metric is a curve). That is what lets a reader
   tell "high" from "normal" without opening a second chart.
3. **One callout, containing a number, saying the one thing the chart is for.**
   At channel and video level it names the comparison against the reference,
   because "is this unusual?" is the question those charts exist to answer.

Never `plt.savefig`: `emit()` goes through `dk.save_simple`, which writes both
variants, the PNG metadata and the row in figures/simple/manifest.csv -- including
the `metric` column the acceptance check reads.
"""
from __future__ import annotations

import sys
import textwrap as _tw
from dataclasses import dataclass, field
from pathlib import Path

import matplotlib.dates as mdates
import matplotlib.colors as mcolors
import matplotlib.ticker as mticker
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cx_metrics as cx  # noqa: E402
import dk  # noqa: E402

MAX_ROWS = 10          # category rows before "alle anderen"; the cap is 12
MAX_SERIES = 4
POS_BINS = 20          # 5 %-wide slices of a runtime
OTHER_DE = "alle anderen"

# Columns whose timestamps are OUR clock rather than YouTube's. A per-day count of
# these has to mask the collector blackout; a per-day count of publication dates
# does not, because the videos were published whether or not we were looking.
OUR_CLOCK = {"observed_at", "first_seen_at", "last_seen_at", "captured_at",
             "fetched_at", "last_fetched_at", "last_polled_at", "inserted_at",
             "played_at", "seen_at"}


@dataclass
class Env:
    """What a renderer needs to know beyond the numbers themselves."""
    spec: object                     # cx_registry.Metric
    name: str                        # figure basename, without the extension
    level: str = "global"            # global | channel | video
    scope: str = ""                  # channel handle, or video id
    ref: dict | None = None          # the parent level's reference summary
    n_unit: str = ""                 # what N counts, in German
    script: str = "scripts/94_corpus_charts.py"   # the driver, for provenance
    note: str = ""
    display: str = ""                # headline name, where the scope is an id

    @property
    def is_corpus(self) -> bool:
        return self.level == "global"


# ============================================================ shared plumbing

def _u(spec) -> str:
    """The x-axis label: the German name of the quantity, with its unit.

    The comparison clause is cut off: a metric called "Likes je 1.000 Aufrufe,
    verglichen nach Videoart" measures likes per 1,000 views, and ", verglichen
    nach Videoart" is what the chart does with it -- that belongs in the headline,
    which already says it, not twice over on the axis.
    """
    lab = spec.label
    for clause in (", verglichen nach", ", getrennt nach"):
        if clause in lab:
            lab = lab.split(clause)[0]
    unit = (spec.unit or "").strip()
    # 179 of the charted metrics name their unit inside the label already --
    # "Aufrufe", "Kommentare pro Video", "Wörter in den älteren Videos". Adding
    # the bracket anyway produced axes reading "Aufrufe (Aufrufe)".
    if not unit or unit.lower() in lab.lower():
        return lab
    return f"{lab} ({unit})"


def _ylabel(ax, text: str, width: int = 34):
    """Set a y label, wrapped. matplotlib never wraps one -- it clips it.

    A 44-character y label on a 4.4-inch figure came out as "Punkte je 1.000 Wo",
    cut off by the figure edge, which is worse than two lines.
    """
    ax.set_ylabel(_tw.fill(text, width, max_lines=2, placeholder=" …"))
    return ax


def _dec_axis(ax, which: str) -> int:
    """Decimals for an axis, from the limits actually set rather than from the
    data: a y axis padded to 0..30 wants whole numbers even when the values it
    holds span only 12."""
    lo, hi = ax.get_xlim() if which == "x" else ax.get_ylim()
    return _decimals_for(np.array([lo, hi], dtype="float64"))


def _entity(env) -> str:
    return env.n_unit or getattr(env.spec, "entity_unit", "Videos")


_HEAD = {
    "hist": "{lab}: wie häufig welcher Wert vorkommt",
    "rate_hist": "{lab}: wie häufig welcher Wert vorkommt",
    "ccdf": "{lab}: wie viele {ent} mindestens so viel erreichen",
    "ecdf_groups": "{lab}: die Gruppen im Vergleich",
    "bars": "{lab}: wie oft welcher Wert vorkommt",
    "share_bar": "{lab}: die Anteile",
    "ranked_strings": "{lab}: die häufigsten zehn",
    "timeline": "{lab} im Zeitverlauf",
    "stacked_area": "{lab} im Zeitverlauf",
    "trajectory": "{lab} dieses Videos",
    "hexbin": "{lab}: wo die {ent} liegen",
    "scatter": "{lab}: wo die {ent} liegen",
    "heatmap": "{lab}: welche Kombination wie oft vorkommt",
    "position": "{lab}",
}


def headline(env, form: str) -> str:
    """The plain-German sentence beside the image. At most 80 characters.

    Shortened in declared steps rather than cut mid-word: the full sentence, then
    the scope plus the quantity's name, then the name alone. `dk.save_simple`
    records it; nothing is drawn on the chart.
    """
    lab, ent = env.spec.label, _entity(env)
    base = _HEAD.get(form, "{lab}").format(lab=lab, ent=ent)
    name = env.display or env.scope
    pre = f"{name}: " if name else ""
    for cand in (pre + base, pre + lab, lab):
        if len(cand) <= 80:
            return cand
    return lab[:77] + "..."


def title_of(env) -> str:
    scope = env.scope or "alle Kanäle"
    return f"{scope} — {env.spec.label}"[:120]


def emit(f, env, n: int, claim: str = "") -> Path:
    """Save through the toolkit. A plt.savefig here would be a bug."""
    sp = env.spec
    return dk.save_simple(
        f, env.name, title=title_of(env), tables=list(sp.tables),
        script=env.script, n=int(n), note=env.note,
        date_range=cx.WINDOW, level=env.level, scope=env.scope,
        n_unit=_entity(env), derived_from="", claim=claim, metric=sp.id)


def _title(ax, env, form: str) -> str:
    """Record the headline, and the caveat when the metric has one.

    Neither is drawn: `dk.save_simple` writes both into the PNG's tEXt chunks and
    into figures/simple/manifest.csv, where the acceptance check reads the caveat
    back to prove that every comment-count, LLM and duration chart carries one.
    """
    head = headline(env, form)
    if env.spec.caveat:
        dk.title_with_caveat(ax, head, env.spec.caveat)
    else:
        dk.simple_title(ax, head)
    return head


def _parent(env) -> str:
    """What the reference on this chart is: the corpus for a channel chart, the
    channel for a video chart. Written on the line, so the reader never has to
    guess which "typical" is meant."""
    return "Gesamtbestand" if env.level == "channel" else "dieser Kanal"


def _ref_note(env, value, fmt=dk.num) -> str:
    """"im Gesamtbestand: 3.741" -- the words that go on the reference line."""
    if value is None or not np.isfinite(value):
        return ""
    where = "im Gesamtbestand" if env.level == "channel" else "in diesem Kanal"
    return f"{where}: {fmt(value)}"


def _decimals_for(v: np.ndarray) -> int:
    """Enough decimals that four ticks are not all the same number."""
    v = v[np.isfinite(v)]
    if v.size == 0:
        return 0
    span = float(np.nanmax(v) - np.nanmin(v))
    if span >= 20:
        return 0
    if span >= 2:
        return 1
    return 2


def _bins(v: np.ndarray, target: int = 26) -> np.ndarray:
    """Bin edges that do not put 99 % of the data in the first bar.

    Freedman-Diaconis, clamped: below 12 bins a distribution stops having a shape,
    above 40 the bars are thinner than the grid lines at phone width. Whole-number
    data gets whole-number edges, so a count of 3 does not straddle two bars.
    """
    v = v[np.isfinite(v)]
    lo, hi = float(v.min()), float(v.max())
    if hi <= lo:
        return np.array([lo - 0.5, lo + 0.5])
    q75, q25 = np.percentile(v, [75, 25])
    iqr = float(q75 - q25)
    width = 2 * iqr / max(len(v), 1) ** (1 / 3) if iqr > 0 else 0
    n = int(np.clip(round((hi - lo) / width) if width > 0 else target, 12, 40))
    whole = bool(np.all(np.isclose(v, np.round(v))))
    if whole and hi - lo <= 40:
        return np.arange(np.floor(lo) - 0.5, np.ceil(hi) + 1.5, 1.0)
    return np.linspace(lo, hi, n + 1)


def _clip_tail(v: np.ndarray) -> tuple[np.ndarray, int]:
    """Trim the far tail so the bulk of a skewed distribution is visible.

    A histogram of a quantity whose maximum is 200x its 99.5th percentile is one
    bar and a kilometre of white space. The trimmed values are NOT dropped from
    the count or from the callout -- the chart says how many sit beyond the edge,
    which is the honest version of an axis break.
    """
    v = v[np.isfinite(v)]
    if v.size < 200:
        return v, 0
    hi = float(np.percentile(v, 99.5))
    lo = float(np.percentile(v, 0.5))
    if hi <= lo:
        return v, 0
    keep = (v >= lo) & (v <= hi)
    if keep.all() or keep.sum() < 0.9 * v.size:
        return v, 0
    return v[keep], int((~keep).sum())


# ==================================================================== 1. hist

def _box_label(ax):
    """Give the reference label just drawn a dark backing.

    On a histogram the label sits at 62 % of the height, and where the bars are
    tall at the line (the median of a peaked distribution) the grey text lay on
    blue bars. The backing is the panel colour, flat, no border.
    """
    hints = getattr(ax.figure, "_dk_hints", [])
    if hints and hasattr(hints[-1], "set_bbox"):
        hints[-1].set_bbox(dict(facecolor=dk.PANEL, edgecolor="none", alpha=0.85,
                                boxstyle="square,pad=0.2"))


def _hist_layout(ax, counts, line_value, edges):
    """Headroom for the callout, and which side it goes on.

    Returns (xytext, ha) for the callout and the `ha` for the reference label.
    The y axis is raised so the bars stop at two thirds of the height; the
    callout sits in that free band on the side opposite the reference line, so
    neither the label nor the bars are under it.
    """
    top = float(np.max(counts)) if len(counts) else 1.0
    ax.set_ylim(0, max(top, 1.0) * 1.5)
    span = float(edges[-1] - edges[0]) or 1.0
    frac = (float(line_value) - float(edges[0])) / span
    if frac < 0.5:
        return (0.98, 0.97), "right", "left"
    return (0.02, 0.97), "left", "right"


def r_hist(env, p: pd.DataFrame) -> Path:
    """Continuous, one value per entity. Linear x; log only over 3+ decades."""
    raw = p["value"].to_numpy(dtype="float64")
    v, cut = _clip_tail(raw)
    f, ax = dk.simple_fig(7.5, 4.6)
    edges = _bins(v)
    counts, _e, _b = ax.hist(v, bins=edges, color=dk.SERIES[0], edgecolor="none")
    ax.set_xlabel(_tw.fill(_u(env.spec), 58, max_lines=2, placeholder=" …"))
    _ylabel(ax, _entity(env))
    ax.set_xlim(edges[0], edges[-1])
    p50 = float(np.median(raw))
    ref = (env.ref or {}).get("p50")
    use_ref = ref is not None and np.isfinite(ref) and edges[0] <= ref <= edges[-1]
    xy, ha, ref_ha = _hist_layout(ax, counts, ref if use_ref else p50, edges)
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5,
                   decimals=_dec_axis(ax, "x"))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    _title(ax, env, "hist")
    if use_ref:
        dk.refline(ax, ref, _ref_note(env, ref), axis="x", where=0.62, ha=ref_ha)
    else:
        dk.refline(ax, p50, f"Mitte: {dk.num(p50)}", axis="x", where=0.62,
                   ha=ref_ha)
    _box_label(ax)
    claim = _hist_claim(env, raw, p50, ref, cut)
    dk.callout(ax, claim, width=34, xytext=xy, ha=ha, va="top")
    return emit(f, env, len(raw), claim)


def _hist_claim(env, raw, p50, ref, cut) -> str:
    n = len(raw)
    tail = (f" {dk.num(cut)} {_entity(env)} liegen rechts außerhalb." if cut
            else "")
    if env.level != "global" and ref is not None and np.isfinite(ref) and ref != 0:
        rel = p50 / ref
        word = ("höher" if rel > 1.15 else "niedriger" if rel < 0.87
                else "etwa gleich")
        if word == "etwa gleich":
            return (f"Die Mitte liegt bei {dk.num(p50)} — etwa wie im "
                    f"Gesamtbestand ({dk.num(ref)}).{tail}")
        return (f"Die Mitte liegt bei {dk.num(p50)}, also {word} als im "
                f"Gesamtbestand ({dk.num(ref)}).{tail}")
    return (f"Die Hälfte der {dk.num(n)} {_entity(env)} liegt unter "
            f"{dk.num(p50)}.{tail}")


# ================================================================ 2. rate_hist

def r_rate_hist(env, p: pd.DataFrame) -> Path:
    """A rate as whole units per 1,000, never as a fraction (brief section 4)."""
    num_noun, den_noun, k = env.spec.rate
    raw = p["value"].to_numpy(dtype="float64") * k
    v, cut = _clip_tail(raw)
    f, ax = dk.simple_fig(7.5, 4.6)
    edges = _bins(v)
    counts, _e, _b = ax.hist(v, bins=edges, color=dk.SERIES[0], edgecolor="none")
    ax.set_xlabel(f"{num_noun} pro {dk.num(k)} {den_noun}")
    _ylabel(ax, _entity(env))
    ax.set_xlim(edges[0], edges[-1])
    p50 = float(np.median(raw))
    ref = (env.ref or {}).get("p50")
    shown = ref * k if (ref is not None and np.isfinite(ref)) else None
    use_ref = shown is not None and edges[0] <= shown <= edges[-1]
    xy, ha, ref_ha = _hist_layout(ax, counts, shown if use_ref else p50, edges)
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5,
                   decimals=_dec_axis(ax, "x"))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    _title(ax, env, "rate_hist")
    if use_ref:
        dk.refline(ax, shown, _ref_note(env, shown), axis="x", where=0.62,
                   ha=ref_ha)
    else:
        dk.refline(ax, p50, f"Mitte: {dk.num(p50)}", axis="x", where=0.62,
                   ha=ref_ha)
    _box_label(ax)
    claim = (f"Typisch sind {dk.num(p50)} {num_noun} pro {dk.num(k)} "
             f"{den_noun}.")
    if env.level != "global" and shown is not None:
        claim = (f"Typisch sind hier {dk.num(p50)} {num_noun} pro "
                 f"{dk.num(k)} {den_noun}, im Gesamtbestand {dk.num(shown)}.")
    dk.callout(ax, claim, width=34, xytext=xy, ha=ha, va="top")
    return emit(f, env, len(raw), claim)


# ==================================================================== 3. ccdf

def r_ccdf(env, p: pd.DataFrame) -> Path:
    """"How many reached at least this much" -- the CCDF, relabelled in German."""
    v = p["value"].to_numpy(dtype="float64")
    v = v[np.isfinite(v) & (v > 0)]
    if v.size < cx.N_DIST:
        return r_hist(env, p)
    v = np.sort(v)
    cnt = np.arange(v.size, 0, -1)
    f, ax = dk.simple_fig(7.5, 4.6)
    ax.step(v, cnt, where="post", color=dk.SERIES[0])
    ax.set_xscale("log")
    ax.set_yscale("log")
    ax.set_xlim(max(v[0], 1), v[-1] * 1.4)
    ax.set_ylim(0.8, v.size * 1.4)
    dk.plain_ticks(ax, axis="both", kind="log", nticks=5, decimals=0)
    dk.log_label(ax, "x", _u(env.spec))
    dk.log_label(ax, "y", f"{_entity(env)} mit mindestens so viel")
    _title(ax, env, "ccdf")
    p50 = float(np.median(v))
    ref = (env.ref or {}).get("p50")
    if ref is not None and np.isfinite(ref) and ref > 0:
        dk.refline(ax, ref, _ref_note(env, ref), axis="x", where=0.5)
    n_above = int((v >= p50).sum())
    claim = (f"Die Hälfte der {dk.num(v.size)} {_entity(env)} — "
             f"{dk.num(n_above)} — kommt auf {dk.num(p50)} oder mehr; "
             f"die höchste auf {dk.num(v[-1])}.")
    # A "how many reached at least" curve runs from top-left to bottom-right, so
    # the top-right corner is empty by construction. free_corner counts points,
    # and the sparse tail fooled it into parking the label on the curve.
    dk.callout(ax, claim, width=30, xytext=(0.98, 0.97), ha="right", va="top")
    return emit(f, env, v.size, claim)


# ============================================================= 4. ecdf_groups

def r_ecdf_groups(env, p: pd.DataFrame) -> Path:
    """The same quantity across <= 4 groups, as overlaid "share at or below".

    Never a box plot: the brief is explicit that the audience does not read them,
    and a step curve says the same thing while also showing where the groups
    separate and where they overlap.
    """
    groups = list(p["cat"].value_counts().head(MAX_SERIES).index)
    f, ax = dk.simple_fig(7.5, 5.0)
    stats = []
    for i, g in enumerate(groups):
        v = np.sort(p.loc[p["cat"] == g, "value"].to_numpy(dtype="float64"))
        v = v[np.isfinite(v)]
        if v.size < cx.N_GROUP:
            continue
        y = np.arange(1, v.size + 1) / v.size
        ax.step(v, y, where="post", color=dk.SERIES[i % len(dk.SERIES)],
                label=f"{g} ({dk.num(v.size)})")
        stats.append((g, float(np.median(v)), v.size))
    logx = bool(len(p) and p["value"].min() >= 0
                and np.median(p["value"]) > 0
                and p["value"].max() / max(np.median(p["value"]), 1e-9) >= 1000)
    if logx:
        ax.set_xscale("log")
        lo = max(float(p.loc[p["value"] > 0, "value"].min()), 1e-9)
        ax.set_xlim(lo, float(p["value"].max()) * 1.2)
    else:
        # Cut at the 99th percentile. Left at the full range, every curve rises
        # inside the first fifth of the axis and the four groups are one line.
        hi = float(np.percentile(p["value"].to_numpy(dtype="float64"), 99))
        lo = float(p["value"].min())
        ax.set_xlim(min(lo, 0) if lo >= 0 else lo, hi if hi > lo else lo + 1)
    ax.set_ylim(0, 1.02)
    dk.plain_ticks(ax, axis="x", kind="log" if logx else "linear", nticks=5,
                   decimals=0 if logx else _dec_axis(ax, "x"))
    dk.plain_ticks(ax, axis="y", kind="pct", nticks=5, decimals=0)
    (dk.log_label(ax, "x", _u(env.spec)) if logx
     else ax.set_xlabel(_u(env.spec)))
    _ylabel(ax, f"Anteil der {_entity(env)} bis zu diesem Wert", 30)
    # Under the plot: the corners of a rising step curve are where the callout has
    # to go, and a legend in one of them takes the only quiet space there is.
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.20),
              ncols=min(len(stats), 2), frameon=False)
    _title(ax, env, "ecdf_groups")
    if stats:
        stats.sort(key=lambda t: -t[1])
        hi, lo = stats[0], stats[-1]
        claim = (f"In der Mitte liegt {hi[0]} bei {dk.num(hi[1])}, "
                 f"{lo[0]} bei {dk.num(lo[1])}.")
    else:
        claim = "Keine Gruppe erreicht die Mindestanzahl."
    dk.callout(ax, claim, width=30, xytext=(0.98, 0.30), ha="right", va="top")
    return emit(f, env, len(p), claim)


# ==================================================================== 5. bars

def r_bars(env, p: pd.DataFrame) -> Path:
    """A categorical breakdown, horizontal, top 10 plus "alle anderen".

    Also the form for a handful of whole numbers (0, 1, 2, ... sponsor mentions),
    where the rows are sorted by value rather than by frequency -- a count axis
    that jumps 0, 5, 1, 2 is unreadable even when every bar is correct.
    """
    numeric = "value" in p.columns
    if numeric:
        v = p["value"].to_numpy(dtype="float64")
        vc = pd.Series(v).value_counts().sort_index()
        # Eight rows, not twelve: rows labelled 0, 1, 2 ... are a number scale,
        # and the brief caps a number scale at eight ticks. The tail folds into
        # "N und mehr" with its count, so nothing is dropped.
        if len(vc) > 8:
            head = vc.iloc[:7]
            rest = int(vc.iloc[7:].sum())
            edge = float(vc.index[7])
            labels = [dk.num(x) for x in head.index] + [f"{dk.num(edge)} und mehr"]
            counts = list(head.to_numpy()) + [rest]
        else:
            labels = [dk.num(x) for x in vc.index]
            counts = list(vc.to_numpy())
        total = int(len(v))
    else:
        vc = p["cat"].value_counts()
        total = int(vc.sum())
        if len(vc) > MAX_ROWS + 1:
            head = vc.iloc[:MAX_ROWS]
            labels = list(head.index) + [f"{OTHER_DE} ({len(vc) - MAX_ROWS})"]
            counts = list(head.to_numpy()) + [int(vc.iloc[MAX_ROWS:].sum())]
        else:
            labels = list(vc.index)
            counts = list(vc.to_numpy())

    h = min(2.4 + 0.42 * len(labels), 7.0)
    f, ax = dk.simple_fig(7.5, h)
    y = np.arange(len(labels))
    top = int(np.argmax(counts))
    colors = [dk.NEUTRAL] * len(labels)
    colors[top] = dk.SERIES[0]
    ax.barh(y, counts, color=colors, height=0.74)
    ax.set_yticks(y)
    ax.set_yticklabels([str(s)[:34] for s in labels])
    # Reversed limits invert the axis AND reserve an empty band under the last
    # bar. Without it the callout lands either on a bar or on the tick labels --
    # a bar chart has no free corner, because the bars start at zero on the left
    # and the longest one reaches the right.
    ax.set_ylim(len(labels) - 0.5 + 1.5, -0.6)
    ax.set_xlabel(_entity(env))
    ax.set_xlim(0, max(counts) * 1.22)
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.grid(axis="y", visible=False)
    for yi, c in zip(y, counts):
        ax.annotate(dk.num(c), xy=(c, yi), xytext=(4, 0),
                    textcoords="offset points", va="center", color=dk.INK2,
                    fontsize=10)
    lab = (f"{env.spec.label} ({env.spec.unit})" if numeric and env.spec.unit
           else env.spec.label)
    ax.set_ylabel(lab if numeric else "")
    _title(ax, env, "bars")

    share = counts[top] / total if total else 0.0
    ref = (env.ref or {}).get("top_share")
    ref_cat = (env.ref or {}).get("top_cat")
    if env.level != "global" and ref is not None and np.isfinite(ref):
        dk.refline(ax, ref * total, f"im Gesamtbestand: {dk.pct(ref)}",
                   axis="x", where=0.02)
        same = "auch" if ref_cat == labels[top] else "dagegen"
        claim = (f"„{str(labels[top])[:26]}“ ist hier {dk.pct(share)} — "
                 f"im Gesamtbestand {same} {dk.pct(ref)}.")
    else:
        claim = (f"„{str(labels[top])[:26]}“ ist der häufigste Wert: "
                 f"{dk.num(counts[top])} von {dk.num(total)} ({dk.pct(share)}).")
    # Only where there is a comparison to make. On a corpus chart the callout
    # restated the longest bar, which the value at its end already says.
    if env.level != "global":
        dk.callout(ax, claim, width=44, xytext=(0.02, 0.02), ha="left",
                   va="bottom")
    return emit(f, env, total, claim)


# =============================================================== 6. share_bar

def r_share_bar(env, p: pd.DataFrame) -> Path:
    """A share of a whole, as one horizontal stacked bar. Never a pie."""
    vc = p["cat"].value_counts()
    total = int(vc.sum())
    if len(vc) > MAX_SERIES:
        head = vc.iloc[:MAX_SERIES - 1]
        vc = pd.concat([head, pd.Series({OTHER_DE: int(vc.iloc[MAX_SERIES - 1:]
                                                       .sum())})])
    f, ax = dk.simple_fig(7.5, 3.4)
    left = 0.0
    for i, (name, n) in enumerate(vc.items()):
        share = n / total
        ax.barh([0], [share], left=[left], height=0.5,
                color=dk.SERIES[i % len(dk.SERIES)],
                label=f"{name} — {dk.pct(share)}")
        if share >= 0.10:
            ax.annotate(dk.pct(share), xy=(left + share / 2, 0), ha="center",
                        va="center", color="#ffffff", fontsize=11,
                        fontweight="bold")
        left += share
    ax.set_xlim(0, 1)
    # Asymmetric on purpose: the band above the bar is where the callout goes.
    ax.set_ylim(-0.45, 1.15)
    ax.set_yticks([])
    ax.set_xlabel(f"Anteil der {dk.num(total)} {_entity(env)}")
    dk.plain_ticks(ax, axis="x", kind="pct", nticks=5, decimals=0)
    ax.grid(visible=False)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.30),
              ncols=min(len(vc), 2), frameon=False)
    _title(ax, env, "share_bar")
    first = vc.index[0]
    share = vc.iloc[0] / total
    ref = (env.ref or {}).get("shares", {}).get(str(first))
    if env.level != "global" and ref is not None:
        dk.refline(ax, ref, f"im Gesamtbestand: {dk.pct(ref)}", axis="x",
                   where=0.75)
        claim = (f"„{str(first)[:24]}“ trifft auf {dk.pct(share)} zu — "
                 f"im Gesamtbestand {dk.pct(ref)}.")
    else:
        claim = (f"„{str(first)[:24]}“ trifft auf {dk.pct(share)} der "
                 f"{dk.num(total)} {_entity(env)} zu.")
    dk.callout(ax, claim, width=46, xytext=(0.01, 0.97), ha="left", va="top")
    return emit(f, env, total, claim)


# ========================================================== 7. ranked_strings

def r_ranked_strings(env, p: pd.DataFrame) -> Path:
    """A ranked list of strings: horizontal bars, top ten, the string as the row."""
    agg = (p.groupby("s")["n"].sum().sort_values(ascending=False)
           .head(MAX_ROWS))
    n_total = int(p["s"].nunique())
    h = min(2.6 + 0.44 * len(agg), 7.0)
    f, ax = dk.simple_fig(7.5, h)
    y = np.arange(len(agg))
    colors = [dk.NEUTRAL] * len(agg)
    if len(colors):
        colors[0] = dk.SERIES[0]
    ax.barh(y, agg.to_numpy(), color=colors, height=0.74)
    ax.set_yticks(y)
    ax.set_yticklabels([str(s)[:30] for s in agg.index])
    ax.set_ylim(len(agg) - 0.5 + 1.5, -0.6)      # empty band for the callout
    ax.set_xlabel(env.spec.unit or "Nennungen")
    ax.set_xlim(0, float(agg.max()) * 1.24 if len(agg) else 1)
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.grid(axis="y", visible=False)
    for yi, c in zip(y, agg.to_numpy()):
        ax.annotate(dk.num(c), xy=(c, yi), xytext=(4, 0),
                    textcoords="offset points", va="center", color=dk.INK2,
                    fontsize=10)
    _title(ax, env, "ranked_strings")
    ref_top = (env.ref or {}).get("top_string")
    if len(agg):
        claim = (f"„{str(agg.index[0])[:24]}“ führt mit {dk.num(agg.iloc[0])} "
                 f"von {dk.num(n_total)} verschiedenen Einträgen.")
        if env.level != "global" and ref_top and ref_top != agg.index[0]:
            claim = (f"Hier führt „{str(agg.index[0])[:20]}“ mit "
                     f"{dk.num(agg.iloc[0])}; im Gesamtbestand "
                     f"„{str(ref_top)[:20]}“.")
    else:
        claim = "Keine Einträge vorhanden."
    dk.callout(ax, claim, width=44, xytext=(0.02, 0.02), ha="left", va="bottom")
    return emit(f, env, int(p["n"].sum()), claim)


# ================================================================ 8. timeline

def _bucket(t: pd.Series) -> tuple[str, str]:
    span = (t.max() - t.min()).days if len(t) else 0
    if span <= 120:
        return "D", "pro Tag"
    if span <= 900:
        return "W", "pro Woche"
    return "ME", "pro Monat"


def _mask_blackout(s: pd.Series, freq: str, path: str) -> pd.Series:
    """Blank the blackout buckets. Never interpolate across them.

    Only for our own clock: a per-day count of when WE looked has a 207-hour hole
    in it, and drawing a line through the hole invents eight days of collection
    that did not happen. A per-day count of publication dates has no such hole,
    because the videos were published whether or not we were watching.
    """
    if path.split(".")[0] not in OUR_CLOCK:
        return s
    lo, hi = cx.BLACKOUT
    hit = (s.index >= lo.tz_convert(None).floor(freq if freq != "ME" else "D")) & \
          (s.index <= hi.tz_convert(None))
    out = s.astype("float64").copy()
    out[hit] = np.nan
    return out


def r_timeline(env, p: pd.DataFrame) -> Path:
    """A count over time, one series, as a filled line."""
    t = pd.to_datetime(p["t"], utc=True).dt.tz_convert("UTC").dt.tz_localize(None)
    freq, per = _bucket(t)
    s = t.dt.to_period({"D": "D", "W": "W", "ME": "M"}[freq]).value_counts()
    s = s.sort_index()
    idx = pd.period_range(s.index.min(), s.index.max(),
                          freq={"D": "D", "W": "W", "ME": "M"}[freq])
    s = s.reindex(idx, fill_value=0)
    s.index = s.index.to_timestamp()
    s = _mask_blackout(s, "D" if freq == "W" else freq, env.spec.path)

    f, ax = dk.simple_fig(7.5, 4.4)
    x = s.index
    ax.fill_between(x, 0, s.to_numpy(), color=dk.SERIES[0], alpha=0.35,
                    step=None)
    ax.plot(x, s.to_numpy(), color=dk.SERIES[0])
    ax.set_xlabel("Zeit")
    ax.set_ylabel(f"{_entity(env)} {per}")
    ax.set_ylim(0, max(1.0, float(np.nanmax(s.to_numpy())) * 1.28))
    # maxticks=5, not 6: ConciseDateFormatter adds an offset label ("2026-Sep")
    # that the acceptance check counts as a tick, and six plus the offset is over
    # the eight-tick cap.
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    _ylabel(ax, f"{_entity(env)} {per}")
    _title(ax, env, "timeline")

    mean = float(np.nanmean(s.to_numpy()))
    ref = (env.ref or {}).get("mean_per_bucket")
    if env.level != "global" and ref is not None and np.isfinite(ref):
        dk.refline(ax, ref, f"typisch im {_parent(env)}: {dk.num(ref)} {per}"
                   if env.level == "channel" else
                   f"typisch in diesem Kanal: {dk.num(ref)} {per}", axis="y")
    else:
        dk.refline(ax, mean, f"Schnitt: {dk.num(mean)} {per}", axis="y")
    if s.isna().any():
        lo, hi = cx.BLACKOUT
        dk.hint(ax, ax.axvspan(lo.tz_localize(None), hi.tz_localize(None),
                               color=dk.INK3, alpha=0.16, lw=0))
        dk.hint(ax, ax.annotate("Messlücke", xy=(lo.tz_localize(None), 0.86),
                                xycoords=("data", "axes fraction"),
                                xytext=(4, 0), textcoords="offset points",
                                color=dk.INK3, fontsize=10, ha="left"))
    peak = s.idxmax()
    claim = (f"Am meisten waren es {dk.num(float(np.nanmax(s.to_numpy())))} "
             f"{_entity(env)} {per} (um den {peak:%d.%m.%Y}); "
             f"im Schnitt {dk.num(mean)}.")
    dk.callout(ax, claim, width=34,
               avoid=(mdates.date2num(x), np.nan_to_num(s.to_numpy())))
    return emit(f, env, int(len(p)), claim)


# ============================================================ 9. stacked_area

def r_stacked_area(env, p: pd.DataFrame) -> Path:
    """A count over time in <= 4 series, stacked on a zero baseline."""
    t = pd.to_datetime(p["t"], utc=True).dt.tz_convert("UTC").dt.tz_localize(None)
    freq, per = _bucket(t)
    pf = {"D": "D", "W": "W", "ME": "M"}[freq]
    d = pd.DataFrame({"per": t.dt.to_period(pf), "cat": p["cat"].astype("string")})
    keep = list(d["cat"].value_counts().head(MAX_SERIES - 1).index)
    d["cat"] = d["cat"].where(d["cat"].isin(keep), "alle übrigen")
    tab = d.pivot_table(index="per", columns="cat", aggfunc="size", fill_value=0)
    idx = pd.period_range(tab.index.min(), tab.index.max(), freq=pf)
    tab = tab.reindex(idx, fill_value=0)
    tab.index = tab.index.to_timestamp()
    order = [c for c in keep if c in tab.columns]
    order += [c for c in tab.columns if c not in order]

    f, ax = dk.simple_fig(7.5, 4.4)
    ax.stackplot(tab.index, *[tab[c].to_numpy() for c in order],
                 labels=[str(c) for c in order],
                 colors=[dk.SERIES[i % len(dk.SERIES)] if str(c) != "alle übrigen"
                         else dk.NEUTRAL for i, c in enumerate(order)],
                 edgecolor="none")
    ax.set_xlabel("Zeit")
    ax.set_ylabel(f"{_entity(env)} {per}")
    ax.set_ylim(0, float(tab.sum(axis=1).max()) * 1.3 or 1)
    loc = mdates.AutoDateLocator(minticks=3, maxticks=5)
    ax.xaxis.set_major_locator(loc)
    ax.xaxis.set_major_formatter(mdates.ConciseDateFormatter(
        loc, formats=["%Y", "%b", "%d.%m.", "%H:%M", "%H:%M", "%S.%f"]))
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    _ylabel(ax, f"{_entity(env)} {per}")
    ax.legend(loc="upper left", frameon=False, ncols=2)
    _title(ax, env, "stacked_area")
    tot = tab.sum()
    biggest = str(tot.idxmax())
    claim = (f"Von {dk.num(int(tot.sum()))} {_entity(env)} sind "
             f"{dk.num(int(tot.max()))} „{biggest[:22]}“ "
             f"({dk.pct(tot.max() / tot.sum())}).")
    dk.callout(ax, claim, width=32, xytext=(0.98, 0.95), ha="right", va="top")
    return emit(f, env, int(len(p)), claim)


# ============================================================== 10. trajectory

def r_trajectory(env, p: pd.DataFrame) -> Path:
    """One video's own path, as what it GAINED since we first measured it.

    Plotted from zero on purpose. The first version drew the cumulative count,
    zero-based, and a video that went from 107,718 to 107,962 views came out as a
    flat line at the top of the chart -- every number right and the picture
    saying "nothing happened". Zooming the axis to the data would be the opposite
    lie, turning 244 views into a cliff. The gain from zero is both honest and
    readable, and it is what the callout was already saying.

    The reference is a sloped line: where a typical video of this channel would
    be after the same number of days, at that channel's median gain per day. A
    horizontal "channel median" of total views, which the first version drew, is
    a different quantity on the same axis.
    """
    h = p["h"].to_numpy(dtype="float64")
    v = p["value"].to_numpy(dtype="float64")
    days = h / 24.0
    gain = v - v[0]
    unit = env.spec.unit or "Aufrufe"
    f, ax = dk.simple_fig(7.5, 4.4)
    ax.plot(days, gain, color=dk.SERIES[0])
    ax.set_xlabel("Tage seit der ersten Messung")
    _ylabel(ax, f"{unit} dazu seit der ersten Messung")
    top = max(float(np.nanmax(gain)), 1.0)
    rate = (env.ref or {}).get("per_day_p50")
    expect = None
    if rate is not None and np.isfinite(rate) and rate >= 0:
        expect = float(rate) * float(days[-1])
        top = max(top, expect)
    ax.set_xlim(0, max(float(days[-1]), 1.0) * 1.02)
    ax.set_ylim(min(0.0, float(np.nanmin(gain))), top * 1.3)
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    dk.plain_ticks(ax, axis="y", kind="linear", nticks=5, decimals=0)
    _title(ax, env, "trajectory")
    if expect is not None:
        ln = ax.plot([0, days[-1]], [0, expect], color=dk.INK3, lw=1.3, ls="--")[0]
        tx = ax.annotate(f"typisches Video dieses Kanals: {dk.num(rate)} pro Tag",
                         xy=(days[-1], expect), xytext=(-4, 5),
                         textcoords="offset points", ha="right", va="bottom",
                         color=dk.INK3, fontsize=10)
        dk.hint(ax, ln, tx)
        claim = (f"{dk.num(gain[-1])} {unit} dazu in {dk.num(days[-1])} Tagen — "
                 f"ein typisches Video dieses Kanals: {dk.num(expect)}.")
    else:
        claim = f"{dk.num(gain[-1])} {unit} dazu in {dk.num(days[-1])} Tagen."
    dk.callout(ax, claim, width=34, xytext=(0.02, 0.96), ha="left", va="top")
    return emit(f, env, len(v), claim)


# ====================================================== 11./12. hexbin, scatter

def _log_axes(ax, x, y):
    """Log a side only where it spans three decades AND keeps the data.

    A log axis cannot show a zero, so going log silently drops every entity at
    zero. On comment likes that was 61 % of the rows -- a chart of 312,000
    comments footed as though it were all 802,000. The 80 % floor means a log
    axis is only used where it costs almost nothing; otherwise the far tail is
    trimmed instead, and the trimmed count is said out loud in the callout.
    """
    out = []
    for which, v in (("x", x), ("y", y)):
        fin = v[np.isfinite(v)]
        pos = fin[fin > 0]
        use = (pos.size > 10 and (fin >= 0).all()
               and pos.size >= 0.8 * fin.size
               and np.median(pos) > 0
               and pos.max() / np.median(pos) >= 1000)
        if use:
            (ax.set_xscale if which == "x" else ax.set_yscale)("log")
        out.append(bool(use))
    return out


def _plain_colorbar(f, mappable, ax, label: str):
    """A colour bar with German thousands separators and at most four ticks.

    matplotlib labels a count colour bar 0, 20000, 40000, 60000 -- unseparated
    digits, and as many ticks as it likes. Both are banned on these charts.
    """
    cb = f.colorbar(mappable, ax=ax, pad=0.02)
    cb.set_label(label)
    if isinstance(getattr(mappable, "norm", None), mcolors.LogNorm):
        # A log colour bar over six decades places six ticks, and the acceptance
        # check counts a colour bar's axis like any other. Thin to every second
        # decade where that would go over.
        lo, hi = mappable.get_clim()
        dec = int(np.log10(max(hi, 1)) - np.log10(max(lo, 1))) + 1
        cb.locator = mticker.LogLocator(base=10.0 ** max(1, -(-dec // 5)),
                                        subs=(1.0,), numticks=6)
    else:
        cb.locator = mticker.MaxNLocator(nbins=4)
    cb.formatter = mticker.FuncFormatter(lambda v, _p: dk.num(v))
    cb.update_ticks()
    cb.ax.tick_params(labelsize=10)
    return cb


def r_hexbin(env, p: pd.DataFrame) -> Path:
    """Two continuous variables, more than 500 points."""
    x = p["x"].to_numpy(dtype="float64")
    y = p["y"].to_numpy(dtype="float64")
    f, ax = dk.simple_fig(7.5, 5.0)
    lx, ly = _log_axes(ax, x, y)
    keep = np.isfinite(x) & np.isfinite(y)
    if lx:
        keep &= x > 0
    if ly:
        keep &= y > 0
    x, y = x[keep], y[keep]
    dropped = 0
    if not lx:
        x, y, dropped = _trim_pair(x, y, axis=0)
    if not ly:
        x, y, d2 = _trim_pair(x, y, axis=1)
        dropped += d2
    # Counts per cell span four orders of magnitude here (one comment in the
    # sparse corners, 100,000 in the dense one), so a linear colour ramp paints
    # the whole chart the same dark blue and hides every bit of structure. The
    # colour bar is labelled with what its steps do, so the scale is not a trick.
    hb = ax.hexbin(x, y, gridsize=34, cmap=dk.SEQ, mincnt=1, linewidths=0,
                   norm=mcolors.LogNorm(),
                   xscale="log" if lx else "linear",
                   yscale="log" if ly else "linear")
    cb = _plain_colorbar(f, hb, ax, f"{_entity(env)} an dieser Stelle")
    cb.set_label(f"{_entity(env)} an dieser Stelle (jede Stufe x10)")
    xn, yn = _pair_names(env)
    (dk.log_label(ax, "x", xn) if lx else ax.set_xlabel(xn))
    (dk.log_label(ax, "y", yn) if ly else _ylabel(ax, yn))
    dk.plain_ticks(ax, axis="x", kind="log" if lx else "linear", nticks=5,
                   decimals=0 if lx else _dec_axis(ax, "x"))
    dk.plain_ticks(ax, axis="y", kind="log" if ly else "linear", nticks=5,
                   decimals=0 if ly else _dec_axis(ax, "y"))
    _title(ax, env, "hexbin")
    ref = (env.ref or {}).get("p50")
    if env.level != "global" and ref is not None and np.isfinite(ref):
        dk.refline(ax, ref, _ref_note(env, ref), axis="y", where=0.02)
    claim = _dense_claim(env, hb, xn, yn, dropped)
    dk.callout(ax, claim, width=44, xytext=(0.03, 0.96), ha="left", va="top",
               shade=True)
    return emit(f, env, len(x), claim)


def _trim_pair(x, y, axis=0):
    """Drop the far 0.5 % of one side, so the cloud is not a dot in a corner."""
    v = x if axis == 0 else y
    if v.size < 200:
        return x, y, 0
    hi = float(np.percentile(v, 99.5))
    keep = v <= hi
    if keep.all() or keep.sum() < 0.9 * v.size:
        return x, y, 0
    return x[keep], y[keep], int((~keep).sum())


def _dense_claim(env, hb, xn, yn, dropped) -> str:
    """Where the cloud is thickest -- the one thing a hexbin is for."""
    counts = hb.get_array()
    offs = hb.get_offsets()
    tail = (f" {dk.num(dropped)} liegen außerhalb des Bildbereichs."
            if dropped else "")
    if counts is None or len(counts) == 0:
        return f"{dk.num(len(offs))} {_entity(env)}.{tail}"
    i = int(np.argmax(counts))
    px, py = float(offs[i][0]), float(offs[i][1])
    return (f"Am dichtesten bei {dk.num(px)} {xn.split(' (')[0]} und "
            f"{dk.num(py)} {yn.split(' (')[0]}: {dk.num(float(counts[i]))} "
            f"{_entity(env)}.{tail}")


def r_scatter(env, p: pd.DataFrame) -> Path:
    """Two continuous variables, 500 points or fewer."""
    x = p["x"].to_numpy(dtype="float64")
    y = p["y"].to_numpy(dtype="float64")
    f, ax = dk.simple_fig(7.5, 4.8)
    lx, ly = _log_axes(ax, x, y)
    ax.scatter(x, y, s=26, color=dk.SERIES_ALLPAIRS[0], alpha=0.8,
               edgecolors="none")
    xn, yn = _pair_names(env)
    (dk.log_label(ax, "x", xn) if lx else ax.set_xlabel(xn))
    (dk.log_label(ax, "y", yn) if ly else _ylabel(ax, yn))
    dk.plain_ticks(ax, axis="x", kind="log" if lx else "linear", nticks=5,
                   decimals=0 if lx else _dec_axis(ax, "x"))
    dk.plain_ticks(ax, axis="y", kind="log" if ly else "linear", nticks=5,
                   decimals=0 if ly else _dec_axis(ax, "y"))
    _title(ax, env, "scatter")
    p50 = float(np.median(y))
    ref = (env.ref or {}).get("p50")
    dk.refline(ax, ref if (env.level != "global" and ref is not None
                           and np.isfinite(ref)) else p50,
               _ref_note(env, ref) if (env.level != "global" and ref is not None)
               else f"Mitte: {dk.num(p50)}", axis="y")
    claim = (f"{dk.num(len(x))} {_entity(env)}; in der Mitte "
             f"{dk.num(p50)} auf der Hochachse.")
    dk.callout(ax, claim, width=30, avoid=(x, y))
    return emit(f, env, len(x), claim)


def _pair_names(env) -> tuple[str, str]:
    """German names for the two axes of a pair metric.

    The label is written as "A und B zusammen", so the two halves are split back
    out; where it is not, both axes fall back to the whole label rather than
    inventing a name for a quantity nobody named.
    """
    ax_names = getattr(env.spec, "axes", None)
    if ax_names:
        return str(ax_names[0]), str(ax_names[1])
    lab = env.spec.label
    for sep in (" und ", " gegen "):
        if sep in lab:
            a, b = lab.split(sep, 1)
            return a.strip(), b.replace("zusammen", "").strip()
    return lab, lab


# ================================================================= 13. heatmap

def r_heatmap(env, p: pd.DataFrame) -> Path:
    """Two categorical dimensions, <= 7 rows and <= 8 column ticks."""
    tab = p.pivot_table(index="a", columns="b", aggfunc="size", fill_value=0,
                        observed=False)
    # Trimming has to preserve each axis's own order: an ordered weekday index
    # reindexed by "biggest first" reads Freitag, Mittwoch, Donnerstag -- every
    # number right and the picture unreadable.
    if tab.shape[0] > 7:
        keep = set(tab.sum(axis=1).sort_values(ascending=False).head(7).index)
        tab = tab.loc[[i for i in tab.index if i in keep]]
    if tab.shape[1] > 8:
        keep = set(tab.sum(axis=0).sort_values(ascending=False).head(8).index)
        tab = tab[[c for c in tab.columns if c in keep]]
    f, ax = dk.simple_fig(7.5, 4.6)
    im = ax.imshow(tab.to_numpy(), cmap=dk.SEQ, aspect="auto")
    _plain_colorbar(f, im, ax, _entity(env))
    ax.set_xticks(np.arange(tab.shape[1]))
    ax.set_xticklabels([str(c)[:10] for c in tab.columns], fontsize=10)
    ax.set_yticks(np.arange(tab.shape[0]))
    ax.set_yticklabels([str(r)[:12] for r in tab.index])
    ax.grid(visible=False)
    _title(ax, env, "heatmap")
    arr = tab.to_numpy()
    ri, ci = np.unravel_index(int(arr.argmax()), arr.shape)
    ref_cell = (env.ref or {}).get("top_cell")
    claim = (f"Am häufigsten: {tab.index[ri]}, {tab.columns[ci]} — "
             f"{dk.num(int(arr.max()))} {_entity(env)}.")
    if env.level != "global" and ref_cell:
        claim += f" Im Gesamtbestand: {ref_cell}."
    dk.callout(ax, claim, width=30, xy=(ci, ri), xytext=(0.02, 0.14),
               ha="left", va="bottom", shade=True)
    return emit(f, env, int(arr.sum()), claim)


# ================================================================ 14. position

def r_position(env, p: pd.DataFrame) -> Path:
    """A place inside a video, over 0..100 % of the runtime -- never milliseconds.

    Three pictures, one per payload shape:

    * `profile` (a value at each position: a replay curve, a speaking-rate curve)
      is averaged per 5 % slice.
    * `positions` with many events (every sponsor block in a channel) is drawn as
      the SHARE of events per slice. Raw counts were the first version, and a
      channel's 20 blocks against the corpus's 1,013 put the reference curve fifty
      times off the channel's scale.
    * `positions` in ONE video -- one to three blocks -- is drawn as bands where
      the blocks sit, against the channel's typical starting point. A 20-slice
      curve of a single event is a spike, not a distribution.
    """
    has_val = "value" in p.columns
    if not has_val and env.level == "video":
        return _position_bands(env, p)

    edges = np.linspace(0, 100, POS_BINS + 1)
    mid = (edges[:-1] + edges[1:]) / 2
    pos = np.clip(p["pos"].to_numpy(dtype="float64"), 0, 100)
    idx = np.clip(np.digitize(pos, edges) - 1, 0, POS_BINS - 1)
    if has_val:
        val = p["value"].to_numpy(dtype="float64")
        y = np.array([val[idx == i].mean() if (idx == i).any() else np.nan
                      for i in range(POS_BINS)])
        ylab = _u(env.spec)
    else:
        w = (p["w"].to_numpy(dtype="float64") if "w" in p.columns
             else np.ones_like(pos))
        tot = float(w.sum()) or 1.0
        y = np.array([w[idx == i].sum() for i in range(POS_BINS)]) / tot
        ylab = f"Anteil der {_entity(env)} je 5 % der Laufzeit"

    f, ax = dk.simple_fig(7.5, 4.4)
    ax.fill_between(mid, 0, y, color=dk.SERIES[0], alpha=0.3)
    ax.plot(mid, y, color=dk.SERIES[0])
    ax.set_xlabel("Stelle im Video (Prozent der Laufzeit)")
    _ylabel(ax, ylab, 30)
    ax.set_xlim(0, 100)
    refc = (env.ref or {}).get("curve")
    ry = None
    if env.level != "global" and refc:
        ry = np.array(refc, dtype="float64")
        if ry.size != y.size:
            ry = None
    top = float(np.nanmax(y))
    if ry is not None and np.isfinite(ry).any():
        top = max(top, float(np.nanmax(ry)))
    ax.set_ylim(0, max(top * 1.3, 1e-9))
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.xaxis.set_major_formatter(
        mticker.FuncFormatter(lambda v, _p: dk.num(v) + " %"))
    if has_val:
        dk.plain_ticks(ax, axis="y", kind="linear", nticks=5,
                       decimals=_dec_axis(ax, "y"))
    else:
        dk.plain_ticks(ax, axis="y", kind="pct", nticks=5, decimals=0)
    _title(ax, env, "position")

    if ry is not None:
        dk.hint(ax, ax.plot(mid, ry, color=dk.INK3, lw=1.4, ls="--")[0])
        k = int(np.nanargmax(ry))
        dk.hint(ax, ax.annotate(_parent(env), xy=(mid[k], ry[k]), xytext=(6, 4),
                                textcoords="offset points", color=dk.INK3,
                                fontsize=10, ha="left"))
    if has_val and ry is not None:
        half = POS_BINS // 2
        claim = (f"Bei der Hälfte der Laufzeit: {dk.num(float(y[half]))} — "
                 f"{_parent(env)}: {dk.num(float(ry[half]))}.")
    elif has_val:
        peak = int(np.nanargmax(y))
        claim = (f"Der höchste Wert liegt bei {dk.num(mid[peak])} % der "
                 f"Laufzeit ({dk.num(float(y[peak]))}).")
    else:
        peak = int(np.nanargmax(y))
        claim = (f"Die meisten {_entity(env)} beginnen bei {dk.num(mid[peak])} % "
                 f"der Laufzeit ({dk.pct(float(y[peak]))} von allen).")
        if ry is not None:
            rpeak = int(np.nanargmax(ry))
            claim += f" {_parent(env)}: bei {dk.num(mid[rpeak])} %."
    dk.callout(ax, claim, width=34, avoid=(mid, np.nan_to_num(y)))
    n = int(p.index.nunique()) if has_val else len(p)
    return emit(f, env, n, claim)


def _position_bands(env, p: pd.DataFrame) -> Path:
    """The blocks of ONE video, as bands over its runtime.

    `end` is NULL for blocks found in the subtitle text (it gives a start, not an
    end), and those are drawn as a single line at the start rather than as a band
    of a guessed width -- the brief bans filled-in data.
    """
    starts = p["pos"].to_numpy(dtype="float64")
    ends = (p["end"].to_numpy(dtype="float64") if "end" in p.columns
            else np.full_like(starts, np.nan))
    f, ax = dk.simple_fig(7.5, 3.4)
    # Bands fill only the lower 60 % of the axes. The upper band is reserved for
    # the callout, which otherwise sat on top of the first block and hid it.
    BAND = 0.6
    for st, en in zip(starts, ends):
        if np.isfinite(en) and en > st:
            ax.axvspan(st, en, ymin=0, ymax=BAND, color=dk.SERIES[0], alpha=0.55,
                       lw=0)
        else:
            ax.axvline(st, ymin=0, ymax=BAND, color=dk.SERIES[0], lw=3)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 1)
    ax.set_yticks([])
    ax.set_xlabel("Stelle im Video (Prozent der Laufzeit)")
    dk.plain_ticks(ax, axis="x", kind="linear", nticks=5, decimals=0)
    ax.xaxis.set_major_formatter(
        mticker.FuncFormatter(lambda v, _p: dk.num(v) + " %"))
    ax.grid(axis="y", visible=False)
    _title(ax, env, "position")
    ref = (env.ref or {}).get("p50")
    first = float(np.nanmin(starts))
    n = len(starts)
    word = "Werbeblock" if n == 1 else f"{n} Werbeblöcke"
    if ref is not None and np.isfinite(ref):
        dk.refline(ax, ref, f"üblicher Beginn in diesem Kanal: {dk.num(ref)} %",
                   axis="x", where=0.62)
        claim = (f"{word}, der erste bei {dk.num(first)} % der Laufzeit — "
                 f"in diesem Kanal üblicherweise bei {dk.num(ref)} %.")
    else:
        claim = f"{word}, der erste bei {dk.num(first)} % der Laufzeit."
    dk.callout(ax, claim, width=46, xytext=(0.01, 0.97), ha="left", va="top",
               shade=True)
    return emit(f, env, n, claim)


# ================================================================== dispatch

RENDERERS = {
    "hist": r_hist, "rate_hist": r_rate_hist, "ccdf": r_ccdf,
    "ecdf_groups": r_ecdf_groups, "bars": r_bars, "share_bar": r_share_bar,
    "ranked_strings": r_ranked_strings, "timeline": r_timeline,
    "stacked_area": r_stacked_area, "trajectory": r_trajectory,
    "hexbin": r_hexbin, "scatter": r_scatter, "heatmap": r_heatmap,
    "position": r_position,
}


def render(form: str, env: Env, payload: pd.DataFrame) -> Path:
    fn = RENDERERS.get(form)
    if fn is None:
        raise KeyError(f"no renderer for form {form!r} (metric {env.spec.id})")
    return fn(env, payload)


# ============================================ the reference the children carry

def reference(form: str, payload: pd.DataFrame) -> dict:
    """The parent level's summary, as the child chart's one labelled line.

    Computed once from the corpus payload and written to
    data-snapshot/cx-cache/corpus_refs.json, so that 95 and 98 draw exactly the
    same reference the corpus chart was drawn from rather than re-deriving it.
    """
    out: dict = {}
    if payload is None or len(payload) == 0:
        return out
    if "value" in payload.columns and form in (
            "hist", "rate_hist", "ccdf", "hexbin", "scatter", "trajectory",
            "bars", "ecdf_groups"):
        v = pd.to_numeric(payload["value"], errors="coerce").dropna()
        if len(v):
            out["p50"] = float(v.median())
    if form in ("hexbin", "scatter") and "y" in payload.columns:
        y = pd.to_numeric(payload["y"], errors="coerce").dropna()
        if len(y):
            out["p50"] = float(y.median())
    if "cat" in payload.columns and form in ("bars", "share_bar", "stacked_area"):
        vc = payload["cat"].value_counts()
        tot = int(vc.sum())
        if tot:
            out["top_cat"] = str(vc.index[0])
            out["top_share"] = float(vc.iloc[0] / tot)
            out["shares"] = {str(k): float(n / tot) for k, n in vc.head(8).items()}
    if form == "bars" and "value" in payload.columns:
        vc = pd.Series(payload["value"].to_numpy()).value_counts()
        tot = int(vc.sum())
        if tot:
            out["top_cat"] = dk.num(vc.index[0])
            out["top_share"] = float(vc.iloc[0] / tot)
    if form == "ranked_strings" and "s" in payload.columns:
        agg = payload.groupby("s")["n"].sum().sort_values(ascending=False)
        if len(agg):
            out["top_string"] = str(agg.index[0])
    if form == "timeline" and "t" in payload.columns:
        t = pd.to_datetime(payload["t"], utc=True)
        freq, _ = _bucket(t.dt.tz_localize(None))
        pf = {"D": "D", "W": "W", "ME": "M"}[freq]
        counts = t.dt.tz_localize(None).dt.to_period(pf).value_counts()
        n_ch = max(int(payload["channel_id"].nunique()), 1)
        if len(counts):
            out["mean_per_bucket"] = float(counts.mean() / n_ch)
    if form == "heatmap" and {"a", "b"} <= set(payload.columns):
        tab = payload.pivot_table(index="a", columns="b", aggfunc="size",
                                  fill_value=0)
        arr = tab.to_numpy()
        if arr.size:
            ri, ci = np.unravel_index(int(arr.argmax()), arr.shape)
            out["top_cell"] = f"{tab.index[ri]}, {tab.columns[ci]}"
    if form == "position":
        edges = np.linspace(0, 100, POS_BINS + 1)
        pos = np.clip(pd.to_numeric(payload["pos"], errors="coerce")
                      .fillna(0).to_numpy(dtype="float64"), 0, 100)
        idx = np.clip(np.digitize(pos, edges) - 1, 0, POS_BINS - 1)
        if "value" in payload.columns:
            val = pd.to_numeric(payload["value"], errors="coerce").to_numpy()
            out["curve"] = [float(val[idx == i].mean()) if (idx == i).any()
                            else float("nan") for i in range(POS_BINS)]
        else:
            w = (pd.to_numeric(payload["w"], errors="coerce").fillna(1)
                 .to_numpy() if "w" in payload.columns else np.ones_like(pos))
            tot = float(w.sum()) or 1.0
            # Shares, not counts, so a channel's 20 blocks and the corpus's
            # 1,013 draw on the same scale.
            out["curve"] = [float(w[idx == i].sum()) / tot
                            for i in range(POS_BINS)]
            out["p50"] = float(np.median(pos)) if pos.size else float("nan")
    return out
