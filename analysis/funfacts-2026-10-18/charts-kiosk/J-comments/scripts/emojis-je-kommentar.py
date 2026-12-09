"""J050: emojis per 100 collected comments (sum of the per-channel top-15 emoji counts, a lower bound).
Channels with at least 1000 collected comments, kiosk-hidden channels removed.
Also prints the recount of the top-emoji tally and the blue-heart share."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from _bars import hbar, label
from chartstyle import db, save, fmt_num, COLORS, HIDDEN_SQL

con = db()
base = f"""
with e as (
  select ch.title, (a.data->>'$.totalComments')::int total,
    from_json(a.data->'$.topEmojis','[{{"emoji":"VARCHAR","n":"INTEGER"}}]') em
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id
  where a.channel_id not in {HIDDEN_SQL} and json_array_length(a.data->'$.topEmojis')>0)"""
print(con.sql(base + " select em[1].emoji top, count(*) n_channels, (select count(*) from e) of_channels from e group by 1 order by 2 desc").df().to_string())
print(con.sql(base + """ , b as (select title, coalesce(list_sum(list_transform(list_filter(em, x->x.emoji='💙'), x->x.n)), 0) blue from e)
  select title, blue, sum(blue) over () all_blue, round(100.0*blue/all_blue, 1) pct from b order by blue desc limit 3""").df().to_string())
df = con.sql(base + """
select title, total, round(100.0*list_sum(list_transform(em, x->x.n))/total, 1) emoji_per_100
from e where total >= 1000 order by emoji_per_100 desc""").df()
print(df.to_string())
a1, a2, low = df.iloc[0], df.iloc[1], df.iloc[-1]
f, ax, pos = hbar(df, "emoji_per_100", accent=[a1.title, a2.title], second=[low.title],
                  xlabel="Emojis je 100 gesammelte Kommentare (mindestens)", xpad=1.2)


def ann(f):
    label(ax, pos[a1.title], a1.emoji_per_100, fmt_num(round(a1.emoji_per_100)))
    label(ax, pos[a2.title], a2.emoji_per_100, fmt_num(round(a2.emoji_per_100)))
    label(ax, pos[low.title], low.emoji_per_100, fmt_num(round(low.emoji_per_100)), COLORS["second"])


save(f, "J-comments", "emojis-je-kommentar", "Emojis in den Kommentaren",
     f"Emojis je 100 gesammelte Kommentare, gezählt über die 15 häufigsten Emojis je Kanal. {a1.title} und {a2.title} "
     f"liegen bei {fmt_num(round(a1.emoji_per_100))}, {low.title} bei {fmt_num(round(low.emoji_per_100))}. "
     f"Kanäle mit mindestens 1.000 gesammelten Kommentaren.",
     annotate=ann, data=df)
