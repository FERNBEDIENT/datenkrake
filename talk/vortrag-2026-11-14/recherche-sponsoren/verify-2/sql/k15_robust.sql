-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k15_robust.sql --limit 80
-- K15: robustness of "top 5 by comment warmth are all open source" (LLM reading, brandSignals.audienceSentiment).
-- Own brand normalisation (lower/trim + a few aliases), claude-haiku-5-5, long videos of the 39.
CREATE TEMP TABLE bs AS
SELECT l.video_id, v.key, coalesce(cc.total_fetched, 0) AS n_comments,
       CASE lower(trim(u.b->>'brand')) WHEN 'philips' THEN 'philips hue' WHEN 'hue' THEN 'philips hue' WHEN 'nabu casa' THEN 'home assistant'
         WHEN 'homeassistant' THEN 'home assistant' WHEN 'fritz' THEN 'avm / fritz' WHEN 'avm' THEN 'avm / fritz' WHEN 'unifi' THEN 'ubiquiti / unifi' WHEN 'ubiquiti' THEN 'ubiquiti / unifi'
         WHEN 'eq-3' THEN 'homematic' WHEN 'homematic ip' THEN 'homematic' ELSE lower(trim(u.b->>'brand')) END AS brand,
       TRY_CAST(u.b->>'audienceSentiment' AS INTEGER) AS aus
FROM analysis_llm_video l JOIN v ON v.id = l.video_id
LEFT JOIN comment_counts cc ON cc.video_id = v.id,
     unnest(from_json(l.data->'brandSignals', '["JSON"]')) AS u(b)
WHERE l.model = 'claude-haiku-5-5' AND NOT v.short;
DELETE FROM bs WHERE aus IS NULL;
CREATE TEMP TABLE oss AS SELECT unnest(['home assistant','esphome','iobroker','fhem','node-red','tasmota','proxmox','openhab','homebridge','zigbee2mqtt','frigate','pi-hole','grafana','nextcloud','mosquitto','wled','openwrt','valetudo','influxdb','docker','linux','debian','ubuntu','openmediavault','truenas','unraid','esp32','arduino','openbeken','deconz','phoscon']) AS brand;
CREATE TEMP TABLE chm AS SELECT key, avg(aus) ch_aus FROM bs GROUP BY 1;
-- (1) top 8 under different rules: (a) the researcher's thresholds, channel-adjusted; (b) raw mean;
-- (c) only videos with >= 20 collected comments; (d) looser thresholds 25 readings / 5 channels; (e) stricter 80 / 10
CREATE TEMP TABLE rules(rule VARCHAR, min_n INT, min_ch INT, min_nz INT, min_comments INT, adjusted BOOLEAN);
INSERT INTO rules VALUES ('a researcher rule',40,6,20,0,true), ('b raw mean',40,6,20,0,false), ('c >=20 comments',40,6,20,20,true),
 ('d 25 readings/5 ch',25,5,10,0,true), ('e 80 readings/10 ch',80,10,40,0,true);
SELECT rule, list(brand || CASE WHEN is_oss THEN '*' ELSE '' END ORDER BY score DESC)[1:8] AS top8 FROM (
  SELECT r.rule, b.brand, b.brand IN (SELECT brand FROM oss) AS is_oss,
         CASE WHEN any_value(r.adjusted) THEN avg(b.aus - m.ch_aus) ELSE avg(b.aus) END AS score,
         count(*) n, count(DISTINCT b.key) nch, count(*) FILTER (WHERE b.aus <> 0) nz,
         any_value(r.min_n) min_n, any_value(r.min_ch) min_ch, any_value(r.min_nz) min_nz
  FROM rules r, bs b JOIN chm m USING (key) WHERE b.n_comments >= r.min_comments
  GROUP BY 1, 2, 3) WHERE n >= min_n AND nch >= min_ch AND nz >= min_nz
GROUP BY 1 ORDER BY 1;
-- (2) within the same video: videos with signals for both an open-source and another brand
WITH per AS (SELECT video_id, avg(aus) FILTER (WHERE brand IN (SELECT brand FROM oss)) o, avg(aus) FILTER (WHERE brand NOT IN (SELECT brand FROM oss)) x FROM bs GROUP BY 1)
SELECT count(*) videos, avg(o) oss_mean, avg(x) other_mean, avg(o - x) mean_diff, count(*) FILTER (WHERE o > x) oss_higher, count(*) FILTER (WHERE o < x) oss_lower, count(*) FILTER (WHERE o = x) equal
FROM per WHERE o IS NOT NULL AND x IS NOT NULL;
-- (3) concentration: the top-5 brands, their biggest channel and the adjusted score without it
WITH s AS (SELECT b.brand, b.key, count(*) n, sum(b.aus - m.ch_aus) adj FROM bs b JOIN chm m USING (key) WHERE b.brand IN ('fhem','proxmox','home assistant','iobroker','esphome','roborock','knx') GROUP BY 1,2),
     t AS (SELECT brand, arg_max(key, n) top_key, max(n) top_n, sum(n) all_n FROM s GROUP BY 1)
SELECT t.brand, t.top_key, t.top_n, t.all_n, round(t.top_n / t.all_n, 2) top_share,
       sum(s.adj) / sum(s.n) adj_all, sum(s.adj) FILTER (WHERE s.key <> t.top_key) / sum(s.n) FILTER (WHERE s.key <> t.top_key) adj_without_top
FROM s JOIN t USING (brand) GROUP BY ALL ORDER BY adj_all DESC;
-- (4) coverage of this part: haiku long videos with any brand signal, and the share with zero collected comments
SELECT count(DISTINCT video_id) videos, count(DISTINCT video_id) FILTER (WHERE n_comments = 0) videos_no_comments, count(*) signals, count(*) FILTER (WHERE aus <> 0) nonzero FROM bs;
