# L117: community posts vs uploads in the last 91 days before the snapshot, per visible channel.
# A post counts when its displayed age at capture plus the time since capture is under 91 days
# (as in L-music-posts/sql/03_posts_vs_uploads_3_months.sql).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, COLORS, HIDDEN_SQL

con = db()
d = con.sql(f"""
WITH a AS (
  SELECT p.channel_id, p.captured_at,
         CAST(regexp_extract(p.published_text, 'vor ([0-9]+)', 1) AS INTEGER) AS n,
         regexp_extract(p.published_text, 'vor [0-9]+ ([A-Za-z]+)', 1) AS unit
  FROM channel_posts p
), b AS (
  SELECT channel_id,
         n * CASE WHEN unit LIKE 'Minute%' THEN 1/1440.0 WHEN unit LIKE 'Stunde%' THEN 1/24.0
                  WHEN unit LIKE 'Tag%' THEN 1 WHEN unit LIKE 'Woche%' THEN 7
                  WHEN unit LIKE 'Monat%' THEN 30.44 WHEN unit LIKE 'Jahr%' THEN 365.25 END
           + date_diff('second', captured_at, TIMESTAMP '2026-10-18 22:08:04') / 86400.0 AS age_days
  FROM a
), posts AS (SELECT channel_id, count(*) AS posts FROM b WHERE age_days < 91 GROUP BY 1),
ups AS (SELECT channel_id, count(*) AS uploads, count(*) FILTER (WHERE is_short IS NOT TRUE) AS uploads_long FROM videos
        WHERE published_at >= TIMESTAMP '2026-10-18 22:08:04' - INTERVAL 91 DAY GROUP BY 1)
SELECT c.title AS ch, coalesce(posts, 0) AS posts, coalesce(uploads, 0) AS uploads, coalesce(uploads_long, 0) AS uploads_long
FROM channels c LEFT JOIN posts p ON p.channel_id = c.id LEFT JOIN ups u ON u.channel_id = c.id
WHERE c.id NOT IN {HIDDEN_SQL} AND coalesce(posts, 0) + coalesce(uploads, 0) > 0
ORDER BY uploads, posts""").df()
P, U, UL = d.posts.sum(), d.uploads.sum(), d.uploads_long.sum()
print(d.to_string()); print("posts", P, "uploads", U, "long", UL, "per post", U / P, "channels posting", (d.posts > 0).sum())

f, ax = fig(12, 10)
d["label"] = d.ch.map(short_channel)
y = range(len(d))
ax.hlines(y, d.posts, d.uploads, color=COLORS["grid"], lw=1.5)
ax.scatter(d.uploads, y, s=60, color=COLORS["second"], zorder=3, label="Uploads")
ax.scatter(d.posts, y, s=60, color=COLORS["accent"], zorder=3, label="Community-Posts")
ax.set_yticks(list(y)); ax.set_yticklabels(d.label)
ax.set_xlabel("Anzahl in den letzten drei Monaten (91 Tage bis 18.10.2026)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.margins(y=0.01); ax.set_axisbelow(True)
ax.legend(loc="lower right")

def note(f_):
    ax.text(0.97, 0.22, f"zusammen: {fmt_num(U, 0)} Uploads, {P} Posts", transform=ax.transAxes, ha="right",
            fontsize=14, color=COLORS["fg"])

save(f, "L-music-posts", "posts-gegen-uploads", "Viele Uploads, kaum Posts",
     f"Uploads und Community-Posts je Kanal in den 91 Tagen bis zum 18.10.2026. Zusammen {fmt_num(U, 0)} Uploads und {P} Posts.",
     annotate=note, data=d.drop(columns=["label"]))
