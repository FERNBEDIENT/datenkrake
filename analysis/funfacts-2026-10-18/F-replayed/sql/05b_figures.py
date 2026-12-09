# Draws the two figures (average curve, sponsor-end aligned curve). Run from repo root.
import duckdb, matplotlib, pathlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
root = pathlib.Path("analysis/funfacts-2026-10-18/F-replayed")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
sqls = {p.name: p.read_text(encoding="utf-8") for p in (root / "sql").glob("*.sql")}
curve = con.execute(sqls["05_average_curve.sql"].split(";")[0]).df()
aligned = con.execute(sqls["01b_sponsor_end_aligned_curve.sql"]).df()
curve.to_csv(root / "figures/durchschnittskurve.csv", index=False)
aligned.to_csv(root / "figures/werbeende.csv", index=False)
fg, ax_c, tx = "#111111", "#d0d0d0", "#e8e8e8"
def de(x, d=1): return f"{x:.{d}f}".replace(".", ",")
def style(ax):
    ax.set_facecolor(fg); ax.tick_params(colors=tx, labelsize=12)
    for s in ax.spines.values(): s.set_color("#555")
    ax.grid(color="#2a2a2a", lw=0.8); ax.set_axisbelow(True)
def save(fig, slug, title, desc):
    pass
for variant in ["mit-hinweisen", "ohne-hinweise"]:
    # 1) average curve
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200, facecolor=fg); style(ax)
    x = curve["bin"] * 5 + 2.5
    ax.plot(x, curve.mean_score, color="#6fa8dc", lw=3)
    ax.set_xlim(0, 100); ax.set_ylim(0, 0.3)
    ax.set_xticks(range(0, 101, 10)); ax.set_xticklabels([f"{v} %" for v in range(0, 101, 10)])
    ax.set_yticks([0, 0.1, 0.2, 0.3]); ax.set_yticklabels([de(v) for v in [0, 0.1, 0.2, 0.3]])
    ax.set_xlabel("Position im Video (Anteil der Laufzeit)", color=tx, fontsize=13)
    ax.set_ylabel("mittlerer Wert „Meistgesehen“ (1 = Spitze)", color=tx, fontsize=13)
    if variant == "mit-hinweisen":
        mid = curve.loc[curve.mean_score.idxmax()]; last = curve.iloc[-1]
        ax.annotate(f"Mitte: {de(mid.mean_score, 2)}", (mid.bin * 5 + 2.5, mid.mean_score), (60, 0.285), color=tx, fontsize=13, arrowprops=dict(arrowstyle="-", color="#888"))
        ax.annotate(f"letzte 5 %: {de(last.mean_score, 2)}", (97.5, last.mean_score), (72, 0.05), color=tx, fontsize=13, arrowprops=dict(arrowstyle="-", color="#888"))
    fig.tight_layout()
    fig.savefig(root / f"figures/{variant}/durchschnittskurve.png", facecolor=fg, metadata={
        "Title": "Die typische Meistgesehen-Kurve", "Description": "Mittlerer Heatmap-Wert in 20 Abschnitten der Laufzeit, 1.652 Videos ohne Shorts und Livestreams. Die Mitte wird am meisten wiederholt, das Ende am wenigsten.",
        "Source": "Datenkrake, heatmap_markers, Stand 18.10.2026"})
    plt.close(fig)
    # 2) aligned on sponsor end
    fig, ax = plt.subplots(figsize=(12, 6.75), dpi=200, facecolor=fg); style(ax)
    ax.plot(aligned.rel_marker, aligned.mean_score, color="#6fa8dc", lw=3, marker="o", ms=5)
    ax.set_xlim(-10, 10); ax.set_ylim(0, 1)
    ax.set_xticks(range(-10, 11, 2)); ax.set_xticklabels([str(v).replace("-", "−") for v in range(-10, 11, 2)])
    ax.set_yticks([0, 0.25, 0.5, 0.75, 1]); ax.set_yticklabels([de(v, 2) for v in [0, 0.25, 0.5, 0.75, 1]])
    ax.set_xlabel("Abschnitte vor und nach dem Ende der Werbung (1 Abschnitt = 1 % der Laufzeit)", color=tx, fontsize=13)
    ax.set_ylabel("mittlerer Wert „Meistgesehen“ (1 = Spitze)", color=tx, fontsize=13)
    if variant == "mit-hinweisen":
        ax.axvline(0, color="#888", lw=1, ls="--")
        pk = aligned.loc[aligned.rel_marker == 0].iloc[0]
        ax.annotate(f"Werbung endet: {de(pk.mean_score, 2)}", (0, pk.mean_score), (2, 0.85), color=tx, fontsize=13, arrowprops=dict(arrowstyle="-", color="#888"))
        ax.text(-9.5, 0.05, "während der Werbung", color=tx, fontsize=13)
    fig.tight_layout()
    fig.savefig(root / f"figures/{variant}/werbeende.png", facecolor=fg, metadata={
        "Title": "Nach der Werbung wird gesprungen", "Description": "Mittlerer Heatmap-Wert um das Ende von SponsorBlock-Werbeblöcken, ausgerichtet auf den Abschnitt, in dem die Werbung endet.",
        "Source": "Datenkrake, heatmap_markers und ad_segments (SponsorBlock), Stand 18.10.2026"})
    plt.close(fig)
print(aligned.to_string())
