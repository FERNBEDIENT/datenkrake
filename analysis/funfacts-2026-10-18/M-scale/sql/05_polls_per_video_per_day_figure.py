"""Figure for candidate 05: video_stats rows per day and rows per polled video per day.
Run from the repo root with .venv-analysis/Scripts/python.exe."""
import os
import duckdb
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

OUT = "analysis/funfacts-2026-10-18/M-scale/figures"
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""
  select date_trunc('day', observed_at)::date as day, count(*) as polls,
         count(distinct video_id) as videos, round(count(*) / count(distinct video_id), 2) as polls_per_video
  from video_stats where observed_at < '2026-10-18' group by 1 order by 1""").df()
os.makedirs(f"{OUT}/mit-hinweisen", exist_ok=True)
os.makedirs(f"{OUT}/ohne-hinweise", exist_ok=True)
df.to_csv(f"{OUT}/polls-per-day.csv", index=False)

def de(n):
    return f"{int(n):,}".replace(",", ".")

meta = {
    "Title": "Abfragen pro Tag",
    "Description": "video_stats-Zeilen pro Tag (Balken) und Abfragen je abgefragtem Video (Linie), 25.05.–17.10.2026. "
                   "Grau: Hochlaufphase bis 08.06. und Ausfall 07.–15.08.",
    "Source": "Datenkrake, Snapshot 2026-10-18, Tabelle video_stats",
}

for variant in ("mit-hinweisen", "ohne-hinweise"):
    plt.rcParams.update({"font.size": 13})
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200)
    fig.patch.set_facecolor("#111")
    ax.set_facecolor("#111")
    ax.bar(df.day, df.polls, width=0.85, color="#6a9fd4")
    ax.axvspan(df.day.min(), pd.Timestamp("2026-06-09"), color="#333", zorder=0)
    ax.axvspan(pd.Timestamp("2026-08-07"), pd.Timestamp("2026-08-16"), color="#333", zorder=0)
    ax.set_ylabel("Abfragen pro Tag", color="#ddd")
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, p: de(v)))
    ax2 = ax.twinx()
    clean = df[(df.day >= pd.Timestamp(2026, 6, 9))]
    ax2.plot(clean.day, clean.polls_per_video.where(~clean.day.between(pd.Timestamp(2026, 8, 7), pd.Timestamp(2026, 8, 15))),
             color="#e0a040", lw=2)
    ax2.set_ylabel("Abfragen je Video und Tag", color="#e0a040")
    ax2.set_ylim(0, 10)
    for a in (ax, ax2):
        a.tick_params(colors="#ccc")
        for s in a.spines.values():
            s.set_color("#555")
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%d.%m."))
    if variant == "mit-hinweisen":
        ax.annotate("Ausfall", xy=(pd.Timestamp("2026-08-11"), 2000), color="#aaa", ha="center")
        ax2.annotate("Juli: 7,0 je Video", xy=(pd.Timestamp("2026-07-16"), 9.2), color="#e0a040", ha="center", bbox=dict(fc="#111", ec="none"))
        ax2.annotate("Oktober: 3,7 je Video", xy=(pd.Timestamp("2026-10-04"), 2.4), color="#e0a040", ha="center", bbox=dict(fc="#111", ec="none"))
    fig.tight_layout()
    fig.savefig(f"{OUT}/{variant}/polls-per-day.png", facecolor="#111", metadata=meta)
    plt.close(fig)
print(df.polls_per_video.describe())
