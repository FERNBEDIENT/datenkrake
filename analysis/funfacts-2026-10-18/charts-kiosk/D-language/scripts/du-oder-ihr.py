# D010: share of du-forms among du- and ihr-forms per channel (>= 20 000 words). Unambiguous forms only, as in
# D-language/sql/04_du_vs_ihr.sql: du, dich, dir, kannst, hast, siehst vs euch, könnt, habt, seht, euer, eure.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = word_counts(con, {"du_formen": ["du", "dich", "dir", "kannst", "hast", "siehst"],
                       "ihr_formen": ["euch", "könnt", "habt", "seht", "euer", "eure"],
                       "ihnen": ["ihnen"], "euch": ["euch"]})
tot = df[["words", "ihnen", "euch"]].sum()
df = df[df.words >= 20000].copy()
df["du_anteil_pct"] = 100 * df.du_formen / (df.du_formen + df.ihr_formen)
df = df.sort_values("du_anteil_pct", ascending=False).reset_index(drop=True)
df["label"] = df.channel.map(short_channel)
hi, lo = df.channel.iloc[0], df.channel.iloc[-1]
colors = [COLORS["accent"] if c == hi else COLORS["second"] if c == lo else COLORS["muted"] for c in df.channel]
f, ax = fig(12, 13.5)
pos = rank_bars(ax, list(df.label), list(df.du_anteil_pct), colors, fmt=lambda v: fmt_pct(v, 0),
                xlabel="Anteil von „du, dich, dir …“ an allen Du- und Ihr-Formen")
label_color(ax, {short_channel(hi): COLORS["accent"], short_channel(lo): COLORS["second"]})
ax.set_xlim(0, 100)
ax.axvline(50, color=COLORS["fg"], lw=1, ls=":")

def annotate(f_):
    for name, col in ((hi, COLORS["bg"]), (lo, COLORS["second"])):
        r = df[df.channel == name].iloc[0]
        txt = f"{fmt_num(int(r.du_formen))} Du- zu {fmt_num(int(r.ihr_formen))} Ihr-Formen"
        if name == hi:
            ax.text(r.du_anteil_pct - 1, pos[short_channel(name)], txt, ha="right", va="center", fontsize=13, fontweight="bold", color=col)
        else:
            ax.text(r.du_anteil_pct + 1, pos[short_channel(name)], txt, ha="left", va="center", fontsize=13, fontweight="bold", color=col)
    ax.text(51, pos[short_channel(lo)] + 3, f"gesiezt wird kaum:\n„Ihnen“ {fmt_num(int(tot.ihnen))} Mal,\n„euch“ {fmt_num(int(tot.euch))} Mal",
            ha="left", va="center", fontsize=13, color=COLORS["fg"])

save(f, "D-language", "du-oder-ihr", "Du oder Ihr",
     "Anteil der Du-Formen an allen Du- und Ihr-Formen in den Transkripten je Kanal (Kanäle ab 20.000 Wörtern, meist automatische Untertitel).",
     annotate=annotate, data=df.drop(columns=["label", "channel_id"]).round(1))
print(df[["channel", "words", "du_formen", "ihr_formen", "du_anteil_pct"]].round(1).to_string(), tot.to_dict())
