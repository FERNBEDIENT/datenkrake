# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/03_replay_aligned.py data/csv-2026-10-30b
# Replay curve ("most replayed", video_heatmap) aligned on ad events, long videos of the 39.
# Events: SponsorBlock sponsor/selfpromo/interaction start and end; transcript phrase hits
# (sponsor opener, like/subscribe reminder in the middle of the video, "nicht gesponsert").
# Per video the score is divided by its mean over markers 2..99 (1 = average moment of this
# video). Expected value at the same position = mean of that normalised score over all long
# heatmap videos at the same marker index (curves fall over a video). Excess = observed - expected.
# Writes the aligned series to ../data/replay_aligned.csv. No LLM data.
import pathlib, sys
import numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect

con = connect(sys.argv[1], scan=True)
OUT = pathlib.Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(exist_ok=True)

hm = con.execute("""
SELECT h.video_id, h.idx, h.start_ms, h.marker_duration_ms, h.score, lv.key, lv.duration_s
FROM heatmap_markers h JOIN lv ON lv.id = h.video_id ORDER BY 1, 2""").df()
norm = hm[hm.idx >= 2].groupby("video_id").score.mean().rename("vmean")
hm = hm.join(norm, on="video_id")
hm = hm[hm.vmean > 0]
hm["ns"] = hm.score / hm.vmean
expected = hm.groupby("idx").ns.mean()          # position baseline
vids = {k: g for k, g in hm.groupby("video_id")}
print("long videos with heatmap:", len(vids), "channels:", hm.key.nunique())

ev = []
sb = con.execute("""
SELECT a.video_id, a.category, a.start_ms / 1000.0 AS s0, a.end_ms / 1000.0 AS s1
FROM ad_segments a JOIN lv ON lv.id = a.video_id WHERE a.source = 'sponsorblock'""").df()
for r in sb.itertuples():
    ev.append((r.video_id, f"sb_{r.category}_start", r.s0))
    ev.append((r.video_id, f"sb_{r.category}_end", r.s1))
ph = con.execute("""
SELECT h.video_id, h.start_s, lv.duration_s, h.sp_open, h.abo, h.no_sp
FROM hits h JOIN lv ON lv.id = h.video_id WHERE h.sp_open OR h.abo OR h.no_sp ORDER BY 1, 2""").df()
for kind, col in (("tr_sponsor_open", "sp_open"), ("tr_abo_mid", "abo"), ("tr_nicht_gesponsert", "no_sp")):
    sub = ph[ph[col]]
    for vid, g in sub.groupby("video_id"):
        last = -1e9
        for r in g.itertuples():
            if r.start_s - last < 30:      # one event per 30 s cluster
                last = r.start_s
                continue
            last = r.start_s
            pos = r.start_s / r.duration_s
            if kind == "tr_abo_mid" and not (0.10 <= pos <= 0.85):
                continue
            ev.append((vid, kind, r.start_s))
            if kind == "tr_sponsor_open":
                break                       # first opener per video only
ev = pd.DataFrame(ev, columns=["video_id", "kind", "t0"])
ev = ev[ev.video_id.isin(vids.keys())]

grid = np.arange(-60, 151, 5)
rows = []
for e in ev.itertuples():
    g = vids[e.video_id]
    st = g.start_ms.values / 1000.0
    du = g.marker_duration_ms.values / 1000.0
    for off in grid:
        t = e.t0 + off
        i = np.searchsorted(st, t, side="right") - 1
        if i < 0 or t >= st[-1] + du[-1]:
            continue
        idx = int(g.idx.values[i])
        rows.append((e.video_id, g.key.values[0], e.kind, off, g.ns.values[i], expected[idx]))
a = pd.DataFrame(rows, columns=["video_id", "key", "kind", "off", "obs", "exp"])
a["excess"] = a.obs - a.exp

# one value per video and offset (videos with several events of a kind are averaged first)
pv = a.groupby(["kind", "key", "video_id", "off"], as_index=False)[["obs", "exp", "excess"]].mean()
ser = pv.groupby(["kind", "off"]).agg(n_videos=("video_id", "nunique"), obs=("obs", "mean"),
                                     exp=("exp", "mean"), excess=("excess", "mean")).reset_index()
ser_wo = pv[pv.key != "spiel_und_zeug"].groupby(["kind", "off"]).agg(
    n_videos=("video_id", "nunique"), obs=("obs", "mean"), exp=("exp", "mean")).reset_index()
ser.to_csv(OUT / "replay_aligned.csv", index=False)
ser_wo.to_csv(OUT / "replay_aligned_ohne_spiel_und_zeug.csv", index=False)


def win(df, lo, hi):
    return df[(df.off >= lo) & (df.off < hi)].groupby("video_id")[["obs", "exp"]].mean()


pd.set_option("display.width", 200)
print("\n== per kind: videos, channels, biggest channel, mean normalised score (1 = video average)")
out = []
for kind, d in pv.groupby("kind"):
    vc = d.groupby("key").video_id.nunique()
    r = dict(kind=kind, videos=d.video_id.nunique(), channels=len(vc), top=vc.idxmax(), top_n=int(vc.max()))
    for lo, hi in ((-60, -30), (-30, 0), (0, 30), (30, 60), (60, 90), (90, 150)):
        w = win(d, lo, hi)
        r[f"{lo}..{hi}"] = round(w.obs.mean(), 2)
    w0, w1 = win(d, -30, 0), win(d, 0, 30)
    j = w0.join(w1, lsuffix="_b", rsuffix="_a", how="inner")
    r["share_after<before"] = round(float((j.obs_a < j.obs_b).mean()), 2)
    r["exp_0..30"] = round(win(d, 0, 30).exp.mean(), 2)
    out.append(r)
print(pd.DataFrame(out).to_string(index=False))

print("\n== same without Spiel und Zeug")
out = []
for kind, d in pv[pv.key != "spiel_und_zeug"].groupby("kind"):
    vc = d.groupby("key").video_id.nunique()
    r = dict(kind=kind, videos=d.video_id.nunique(), channels=len(vc), top=vc.idxmax(), top_n=int(vc.max()))
    for lo, hi in ((-60, -30), (-30, 0), (0, 30), (30, 60), (60, 90), (90, 150)):
        r[f"{lo}..{hi}"] = round(win(d, lo, hi).obs.mean(), 2)
    w0, w1 = win(d, -30, 0), win(d, 0, 30)
    j = w0.join(w1, lsuffix="_b", rsuffix="_a", how="inner")
    r["share_after<before"] = round(float((j.obs_a < j.obs_b).mean()), 2)
    out.append(r)
print(pd.DataFrame(out).to_string(index=False))

print("\n== series sb_sponsor_end and tr_sponsor_open (obs, n)")
for k in ("sb_sponsor_start", "sb_sponsor_end", "tr_sponsor_open", "tr_abo_mid"):
    s = ser[ser.kind == k]
    print(k, " ".join(f"{int(o)}:{x:.2f}" for o, x in zip(s.off, s.obs)))
