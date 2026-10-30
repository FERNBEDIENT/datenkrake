-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/06_open_source_liebling.sql --limit 80
-- Do the comments like free/open-source software more than brands you pay for?
-- Part A (LLM reading, analysis_llm_video.brandSignals.audienceSentiment, -2..+2, 0 = neutral or no signal),
--   claude-haiku-5-5 only, long videos only, 39 channels. Channel-adjusted: each signal minus the mean audience
--   sentiment of all signals on the same channel, so warm channels (many HA tutorials) do not make a brand look warm.
-- Part B (no LLM): the same split by video title words, using the keyword-based comment sentiment and intents in
--   analysis_comments_video, standardised by channel (observed / expected). Long videos, all before 24.08.2026.

CREATE TEMP TABLE bs AS
SELECT l.video_id, v.key,
       CASE lower(trim(u.b->>'brand'))
         WHEN 'philips' THEN 'philips hue' WHEN 'hue' THEN 'philips hue' WHEN 'nabu casa' THEN 'home assistant'
         WHEN 'avm' THEN 'avm / fritz' WHEN 'fritz' THEN 'avm / fritz' WHEN 'fritz!' THEN 'avm / fritz'
         WHEN 'ubiquiti' THEN 'ubiquiti / unifi' WHEN 'unifi' THEN 'ubiquiti / unifi'
         WHEN 'eq-3' THEN 'homematic' WHEN 'homematic ip' THEN 'homematic' WHEN 'eq3' THEN 'homematic'
         ELSE lower(trim(u.b->>'brand')) END AS brand,
       TRY_CAST(u.b->>'creatorSentiment' AS INTEGER) AS cs,
       TRY_CAST(u.b->>'audienceSentiment' AS INTEGER) AS aus
FROM analysis_llm_video l JOIN v ON v.id = l.video_id,
     unnest(from_json(l.data->'brandSignals', '["JSON"]')) AS u(b)
WHERE l.model = 'claude-haiku-5-5' AND NOT v.short;
DELETE FROM bs WHERE cs IS NULL OR aus IS NULL;

CREATE TEMP TABLE oss(brand VARCHAR);
INSERT INTO oss VALUES ('home assistant'), ('esphome'), ('iobroker'), ('fhem'), ('node-red'), ('tasmota'), ('proxmox'),
  ('openhab'), ('homebridge'), ('zigbee2mqtt'), ('frigate'), ('pi-hole'), ('grafana'), ('nextcloud'), ('mosquitto'),
  ('wled'), ('openwrt'), ('valetudo'), ('influxdb'), ('docker'), ('linux'), ('debian'), ('ubuntu'), ('openmediavault'),
  ('truenas'), ('unraid'), ('esp32'), ('arduino'), ('openbeken'), ('deconz'), ('phoscon');

CREATE TEMP TABLE chm AS SELECT key, avg(aus) AS ch_aus, avg(cs) AS ch_cs FROM bs GROUP BY 1;

CREATE TEMP TABLE pb AS
SELECT b.brand, (b.brand IN (SELECT brand FROM oss)) AS open_source, count(*) AS signals, count(DISTINCT b.key) AS channels,
       avg(b.aus) AS audience_mean, avg(b.aus - m.ch_aus) AS audience_vs_channel,
       avg(b.cs) AS creator_mean, avg(b.cs - m.ch_cs) AS creator_vs_channel
FROM bs b JOIN chm m USING (key)
GROUP BY 1, 2 HAVING count(*) >= 40 AND count(DISTINCT b.key) >= 6 AND count(*) FILTER (WHERE b.aus <> 0) >= 20;

-- A1: brands ranked by channel-adjusted comment warmth (LLM reading)
SELECT row_number() OVER (ORDER BY audience_vs_channel DESC) AS rnk, brand, open_source, signals, channels,
       audience_mean, audience_vs_channel, creator_mean
FROM pb ORDER BY rnk;

-- A2: where do the open-source brands land?
SELECT count(*) AS brands, count(*) FILTER (WHERE open_source) AS oss_brands,
       list(brand ORDER BY audience_vs_channel DESC) FILTER (WHERE open_source) AS oss_list,
       (SELECT list(brand ORDER BY audience_vs_channel DESC) FROM (SELECT * FROM pb ORDER BY audience_vs_channel DESC LIMIT 8)) AS top8
FROM pb;

-- A3: pooled over all signals, open source vs everything else, raw and channel-adjusted
SELECT (b.brand IN (SELECT brand FROM oss)) AS open_source, count(*) AS signals, count(DISTINCT b.video_id) AS videos,
       avg(b.aus) AS audience_mean, avg(b.aus - m.ch_aus) AS audience_vs_channel,
       avg((b.aus > 0)::INT) FILTER (WHERE b.aus <> 0) AS pos_share_of_nonzero
FROM bs b JOIN chm m USING (key) GROUP BY 1;

-- B: no LLM. Video title words, comment sentiment and intents from the keyword analysis, channel-standardised
CREATE TEMP TABLE cv AS
SELECT v.id, v.key, lower(v.title) AS t,
       (c.data->>'commentCount')::BIGINT AS comments,
       (c.data->>'positiveCount')::BIGINT AS pos_c, (c.data->>'negativeCount')::BIGINT AS neg_c,
       (c.data->'intents'->>'gratitude')::BIGINT AS thanks, (c.data->'intents'->>'praise')::BIGINT AS praise,
       (c.data->'intents'->>'disappointment')::BIGINT AS disap, (c.data->'intents'->>'purchaseIntent')::BIGINT AS buy,
       (c.data->'intents'->>'howToQuestion')::BIGINT AS howto
FROM analysis_comments_video c JOIN v ON v.id = c.video_id
WHERE NOT v.short AND (c.data->>'commentCount')::BIGINT > 0;
CREATE TEMP TABLE cr AS
SELECT key, sum(pos_c)::DOUBLE / sum(comments) AS r_pos, sum(neg_c)::DOUBLE / sum(comments) AS r_neg,
       sum(thanks)::DOUBLE / sum(comments) AS r_thanks, sum(praise)::DOUBLE / sum(comments) AS r_praise,
       sum(disap)::DOUBLE / sum(comments) AS r_disap, sum(buy)::DOUBLE / sum(comments) AS r_buy,
       sum(howto)::DOUBLE / sum(comments) AS r_howto
FROM cv GROUP BY 1;
CREATE TEMP TABLE grp AS
SELECT cv.*, CASE
  WHEN regexp_matches(t, 'home ?assistant|esphome|iobroker|fhem|node-?red|tasmota|proxmox|openhab|homebridge|zigbee2mqtt|frigate|pi-hole|grafana|nextcloud|wled|valetudo') THEN 'open source'
  WHEN regexp_matches(t, 'aqara|shelly|\bhue\b|switchbot|sonoff|homematic|fritz|tado|nuki|ikea|tuya|eufy|reolink|ecovacs|roborock|dreame|ecoflow|anker|zendure|netatmo|bosch|eve\b|govee|meross|xiaomi|ring\b|amazon|alexa|google|apple|homekit|samsung|dyson|sonos') THEN 'marke'
  ELSE 'sonst' END AS g
FROM cv;
SELECT g, count(*) AS videos, count(DISTINCT key) AS channels, sum(comments) AS comments,
       sum(pos_c) / sum(comments * r_pos) AS positive_obs_exp, sum(neg_c) / sum(comments * r_neg) AS negative_obs_exp,
       sum(thanks) / sum(comments * r_thanks) AS thanks_obs_exp, sum(praise) / sum(comments * r_praise) AS praise_obs_exp,
       sum(disap) / sum(comments * r_disap) AS disappointment_obs_exp, sum(buy) / sum(comments * r_buy) AS buy_obs_exp,
       sum(howto) / sum(comments * r_howto) AS howto_obs_exp
FROM grp JOIN cr USING (key) GROUP BY 1 ORDER BY 1;

-- A4: within channel. Channels with >= 10 open-source and >= 10 other signals: is the open-source mean warmer?
SELECT count(*) AS channels, count(*) FILTER (WHERE oss_aus > other_aus) AS oss_warmer, median(oss_aus - other_aus) AS median_diff,
       list(ch.title || ' ' || round(oss_aus, 2) || '/' || round(other_aus, 2) ORDER BY oss_n DESC) AS detail
FROM (
  SELECT key, avg(aus) FILTER (WHERE brand IN (SELECT brand FROM oss)) AS oss_aus, count(*) FILTER (WHERE brand IN (SELECT brand FROM oss)) AS oss_n,
         avg(aus) FILTER (WHERE brand NOT IN (SELECT brand FROM oss)) AS other_aus, count(*) FILTER (WHERE brand NOT IN (SELECT brand FROM oss)) AS other_n
  FROM bs GROUP BY 1
) x JOIN ch USING (key) WHERE oss_n >= 10 AND other_n >= 10;

-- A5: the same ranking with all models (DeepSeek included), to see it is not a Haiku habit
CREATE TEMP TABLE bs_all AS
SELECT l.model, v.key, lower(trim(u.b->>'brand')) AS brand, TRY_CAST(u.b->>'audienceSentiment' AS INTEGER) AS aus
FROM analysis_llm_video l JOIN v ON v.id = l.video_id, unnest(from_json(l.data->'brandSignals', '["JSON"]')) AS u(b)
WHERE l.model LIKE 'deepseek%' AND NOT v.short;
SELECT (brand IN (SELECT brand FROM oss)) AS open_source, count(*) AS signals, avg(aus) AS audience_mean,
       avg((aus > 0)::INT) FILTER (WHERE aus <> 0) AS pos_share_of_nonzero
FROM bs_all WHERE aus IS NOT NULL GROUP BY 1;
