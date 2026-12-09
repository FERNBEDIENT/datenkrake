# L056: the most credited tracks (videos with the credit), visible channels only.
# Music credits = music_tracks rows with a non-empty artist (empty artist = person/concept tags; '2015' = a game).
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, fmt_pct, short_channel, COLORS, HIDDEN_SQL

con = db()
con.execute(f"""create temp view mt as
select m.*, v.channel_id, c.title as ch, v.is_short from music_tracks m join videos v on v.id = m.video_id join channels c on c.id = v.channel_id
where coalesce(m.artist, '') <> '' and not regexp_matches(m.artist, '^[0-9]{{4}}$') and v.channel_id not in {HIDDEN_SQL}""")
d = con.sql("""select title, artist, count(distinct video_id) as videos, count(distinct channel_id) as channels,
string_agg(distinct ch, ' / ') as channel_titles from mt group by 1, 2 order by videos desc, title limit 10""").df()
all_v = con.sql("select count(distinct video_id) from mt").fetchone()[0]
tflow = con.sql(f"""select count(*) filter (where not is_short) as long_covered,
  count(*) filter (where not is_short and exists (select 1 from music_tracks m where m.video_id = v.id and m.title = 'Charm')) as long_charm,
  count(*) filter (where is_short and exists (select 1 from music_tracks m where m.video_id = v.id and m.title = 'Charm')) as short_charm
from videos v where v.channel_id = (select id from channels where title = 'T-Flow Smart Home') and v.last_polled_at >= TIMESTAMP '2026-06-25 21:04'""").df()
print(d.to_string()); print("credited videos", all_v); print(tflow)

d = d.iloc[::-1].reset_index(drop=True)
d["label"] = [f"„{t}“ ({short_channel(c) if n == 1 else f'{n} Kanäle'})" for t, c, n in zip(d.title, d.channel_titles, d.channels)]
f, ax = fig(12, 6.75)
ax.barh(d.label, d.videos, color=[COLORS["accent"] if t == "Charm" else COLORS["muted"] for t in d.title], height=0.7)
ax.set_xlabel("Videos mit diesem Song in den Musik-Angaben")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0, labelsize=12)
ax.set_axisbelow(True)

def note(f_):
    i = d.index[d.title == "Charm"][0]
    ax.text(d.videos[i] + 0.5, i, f"{tflow.long_charm[0]} von {tflow.long_covered[0]} langen Videos von T-Flow", va="center",
            fontsize=13, color=COLORS["accent"])
    ax.set_xlim(0, 60)

save(f, "L-music-posts", "charm-meistgenutzter-song", "Charm, der Song von T-Flow",
     f"Die zehn Songs, die in den meisten Videos als Musik angegeben sind. „Charm“ von Anno Domini Beats steht in {d.videos.max()} Videos, alle von T-Flow Smart Home, und damit in {fmt_pct(100 * d.videos.max() / all_v)} aller {all_v} Videos mit Musikangabe.",
     annotate=note, data=d.drop(columns=["label"]).iloc[::-1])
