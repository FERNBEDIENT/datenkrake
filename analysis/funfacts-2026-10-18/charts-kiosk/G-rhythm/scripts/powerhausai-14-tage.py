# G089: PowerHausAI, days between consecutive uploads (Berlin dates) and weekday.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
import pandas as pd
from chartstyle import db, fig, save, COLORS
con = db()
CH = "UC78B-KYk8lu9wCpJrMfY6aA"  # PowerHausAI (visible in the kiosk)
v = con.execute(f"""
WITH v AS (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos WHERE channel_id = '{CH}')
SELECT b, isodow(b) AS dow, date_diff('day', lag(b::DATE) OVER (ORDER BY b), b::DATE) AS gap_days FROM v ORDER BY b""").df()
print(len(v), "videos,", int((v.dow == 7).sum()), "on Sunday,", int((v.gap_days == 14).sum()), "of", int(v.gap_days.notna().sum()), "gaps = 14 days")
g = v.gap_days.dropna().astype(int).value_counts().sort_index()
d = pd.DataFrame({"tage_seit_letztem_video": range(1, int(g.index.max()) + 1)})
d["abstaende"] = d.tage_seit_letztem_video.map(g).fillna(0).astype(int)
f, ax = fig()
cols = [COLORS["accent"] if t == 14 else COLORS["muted"] for t in d.tage_seit_letztem_video]
ax.bar(d.tage_seit_letztem_video, d.abstaende, color=cols, width=0.8)
ax.set_xticks([1, 7, 14, 21, 28] + ([int(d.tage_seit_letztem_video.max())] if d.tage_seit_letztem_video.max() > 30 else []))
ax.set_xlabel("Tage zwischen zwei Videos")
ax.set_ylabel("Anzahl der Abstände")
ax.set_ylim(0, 27)


def ann(f_):
    ax.text(14, g.get(14, 0) + 0.4, f"{g.get(14, 0)} von {int(g.sum())} Abständen: genau 14 Tage", ha="left", va="bottom", fontsize=14)
    ax.text(0.98, 0.6, f"{int((v.dow == 7).sum())} von {len(v)} Videos an einem Sonntag", transform=ax.transAxes, ha="right", fontsize=14, color=COLORS["fg"])


save(f, "G-rhythm", "powerhausai-14-tage", "PowerHausAI: alle zwei Wochen sonntags",
     f"Abstand in Tagen zwischen zwei aufeinanderfolgenden Videos von PowerHausAI ({len(v)} Videos, Mai 2025 bis Juni 2026, Berliner Datum).",
     annotate=ann, data=d)
