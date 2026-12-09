# Figure: exact title length of long-form videos, 1..100 characters (titles with "@" excluded).
import sys, pandas as pd, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
sys.path.insert(0, "analysis/funfacts-2026-10-18/B-titles/sql")
from common import connect
con = connect()
d = con.execute("""select length(v.title) chars, count(*) n,
   count(*) filter (where c.title in ('WeLoveTech','smartrev')) n_two
   from videos v join channels c on c.id=v.channel_id
   where v.title not like '%@%' and not v.is_short group by 1 order by 1""").df()
d = d.set_index("chars").reindex(range(1, 101), fill_value=0).reset_index()
base = "analysis/funfacts-2026-10-18/B-titles/figures"
d.to_csv(f"{base}/hundred-wall.csv", index=False)
meta = {"Title": "Die häufigste Titellänge langer Videos ist genau 100 Zeichen",
        "Description": "Anzahl langer Videos (keine Shorts) je exakter Titellänge in Zeichen, 1 bis 100. Titel mit @-Erwähnung ausgelassen. Dunkler Anteil: WeLoveTech und smartrev.",
        "Source": "Datenkrake, Snapshot 18.10.2026 22:08 UTC, Tabelle videos"}
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 13})
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200, facecolor="#111")
    ax.set_facecolor("#111")
    other = d.n - d.n_two
    ax.bar(d.chars, other, width=0.85, color="#8a8a8a", label="übrige Kanäle")
    ax.bar(d.chars, d.n_two, bottom=other, width=0.85, color="#d08a3a", label="WeLoveTech und smartrev")
    ax.set_xlim(0, 103); ax.set_xlabel("Titellänge in Zeichen", color="#ddd"); ax.set_ylabel("Videos", color="#ddd")
    ax.tick_params(colors="#bbb")
    for s in ax.spines.values(): s.set_color("#444")
    ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
    ax.legend(frameon=False, labelcolor="#ddd", loc="upper left")
    if variant == "mit-hinweisen":
        top = int(d.loc[d.chars == 100, "n"].iloc[0])
        ax.annotate(f"100 Zeichen: {top} Videos", xy=(100, top), xytext=(78, top + 25), color="#eee",
                    arrowprops=dict(arrowstyle="-", color="#888"))
    fig.tight_layout()
    fig.savefig(f"{base}/{variant}/hundred-wall.png", facecolor="#111", metadata=meta)
    plt.close(fig)
print(d.tail(6).to_string())
