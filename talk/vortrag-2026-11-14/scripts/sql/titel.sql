-- method: Erster gespeicherter Messwert (video_stats und channel_stats) bis zum Stand des Snapshots; die Tage bis zum Vortrag rechnet die Folie selbst aus dem Startdatum.
-- @values
WITH s AS (
  SELECT least((SELECT min(observed_at) FROM video_stats), (SELECT min(observed_at) FROM channel_stats)) AS t0
)
SELECT berlin(t0)::DATE AS start_date,
       t0 AS start_utc,
       date_diff('day', berlin(t0)::DATE, berlin((SELECT ts FROM snap))::DATE) AS days_at_snapshot,
       berlin(t0)::DATE AS window_from,
       berlin((SELECT ts FROM snap))::DATE AS window_to
FROM s;
