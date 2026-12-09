# Swatch strip: mean avgHex of long-form thumbnails per channel and year (cells with n >= 10),
# channels ordered by overall brightness. Writes figures/thumbnail-farben.csv and two PNGs.
import duckdb, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
OUT = "analysis/funfacts-2026-10-18/C-thumbnails/figures/"
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.sql("""
select c.title ch, extract(year from v.published_at)::int yr, t.data->>'$.avgHex' hex, (t.data->>'$.brightness')::double br
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short""").df()
for i, c in enumerate("rgb"): d[c] = d.hex.str[1 + 2 * i:3 + 2 * i].apply(lambda s: int(s, 16))
chs = d.groupby("ch").agg(n=("br", "size"), br=("br", "mean")).query("n >= 30").sort_values("br")
cy = d[d.ch.isin(chs.index)].groupby(["ch", "yr"]).agg(n=("br", "size"), r=("r", "mean"), g=("g", "mean"), b=("b", "mean"), br=("br", "mean")).reset_index()
cy = cy[cy.n >= 10]
cy["hex"] = ['#%02x%02x%02x' % (int(round(a)), int(round(b)), int(round(c))) for a, b, c in zip(cy.r, cy.g, cy.b)]
tot = d[d.ch.isin(chs.index)].groupby("ch")[["r", "g", "b"]].mean()
chs["hex"] = ['#%02x%02x%02x' % tuple(int(round(x)) for x in tot.loc[c]) for c in chs.index]
cy.merge(chs[["hex", "br"]].rename(columns={"hex": "hex_all", "br": "br_all"}), left_on="ch", right_index=True).to_csv(OUT + "thumbnail-farben.csv", index=False)
years = list(range(2012, 2027))
def short(s): return s.split(" | ")[0].split(" - ")[0].split(" / ")[0][:24]
def draw(path, notes):
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200); fig.patch.set_facecolor("#111"); ax.set_facecolor("#111")
    rows = list(chs.index)
    for i, ch in enumerate(rows):
        ax.add_patch(Rectangle((-1.6, i + 0.08), 1.2, 0.84, color=chs.hex[ch]))
        for _, x in cy[cy.ch == ch].iterrows():
            if x.yr in years: ax.add_patch(Rectangle((years.index(x.yr) + 0.04, i + 0.08), 0.92, 0.84, color=x.hex))
    ax.set_xlim(-1.7, len(years)); ax.set_ylim(len(rows), 0)
    ax.set_yticks([i + 0.5 for i in range(len(rows))]); ax.set_yticklabels([short(c) for c in rows], color="#ccc", fontsize=6.5)
    ax.set_xticks([-1.0] + [i + 0.5 for i in range(len(years))]); ax.set_xticklabels(["gesamt"] + [str(y) for y in years], color="#ccc", fontsize=8)
    ax.tick_params(length=0)
    for s in ax.spines.values(): s.set_visible(False)
    if notes:
        for ch, txt in [("Tech_Sweety I Svetlana", "dunkelster Kanal"), ("verdrahtet", "hellster Kanal"), ("Smart-Live", "von Graublau zu Dunkelgrün")]:
            i = rows.index(ch)
            ax.annotate(txt, xy=(len(years) - 0.05, i + 0.5), xytext=(len(years) + 0.2, i + 0.5), color="#eee", fontsize=7, va="center", annotation_clip=False,
                        arrowprops=dict(arrowstyle="-", color="#888", lw=0.6))
        fig.subplots_adjust(left=0.16, right=0.86, top=0.97, bottom=0.08)
    else:
        fig.subplots_adjust(left=0.16, right=0.97, top=0.97, bottom=0.08)
    fig.savefig(path, facecolor="#111", metadata={"Title": "Thumbnail-Farben je Kanal und Jahr",
        "Description": "Durchschnittsfarbe (avgHex) der Long-Form-Thumbnails je Kanal und Jahr, Kanäle nach mittlerer Helligkeit sortiert (oben dunkel, unten hell), erste Spalte = alle Jahre, Zellen ab 10 Videos",
        "Source": "Datenkrake, thumbnail_features, Stand 18.10.2026"})
    plt.close(fig)
draw(OUT + "mit-hinweisen/thumbnail-farben.png", True)
draw(OUT + "ohne-hinweise/thumbnail-farben.png", False)
print(chs.head(3), chs.tail(3))
