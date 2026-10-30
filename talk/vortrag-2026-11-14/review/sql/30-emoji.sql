-- Prüft emoji: häufigstes Emoji je Kanal aus analysis_comments_channel.topEmojis, wie oft 👍 vorn steht (Szene und Anwesende), Gleichstände an der Spitze.
CREATE OR REPLACE TEMP VIEW em AS
SELECT c.key, (e.value->>'emoji') AS emoji, (e.value->>'n')::BIGINT AS n,
       row_number() OVER (PARTITION BY c.key ORDER BY (e.value->>'n')::BIGINT DESC) AS rk,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies, (a.data->>'totalComments')::BIGINT AS comments,
       c.key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
                 'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet') AS hier
FROM vch c JOIN analysis_comments_channel a ON a.channel_id = c.channel_id,
     json_each(a.data->'topEmojis') e;

-- 1) Top 3 je anwesendem Kanal, nach Zahl des ersten Emojis sortiert (Reihenfolge der Folie)
SELECT key, string_agg(emoji || ' ' || n, '  ' ORDER BY rk) AS top3, max(n) FILTER (WHERE rk = 1) AS n1
FROM em WHERE hier AND rk <= 3 GROUP BY key ORDER BY n1 DESC;

-- 2) Bei wie vielen Kanälen steht 👍 (ohne Hautton, ohne FE0F) vorn? Szene (39) und Anwesende (15)
SELECT count(DISTINCT key) AS kanaele_mit_emoji,
       count(*) FILTER (WHERE rk = 1 AND replace(emoji, chr(65039), '') = '👍') AS daumen_vorn,
       count(*) FILTER (WHERE rk = 1 AND hier) AS hier_mit_emoji,
       count(*) FILTER (WHERE rk = 1 AND hier AND replace(emoji, chr(65039), '') = '👍') AS hier_daumen_vorn
FROM em;

-- 3) Häufigstes erstes Emoji der Szene
SELECT emoji, count(*) AS kanaele FROM em WHERE rk = 1 GROUP BY emoji ORDER BY kanaele DESC LIMIT 5;

-- 4) Gleichstände an Platz 1 oder 2 (Reihenfolge dann zufällig)
SELECT a.key, a.emoji AS e1, a.n, b.emoji AS e2, b.n AS n2
FROM em a JOIN em b ON a.key = b.key AND a.rk = 1 AND b.rk = 2 WHERE a.n = b.n OR a.n - b.n <= 5;

-- 5) Hautton-Varianten zusammengefasst: ändert sich der Kanal mit 👍 vorn?
WITH m AS (
  SELECT key, regexp_replace(replace(emoji, chr(65039), ''), '[\x{1F3FB}-\x{1F3FF}]', '', 'g') AS base, sum(n) AS n
  FROM em GROUP BY 1, 2),
r AS (SELECT *, row_number() OVER (PARTITION BY key ORDER BY n DESC) AS rk FROM m)
SELECT count(*) FILTER (WHERE rk = 1 AND base = '👍') AS daumen_vorn_hautton_zusammen,
       string_agg(key, ', ') FILTER (WHERE rk = 1 AND base = '👍') AS kanaele
FROM r;
