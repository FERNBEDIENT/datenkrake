-- R08 Who had a topic in a title first, among the 15 creators in the room.
-- Fixed list of 36 product, platform and topic words chosen before looking at the result
-- (protocols, platforms, brands, energy, robots, AI). Current titles, Shorts included.
CREATE OR REPLACE TEMP TABLE terms AS SELECT * FROM (VALUES
 ('Home Assistant','home ?assistant'),('ioBroker','io ?broker'),('FHEM','(^|[^a-z])fhem([^a-z]|$)'),('Homematic','homematic|(^|[^a-z])hmip'),
 ('Node-RED','node[ -]?red'),('openHAB','openhab'),('Loxone','loxone'),('KNX','(^|[^a-z])knx([^a-z]|$)'),
 ('HomeKit','home ?kit'),('Alexa','alexa'),('Google Home','google home|google assistant|google nest'),('Matter','(^|[^a-z])matter([^a-z]|$)'),
 ('Thread','(^|[^a-z])thread([^a-z]|$)'),('Zigbee','zigbee'),('Z-Wave','z-?wave'),('MQTT','mqtt'),
 ('ESPHome','esp ?home'),('Tasmota','tasmota'),('Shelly','(^|[^a-z])shelly'),('Sonoff','sonoff'),
 ('Philips Hue','(^|[^a-z])hue([^a-z]|$)'),('IKEA','ikea'),('Aqara','aqara'),('Raspberry Pi','raspberry|raspi'),
 ('Proxmox','proxmox'),('Docker','docker'),('UniFi','unifi'),('ChatGPT','chat ?gpt'),
 ('KI','(^|[^a-zäöüß])ki([^a-zäöüß]|$)'),('Claude','(^|[^a-z])claude([^a-z]|$)'),('Balkonkraftwerk','balkon ?kraftwerk'),('Wallbox','wallbox'),
 ('Photovoltaik','photovoltaik|(^|[^a-z])pv([^a-z]|$)'),('Saugroboter','saug ?roboter|saugrobot'),('Mähroboter','mähroboter|rasenroboter|mähroboter'),('Wärmepumpe','wärmepumpe')
) t(term, re);

CREATE OR REPLACE TEMP TABLE hits AS
SELECT t.term, r.name, v.published_at, v.title
FROM terms t JOIN videos v ON regexp_matches(lower(v.title), t.re) JOIN room r ON r.channel_id = v.channel_id;

CREATE OR REPLACE TEMP TABLE first2 AS
SELECT term, name, min(published_at) AS t, arg_min(title, published_at) AS first_title FROM hits GROUP BY 1, 2;

-- the first and the runner-up per term
WITH q AS (SELECT *, row_number() OVER (PARTITION BY term ORDER BY t) rn FROM first2)
SELECT a.term, a.name AS first_in_room, a.t::date AS first_date, b.name AS second_in_room, b.t::date AS second_date,
       round(epoch(b.t - a.t) / 86400, 1) AS days_ahead, a.first_title
FROM q a LEFT JOIN q b ON b.term = a.term AND b.rn = 2
WHERE a.rn = 1 ORDER BY a.name, a.t;

-- tally: firsts per creator
WITH q AS (SELECT *, row_number() OVER (PARTITION BY term ORDER BY t) rn FROM first2)
SELECT name, count(*) AS firsts, string_agg(term, ', ' ORDER BY t) AS terms FROM q WHERE rn = 1 GROUP BY 1 ORDER BY firsts DESC;

-- the closest races (first and second less than 7 days apart)
WITH q AS (SELECT *, row_number() OVER (PARTITION BY term ORDER BY t) rn FROM first2)
SELECT a.term, a.name AS first_in_room, timezone('Europe/Berlin', a.t::timestamptz) AS first_berlin,
       b.name AS second_in_room, round(epoch(b.t - a.t) / 3600, 1) AS hours_ahead
FROM q a JOIN q b ON b.term = a.term AND a.rn = 1 AND b.rn = 2
WHERE b.t - a.t < INTERVAL 7 DAY ORDER BY hours_ahead;

-- quiz twist: Node-RED titles per room channel (Tristan has the most, Matthias was first)
SELECT r.name, count(*) AS node_red_titles, min(v.published_at)::date AS first_title
FROM videos v JOIN room r ON r.channel_id = v.channel_id
WHERE regexp_matches(lower(v.title), 'node[ -]?red') GROUP BY 1 ORDER BY node_red_titles DESC;
