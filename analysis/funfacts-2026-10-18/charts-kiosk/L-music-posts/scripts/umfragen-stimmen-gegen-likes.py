# L057: community-tab polls, votes vs likes on the same poll. Per visible channel (>= 2 polls with a like count):
# median likes and median votes of its polls, log scale. Plus the overall count of polls with more votes than likes.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, COLORS, HIDDEN_SQL
from matplotlib.ticker import FuncFormatter

con = db()
con.execute(f"""create temp view pp as
SELECT p.id, c.title AS channel,
       TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes,
       TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS poll_votes
FROM channel_posts p JOIN channels c ON c.id = p.channel_id
WHERE json_type(p.data->'$.poll') = 'OBJECT' AND p.channel_id NOT IN {HIDDEN_SQL}""")
tot = con.sql("""select count(*) as polls, count(likes) as with_likes, count(*) filter (where poll_votes > likes) as votes_gt_likes,
median(poll_votes / likes) as median_votes_per_like from pp""").df()
d = con.sql("""select channel, count(*) as polls, median(likes) as median_likes, median(poll_votes) as median_votes,
min(poll_votes / likes) as min_ratio from pp where likes is not null group by 1 having count(*) >= 2 order by median_votes""").df()
print(tot); print(d.to_string())

f, ax = fig(12, 8)
d["label"] = d.channel.map(short_channel)
y = range(len(d))
ax.hlines(y, d.median_likes, d.median_votes, color=COLORS["muted"], lw=1.5)
ax.scatter(d.median_likes, y, s=90, color=COLORS["second"], zorder=3, label="Likes")
ax.scatter(d.median_votes, y, s=90, color=COLORS["accent"], zorder=3, label="Stimmen")
ax.set_yticks(list(y)); ax.set_yticklabels(d.label)
ax.set_xscale("log")
ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xlabel("Median je Umfrage (logarithmische Achse)")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
ax.set_axisbelow(True)
ax.legend(loc="lower right")
ax.set_ylim(-0.6, len(d) + 1.4)

def note(f_):
    r = tot.iloc[0]
    ax.text(0.02, 0.97, f"{int(r.votes_gt_likes)} von {int(r.with_likes)} Umfragen: mehr Stimmen als Likes\nim Mittel {fmt_num(r.median_votes_per_like, 0)}× so viele",
            transform=ax.transAxes, va="top", fontsize=14, color=COLORS["accent"])

save(f, "L-music-posts", "umfragen-stimmen-gegen-likes", "Umfragen: Stimmen schlagen Likes",
     f"Community-Umfragen je Kanal (ab 2 Umfragen mit Like-Zahl): Median der Likes und der Stimmen pro Umfrage. Alle {int(tot.with_likes[0])} Umfragen mit Like-Zahl haben mehr Stimmen als Likes, im Median {fmt_num(tot.median_votes_per_like[0], 0)}-mal so viele.",
     annotate=note, data=d)
