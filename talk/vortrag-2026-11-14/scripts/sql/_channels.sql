-- method: Je Kanal: Abos = höchster angezeigter Wert am letzten Messtag (von YouTube auf drei Stellen gerundet), Aufrufe = Summe der höchsten gemessenen Aufrufzahl je Video (channel_stats.total_views ist leer; ältere Videos wurden zuletzt im Juni/Juli gemessen, die Summe ist also eher zu niedrig), Videos/Shorts/lange Videos aus der Videoliste, Kommentare = alle gesammelten Kommentare samt Antworten (analysis_comments_channel.totalComments), Stunden = Summe der Videolänge (Shorts haben meist keine Länge).
-- @rows
WITH subs AS (
  SELECT key, arg_max(subs, day) AS subs, max(day) AS subs_day FROM subs_day GROUP BY 1
), vid AS (
  SELECT key,
         count(*) AS videos,
         count(*) FILTER (WHERE short) AS shorts,
         count(*) FILTER (WHERE NOT short) AS long,
         count(*) FILTER (WHERE NOT short AND live) AS live_or_premiere,
         sum(duration_s) / 3600.0 AS hours,
         min(pub_local)::DATE AS first_video,
         max(pub_local)::DATE AS last_video
  FROM v GROUP BY 1
), vw AS (
  SELECT v.key, sum(m.views) AS views
  FROM v JOIN vmax m ON m.video_id = v.id GROUP BY 1
), cm AS (
  SELECT ch.key,
         (a.data->>'totalComments')::BIGINT AS comments,
         (a.data->>'uniqueCommenters')::BIGINT AS commenters
  FROM analysis_comments_channel a JOIN ch USING (channel_id)
), cf AS (
  SELECT v.key, sum(cc.total_fetched) AS comments_fetched
  FROM v JOIN comment_counts cc ON cc.video_id = v.id GROUP BY 1
), tr AS (
  SELECT v.key, count(*) AS transcripts
  FROM v JOIN analysis_video a ON a.video_id = v.id GROUP BY 1
)
SELECT ch.key, c.handle, s.subs, s.subs_day, coalesce(vw.views, 0) AS views,
       vid.videos, vid.shorts, vid.long, vid.live_or_premiere,
       coalesce(cm.comments, 0) AS comments, coalesce(cf.comments_fetched, 0) AS comments_fetched,
       coalesce(cm.commenters, 0) AS commenters,
       round(vid.hours, 1) AS hours, coalesce(tr.transcripts, 0) AS transcripts,
       vid.first_video, vid.last_video
FROM ch
JOIN channels c ON c.id = ch.channel_id
LEFT JOIN subs s USING (key) LEFT JOIN vid USING (key) LEFT JOIN vw USING (key)
LEFT JOIN cm USING (key) LEFT JOIN cf USING (key) LEFT JOIN tr USING (key)
ORDER BY ch.idx;
