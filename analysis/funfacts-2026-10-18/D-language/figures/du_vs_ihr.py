# Builds figures/du_vs_ihr.csv and the two PNG variants from the DuckDB snapshot (query = sql/04_du_vs_ihr.sql, first statement).
import duckdb, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
sql = open("analysis/funfacts-2026-10-18/D-language/sql/04_du_vs_ihr.sql", encoding="utf-8").read()
first = [s for s in sql.split(";") if "select c.title" in s][0]
df = con.execute(first).df()
df = df[df.words >= 20000].sort_values("du_share_pct").reset_index(drop=True)
out = "analysis/funfacts-2026-10-18/D-language/figures/"
df.to_csv(out + "du_vs_ihr.csv", index=False)

def fmt_pct(x):
    return f"{x:.0f} %".replace(".", ",")

for variant in ("mit-hinweisen", "ohne-hinweise"):
    fig, ax = plt.subplots(figsize=(12, 13.5), dpi=200)
    fig.patch.set_facecolor("#111"); ax.set_facecolor("#111")
    y = range(len(df))
    ax.barh(y, df.du_share_pct, color="#4a90c2", height=0.75, label="du, dich, dir, kannst, hast, siehst")
    ax.barh(y, 100 - df.du_share_pct, left=df.du_share_pct, color="#c27a3a", height=0.75, label="euch, könnt, habt, seht, euer, eure")
    ax.set_yticks(list(y)); ax.set_yticklabels(df.channel, color="#ddd", fontsize=8.5)
    ax.set_xlim(0, 100); ax.set_ylim(-0.6, len(df) - 0.4)
    ax.set_xticks([0, 25, 50, 75, 100]); ax.set_xticklabels([fmt_pct(v) for v in [0, 25, 50, 75, 100]], color="#ddd")
    ax.set_xlabel("Anteil der Du-Formen an allen Du- und Ihr-Formen", color="#ddd")
    for s in ax.spines.values(): s.set_color("#444")
    ax.tick_params(colors="#888")
    ax.axvline(50, color="#888", lw=0.8, ls=":")
    leg = ax.legend(loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2, frameon=False, fontsize=9)
    for t in leg.get_texts(): t.set_color("#ddd")
    if variant == "mit-hinweisen":
        for name in ("WeLoveTech", "Alles Automatisch"):
            i = df.index[df.channel == name][0]; r = df.loc[i]
            txt = f"{fmt_pct(r.du_share_pct)} Du  ({int(r.du_forms):,} zu {int(r.ihr_forms):,})".replace(",", ".")
            xpos = 52 if r.du_share_pct < 50 else 3
            ax.text(xpos, i, txt, va="center", color="#fff", fontsize=9, fontweight="bold")
    plt.tight_layout()
    plt.savefig(out + f"{variant}/du_vs_ihr.png", facecolor="#111", metadata={
        "Title": "Du oder Ihr: wie die Kanäle ihr Publikum anreden",
        "Description": "Anteil der Du-Formen an allen Du- und Ihr-Formen in den Transkripten je Kanal (Kanäle ab 20.000 Wörtern). Meist automatische Untertitel.",
        "Source": "Datenkrake, Snapshot 18.10.2026 22:08 UTC, transcript_segments; sql/04_du_vs_ihr.sql"})
    plt.close(fig)
print(len(df))
