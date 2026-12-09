# L164: how many visible channels use each credited track. Only "Friendships" by Pascal Letoublon is on more than two.
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, fig, save, fmt_num, short_channel, COLORS, HIDDEN_SQL

con = db()
con.execute(f"""create temp view mt as
select lower(m.title) || '|' || lower(m.artist) as track, m.title, m.artist, m.video_id, v.channel_id, c.title as ch, v.is_short, v.published_at
from music_tracks m join videos v on v.id = m.video_id join channels c on c.id = v.channel_id
where coalesce(m.artist, '') <> '' and not regexp_matches(m.artist, '^[0-9]{{4}}$') and v.channel_id not in {HIDDEN_SQL}""")
t = con.sql("select track, any_value(title) title, any_value(artist) artist, count(distinct channel_id) as channels, count(distinct video_id) as videos from mt group by 1").df()
fr = con.sql("""select ch, count(distinct video_id) as videos, bool_and(is_short) as all_shorts, min(published_at)::date as first, max(published_at)::date as last
from mt where title = 'Friendships' and artist = 'Pascal Letoublon' group by 1 order by videos desc""").df()
d = t.groupby("channels").agg(tracks=("track", "size"), examples=("title", lambda s: " / ".join(sorted(s)[:3]))).reset_index()
print(d); print(len(t), "tracks"); print(fr)

f, ax = fig(12, 5.5)
lab = [f"{k} Kanal" if k == 1 else f"{k} Kanälen" for k in d.channels]
ax.barh(lab, d.tracks, color=[COLORS["accent"] if k > 2 else COLORS["muted"] for k in d.channels], height=0.6)
ax.invert_yaxis()
ax.set_xscale("log"); ax.set_xlim(0.5, 400)
ax.xaxis.set_major_formatter(__import__("matplotlib.ticker", fromlist=["FuncFormatter"]).FuncFormatter(lambda x, _: fmt_num(x)))
ax.set_xlabel("Zahl der Songs (logarithmische Achse)")
ax.set_ylabel("Song läuft bei")
ax.grid(axis="x"); ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
ax.set_axisbelow(True)

def note(f_):
    for i, r in d.iterrows():
        txt = fmt_num(r.tracks)
        if r.channels > 2:
            txt = f"„Friendships“ von Pascal Letoublon, {fr.videos.sum()} Shorts"
        elif r.channels == 2:
            txt = f"{r.tracks} Songs"
        else:
            txt = f"{r.tracks} Songs"
        ax.text(r.tracks * 1.15, i, txt, va="center", fontsize=13, color=COLORS["accent"] if r.channels > 2 else COLORS["fg"])

save(f, "L-music-posts", "friendships-geteilter-song", "Der eine geteilte Song",
     f"Songs aus den Musik-Angaben nach der Zahl der Kanäle, die sie nutzen ({len(t)} Songs). Nur „Friendships“ von Pascal Letoublon läuft bei mehr als zwei Kanälen: {len(fr)} Kanäle, {fr.videos.sum()} Shorts.",
     annotate=note, data=t.sort_values(["channels", "videos"], ascending=False))
