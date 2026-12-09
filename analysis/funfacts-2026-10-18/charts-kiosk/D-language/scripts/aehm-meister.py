# D136: hesitation sounds ("äh", "ähm", "öhm", "äm") per 1 000 words per channel, channels with >= 100 000 words.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/D-language/scripts")
from _lang import *
from chartstyle import fig, save

con = db()
df = word_counts(con, {"aeh": ["äh", "ähm", "öhm", "äm"]})
df = df[df.words >= 100000].copy()
df["aeh_pro_1000"] = 1000 * df.aeh / df.words
df["jedes_wievielte_wort"] = df.words / df.aeh.where(df.aeh > 0)
df = df.sort_values("aeh_pro_1000", ascending=False).reset_index(drop=True)
subj, second = "SmartHütte", "Marc testet..."
colors = [COLORS["accent"] if c == subj else COLORS["second"] if c == second else COLORS["muted"] for c in df.channel]
f, ax = fig(12, 12)
pos = rank_bars(ax, [short_channel(c) for c in df.channel], list(df.aeh_pro_1000), colors,
                xlabel="„äh“ und „ähm“ pro 1.000 gesprochene Wörter")
label_color(ax, {subj: COLORS["accent"], second: COLORS["second"]})
ax.set_xlim(0, 16)
last = df.iloc[-1]

def annotate(f_):
    for name, col in ((subj, COLORS["accent"]), (second, COLORS["second"])):
        r = df[df.channel == name].iloc[0]
        ax.text(r.aeh_pro_1000 + 0.15, pos[short_channel(name)], f"jedes {fmt_num(round(r.jedes_wievielte_wort))}. Wort",
                va="center", fontsize=14, fontweight="bold", color=col)
    ax.text(last.aeh_pro_1000 + 0.15, pos[short_channel(last.channel)],
            f"{fmt_num(int(last.aeh))} auf {fmt_num(int(last.words))} Wörter", va="center", fontsize=13, color=COLORS["fg"])

save(f, "D-language", "aehm-meister", "Der Ähm-Meister",
     "„äh“, „ähm“, „öhm“ und „äm“ pro 1.000 gesprochenen Wörtern je Kanal mit mindestens 100.000 Wörtern (automatische Untertitel).",
     annotate=annotate, data=df.drop(columns="channel_id").round(2))
print(df[["channel", "words", "aeh", "aeh_pro_1000", "jedes_wievielte_wort"]].round(1).to_string())
