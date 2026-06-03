#!/usr/bin/env python3
"""Idempotent patch script: wires the /stats endpoint + page into existing files."""
from pathlib import Path

ROOT = Path("/opt/datenkrake")

API_TS = ROOT / "apps/web/src/lib/api.ts"
MAIN_TS = ROOT / "apps/api/src/main.ts"
LAYOUT_TSX = ROOT / "apps/web/src/app/layout.tsx"


def patch_api_ts():
    src = API_TS.read_text()
    if "OverallStats" in src:
        print("api.ts: already has OverallStats")
        return

    type_block = """
export type StatsLorenzPoint = { p: number; q: number };
export type StatsParetoSlice = { topPct: number; shareOfTotal: number; count: number };
export type StatsBenfordDigit = { digit: number; observed: number; observedShare: number; expectedShare: number };
export type StatsSpearmanPair = { a: string; b: string; rho: number; n: number };
export type StatsChannelDist = { channelId: string; title: string | null; videos: number; share: number };
export type StatsZipfTop = { rank: number; freq: number; word: string };
export type StatsHeapsPoint = { tokens: number; unique: number };
export type StatsHistBin = { binStart: number; binEnd: number; count: number };
export type StatsCcdfPoint = { x: number; share: number };
export type StatsHeatCell = { dow: number; hour: number; count: number };
export type StatsScatterVD = { views: number; duration: number; isShort: boolean };
export type StatsScatterVL = { views: number; likes: number };
export type StatsScatterMD = { mtld: number; duration: number };
export type OverallStats = {
  generatedAt: string;
  totals: { channels: number; videos: number; transcripts: number; transcriptsWithText: number; analyzedVideos: number; comments: number; totalViews: number; totalDurationSeconds: number };
  views: {
    n: number; median: number; p90: number; max: number; gini: number;
    lorenz: StatsLorenzPoint[];
    pareto: StatsParetoSlice[];
    benford: { digits: StatsBenfordDigit[]; n: number; chiSquare: number };
    hill: { alpha: number; xmin: number; n: number };
    medianLikesPerView: number;
    ccdf: StatsCcdfPoint[];
    histogram: StatsHistBin[];
  };
  zipf: { exponent: number; r2: number; topN: StatsZipfTop[]; sampleSize: number };
  heaps: { beta: number; k: number; r2: number; points: StatsHeapsPoint[] };
  spearman: { pairs: StatsSpearmanPair[] };
  durations: { n: number; bimodalityCoefficient: number; skewness: number; excessKurtosis: number; meanS: number; medianS: number; stdS: number; histogram: StatsHistBin[] };
  channels: { entropy: number; entropyMax: number; entropyNormalized: number; distribution: StatsChannelDist[] };
  sentiment: { n: number; mean: number; median: number; positivePct: number; negativePct: number; histogram: StatsHistBin[] };
  publishing: { n: number; peakDow: number; peakHour: number; heatmap: StatsHeatCell[] };
  scatter: {
    viewsVsDuration: StatsScatterVD[];
    viewsVsLikes: StatsScatterVL[];
    mtldVsDuration: StatsScatterMD[];
    viewsLikesFit: { slope: number; intercept: number; r2: number };
  };
};

"""
    api_marker = "export const api = {"
    idx = src.index(api_marker)
    src = src[:idx] + type_block + src[idx:]

    # find the closing "};" of the api object: first "};" after the marker
    api_start = src.index(api_marker)
    api_close = src.index("};", api_start)
    method = '  stats: () => get<OverallStats>("/stats"),\n'
    src = src[:api_close] + method + src[api_close:]

    API_TS.write_text(src)
    print("api.ts: types + method added")


def patch_main_ts():
    src = MAIN_TS.read_text()
    if "computeOverallStats" in src:
        print("main.ts: stats already mounted")
        return

    # add import next to other local imports
    import_anchor = 'import { createMetrics } from "./metrics.js";'
    if import_anchor in src:
        src = src.replace(import_anchor, import_anchor + '\nimport { computeOverallStats } from "./stats.js";')
    else:
        src = 'import { computeOverallStats } from "./stats.js";\n' + src

    # add endpoint right before app.listen
    listen = "await app.listen"
    idx = src.index(listen)
    stub = 'app.get("/stats", async () => computeOverallStats(db));\n\n'
    src = src[:idx] + stub + src[idx:]

    MAIN_TS.write_text(src)
    print("main.ts: /stats endpoint added")


def patch_layout_tsx():
    src = LAYOUT_TSX.read_text()
    if '"/stats"' in src:
        print("layout.tsx: already has /stats link")
        return
    marker = '<a href="/changes">Änderungen</a>'
    if marker not in src:
        print("layout.tsx: marker not found, skipping (nav already changed?)")
        return
    src = src.replace(marker, marker + '\n            <a href="/stats">Statistik</a>')
    LAYOUT_TSX.write_text(src)
    print("layout.tsx: nav link added")


if __name__ == "__main__":
    patch_api_ts()
    patch_main_ts()
    patch_layout_tsx()
