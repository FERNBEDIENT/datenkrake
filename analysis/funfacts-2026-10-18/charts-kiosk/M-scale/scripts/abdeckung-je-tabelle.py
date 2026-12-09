"""M127: share of videos present in each of the 15 per-video tables, and how many videos
appear in all 15 / in 14. Kiosk channels only. Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, COLORS, fmt_num, fmt_pct, HIDDEN_SQL
import pandas as pd
from matplotlib.ticker import FuncFormatter

TABLES = {  # column: (exists-expression, German label)
    "transcript": ("transcripts t where t.video_id = v.id and not coalesce(t.no_transcript, false)", "Untertitel"),
    "heatmap": ("video_heatmap a where a.video_id = v.id", "Heatmap (meistgesehene Stellen)"),
    "storyboard": ("video_storyboard a where a.video_id = v.id", "Storyboard"),
    "llm": ("analysis_llm_video a where a.video_id = v.id", "KI-Analyse"),
    "ad_segments": ("video_ad_segments a where a.video_id = v.id", "Werbeabschnitte"),
    "music": ("video_music a where a.video_id = v.id", "Musikliste"),
    "comment_analysis": ("analysis_comments_video a where a.video_id = v.id", "Kommentar-Analyse"),
    "thumb_features": ("thumbnail_features a where a.video_id = v.id", "Thumbnail-Merkmale"),
    "transcript_analysis": ("analysis_video a where a.video_id = v.id", "Textanalyse"),
    "description": ("video_descriptions a where a.video_id = v.id", "Beschreibung"),
    "variants": ("video_variants a where a.video_id = v.id", "Titel-/Thumbnail-Varianten"),
    "thumbnails": ("thumbnails a where a.video_id = v.id", "Thumbnail"),
    "titles": ("video_titles a where a.video_id = v.id", "Titelverlauf"),
    "stats": ("video_stats a where a.video_id = v.id", "Aufruf-Zählungen"),
    "comments": ("comment_counts a where a.video_id = v.id and a.total_fetched > 0", "Kommentare"),
}
c = db()
cols = ",\n".join(f"exists(select 1 from {e}) as {k}" for k, (e, _) in TABLES.items())
cov = c.execute(f"select v.id, {cols} from videos v where v.channel_id not in {HIDDEN_SQL}").df()
n = len(cov)
present = cov[list(TABLES)].sum(axis=1)
print(n, "videos; with 15:", int((present == 15).sum()), "with 14:", int((present == 14).sum()))
print("missing in the 14s:", cov[present == 14][list(TABLES)].eq(False).sum()[lambda s: s > 0].to_dict())
df = pd.DataFrame([dict(table=k, label=l, videos=int(cov[k].sum()), pct=100 * cov[k].mean()) for k, (_, l) in TABLES.items()])
df = df.sort_values("pct")
print(df.round(1).to_string(index=False))

f, ax = fig(12, 7.5)
ax.barh(df.label, df.pct, color=COLORS["second"], height=0.65)
ax.set_axisbelow(True); ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
ax.set_xlim(0, 100)
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_pct(x, 0)))
ax.set_xlabel(f"Anteil der {fmt_num(n, 0)} Videos, für die die Tabelle etwas hat")


def note(fg):
    for i, r in enumerate(df.itertuples()):
        if r.pct < 60:
            ax.text(r.pct + 1, i, fmt_pct(r.pct, 1), va="center", fontsize=12, color=COLORS["fg"])
    ax.text(97, 1.5, f"in allen 15 Tabellen: {int((present == 15).sum())} Videos\n"
            f"in 14 von 15: {int((present == 14).sum())} Videos", ha="right", va="center",
            color=COLORS["accent"], fontsize=15)


save(f, "M-scale", "abdeckung-je-tabelle",
     "Kein Video hat alles",
     f"Anteil der Videos ({fmt_num(n, 0)}, ohne die im Kiosk ausgeblendeten Kanäle), die in jeder der 15 Tabellen pro Video vorkommen; Snapshot 18.10.2026.",
     annotate=note, data=df)
