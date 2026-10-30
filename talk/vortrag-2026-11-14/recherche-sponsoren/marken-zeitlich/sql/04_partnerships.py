# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/04_partnerships.py data/csv-2026-10-30b
#
# Run 01_brand_reach.py and 03_spoken.py first.
# Long partnerships: one channel, one brand, Werbezeilen over several years.
# Needs werbezeilen.csv (01_brand_reach.py) and gesprochen.csv (03_spoken.py).
# For each pair: videos, years with a Werbezeile, first and last publication, kinds, and how many
# of its videos also have the brand near a sponsor word in the transcript, per year. A pair whose
# lines are one identical text over many years is flagged (could be pasted in bulk).
import pathlib, sys

import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
d = pd.read_csv(HERE / "werbezeilen.csv", parse_dates=["pub_local"])
g = pd.read_csv(HERE / "gesprochen.csv", parse_dates=["pub_local"])
con = connect()
titles = dict(con.execute("SELECT key, title FROM ch").fetchall())
has_tr = {r[0] for r in con.execute(
    "SELECT DISTINCT s.video_id FROM transcript_segments s JOIN v ON v.id = s.video_id").fetchall()}

d["year"] = d.pub_local.dt.year
agg = d.groupby(["key", "brand"]).agg(
    videos=("video_id", "nunique"), years=("year", "nunique"), first=("pub_local", "min"),
    last=("pub_local", "max"), lines=("line", "nunique"),
    kinds=("kind", lambda s: ",".join(f"{k}:{n}" for k, n in s.value_counts().items()))).reset_index()
agg["span_years"] = ((agg["last"] - agg["first"]).dt.days / 365.25).round(1)
sp = g.groupby(["key", "brand"]).video_id.nunique().rename("spoken_videos").reset_index()
agg = agg.merge(sp, how="left", on=["key", "brand"]).fillna({"spoken_videos": 0})
agg["with_transcript"] = [sum(1 for x in d[(d.key == k) & (d.brand == b)].video_id.unique() if x in has_tr)
                          for k, b in zip(agg.key, agg.brand)]
agg["channel"] = agg.key.map(titles)
top = agg[(agg.years >= 3)].sort_values(["span_years", "videos"], ascending=False)
pd.set_option("display.width", 250)
print("=== channel-brand pairs with Werbezeilen in >= 3 calendar years")
print(top[["channel", "brand", "videos", "years", "span_years", "first", "last", "lines", "kinds",
           "with_transcript", "spoken_videos"]].to_string(index=False))
print()
print("=== same, without loans (code or werbung only)")
d2 = d[d.kind != "testgeraet"]
a2 = d2.groupby(["key", "brand"]).agg(videos=("video_id", "nunique"), years=("year", "nunique"),
                                      first=("pub_local", "min"), last=("pub_local", "max")).reset_index()
a2["span_years"] = ((a2["last"] - a2["first"]).dt.days / 365.25).round(1)
a2["channel"] = a2.key.map(titles)
print(a2[a2.years >= 3].sort_values("span_years", ascending=False)[
    ["channel", "brand", "videos", "years", "span_years", "first", "last"]].to_string(index=False))
print()

# per-year detail for the longest paid pairs: description lines and spoken reads per year
for key, brand in [("spiel_und_zeug", "sevdesk"), ("smarthome_yourself", "pcbway"),
                   ("spiel_und_zeug", "hellofresh"), ("smarthomeassistent", "roborock")]:
    t = d[(d.key == key) & (d.brand == brand)]
    s = g[(g.key == key) & (g.brand == brand)]
    print(f"=== {titles[key]} x {brand}: videos with a Werbezeile per year (spoken read in transcript)")
    for y in sorted(set(t.year)):
        ty = t[t.year == y]
        sy = s[s.pub_local.dt.year == y]
        print(f"  {y}: {ty.video_id.nunique()} ({sy.video_id.nunique()} spoken; "
              f"{sum(1 for x in ty.video_id.unique() if x in has_tr)} with transcript)  "
              f"e.g. {ty.line.iloc[0][:110]}")
    print()

# sevdesk at Spiel und Zeug: does the year in the code (SUZ2021 ...) match the publication year?
# If it does, the lines were written per video, not pasted into old descriptions later.
s = d[(d.key == "spiel_und_zeug") & (d.brand == "sevdesk")].copy()
s["code_year"] = s.line.str.extract(r"SUZ(\d{4})")[0].astype("float")
s["pct"] = s.line.str.extract(r"(\d+) ?%")[0]
print("=== sevdesk codes at Spiel und Zeug")
print(s.groupby([s.pub_local.dt.year, "code_year"], dropna=False).video_id.nunique().to_string())
print("discount per year:", s.dropna(subset=["pct"]).groupby(s.pub_local.dt.year).pct.unique().to_dict())
# all description versions of these videos: does any version carry a code of another year?
vers = con.execute("""
SELECT v.id, year(v.pub_local) y, regexp_extract_all(dd.description, 'SUZ(\d{4})', 1) codes
FROM v JOIN video_descriptions dd ON dd.video_id = v.id
WHERE v.key = 'spiel_und_zeug' AND dd.description LIKE '%SUZ20%'""").fetchall()
mism = [(vid, y, c) for vid, y, c in vers if any(int(x) != y for x in c)]
print(f"description versions with a SUZ code: {len(vers)}, with a code year != publication year: {len(mism)}", mism[:5])
print()

# SmarthomeAssistent: test-device thanks over all brands
t = d[(d.key == "smarthomeassistent") & (d.kind == "testgeraet")]
n_all = con.execute("SELECT count(*) FROM v WHERE key = 'smarthomeassistent' AND NOT short").fetchone()[0]
n_all_y = dict(con.execute("SELECT year(pub_local), count(*) FROM v WHERE key = 'smarthomeassistent' AND NOT short GROUP BY 1").fetchall())
print(f"=== SmarthomeAssistent: {t.video_id.nunique()} videos thank a brand for a test device "
      f"({len(set(t.video_id))} of {n_all} long videos), {t.brand.nunique()} brands, "
      f"{t.pub_local.min():%Y-%m-%d} to {t.pub_local.max():%Y-%m-%d}")
print(t.groupby("brand").video_id.nunique().sort_values(ascending=False).head(8).to_string())
print("roborock per year:", t[t.brand == "roborock"].groupby(t.pub_local.dt.year).video_id.nunique().to_dict())

# HelloFresh at Spiel und Zeug: the code in each video
h = d[(d.key == "spiel_und_zeug") & (d.brand == "hellofresh")].sort_values("pub_local").copy()
h["code"] = h.line.str.extract(r"[Cc]ode:?\s+([A-Z0-9]{6,})")[0]
h["eur"] = h.line.str.extract(r"(\d+) ?€")[0]
print(f"=== HelloFresh at Spiel und Zeug: {h.video_id.nunique()} videos, {h.code.nunique()} different codes")
print(h[["pub_local", "video_id", "code", "eur"]].to_string(index=False))
