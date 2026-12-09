# B006: KI replaced Alexa in long-form titles. Channel-balanced share per year (channels with
# >= 5 long-form videos that year), so SmarthomeAssistent alone cannot carry 2017. Kiosk channels.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/B-titles/scripts")
from _b import *

con = db()
ALEXA = r"\balexa\b"; KI = r"\bki\b|\bai\b|chatgpt|\bllm\b|claude|gemini|openai"
for hidden in (True, False):
    v = videos(con, hidden); lf = v[~v.is_short & (v.year >= 2015)].copy()
    lf["alexa"] = lf.t.str.contains(ALEXA, case=False); lf["ki"] = lf.t.str.contains(KI, case=False)
    g = lf.groupby("year")
    print("all 47" if hidden else "kiosk", "| 2017 alexa", int(g.alexa.sum()[2017]), round(100 * g.alexa.mean()[2017], 1),
          "| 2026 alexa", int(g.alexa.sum()[2026]), lf[(lf.year == 2026) & lf.alexa].channel.nunique(), "ch",
          "| 2026 ki", int(g.ki.sum()[2026]), round(100 * g.ki.mean()[2026], 1), lf[(lf.year == 2026) & lf.ki].channel.nunique(), "ch")
b = balanced(lf, ["alexa", "ki"]); b[["alexa", "ki"]] *= 100
print(b.round(1).to_string())
cross = int(b[(b.ki > b.alexa)].index.min())
f, ax = fig()
ax.plot(b.index, b.alexa, color=COLORS["second"], lw=3, marker="o", ms=6)
ax.plot(b.index, b.ki, color=COLORS["accent"], lw=3, marker="o", ms=6)
ax.text(2016.2, b.alexa[2017], "Alexa", color=COLORS["second"], fontsize=16, ha="right", va="center")
ax.text(2026.2, b.ki.iloc[-1], "KI / AI", color=COLORS["accent"], fontsize=16, va="center")
ax.set_xlim(2014.6, 2028.0); ax.set_ylim(0, None); year_axis(ax); pct_axis(ax.yaxis)
ax.set_xticks(range(2015, 2027))
ax.set_ylabel("Anteil der Titel langer Videos")


def annotate(f_):
    y17 = b.alexa[2017]
    ax.annotate(f"2017: {fmt_pct(y17, 1)}", xy=(2017, y17), xytext=(2018.4, y17 + 0.2), color=COLORS["fg"], fontsize=14,
                arrowprops=dict(arrowstyle="-", color=COLORS["muted"]))
    ax.text(2026.2, b.ki[2026] - 0.45, fmt_pct(b.ki[2026], 1), color=COLORS["fg"], fontsize=14, va="center")
    ax.text(2026.2, b.alexa[2026], f"Alexa: {fmt_pct(b.alexa[2026], 1)}", color=COLORS["fg"], fontsize=14, va="center")


out = b.reset_index().rename(columns={"alexa": "alexa_pct_kanalgemittelt", "ki": "ki_pct_kanalgemittelt"}).round(2)
save(f, THEME, "ki-statt-alexa", "KI hat Alexa in den Titeln abgelöst",
     "Anteil der Titel langer Videos mit Alexa bzw. KI/AI/ChatGPT/LLM je Jahr, 2015 bis 2026 (bis 18.10.), "
     f"als Mittel über die Kanäle mit mindestens 5 langen Videos im Jahr; die Linien kreuzen sich {cross}. "
     "Aktuelle Titel noch vorhandener Videos.",
     annotate=annotate, data=out)
