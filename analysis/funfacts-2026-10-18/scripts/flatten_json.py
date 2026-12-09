"""Add flattened helper tables to the DuckDB snapshot (one-off, read-write).
JSON is parsed in Python in batches; DuckDB's lateral unnest over the whole
transcripts table spilled >14 GB and died."""
import sys, json, pathlib, duckdb, pandas as pd
DB = pathlib.Path(sys.argv[1]) / "datenkrake.duckdb"
con = duckdb.connect(str(DB))
con.execute("SET memory_limit='4GB'")

def flatten(src_table, key_cols, json_col, out_table, out_cols, row_fn, batch=400):
    con.execute(f"DROP TABLE IF EXISTS {out_table}")
    ids = [r[0] for r in con.execute(f"select video_id from {src_table} where {json_col} is not null order by video_id").fetchall()]
    first = True
    for i in range(0, len(ids), batch):
        keysel = "".join(c + ", " for c in key_cols)
        rows = con.execute(f"select video_id, {keysel}{json_col}::VARCHAR from {src_table} where video_id in (select unnest(?::VARCHAR[]))", [ids[i:i+batch]]).fetchall()
        out = []
        for r in rows:
            vid, keys, js = r[0], r[1:-1], r[-1]
            try: arr = json.loads(js)
            except Exception: continue
            if not isinstance(arr, list): continue
            for idx, el in enumerate(arr):
                out.append((vid, *keys, idx, *row_fn(el)))
        df = pd.DataFrame(out, columns=["video_id", *key_cols, "idx", *out_cols])
        if first:
            con.execute(f"CREATE TABLE {out_table} AS SELECT * FROM df"); first = False
        else:
            con.execute(f"INSERT INTO {out_table} SELECT * FROM df")
        print(f"{out_table}: {i+len(rows)}/{len(ids)} videos", end="\r", flush=True)
    print(); print(out_table, con.execute(f"select count(*), count(distinct video_id) from {out_table}").fetchone(), flush=True)

flatten("transcripts", [], "segments", "transcript_segments", ["start_s", "duration_s", "text"],
        lambda e: (float(e.get("start") or 0), float(e.get("duration") or 0), e.get("text")))
flatten("video_heatmap", ["duration_ms"], "markers", "heatmap_markers", ["start_ms", "marker_duration_ms", "score"],
        lambda e: (e.get("startMs"), e.get("durationMs"), e.get("score")))
flatten("video_ad_segments", ["duration_ms"], "segments", "ad_segments", ["source", "category", "start_ms", "end_ms"],
        lambda e: (e.get("source"), e.get("category"), e.get("startMs"), e.get("endMs")))
flatten("video_music", [], "tracks", "music_tracks", ["title", "artist", "album", "track_video_id"],
        lambda e: (e.get("title"), e.get("artist"), e.get("album"), e.get("videoId")))

con.execute("DROP TABLE IF EXISTS video_stats_latest")
con.execute("""CREATE TABLE video_stats_latest AS
    SELECT video_id, max(observed_at) AS observed_at, arg_max(views, observed_at) AS views,
           arg_max(likes, observed_at) AS likes, count(*) AS n_obs, min(observed_at) AS first_observed_at
    FROM video_stats GROUP BY video_id""")
print("video_stats_latest", con.execute("select count(*) from video_stats_latest").fetchone())
con.execute("CHECKPOINT"); con.close(); print("done")
