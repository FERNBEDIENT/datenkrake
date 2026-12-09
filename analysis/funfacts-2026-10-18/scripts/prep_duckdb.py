"""Flatten the big JSON columns into plain tables and add helper views."""
import sys, pathlib, duckdb
DB = pathlib.Path(sys.argv[1]) / "datenkrake.duckdb"
con = duckdb.connect(str(DB))
con.execute("LOAD json; SET memory_limit='12GB'; SET threads=8; SET preserve_insertion_order=false;")
con.execute(f"SET temp_directory='{(DB.parent / 'duckdb_tmp').as_posix()}'")

# transcript segments, in batches by video_id to stay inside memory
con.execute("DROP TABLE IF EXISTS transcript_segments")
con.execute("""CREATE TABLE transcript_segments (video_id VARCHAR, idx INTEGER, start_s DOUBLE, duration_s DOUBLE, text VARCHAR)""")
ids = [r[0] for r in con.execute("SELECT video_id FROM transcripts WHERE no_transcript IS NOT TRUE AND segments IS NOT NULL ORDER BY video_id").fetchall()]
B = 400
for i in range(0, len(ids), B):
    chunk = ids[i:i+B]
    con.execute("""INSERT INTO transcript_segments
        SELECT t.video_id, u.i - 1, s.start, s.duration, s.text
        FROM transcripts t,
             unnest(from_json(t.segments, '[{"text":"VARCHAR","start":"DOUBLE","duration":"DOUBLE"}]')) WITH ORDINALITY AS u(s, i)
        WHERE t.video_id IN (SELECT unnest(?::VARCHAR[]))""", [chunk])
    print(f"segments {i+len(chunk)}/{len(ids)}", flush=True)

con.execute("DROP TABLE IF EXISTS heatmap_markers")
con.execute("""CREATE TABLE heatmap_markers AS
    SELECT h.video_id, h.duration_ms, u.i - 1 AS idx, m.startMs AS start_ms, m.durationMs AS duration_ms_marker, m.score
    FROM video_heatmap h, unnest(from_json(h.markers, '[{"startMs":"BIGINT","durationMs":"BIGINT","score":"DOUBLE"}]')) WITH ORDINALITY AS u(m, i)""")

con.execute("DROP TABLE IF EXISTS ad_segments")
con.execute("""CREATE TABLE ad_segments AS
    SELECT a.video_id, a.duration_ms, u.i - 1 AS idx, s.source, s.category, s.startMs AS start_ms, s.endMs AS end_ms
    FROM video_ad_segments a, unnest(from_json(a.segments, '[{"source":"VARCHAR","category":"VARCHAR","startMs":"BIGINT","endMs":"BIGINT"}]')) WITH ORDINALITY AS u(s, i)""")

con.execute("DROP TABLE IF EXISTS music_tracks")
con.execute("""CREATE TABLE music_tracks AS
    SELECT m.video_id, u.i - 1 AS idx, t.title, t.artist, t.album, t.videoId AS track_video_id
    FROM video_music m, unnest(from_json(m.tracks, '[{"title":"VARCHAR","artist":"VARCHAR","album":"VARCHAR","videoId":"VARCHAR"}]')) WITH ORDINALITY AS u(t, i)""")

# helper views
con.execute("""CREATE OR REPLACE VIEW video_stats_latest AS
    SELECT video_id, arg_max(observed_at, observed_at) AS observed_at, arg_max(views, observed_at) AS views,
           arg_max(likes, observed_at) AS likes, count(*) AS n_obs, min(observed_at) AS first_observed_at
    FROM video_stats GROUP BY video_id""")
con.execute("""CREATE OR REPLACE VIEW channel_stats_latest AS
    SELECT channel_id, arg_max(observed_at, observed_at) AS observed_at, arg_max(subscribers, observed_at) AS subscribers,
           arg_max(video_count, observed_at) AS video_count FROM channel_stats GROUP BY channel_id""")
# views/likes at fixed ages for videos published inside the window (last row at or before the age)
con.execute("""CREATE OR REPLACE VIEW video_stats_at_age AS
    WITH v AS (SELECT id, channel_id, published_at, is_short FROM videos WHERE published_at >= TIMESTAMP '2026-05-25 20:00:00')
    SELECT v.id AS video_id, v.channel_id, v.published_at, v.is_short, a.h AS age_h,
           arg_max(s.views, s.observed_at) AS views, arg_max(s.likes, s.observed_at) AS likes,
           max(s.observed_at) AS observed_at
    FROM v JOIN (VALUES (1),(6),(24),(72),(168),(720)) AS a(h) ON true
    JOIN video_stats s ON s.video_id = v.id
         AND s.observed_at <= v.published_at + a.h * INTERVAL 1 HOUR
         AND s.observed_at >  v.published_at + a.h * INTERVAL 1 HOUR - INTERVAL 3 HOUR
    GROUP BY ALL""")
for t in ["transcript_segments", "heatmap_markers", "ad_segments", "music_tracks"]:
    print(t, con.execute(f"SELECT count(*) FROM {t}").fetchone()[0])
con.close()
print("done")
