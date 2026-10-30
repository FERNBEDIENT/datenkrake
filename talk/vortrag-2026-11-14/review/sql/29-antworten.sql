-- Prüft antworten: Antworten des Kanal-Accounts je 100 Kommentare der obersten Ebene (ab 200 Kommentaren), Zahl der Kanäle über 100, davon anwesend.
CREATE OR REPLACE TEMP VIEW r AS
SELECT c.key,
       (a.data->>'totalComments')::BIGINT  AS comments,
       (a.data->>'fetchedReplies')::BIGINT AS replies,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
               'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet') AS hier
FROM vch c JOIN analysis_comments_channel a ON a.channel_id = c.channel_id;

-- 1) Rangliste
SELECT key, hier, comments, comments - replies AS top_level, creator_replies,
       round(100.0 * creator_replies / (comments - replies), 1) AS je_100_top_level,
       round(100.0 * (replies - creator_replies) / (comments - replies), 1) AS zuschauer_antworten_je_100
FROM r WHERE comments >= 200 AND key <> 'fernbedient'
ORDER BY je_100_top_level DESC;

-- 2) Zähler der Karte
SELECT count(*) AS kanaele_ab_200,
       count(*) FILTER (WHERE 100.0 * creator_replies / (comments - replies) > 100) AS ueber_100,
       count(*) FILTER (WHERE hier) AS hier_ab_200,
       count(*) FILTER (WHERE hier AND 100.0 * creator_replies / (comments - replies) > 100) AS hier_ueber_100
FROM r WHERE comments >= 200 AND key <> 'fernbedient';

-- 3) Gegenprobe zur Schlagzeile „antwortet öfter, als kommentiert wird“: Creator-Antworten je 100 Kommentare von anderen (oberste Ebene plus Antworten anderer)
SELECT key, hier, creator_replies, comments - creator_replies AS kommentare_anderer,
       round(100.0 * creator_replies / (comments - creator_replies), 1) AS je_100_kommentare_anderer
FROM r WHERE comments >= 200 AND key <> 'fernbedient'
ORDER BY je_100_kommentare_anderer DESC LIMIT 5;
SELECT count(*) FILTER (WHERE creator_replies > comments - creator_replies) AS kanaele_mehr_antworten_als_kommentare_anderer
FROM r WHERE comments >= 200 AND key <> 'fernbedient';
