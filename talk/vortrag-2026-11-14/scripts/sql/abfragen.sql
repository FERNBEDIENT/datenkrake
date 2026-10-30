-- method: Jede Abfrage der Abozahl (channel_stats) der 39 Kanäle seit Beginn der Erfassung; „Änderung“ = die angezeigte Zahl ist anders als bei der Abfrage davor. YouTube zeigt große Abozahlen auf drei Stellen gerundet, über 100.000 bewegt sich die Anzeige also erst nach 1.000 neuen Abos; die echte Zahl ändert sich öfter. Für die Notiz: Videos, die wir öfter abgefragt haben (Zeilen in video_stats), als sie Aufrufe hatten (höchste gemessene Zahl).
CREATE TEMP TABLE _cs AS
SELECT ch.key, s.observed_at, s.subscribers,
       lag(s.subscribers) OVER (PARTITION BY s.channel_id ORDER BY s.observed_at) AS prev
FROM channel_stats s JOIN ch ON ch.channel_id = s.channel_id
WHERE s.subscribers IS NOT NULL;
-- @rows
SELECT key AS ch, count(*) AS polls,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers > prev) AS ups,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers < prev) AS downs,
       berlin(min(observed_at))::DATE AS since, arg_max(subscribers, observed_at) AS latest
FROM _cs GROUP BY 1 ORDER BY changes, polls DESC, ch;
-- @rows haus_automation
-- every displayed value of haus:automation with its first and last poll (the History graph)
SELECT subscribers, count(*) AS polls, min(observed_at) AS first_seen_utc, max(observed_at) AS last_seen_utc
FROM _cs WHERE key = 'haus_automation' GROUP BY 1 ORDER BY first_seen_utc;
-- @values
SELECT count(*) AS polls_total,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) AS changes_total,
       count(*) FILTER (WHERE prev IS NOT NULL AND subscribers <> prev) / count(*) AS change_share,
       (SELECT count(*) FROM _cs WHERE key = 'haus_automation') AS haus_automation_polls,
       (SELECT count(*) FROM _cs WHERE key = 'haus_automation' AND prev IS NOT NULL AND subscribers <> prev) AS haus_automation_changes,
       (SELECT observed_at FROM _cs WHERE key = 'haus_automation' AND prev IS NOT NULL AND subscribers <> prev ORDER BY observed_at DESC LIMIT 1) AS haus_automation_last_change_utc,
       count(*) AS n,
       (SELECT berlin(min(observed_at))::DATE FROM _cs) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM _cs;
CREATE TEMP TABLE _p AS
SELECT v.id, v.key, v.title, count(*) AS polls, max(s.views) AS max_views
FROM v JOIN video_stats s ON s.video_id = v.id GROUP BY ALL HAVING max(s.views) > 0;
-- @values more_polls_than_views
SELECT count(*) FILTER (WHERE polls > max_views) AS videos, count(*) AS of_videos,
       (SELECT key FROM _p WHERE polls > max_views AND max_views >= 100 ORDER BY polls / max_views DESC, id LIMIT 1) AS example_ch,
       (SELECT title FROM _p WHERE polls > max_views AND max_views >= 100 ORDER BY polls / max_views DESC, id LIMIT 1) AS example_title,
       (SELECT polls FROM _p WHERE polls > max_views AND max_views >= 100 ORDER BY polls / max_views DESC, id LIMIT 1) AS example_polls,
       (SELECT max_views FROM _p WHERE polls > max_views AND max_views >= 100 ORDER BY polls / max_views DESC, id LIMIT 1) AS example_views
FROM _p;
