# C031: the palette. Mean colour (avgHex) of long-form thumbnails per visible channel (>= 30 long-form),
# as a swatch grid ordered from darkest to brightest by mean brightness. Kiosk redraw of
# C-thumbnails/sql/09_palette_figure.py (that one was a channel x year strip with all 47 channels).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, COLORS, HIDDEN_SQL
from matplotlib.patches import Rectangle
import textwrap

con = db()
d = con.sql(f"""
select c.title as ch, t.data->>'$.avgHex' as hex, (t.data->>'$.brightness')::double as br, (t.data->>'$.warmRatio')::double as warm
from thumbnail_features t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where not v.is_short and v.channel_id not in {HIDDEN_SQL}""").df()
for i, c in enumerate("rgb"):
    d[c] = d.hex.str[1 + 2 * i:3 + 2 * i].apply(lambda s: int(s, 16))
g = d.groupby("ch").agg(n=("br", "size"), brightness=("br", "mean"), warm_ratio=("warm", "mean"),
                        r=("r", "mean"), g=("g", "mean"), b=("b", "mean")).query("n >= 30").sort_values("brightness").reset_index()
g["mean_hex"] = ["#%02x%02x%02x" % (int(round(a)), int(round(b)), int(round(c))) for a, b, c in zip(g.r, g.g, g.b)]
print(g[["ch", "n", "brightness", "warm_ratio", "mean_hex"]].to_string())
dark, bright = g.iloc[0], g.iloc[-1]
print("factor", bright.brightness / dark.brightness)

COLS = 6
rows = (len(g) + COLS - 1) // COLS
f, ax = fig(12, 10.5)
ax.set_xlim(0, COLS); ax.set_ylim(rows, 0); ax.axis("off")
ax.grid(False)
cells = []
for i, r in g.iterrows():
    x, y = i % COLS, i // COLS
    ax.add_patch(Rectangle((x + 0.06, y + 0.04), 0.88, 0.58, color=r.mean_hex))
    ax.text(x + 0.5, y + 0.71, textwrap.fill(short_channel(r.ch), 18, break_long_words=False), ha="center", va="top", fontsize=11, linespacing=1.0, color=COLORS["fg"])
    cells.append((x, y, r))

def note(f_):
    for x, y, r in cells:
        ax.text(x + 0.5, y + 0.33, fmt_num(r.brightness, 2), ha="center", va="center", fontsize=12,
                color="#111111" if r.brightness > 0.45 else "#eeeeee")
    for r, lab in ((dark, "dunkelster"), (bright, "hellster")):
        i = g.index[g.ch == r.ch][0]; x, y = i % COLS, i // COLS
        ax.add_patch(Rectangle((x + 0.03, y + 0.01), 0.94, 0.64, fill=False, ec=COLORS["accent"], lw=2.5))

save(f, "C-thumbnails", "thumbnail-farben", "Die Farben der Thumbnails",
     f"Durchschnittsfarbe der langen Thumbnails je Kanal (ab 30 langen Videos), sortiert von dunkel (oben links) nach hell (unten rechts). Mit Hinweisen: mittlere Helligkeit 0 bis 1. Dunkelster Kanal {short_channel(dark.ch)} ({fmt_num(dark.brightness, 2)}), hellster {short_channel(bright.ch)} ({fmt_num(bright.brightness, 2)}).",
     annotate=note, data=g[["ch", "n", "brightness", "warm_ratio", "mean_hex"]])
