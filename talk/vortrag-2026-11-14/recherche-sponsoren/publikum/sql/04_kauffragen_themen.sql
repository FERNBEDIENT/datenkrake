-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/04_kauffragen_themen.sql --limit 80
-- Which product topics and brands make the comments talk about buying?
-- Comment side: analysis_comments_video.intents.purchaseIntent, a keyword search over all collected comments of a video
-- (wo kann man / wo gibt es / wo kaufen / Link für / Bezugsquelle / gibt es das / Preis / kostet / teuer / günstig / amazon.),
-- counted as hits, creator replies included. Topic side: the video title (deterministic word match), no LLM.
-- Standardised by channel: expected hits = comments of each video x the purchase-hit rate of all comment-analysed long
-- videos of the same channel, so a topic is not high just because a price-heavy channel makes many such videos.
-- Long videos only (Shorts have almost no comment analyses). All comment-analysed long videos are from before 24.08.2026.

CREATE TEMP TABLE cv AS
SELECT v.id, v.key, v.title, lower(v.title) AS t, v.pub_local,
       (c.data->>'commentCount')::BIGINT AS comments,
       (c.data->'intents'->>'purchaseIntent')::BIGINT AS buy,
       (c.data->'intents'->>'productInquiry')::BIGINT AS which,
       (c.data->'intents'->>'gratitude')::BIGINT AS thanks
FROM analysis_comments_video c JOIN v ON v.id = c.video_id
WHERE NOT v.short AND (c.data->>'commentCount')::BIGINT > 0;

CREATE TEMP TABLE chrate AS
SELECT key, sum(buy)::DOUBLE / sum(comments) AS r_buy, sum(which)::DOUBLE / sum(comments) AS r_which,
       sum(thanks)::DOUBLE / sum(comments) AS r_thanks, count(*) AS n
FROM cv GROUP BY 1;

CREATE TEMP TABLE topic(name VARCHAR, re VARCHAR);
INSERT INTO topic VALUES
 ('Saugroboter', '(saug|wisch|mop).{0,12}roboter|saugroboter|robot vacuum|roborock|dreame|ecovacs|deebot|narwal|mova\b|tineco'),
 ('Mähroboter', 'mähroboter|rasenmäher|mammotion|segway navimow|navimow|worx|husqvarna'),
 ('Balkonkraftwerk und Speicher', 'balkonkraftwerk|stromspeicher|batteriespeicher|speicher|powerstation|ecoflow|zendure|anker solix|solix|marstek|growatt|pv-anlage|photovoltaik|solar'),
 ('Kameras und Türklingeln', 'kamera|camera|türklingel|doorbell|reolink|eufy|ring\b|überwachung'),
 ('Home Assistant', 'home ?assistant'),
 ('Saugroboter-Marke Roborock', 'roborock'),
 ('Saugroboter-Marke Dreame', 'dreame'),
 ('Saugroboter-Marke Ecovacs', 'ecovacs|deebot'),
 ('Aqara', 'aqara'),
 ('Shelly', 'shelly'),
 ('Philips Hue', '\bhue\b'),
 ('SwitchBot', 'switchbot'),
 ('Sonoff', 'sonoff'),
 ('Homematic', 'homematic'),
 ('Fritz!Box / AVM', 'fritz|avm'),
 ('Tado', 'tado'),
 ('Nuki und Türschlösser', 'nuki|türschloss|smart lock|smartlock'),
 ('IKEA', 'ikea'),
 ('Apple / HomeKit', 'apple|homekit|homepod'),
 ('Amazon / Alexa', 'alexa|echo\b|amazon'),
 ('Google / Nest', 'google|nest\b'),
 ('Zigbee', 'zigbee'),
 ('Matter / Thread', 'matter|thread'),
 ('Heizung und Thermostate', 'heizung|thermostat|heizkörper|wärmepumpe'),
 ('Licht und LED', 'licht|led|lampe|beleuchtung|govee|nanoleaf'),
 ('Raspberry Pi / ESP', 'raspberry|esp32|esp8266|esphome|wemos'),
 ('3D-Druck', '3d[- ]?druck|3d[- ]?drucker|bambu|creality|prusa'),
 ('Tests, Vergleiche, Kaufberatung', '\btest\b|vergleich|kaufberatung|lohnt|\bvs\.?\b|im test'),
 ('Deals und Angebote', 'deal|angebot|black friday|prime day|schnäppchen|rabatt|sale');

CREATE TEMP TABLE hits AS
SELECT tp.name, cv.*
FROM cv JOIN topic tp ON regexp_matches(cv.t, tp.re);

-- per topic: raw rate and channel-standardised observed/expected, with cell sizes
SELECT h.name, count(*) AS videos, count(DISTINCT h.key) AS channels, sum(h.comments) AS comments,
       sum(h.buy) AS buy_hits, sum(h.buy) * 100.0 / sum(h.comments) AS buy_per_100,
       sum(h.buy) / sum(h.comments * r.r_buy) AS buy_obs_exp,
       sum(h.which) / sum(h.comments * r.r_which) AS which_obs_exp,
       sum(h.thanks) / sum(h.comments * r.r_thanks) AS thanks_obs_exp,
       max(h.pub_local)::DATE AS last_pub
FROM hits h JOIN chrate r USING (key)
GROUP BY 1 HAVING count(*) >= 15 AND count(DISTINCT h.key) >= 3
ORDER BY buy_obs_exp DESC;

-- all comment-analysed long videos, for the baseline
SELECT count(*) AS videos, count(DISTINCT key) AS channels, sum(comments) AS comments, sum(buy) AS buy_hits,
       sum(buy) * 100.0 / sum(comments) AS buy_per_100, min(pub_local)::DATE AS first_pub, max(pub_local)::DATE AS last_pub
FROM cv;

-- robustness for the top and bottom topics: how many channels show the same direction (topic rate above own channel rate)
SELECT h.name, count(DISTINCT h.key) AS channels,
       count(*) FILTER (WHERE ch_ratio > 1) AS channels_above, count(*) FILTER (WHERE ch_ratio <= 1) AS channels_below
FROM (
  SELECT h.name, h.key, sum(h.buy) / nullif(sum(h.comments * r.r_buy), 0) AS ch_ratio
  FROM hits h JOIN chrate r USING (key) GROUP BY 1, 2 HAVING count(*) >= 3
) h
GROUP BY 1 ORDER BY 1;

-- leave-one-out for the top and bottom topics: without the channel with most comments on the topic, and without the single video with most purchase hits
SELECT h.name,
       sum(h.buy) / sum(h.comments * r.r_buy) AS all_obs_exp,
       sum(h.buy) FILTER (WHERE h.key <> tc.key) / sum(h.comments * r.r_buy) FILTER (WHERE h.key <> tc.key) AS without_top_channel,
       sum(h.buy) FILTER (WHERE h.id <> tv.id) / sum(h.comments * r.r_buy) FILTER (WHERE h.id <> tv.id) AS without_top_video,
       max(tc.share) AS top_channel_comment_share
FROM hits h JOIN chrate r USING (key)
JOIN (SELECT name, arg_max(key, c) AS key, max(c) / sum(c) AS share FROM (SELECT name, key, sum(comments) AS c FROM hits GROUP BY 1, 2) GROUP BY 1) tc USING (name)
JOIN (SELECT name, arg_max(id, buy) AS id FROM hits GROUP BY 1) tv USING (name)
WHERE h.name IN ('Philips Hue', 'Mähroboter', 'Balkonkraftwerk und Speicher', 'Licht und LED', 'Home Assistant', 'Matter / Thread', 'Homematic', 'Saugroboter')
GROUP BY 1 ORDER BY all_obs_exp DESC;

-- Home Assistant vs Philips Hue side by side: purchase talk and how-to questions per 100 comments (raw and standardised)
SELECT h.name, count(*) AS videos, sum(h.comments) AS comments,
       sum(h.buy) * 100.0 / sum(h.comments) AS buy_per_100, sum(h.buy) / sum(h.comments * r.r_buy) AS buy_obs_exp,
       sum(cv2.howto) * 100.0 / sum(h.comments) AS howto_per_100
FROM hits h JOIN chrate r USING (key)
JOIN (SELECT c.video_id AS id, (c.data->'intents'->>'howToQuestion')::BIGINT AS howto FROM analysis_comments_video c) cv2 USING (id)
WHERE h.name IN ('Philips Hue', 'Home Assistant') GROUP BY 1;

-- how-to questions standardised the same way (channel rate of howToQuestion hits), Home Assistant vs Philips Hue
CREATE TEMP TABLE chrate_howto AS
SELECT cv.key, sum(x.howto)::DOUBLE / sum(cv.comments) AS r_howto
FROM cv JOIN (SELECT c.video_id AS id, (c.data->'intents'->>'howToQuestion')::BIGINT AS howto FROM analysis_comments_video c) x USING (id)
GROUP BY 1;
SELECT h.name, sum(x.howto) AS howto_hits, sum(x.howto) / sum(h.comments * r.r_howto) AS howto_obs_exp
FROM hits h JOIN chrate_howto r USING (key)
JOIN (SELECT c.video_id AS id, (c.data->'intents'->>'howToQuestion')::BIGINT AS howto FROM analysis_comments_video c) x USING (id)
WHERE h.name IN ('Philips Hue', 'Home Assistant') GROUP BY 1;
