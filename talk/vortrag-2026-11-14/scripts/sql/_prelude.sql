-- Runs once before every fact. build_deck_data.py fills in {SNAPSHOT_UTC} (DB clock at the
-- start of the export, UTC) and {KEYS_CSV} (scripts/channel_keys.csv).
-- Timestamps in the snapshot are naive UTC. With the session time zone set to UTC,
-- berlin(t) turns them into Berlin wall-clock time (DuckDB's default on this machine is
-- Europe/Berlin, which would make the conversion a no-op).
SET TimeZone='UTC';

CREATE TEMP TABLE snap AS SELECT TIMESTAMP '{SNAPSHOT_UTC}' AS ts;

-- the 39 channels the kiosk shows, with the deck's keys; idx = position in meta.channel_order
CREATE TEMP TABLE ch AS
SELECT k.key, k.title, k.channel_id, (row_number() OVER (ORDER BY k.key) - 1)::INTEGER AS idx
FROM read_csv('{KEYS_CSV}', header=true, all_varchar=true) k
JOIN kiosk_channel_config c ON c.channel_id = k.channel_id AND c.visible;

CREATE TEMP MACRO berlin(t) AS timezone('Europe/Berlin', t::TIMESTAMPTZ);

-- videos of the 39 channels, published before the snapshot
CREATE TEMP TABLE v AS
SELECT vi.*, ch.key, ch.idx,
       berlin(vi.published_at) AS pub_local,
       coalesce(vi.is_short, false) AS short,
       coalesce(vi.was_livestream, false) AS live
FROM videos vi JOIN ch ON ch.channel_id = vi.channel_id
WHERE vi.published_at <= (SELECT ts FROM snap);

-- highest view count ever observed per video. The collector wrote 0 when the field was
-- missing, so the last row can be a false 0; views only ever grow.
CREATE TEMP TABLE vmax AS
SELECT s.video_id, max(s.views) AS views, arg_max(s.likes, s.observed_at) AS likes,
       max(s.observed_at) AS last_obs, count(*) AS n_obs
FROM video_stats s JOIN v ON v.id = s.video_id
GROUP BY 1;

-- daily maximum of the displayed subscriber count (YouTube rounds it to three digits)
CREATE TEMP TABLE subs_day AS
SELECT ch.key, cs.observed_at::DATE AS day, max(cs.subscribers) AS subs, count(*) AS polls
FROM channel_stats cs JOIN ch ON ch.channel_id = cs.channel_id
WHERE cs.subscribers IS NOT NULL
GROUP BY 1, 2;
