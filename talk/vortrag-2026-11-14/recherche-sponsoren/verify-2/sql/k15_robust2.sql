-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k15_robust2.sql --limit 80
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
-- K15 follow-up: why FHEM, Proxmox and ESPHome leave the top under rule (c) and (e); pooled shares in videos with >= 20 comments
SELECT b.brand, count(*) n_all, count(DISTINCT key) ch_all, count(*) FILTER (WHERE aus <> 0) nz_all,
       count(*) FILTER (WHERE n_comments >= 20) n_c20, count(DISTINCT key) FILTER (WHERE n_comments >= 20) ch_c20,
       count(*) FILTER (WHERE n_comments >= 20 AND aus <> 0) nz_c20,
       avg(aus) FILTER (WHERE n_comments = 0) mean_aus_no_comments
FROM bs b WHERE brand IN ('fhem','proxmox','esphome','home assistant','iobroker','roborock') GROUP BY 1 ORDER BY 1;
SELECT n_comments >= 20 AS c20, (brand IN (SELECT brand FROM oss)) AS open_source, count(*) signals,
       round(avg((aus > 0)::INT) FILTER (WHERE aus <> 0), 3) pos_share_of_nonzero, round(avg(aus), 3) mean_aus
FROM bs GROUP BY 1, 2 ORDER BY 1, 2;
-- signals in videos without collected comments: what the model wrote
SELECT aus, count(*) FROM bs WHERE n_comments = 0 GROUP BY 1 ORDER BY 1;
