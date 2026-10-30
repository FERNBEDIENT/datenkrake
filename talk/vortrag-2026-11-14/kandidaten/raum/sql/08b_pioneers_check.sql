-- R08 check: every title version we ever saw (video_titles) with plain ILIKE, for the
-- terms that go on the slide. First room channel per term.
WITH t(term, pat) AS (VALUES ('Shelly', '%shelly%'), ('Matter', '%matter%'), ('ChatGPT', '%chatgpt%'),
  ('Home Assistant', '%home assistant%'), ('Node-RED', '%node%red%'), ('KNX', '%knx%'), ('Zigbee', '%zigbee%'),
  ('ESPHome', '%esphome%'), ('Balkonkraftwerk', '%balkonkraftwerk%'), ('Wärmepumpe', '%wärmepumpe%'), ('HomeKit', '%homekit%'))
SELECT t.term, arg_min(r.name, v.published_at) AS first_in_room, min(v.published_at)::date AS first_date
FROM t JOIN video_titles vt ON lower(vt.title) LIKE t.pat JOIN videos v ON v.id = vt.video_id
JOIN room r ON r.channel_id = v.channel_id
GROUP BY 1 ORDER BY 2, 3;
