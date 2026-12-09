# Figure for candidate 02: long-form durations 6:00-12:00 in 10-second bins, 2022-2026 vs 2008-2019.
import duckdb, matplotlib, os
matplotlib.use("Agg")
import matplotlib.pyplot as plt
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""
select case when published_at < '2020-01-01' then 'bis 2019' when published_at >= '2022-01-01' then '2022-2026' end per,
       (duration_s // 10) * 10 bin_s, count(*) n
from videos where not is_short and not was_livestream and duration_s between 360 and 719
  and (published_at < '2020-01-01' or published_at >= '2022-01-01')
group by 1, 2 order by 1, 2
""").df()
base = "analysis/funfacts-2026-10-18/H-durations/figures"
for sub in ("mit-hinweisen", "ohne-hinweise"):
    os.makedirs(f"{base}/{sub}", exist_ok=True)
df.to_csv(f"{base}/midroll-8-minuten.csv", index=False)
def fmt(s):
    return f"{int(s)//60}:{int(s)%60:02d}"
for sub, notes in (("mit-hinweisen", True), ("ohne-hinweise", False)):
    plt.rcParams.update({"text.color": "#ddd", "axes.labelcolor": "#ddd", "xtick.color": "#bbb", "ytick.color": "#bbb"})
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200, facecolor="#111")
    ax.set_facecolor("#111")
    for per, col in (("2022-2026", "#4a90d9"), ("bis 2019", "#888")):
        d = df[df.per == per]
        ax.step(d.bin_s + 5, d.n, where="mid", color=col, lw=2, label=f"lange Videos {per.replace('-', '–')}")
    ax.axvline(480, color="#d9a441", lw=1, ls="--")
    ax.axvline(600, color="#666", lw=1, ls=":")
    ticks = list(range(360, 721, 60))
    ax.set_xticks(ticks, [fmt(t) for t in ticks])
    ax.set_xlabel("Videolänge (Minuten:Sekunden)")
    ax.set_ylabel("Videos je 10 Sekunden")
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color("#555")
    ax.legend(frameon=False, loc="upper right")
    if notes:
        ax.text(484, ax.get_ylim()[1]*0.95, "8:00, ab hier Mid-Roll-Werbung möglich", color="#d9a441", va="top")
        ax.text(604, ax.get_ylim()[1]*0.80, "10:00, alte Grenze bis 2020", color="#999", va="top")
    fig.tight_layout()
    fig.savefig(f"{base}/{sub}/midroll-8-minuten.png", facecolor="#111", metadata={
        "Title": "Videolängen knapp über acht Minuten",
        "Description": "Lange Videos (ohne Shorts und Livestreams) je 10-Sekunden-Abschnitt zwischen 6:00 und 12:00, 2022–2026 gegen bis 2019. Seit 2022 springt die Zahl bei 8:00.",
        "Source": "Datenkrake, Stand 18.10.2026, Tabelle videos"})
    plt.close(fig)
print(df[(df.bin_s >= 450) & (df.bin_s < 510)].to_string())
