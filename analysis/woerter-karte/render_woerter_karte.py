"""Wörter-Karte — a Spiegel-Mining-style poster of the Datenkrake keyword graph.

Input : data/keyword-graph-<date>.json  (the `keywords` row of analysis_network,
        exactly what /netzwerk/woerter renders: terms, positions, edges, weights)
Output: out/woerter-karte.png            full poster, white
        out/woerter-karte-dunkel.png     same map, dark background
        out/woerter-karte-preview.png    2000 px preview (also a -dunkel-preview)
        out/detail-*.png                 zoomed views around the largest words, same scale
        out/woerter-karte.gexf           Gephi file with positions, sizes, colours
        out/gruppen.md                   the colour groups and their top words
        out/knoten.csv                   one row per word (x, y, size, group)

What the map encodes
  node size  = importance = sqrt(document frequency * connectivity)
  label size = follows node size
  colour     = Louvain topic group (weighted, resolution 1.0)
  edge       = two words co-occur in the same title/transcript/comment,
               curved, coloured like the source word, opacity = link strength

Layout: ForceAtlas2 (LinLog, gravity) started from the stored positions, then a
label-adjust pass that moves nodes until no node circle and no label box
overlaps any other (Gephi's "Label Adjust" idea, done here in numpy).

Run:  .venv-analysis/Scripts/python.exe analysis/woerter-karte/render_woerter_karte.py [scale]
      scale = output px per layout px (default 3 -> 27000 px poster; 1 -> 9000 px)
"""
from __future__ import annotations

import csv
import json
import math
import sys
import time
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import networkx as nx  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.collections import PathCollection  # noqa: E402
from matplotlib.font_manager import FontProperties  # noqa: E402
from matplotlib.path import Path as MPath  # noqa: E402
from matplotlib.patheffects import withStroke  # noqa: E402
from PIL import Image, ImageFont, PngImagePlugin  # noqa: E402

HERE = Path(__file__).resolve().parent
DATA = HERE / "data" / "keyword-graph-2026-09-12.json"
OUT = HERE / "out"
OUT.mkdir(exist_ok=True)

# ------------------------------------------------------------------ parameters
CANVAS = 9000  # px, square poster
MARGIN = 260  # px kept free around the map
R_MIN, R_MAX = 2.5, 100.0  # node radius in px
FS_MIN, FS_MAX = 8.0, 160.0  # label font size in px
LABEL_PAD = 4.0  # px of air around every label box
RESOLUTION = 1.0  # Louvain resolution (1.0 -> ~15 groups on this graph)
MIN_GROUP = 15  # smaller groups are painted grey ("sonstige")
FA2_ITERS = 400
SEED = 7
EDGE_BEND = 0.20  # curvature: control-point offset as a fraction of edge length
SCALE = 3.0  # output px per layout px: 3 -> 27000 x 27000 poster (override: first CLI argument)

FONT_CANDIDATES = [
    Path("C:/Windows/Fonts/segoeuisl.ttf"),  # Segoe UI Semilight — closest to Open Sans Light
    Path("C:/Windows/Fonts/segoeui.ttf"),
    Path(matplotlib.get_data_path()) / "fonts" / "ttf" / "DejaVuSans.ttf",
]
FONT = next(p for p in FONT_CANDIDATES if p.exists())

# Spiegel-Mining-like group colours, assigned in order of group size.
PALETTE = [
    "#e0362c",  # red
    "#35b24a",  # green
    "#2f6fd6",  # blue
    "#8e44ad",  # purple
    "#f39c12",  # orange
    "#17a2b8",  # teal
    "#8d6e63",  # brown
    "#e91e63",  # pink
    "#7cb518",  # lime
    "#1f4e79",  # navy
    "#c0392b",  # dark red
    "#0f9d8a",  # sea green
    "#a65f00",  # ochre
    "#6c5ce7",  # violet
]
GREY = "#8a8a8a"

THEMES = {
    "hell": dict(bg="#ffffff", label="#222222", halo="#ffffff", edge_alpha=(0.16, 0.55), node_alpha=0.95),
    "dunkel": dict(bg="#101010", label="#ececec", halo="#101010", edge_alpha=(0.18, 0.60), node_alpha=0.95),
}


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


# ------------------------------------------------------------------ load graph
def load() -> tuple[dict, nx.Graph]:
    raw = json.loads(DATA.read_text(encoding="utf-8"))
    # Isolated words (no link survived the backbone filter) have no place on a
    # connection map and break the force layout, so compact them away first.
    n0 = raw["count"]
    linked = np.zeros(n0, dtype=bool)
    for a, b in zip(raw["es"], raw["et"]):
        if a != b:
            linked[a] = linked[b] = True
    remap = -np.ones(n0, dtype=int)
    remap[linked] = np.arange(int(linked.sum()))
    g = {
        "count": int(linked.sum()),
        "terms": [t for t, k in zip(raw["terms"], linked) if k],
        "n": [v for v, k in zip(raw["n"], linked) if k],
        "xs": [v for v, k in zip(raw["xs"], linked) if k],
        "ys": [v for v, k in zip(raw["ys"], linked) if k],
        "generatedAt": raw.get("generatedAt"),
    }
    G = nx.Graph()
    G.add_nodes_from(range(g["count"]))
    for a, b, w in zip(raw["es"], raw["et"], raw["ew"]):
        if a == b:
            continue
        a, b = int(remap[a]), int(remap[b])
        if G.has_edge(a, b):
            G[a][b]["weight"] = max(G[a][b]["weight"], float(w))
        else:
            G.add_edge(a, b, weight=float(w))
    if n0 != g["count"]:
        log(f"dropped {n0 - g['count']} isolated words")
    return g, G


def display_term(t: str) -> str:
    """Spiegel-style lowercase labels; short all-caps acronyms (HA, KNX, PV) stay."""
    if t.isupper() and len(t) <= 5:
        return t
    return t.lower()


# ------------------------------------------------------------------ groups
def communities(G: nx.Graph) -> tuple[np.ndarray, list[list[int]]]:
    cs = nx.community.louvain_communities(G, weight="weight", resolution=RESOLUTION, seed=SEED)
    cs = sorted((sorted(c) for c in cs), key=len, reverse=True)
    grp = np.full(G.number_of_nodes(), -1, dtype=int)
    for k, c in enumerate(cs):
        for i in c:
            grp[i] = k
    return grp, cs


def group_colour(k: int, size: int) -> str:
    if size < MIN_GROUP or k >= len(PALETTE):
        return GREY
    return PALETTE[k]


# ------------------------------------------------------------------ layout
def layout(G: nx.Graph, g: dict) -> np.ndarray:
    n = G.number_of_nodes()
    rng = np.random.default_rng(SEED)
    P0 = np.c_[g["xs"], g["ys"]].astype(float) + rng.normal(0, 0.5, (n, 2))  # jitter: no two words coincide
    pos0 = {i: P0[i].copy() for i in range(n)}
    log(f"ForceAtlas2 {FA2_ITERS} iterations …")
    pos = nx.forceatlas2_layout(
        G,
        pos=pos0,
        max_iter=FA2_ITERS,
        weight="weight",
        linlog=True,
        gravity=1.0,
        strong_gravity=False,
        scaling_ratio=2.0,
        jitter_tolerance=1.0,
        seed=SEED,
    )
    P = np.array([pos[i] for i in range(n)], dtype=float)
    if not np.isfinite(P).all():
        sys.exit("ForceAtlas2 produced non-finite positions")
    return P


def fit_to_canvas(P: np.ndarray) -> np.ndarray:
    lo = P.min(axis=0)
    hi = P.max(axis=0)
    span = (hi - lo).max()
    Q = (P - lo) / span  # 0..1, aspect preserved
    inner = CANVAS - 2 * MARGIN
    Q = Q * inner
    # centre the shorter axis
    extent = (hi - lo) / span * inner
    Q += MARGIN + (inner - extent) / 2
    return Q


# ------------------------------------------------------------------ sizes / labels
def importance(G: nx.Graph, g: dict) -> np.ndarray:
    n = np.array(g["n"], dtype=float)  # document frequency
    deg = np.array([G.degree(i, weight="weight") for i in range(G.number_of_nodes())], dtype=float)
    deg = np.maximum(deg, 1.0)
    return np.sqrt(n * deg)


def radii(score: np.ndarray) -> np.ndarray:
    s = (score - score.min()) / (score.max() - score.min() + 1e-9)
    return R_MIN + (R_MAX - R_MIN) * s  # linear: the top words dominate, the tail stays small


def font_sizes(r: np.ndarray) -> np.ndarray:
    t = (r - R_MIN) / (R_MAX - R_MIN)
    return FS_MIN + (FS_MAX - FS_MIN) * t


_font_cache: dict[int, ImageFont.FreeTypeFont] = {}


def text_box(label: str, fs: float) -> tuple[float, float]:
    """(width, height) in px of the label at font size fs, measured with the real font."""
    key = int(round(fs))
    f = _font_cache.get(key)
    if f is None:
        f = ImageFont.truetype(str(FONT), key)
        _font_cache[key] = f
    l, t, rgt, b = f.getbbox(label)
    return float(rgt - l), float(b - t)


# ------------------------------------------------------------------ overlap removal
def remove_overlaps(P: np.ndarray, hw: np.ndarray, hh: np.ndarray, mass: np.ndarray, max_rounds: int = 2000) -> np.ndarray:
    """Push nodes apart until no two boxes (label ∪ circle, padded) intersect.

    Boxes are axis-aligned and centred on the node. Each round finds all overlapping
    pairs on a uniform grid, moves both nodes along the vector between their centres
    (heavier = bigger node moves less) by just enough to separate, and clamps to the
    canvas. Converges in a few hundred rounds for this graph.
    """
    P = P.copy()
    n = len(P)
    cell = float(max(64.0, np.median(hw) * 2))
    lo, hi = MARGIN * 0.5, CANVAS - MARGIN * 0.5
    rng = np.random.default_rng(SEED)
    inv_mass = 1.0 / mass
    for rnd in range(max_rounds):
        # grid bucketing
        x0 = ((P[:, 0] - hw) / cell).astype(int)
        x1 = ((P[:, 0] + hw) / cell).astype(int)
        y0 = ((P[:, 1] - hh) / cell).astype(int)
        y1 = ((P[:, 1] + hh) / cell).astype(int)
        buckets: dict[tuple[int, int], list[int]] = {}
        for i in range(n):
            for cx in range(x0[i], x1[i] + 1):
                for cy in range(y0[i], y1[i] + 1):
                    buckets.setdefault((cx, cy), []).append(i)
        pairs = set()
        for members in buckets.values():
            if len(members) < 2:
                continue
            m = np.array(members)
            dx = np.abs(P[m, 0][:, None] - P[m, 0][None, :])
            dy = np.abs(P[m, 1][:, None] - P[m, 1][None, :])
            ox = (hw[m][:, None] + hw[m][None, :]) - dx
            oy = (hh[m][:, None] + hh[m][None, :]) - dy
            ii, jj = np.where((ox > 0) & (oy > 0))
            for a, b in zip(ii, jj):
                if a < b:
                    pairs.add((int(m[a]), int(m[b])))
        if not pairs:
            log(f"  overlap removal converged after {rnd} rounds")
            return P
        A = np.fromiter((p[0] for p in pairs), dtype=int, count=len(pairs))
        B = np.fromiter((p[1] for p in pairs), dtype=int, count=len(pairs))
        d = P[B] - P[A]
        dist = np.hypot(d[:, 0], d[:, 1])
        zero = dist < 1e-6
        if zero.any():
            ang = rng.uniform(0, 2 * math.pi, zero.sum())
            d[zero] = np.c_[np.cos(ang), np.sin(ang)]
            dist[zero] = 1.0
        u = d / dist[:, None]
        ox = (hw[A] + hw[B]) - np.abs(d[:, 0])
        oy = (hh[A] + hh[B]) - np.abs(d[:, 1])
        # distance to travel along u so that the boxes separate on the easier axis
        with np.errstate(divide="ignore"):
            tx = np.where(np.abs(u[:, 0]) > 1e-6, ox / np.abs(u[:, 0]), np.inf)
            ty = np.where(np.abs(u[:, 1]) > 1e-6, oy / np.abs(u[:, 1]), np.inf)
        t = np.minimum(tx, ty) + 1.0
        t = np.minimum(t, 400.0)
        wa = inv_mass[A] / (inv_mass[A] + inv_mass[B])
        wb = 1.0 - wa
        step = 0.55 if rnd < 200 else 0.8
        disp = np.zeros_like(P)
        np.add.at(disp, A, -(u * (t * wa * step)[:, None]))
        np.add.at(disp, B, u * (t * wb * step)[:, None])
        P += disp
        P[:, 0] = np.clip(P[:, 0], lo + hw, hi - hw)
        P[:, 1] = np.clip(P[:, 1], lo + hh, hi - hh)
        if rnd % 100 == 0:
            log(f"  round {rnd}: {len(pairs)} overlapping pairs")
    log("  overlap removal hit the round limit")
    return P


def count_overlaps(P: np.ndarray, hw: np.ndarray, hh: np.ndarray) -> int:
    n = len(P)
    cnt = 0
    for i in range(n):
        dx = np.abs(P[i + 1 :, 0] - P[i, 0])
        dy = np.abs(P[i + 1 :, 1] - P[i, 1])
        cnt += int(np.sum(((hw[i] + hw[i + 1 :]) > dx) & ((hh[i] + hh[i + 1 :]) > dy)))
    return cnt


# ------------------------------------------------------------------ rendering
def bezier_path(p0: np.ndarray, p1: np.ndarray, bend: float) -> MPath:
    mid = (p0 + p1) / 2
    d = p1 - p0
    perp = np.array([-d[1], d[0]])
    c = mid + perp * bend
    return MPath([p0, c, p1], [MPath.MOVETO, MPath.CURVE3, MPath.CURVE3])


def hex_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def render_region(
    theme: str,
    region: tuple[float, float, float, float],
    scale: float,
    P: np.ndarray,
    r: np.ndarray,
    fs: np.ndarray,
    labels: list[str],
    colours: list[str],
    edges: list[tuple[int, int, float]],
    hw: np.ndarray,
    hh: np.ndarray,
) -> Image.Image:
    """Rasterise one rectangle (x0, y0, x1, y1) of the layout at `scale` px per layout px.

    Everything is drawn in layout units; only stroke widths and font sizes are
    multiplied by the scale. Words and links that cannot touch the rectangle are
    skipped, so a small tile costs a small fraction of the full map.
    """
    th = THEMES[theme]
    x0, y0, x1, y1 = region
    w_px = int(round((x1 - x0) * scale))
    h_px = int(round((y1 - y0) * scale))
    fig = plt.figure(figsize=(w_px / 72, h_px / 72), dpi=72)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(x0, x1)
    ax.set_ylim(y1, y0)  # y grows downwards like the stored layout
    ax.set_axis_off()
    fig.patch.set_facecolor(th["bg"])
    ax.set_facecolor(th["bg"])

    # edges: a quadratic curve stays inside the hull of its endpoints and control point
    wmax = max(w for _, _, w in edges)
    a_lo, a_hi = th["edge_alpha"]
    paths, ecols, lws = [], [], []
    for a, b, w in edges:
        pa, pb = P[a], P[b]
        d = pb - pa
        c = (pa + pb) / 2 + np.array([-d[1], d[0]]) * EDGE_BEND
        xs = (pa[0], pb[0], c[0])
        ys = (pa[1], pb[1], c[1])
        if max(xs) < x0 - 4 or min(xs) > x1 + 4 or max(ys) < y0 - 4 or min(ys) > y1 + 4:
            continue
        t = math.sqrt(w / wmax)
        paths.append(MPath([pa, c, pb], [MPath.MOVETO, MPath.CURVE3, MPath.CURVE3]))
        ca, cb = hex_rgb(colours[a]), hex_rgb(colours[b])
        col = ca if colours[a] == colours[b] else tuple((x + y) / 2 for x, y in zip(ca, cb))
        ecols.append((*col, a_lo + (a_hi - a_lo) * t))
        lws.append((1.0 + 3.2 * t) * scale)
    if paths:
        pc = PathCollection(paths, facecolors="none", edgecolors=ecols, linewidths=lws, capstyle="round")
        pc.set_zorder(1)
        ax.add_collection(pc)

    # nodes and labels that touch the region
    vis = np.where((P[:, 0] + hw >= x0) & (P[:, 0] - hw <= x1) & (P[:, 1] + hh >= y0) & (P[:, 1] - hh <= y1))[0]
    from matplotlib.collections import EllipseCollection

    if len(vis):
        ec = EllipseCollection(
            widths=2 * r[vis],
            heights=2 * r[vis],
            angles=np.zeros(len(vis)),
            units="xy",
            offsets=P[vis],
            transOffset=ax.transData,
            facecolors=[(*hex_rgb(colours[i]), th["node_alpha"]) for i in vis],
            edgecolors="none",
        )
        ec.set_zorder(2)
        ax.add_collection(ec)

    fp = FontProperties(fname=str(FONT))
    for i in vis[np.argsort(r[vis])]:  # largest last so they sit on top
        ax.text(
            P[i, 0],
            P[i, 1],
            labels[i],
            fontproperties=fp,
            fontsize=fs[i] * scale,
            color=th["label"],
            ha="center",
            va="center",
            zorder=3,
            clip_on=True,
            path_effects=[withStroke(linewidth=max(1.0, fs[i] * 0.035) * scale, foreground=th["halo"], alpha=0.6)],
        )

    fig.canvas.draw()
    buf = np.asarray(fig.canvas.buffer_rgba())[:, :, :3].copy()
    plt.close(fig)
    return Image.fromarray(buf, "RGB")


def save_png(im: Image.Image, out_png: Path, meta: dict[str, str]) -> None:
    info = PngImagePlugin.PngInfo()
    for k, v in meta.items():
        info.add_text(k, v)
    out_png.unlink(missing_ok=True)  # a viewer may still hold the old file; replace, do not truncate
    im.save(out_png, pnginfo=info, optimize=False, compress_level=6)
    log(f"wrote {out_png.name} ({im.size[0]}x{im.size[1]})")


def render_poster(theme: str, out_png: Path, scale: float, tiles: int, meta: dict[str, str], **kw) -> Image.Image:
    """The full map at CANVAS*scale px, rasterised as tiles x tiles pieces and stitched."""
    th = THEMES[theme]
    full = int(round(CANVAS * scale))
    poster = Image.new("RGB", (full, full), th["bg"])
    step = CANVAS / tiles
    for ty in range(tiles):
        for tx in range(tiles):
            region = (tx * step, ty * step, (tx + 1) * step, (ty + 1) * step)
            tile = render_region(theme, region, scale, **kw)
            poster.paste(tile, (int(round(tx * step * scale)), int(round(ty * step * scale))))
            log(f"  {theme} tile {ty * tiles + tx + 1}/{tiles * tiles}")
    save_png(poster, out_png, meta)
    return poster


def details(scale: float, P: np.ndarray, r: np.ndarray, labels: list[str], cs: list[list[int]], **kw) -> None:
    """Zoomed views: 1800x1200 layout px around the biggest word of the four largest groups."""
    done = 0
    w, h = 1800, 1200
    for c in cs:
        if len(c) < MIN_GROUP or done >= 4:
            continue
        i = max(c, key=lambda j: r[j])
        cx, cy = P[i]
        x0 = float(np.clip(cx - w / 2, 0, CANVAS - w))
        y0 = float(np.clip(cy - h / 2, 0, CANVAS - h))
        im = render_region("hell", (x0, y0, x0 + w, y0 + h), scale, P=P, r=r, labels=labels, **kw)
        name = OUT / f"detail-{done + 1}-{labels[i].replace(' ', '_').replace('/', '_')}.png"
        save_png(im, name, {})
        done += 1


# ------------------------------------------------------------------ exports
def write_gexf(P: np.ndarray, r: np.ndarray, labels: list[str], colours: list[str], grp: np.ndarray, score: np.ndarray, g: dict, G: nx.Graph) -> None:
    H = nx.Graph()
    for i in range(len(P)):
        rr, gg, bb = (int(round(x * 255)) for x in hex_rgb(colours[i]))
        H.add_node(
            i,
            label=labels[i],
            term=g["terms"][i],
            gruppe=int(grp[i]),
            dokumente=int(g["n"][i]),
            wichtigkeit=float(round(score[i], 2)),
            viz={
                "position": {"x": float(P[i, 0]), "y": float(CANVAS - P[i, 1]), "z": 0.0},
                "size": float(r[i]),
                "color": {"r": rr, "g": gg, "b": bb, "a": 1.0},
            },
        )
    for a, b, d in G.edges(data=True):
        H.add_edge(a, b, weight=float(d["weight"]))
    nx.write_gexf(H, OUT / "woerter-karte.gexf", encoding="utf-8", prettyprint=False)
    log("wrote woerter-karte.gexf")


def write_tables(P: np.ndarray, r: np.ndarray, labels: list[str], colours: list[str], grp: np.ndarray, cs: list[list[int]], score: np.ndarray, g: dict) -> None:
    with (OUT / "knoten.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["wort", "gruppe", "farbe", "x", "y", "radius", "wichtigkeit", "dokumente"])
        for i in np.argsort(-score):
            w.writerow([labels[i], int(grp[i]), colours[i], round(P[i, 0], 1), round(P[i, 1], 1), round(r[i], 1), round(score[i], 1), g["n"][i]])
    lines = ["# Wörter-Karte: Gruppen", "", "Louvain-Gruppen (resolution %.1f) auf dem Kookkurrenz-Graphen, sortiert nach Größe." % RESOLUTION, "", "| # | Farbe | Wörter | wichtigste Wörter |", "|---|---|---|---|"]
    for k, c in enumerate(cs):
        col = group_colour(k, len(c))
        top = sorted(c, key=lambda i: -score[i])[:10]
        lines.append(f"| {k} | {col} | {len(c)} | {', '.join(labels[i] for i in top)} |")
    (OUT / "gruppen.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    log("wrote gruppen.md, knoten.csv")


# ------------------------------------------------------------------ main
def main() -> None:
    log(f"font: {FONT}")
    g, G = load()
    n = G.number_of_nodes()
    labels = [display_term(t) for t in g["terms"]]
    log(f"graph: {n} words, {G.number_of_edges()} links")

    grp, cs = communities(G)
    colours = [group_colour(int(grp[i]), len(cs[grp[i]])) for i in range(n)]
    log("groups: " + ", ".join(f"{len(c)}" for c in cs))

    score = importance(G, g)
    r = radii(score)
    fs = font_sizes(r)
    top = np.argsort(-score)[:25]
    log("largest words: " + ", ".join(f"{labels[i]}({r[i]:.0f})" for i in top))

    P = fit_to_canvas(layout(G, g))
    np.save(OUT / "_pos_fa2.npy", P)

    # label boxes: union of the circle and the padded text box, centred on the node
    hw = np.zeros(n)
    hh = np.zeros(n)
    for i in range(n):
        tw, thh = text_box(labels[i], fs[i])
        hw[i] = max(r[i], tw / 2 + LABEL_PAD)
        hh[i] = max(r[i], thh / 2 + LABEL_PAD)
    log(f"overlaps before label adjust: {count_overlaps(P, hw, hh)}")
    P = remove_overlaps(P, hw, hh, mass=hw * hh)
    P = fit_to_canvas(P) if (P.min() < MARGIN * 0.5 or P.max() > CANVAS - MARGIN * 0.5) else P
    left = count_overlaps(P, hw, hh)
    log(f"overlaps after label adjust: {left}")
    if left:
        sys.exit("still overlapping — raise max_rounds or the canvas size")

    edges = [(a, b, d["weight"]) for a, b, d in G.edges(data=True)]
    meta = {
        "Title": "Wörter-Karte der Smart-Home-YouTube-Szene",
        "Description": f"{n} Wörter aus Titeln, Transkripten und Kommentaren, verbunden wenn sie im selben Dokument vorkommen. Größe = Bedeutung (Häufigkeit × Vernetzung), Farbe = Themengruppe.",
        "Comment": "Datenkrake, Stand 2026-09-12. Layout: ForceAtlas2 + Label Adjust.",
        "Software": "analysis/woerter-karte/render_woerter_karte.py",
    }
    scale = float(sys.argv[1]) if len(sys.argv) > 1 else SCALE
    tiles = max(1, int(math.ceil(scale)))
    Image.MAX_IMAGE_PIXELS = None  # the stitched poster is far beyond Pillow's bomb guard
    kw = dict(P=P, r=r, fs=fs, labels=labels, colours=colours, edges=edges, hw=hw, hh=hh)
    for theme, name in (("hell", "woerter-karte.png"), ("dunkel", "woerter-karte-dunkel.png")):
        poster = render_poster(theme, OUT / name, scale, tiles, meta, **kw)
        prev = poster.copy()
        prev.thumbnail((2000, 2000), Image.LANCZOS)
        prev.save(OUT / name.replace(".png", "-preview.png"))
        log(f"wrote {name.replace('.png', '-preview.png')}")
        del poster, prev
    details(scale, cs=cs, **kw)
    write_gexf(P, r, labels, colours, grp, score, g, G)
    write_tables(P, r, labels, colours, grp, cs, score, g)
    (OUT / "_pos_fa2.npy").unlink(missing_ok=True)
    log("done")


if __name__ == "__main__":
    main()
