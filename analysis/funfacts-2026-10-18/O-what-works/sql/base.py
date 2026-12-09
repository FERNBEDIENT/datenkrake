"""Shared base table for theme O: one row per eligible long-form video with
views/likes at 72 h and all features. Writes base.csv next to this file.
Run from the repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/O-what-works/sql/base.py
"""
import os, re, duckdb, pandas as pd, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DB = "data/csv-2026-10-18/datenkrake.duckdb"

SQL = r"""
with v as (
  select v.id, v.channel_id, v.title, v.published_at, v.duration_s, coalesce(v.was_livestream,false) as was_livestream
  from videos v
  where not coalesce(v.is_short,false)
    -- was_livestream = seen in the Streams tab, which also holds premieres.
    -- Keep Streams-tab videos under 1 h as "premiere_like"; drop longer ones (real streams).
    and (not coalesce(v.was_livestream,false) or v.duration_s < 3600)
    and v.published_at >= timestamp '2026-05-25' and v.published_at < timestamp '2026-10-18'
    and v.published_at + interval 72 hour <= timestamp '2026-10-18 22:08'
), s as (
  select s.video_id, s.observed_at, s.views, s.likes,
         row_number() over (partition by s.video_id order by s.observed_at desc) rn
  from video_stats s join v on v.id = s.video_id
  where s.observed_at <= v.published_at + interval 72 hour
    and s.observed_at >= v.published_at + interval 60 hour
    and s.views > 0            -- trap 3: zero = field missing
)
select v.*, s.observed_at as obs72, s.views as views72, s.likes as likes72,
  date_diff('minute', v.published_at, s.observed_at)/60.0 as age_h
from v join s on s.video_id = v.id and s.rn = 1
"""

def emoji_re():
    return re.compile("[\U0001F000-\U0001FAFF☀-➿⬀-⯿️]")

def build():
    c = duckdb.connect(DB, read_only=True)
    c.execute("SET memory_limit='3GB'")
    b = c.execute(SQL).df()
    ids = b[["id"]]
    c.register("ids", ids)
    tf = c.execute("""
      select video_id id,
        (data->>'$.faces')::DOUBLE faces, (data->>'$.biggestFaceFrac')::DOUBLE face_frac,
        (data->>'$.textWords')::DOUBLE text_words, (data->>'$.brightness')::DOUBLE brightness,
        (data->>'$.saturation')::DOUBLE saturation, (data->>'$.colorfulness')::DOUBLE colorfulness
      from thumbnail_features where video_id in (select id from ids)""").df()
    c.register("pub", b[["id", "published_at"]])
    # titles / descriptions: all versions, and only those first seen within 72 h
    tt = c.execute("""select t.video_id id, count(*) n_titles,
                        count(*) filter (where t.first_seen_at <= p.published_at + interval 72 hour) n_titles72
                      from video_titles t join pub p on p.id = t.video_id group by 1""").df()
    dd = c.execute("""select d.video_id id, count(*) n_desc,
                        count(*) filter (where d.first_seen_at <= p.published_at + interval 72 hour) n_desc72
                      from video_descriptions d join pub p on p.id = d.video_id group by 1""").df()
    # upload context: days since the channel's previous long-form upload, and
    # other uploads (any kind, Shorts included) by the same channel within +-72 h
    ctx = c.execute("""
      with all_v as (select id, channel_id, published_at, is_short from videos),
      lf as (select id, channel_id, published_at,
               lag(published_at) over (partition by channel_id order by published_at) prev
             from all_v where not coalesce(is_short,false))
      select p.id,
        date_diff('minute', lf.prev, lf.published_at)/1440.0 gap_prev_days,
        (select count(*) from all_v o where o.channel_id = lf.channel_id and o.id <> p.id
           and o.published_at between lf.published_at and lf.published_at + interval 72 hour) uploads_next72,
        (select count(*) from all_v o where o.channel_id = lf.channel_id and o.id <> p.id and o.is_short
           and o.published_at between lf.published_at and lf.published_at + interval 72 hour) shorts_next72
      from pub p join lf on lf.id = p.id""").df()
    ad = c.execute("""
      select a.video_id id,
        max(case when s.source='sponsorblock' and s.category='sponsor' then 1 else 0 end) sponsor_sb,
        max(case when s.category='sponsor' then 1 else 0 end) sponsor_any
      from video_ad_segments a left join ad_segments s on s.video_id = a.video_id
      where a.video_id in (select id from ids) group by 1""").df()
    ch = c.execute("select id channel_id, title channel from channels").df()
    for t in (tf, tt, dd, ad, ctx):
        b = b.merge(t, on="id", how="left")
    b = b.merge(ch, on="channel_id", how="left")
    b["n_titles"] = b["n_titles"].fillna(1)
    b["n_desc"] = b["n_desc"].fillna(1)
    b["n_titles72"] = b["n_titles72"].fillna(1).clip(lower=1)
    b["n_desc72"] = b["n_desc72"].fillna(1).clip(lower=1)
    b["ab_test72"] = (b["n_titles72"] > 1).astype(int)
    b["ab_test"] = (b["n_titles"] > 1).astype(int)
    em = emoji_re()
    t = b["title"].fillna("")
    b["title_len"] = t.str.len()
    b["has_number"] = t.str.contains(r"\d").astype(int)
    b["has_question"] = t.str.contains(r"\?").astype(int)
    b["has_exclam"] = t.str.contains("!").astype(int)
    b["has_caps_word"] = t.apply(lambda s: int(any(len(w) >= 3 and w.isupper() and w.isalpha() for w in re.findall(r"[^\W\d_]+", s)))).astype(int)
    b["has_emoji"] = t.apply(lambda s: int(bool(em.search(s))))
    b["has_face"] = np.where(b["faces"].isna(), np.nan, (b["faces"] > 0).astype(float))
    loc = pd.to_datetime(b["published_at"]).dt.tz_localize("UTC").dt.tz_convert("Europe/Berlin")
    b["hour_berlin"] = loc.dt.hour
    b["weekday"] = loc.dt.dayofweek  # 0 = Monday
    b["weekend"] = (b["weekday"] >= 5).astype(int)
    b["premiere_like"] = b["was_livestream"].astype(int)
    b["side"] = np.where(b["published_at"] >= pd.Timestamp("2026-08-24"), "post", "pre")
    b["lpv72"] = b["likes72"] / b["views72"]
    return b

if __name__ == "__main__":
    b = build()
    b.to_csv(os.path.join(HERE, "..", "base.csv"), index=False)
    print(len(b), "videos;", b.channel_id.nunique(), "channels")
    cnt = b.groupby(["channel","premiere_like"]).size().unstack(fill_value=0)
    print(cnt.to_string())
    print(b.groupby("side").size())
    print(b[["faces","n_titles","n_desc","sponsor_sb","likes72"]].notna().mean())
