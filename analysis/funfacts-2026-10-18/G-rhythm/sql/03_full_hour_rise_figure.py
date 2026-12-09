# Figure for candidate 03: share of long-form uploads published at minute :00, per year.
import sys, duckdb, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = con.execute("""
SELECT year(published_at) AS y, count(*) AS n, avg((minute(published_at) = 0)::INT) AS share
FROM videos WHERE NOT is_short GROUP BY 1 HAVING count(*) >= 100 ORDER BY 1""").df()
out = "analysis/funfacts-2026-10-18/G-rhythm/figures/"
d.to_csv(out + "volle-stunde.csv", index=False)
def de(x): return f"{x*100:.0f} %".replace(".", ",")
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    plt.rcParams.update({"font.size": 14})
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200)
    fig.patch.set_facecolor("#111"); ax.set_facecolor("#111")
    ax.bar(d.y, d.share * 100, color="#4a90c2", width=0.75)
    ax.set_ylabel("Anteil langer Videos zur vollen Stunde (%)", color="#ddd")
    ax.set_xticks(d.y); ax.set_xticklabels([str(y) for y in d.y], rotation=45, color="#ddd")
    ax.tick_params(colors="#ddd")
    for s in ax.spines.values(): s.set_color("#555")
    ax.set_ylim(0, 55); ax.grid(axis="y", color="#333")
    if variant == "mit-hinweisen":
        for y in (2011, 2024):
            r = d[d.y == y].iloc[0]
            ax.annotate(de(r.share), (r.y, r.share * 100 + 1), ha="center", color="#fff", fontsize=15)
        ax.annotate("2026 bis 18.10.", (2026, d[d.y == 2026].share.iloc[0] * 100 + 1), ha="center", color="#aaa", fontsize=11)
    fig.tight_layout()
    fig.savefig(out + f"{variant}/volle-stunde.png", facecolor="#111", metadata={
        "Title": "Hochgeladen zur vollen Stunde",
        "Description": "Anteil der langen Videos (keine Shorts), die in Minute :00 veröffentlicht wurden, je Jahr; Jahre mit mindestens 100 Videos. 47 Kanäle, 2026 bis 18.10.",
        "Source": "Datenkrake, Snapshot 2026-10-18, Tabelle videos"})
    plt.close(fig)
print(d)
