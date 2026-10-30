-- method: Abo-Verlauf FERNBEDIENT (höchster angezeigter Wert je Tag, unter 1.000 genau). „Wer wächst am schnellsten?“ wie im Kiosk: letzter Wert je Berliner Tag über die ganze Erfassung, Wachstum je 30 Tage = (letzter / erster Wert) hoch (30 / Tage) minus 1, Kanäle mit mindestens vier Messtagen und sieben Tagen Abstand. Vergleich: Abo-Zuwachs aller Kanäle im selben Zeitraum wie unserer (erster bis letzter Messtag von FERNBEDIENT), umgerechnet auf die Zeit, die sie für unseren Zuwachs brauchen. Uploads pro Woche wie im Kiosk: (Uploads − 1) / Wochen zwischen erstem und letztem Upload.
CREATE TEMP TABLE _fb AS SELECT day, subs FROM subs_day WHERE key = 'fernbedient';
-- @series
SELECT day, subs FROM _fb ORDER BY day;
CREATE TEMP TABLE _lastday AS
SELECT ch.key, berlin(cs.observed_at)::DATE AS day, arg_max(cs.subscribers, cs.observed_at) AS subs
FROM channel_stats cs JOIN ch USING (channel_id) WHERE cs.subscribers IS NOT NULL GROUP BY 1, 2;
-- @rows growth
WITH g AS (SELECT key, arg_min(subs, day) AS first_subs, arg_max(subs, day) AS last_subs, count(*) AS days,
                  date_diff('day', min(day), max(day)) AS span_days FROM _lastday GROUP BY 1)
SELECT key AS ch, first_subs, last_subs, span_days,
       pow(last_subs * 1.0 / first_subs, 30.0 / span_days) - 1 AS pct_per_30d
FROM g WHERE days >= 4 AND span_days >= 7 AND first_subs > 0 AND last_subs <> first_subs
ORDER BY pct_per_30d DESC, ch;
-- @rows time_for_our_gain
WITH w AS (SELECT min(day) AS d0, max(day) AS d1 FROM _fb),
fb AS (SELECT (SELECT subs FROM _fb ORDER BY day DESC LIMIT 1) - (SELECT subs FROM _fb ORDER BY day LIMIT 1) AS gain),
c AS (SELECT key, arg_min(subs, day) FILTER (WHERE day >= (SELECT d0 FROM w)) AS s0, arg_max(subs, day) AS s1 FROM subs_day GROUP BY 1)
SELECT key AS ch, s1 - s0 AS gain_same_window,
       CASE WHEN s1 > s0 THEN (SELECT gain FROM fb) / ((s1 - s0) / (date_diff('day', (SELECT d0 FROM w), (SELECT d1 FROM w)) * 24.0)) END AS hours_for_our_gain
FROM c WHERE key <> 'fernbedient' ORDER BY hours_for_our_gain NULLS LAST, ch;
-- @rows uploads_per_week
WITH u AS (SELECT key, count(*) AS n, epoch(max(published_at) - min(published_at)) / 86400.0 AS span_days FROM v GROUP BY 1)
SELECT key AS ch, n AS uploads, CASE WHEN span_days > 0 THEN (n - 1) / (span_days / 7) END AS uploads_per_week
FROM u WHERE n >= 5 ORDER BY uploads_per_week DESC, ch LIMIT 5;
-- @values
WITH raw AS (SELECT cs.observed_at, cs.subscribers, lag(cs.subscribers) OVER (ORDER BY cs.observed_at) AS prev
             FROM channel_stats cs WHERE cs.channel_id = (SELECT channel_id FROM ch WHERE key = 'fernbedient') AND cs.subscribers IS NOT NULL)
SELECT (SELECT subs FROM _fb ORDER BY day LIMIT 1) AS subs_start,
       (SELECT subs FROM _fb ORDER BY day DESC LIMIT 1) AS subs_now,
       (SELECT max(subs) FROM _fb) AS subs_max,
       (SELECT subs FROM _fb ORDER BY day DESC LIMIT 1) - (SELECT subs FROM _fb ORDER BY day LIMIT 1) AS gain,
       (SELECT max(observed_at) FROM raw WHERE prev IS NOT NULL AND subscribers <> prev) AS last_change_utc,
       (SELECT subscribers FROM raw WHERE prev IS NOT NULL AND subscribers <> prev ORDER BY observed_at DESC LIMIT 1) AS last_change_to,
       (SELECT subs FROM _fb WHERE day = (SELECT min(pub_local)::DATE FROM v WHERE key = 'fernbedient') - 1) AS subs_before_first_upload,
       (SELECT subs FROM _fb WHERE day = (SELECT min(pub_local)::DATE FROM v WHERE key = 'fernbedient') + 14) AS subs_two_weeks_after_first_upload,
       (SELECT subs FROM _fb WHERE day = (SELECT max(pub_local)::DATE FROM v WHERE key = 'fernbedient') - 1) AS subs_before_last_upload,
       (SELECT count(*) FROM _fb) AS n,
       (SELECT min(day) FROM _fb) AS window_from, (SELECT max(day) FROM _fb) AS window_to;
