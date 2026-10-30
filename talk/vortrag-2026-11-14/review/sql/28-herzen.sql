-- Prüft herzen: Anteil der Kommentare mit Creator-Herz je Kanal (ab 200 Kommentaren), Summe der Herzen, und dieselbe Quote ohne die eigenen Antworten des Creators im Nenner.
CREATE OR REPLACE TEMP VIEW h AS
SELECT c.key,
       (a.data->>'totalComments')::BIGINT  AS comments,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       (a.data->>'heartedCount')::BIGINT   AS hearts
FROM vch c JOIN analysis_comments_channel a ON a.channel_id = c.channel_id;

-- 1) Summe und Anteil an allen Kommentaren der Szene
SELECT sum(hearts) AS herzen, sum(comments) AS kommentare, round(100.0 * sum(hearts) / sum(comments), 1) AS prozent_aller,
       round(100.0 * sum(hearts) / (sum(comments) - sum(creator_replies)), 1) AS prozent_ohne_creator_antworten
FROM h;

-- 2) Rangliste wie auf der Folie (Nenner = alle Kommentare samt Creator-Antworten) und ohne Creator-Antworten
SELECT key, comments, creator_replies, hearts,
       round(100.0 * hearts / comments, 2) AS quote_folie,
       round(100.0 * hearts / (comments - creator_replies), 1) AS quote_ohne_creator,
       rank() OVER (ORDER BY hearts::DOUBLE / comments DESC) AS rang_folie,
       rank() OVER (ORDER BY hearts::DOUBLE / (comments - creator_replies) DESC) AS rang_ohne,
       key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
               'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet') AS hier
FROM h WHERE comments >= 200 AND key <> 'fernbedient'
ORDER BY quote_folie DESC;

-- 3) Kanäle ab 200 Kommentaren (n der Folie)
SELECT count(*) AS n_ab_200, count(*) FILTER (WHERE key <> 'fernbedient') AS ohne_fernbedient FROM h WHERE comments >= 200;
