-- Prüft kapitel-kommentare: Summe der gesammelten Kommentare und der Creator-Antworten über die 39 Kanäle, dazu nur die 15 Anwesenden.
-- quiet: Kommentar-Aggregate je sichtbarem Kanal
CREATE OR REPLACE TEMP VIEW acc AS
SELECT c.key, c.channel_id,
       (a.data->>'totalComments')::BIGINT  AS total_comments,
       (a.data->>'fetchedReplies')::BIGINT AS fetched_replies,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       (a.data->>'heartedCount')::BIGINT   AS hearted,
       (a.data->>'uniqueCommenters')::BIGINT AS commenters,
       a.generated_at
FROM vch c LEFT JOIN analysis_comments_channel a ON a.channel_id = c.channel_id;

-- 1) Szene (39 Kanäle)
SELECT count(*) AS kanaele, count(total_comments) AS mit_aggregat,
       sum(total_comments) AS kommentare, sum(fetched_replies) AS antworten,
       sum(creator_replies) AS creator_antworten, sum(hearted) AS herzen,
       round(sum(creator_replies) / sum(total_comments), 4) AS creator_anteil,
       min(generated_at) AS aggregat_von, max(generated_at) AS aggregat_bis
FROM acc;

-- 2) nur die 15 Anwesenden aus anwesend.json (FERNBEDIENT nicht mitgezählt)
SELECT count(*) AS anwesende, sum(total_comments) AS kommentare, sum(creator_replies) AS creator_antworten
FROM acc
WHERE key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
              'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet');

-- 3) Gegenprobe: comment_counts.total_fetched der Videos der 39 Kanäle (letzter Abruf je Video)
SELECT count(*) AS videos_mit_abruf, sum(cc.total_fetched) AS kommentare_letzter_abruf,
       sum(cc.comments_disabled::INT) AS kommentare_aus
FROM comment_counts cc JOIN vv ON vv.id = cc.video_id;

-- 4) alle 47 Kanäle, um zu sehen, dass die acht versteckten nicht in der Summe stecken
SELECT sum((data->>'totalComments')::BIGINT) AS kommentare_47 FROM analysis_comments_channel;
