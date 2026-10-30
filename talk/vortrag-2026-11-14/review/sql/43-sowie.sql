-- Checks sowie: whole-word counts of the ten shown title words in today's titles (videos.title) of the 39 channels, owner and share.

-- quiet: one row per (title, word) hit; whole word = no letter or digit directly before or after, case-insensitive
CREATE OR REPLACE TEMP TABLE hits AS
WITH t AS (SELECT key, nfc_normalize(title) AS title, true AS visible FROM vv
           UNION ALL
           SELECT 'hidden' AS key, nfc_normalize(v.title), false FROM videos v JOIN k_ch c ON c.channel_id = v.channel_id WHERE NOT c.visible)
SELECT key, visible, title, 'sowie' AS word, 'smartrev' AS owner FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])sowie([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'FHEM-Tutorial', 'haus_automation' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])FHEM-Tutorial([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, '#holidayswithyoutube', 'alex_kly' FROM t WHERE regexp_matches(title, '(?i)#holidayswithyoutube([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'HmIP', 'verdrahtet' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])HmIP([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'Griechenland', 'flotomation' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])Griechenland([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'Eigenheim', 'jan_poertner' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])Eigenheim([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'Ladestopps', 'smartzeug' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])Ladestopps([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'Eure übertriebenen Smarthomes', 'spiel_und_zeug' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])Eure übertriebenen Smarthomes([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'KiCad', 'smarthome_yourself' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])KiCad([^\pL\pN]|$)')
UNION ALL SELECT key, visible, title, 'Node-RED', 'tristan' FROM t WHERE regexp_matches(title, '(?i)(^|[^\pL\pN])Node-RED([^\pL\pN]|$)');

-- 1. owner count, total over the 39 channels, share (slide: "count von total")
SELECT word, owner, count(*) FILTER (WHERE key = owner) AS owner_count, count(*) FILTER (WHERE visible) AS total_39,
       round(count(*) FILTER (WHERE key = owner) / count(*) FILTER (WHERE visible), 4) AS share,
       count(*) AS total_47
FROM hits GROUP BY ALL ORDER BY share DESC, total_39 DESC;

-- 2. substring counts (would also catch "sowieso", "Node-RED-Flows", "KiCad-…"), 39 channels
SELECT 'sowie' AS word, count(*) FILTER (WHERE key = 'smartrev') AS owner_count, count(*) AS total FROM vv WHERE contains(lower(title), 'sowie')
UNION ALL SELECT 'hmip', count(*) FILTER (WHERE key = 'verdrahtet'), count(*) FROM vv WHERE contains(lower(title), 'hmip')
UNION ALL SELECT 'kicad', count(*) FILTER (WHERE key = 'smarthome_yourself'), count(*) FROM vv WHERE contains(lower(title), 'kicad')
UNION ALL SELECT 'griechenland', count(*) FILTER (WHERE key = 'flotomation'), count(*) FROM vv WHERE contains(lower(title), 'griechenland')
UNION ALL SELECT 'node-red', count(*) FILTER (WHERE key = 'tristan'), count(*) FROM vv WHERE contains(lower(title), 'node-red')
UNION ALL SELECT 'nodered (any spelling)', count(*) FILTER (WHERE key = 'tristan'), count(*) FROM vv WHERE regexp_matches(lower(title), 'node.?red');

-- 3. who else uses sowie, KiCad, Node-RED (visible channels)
SELECT word, key, count(*) AS n FROM hits WHERE visible AND word IN ('sowie', 'KiCad', 'Node-RED') GROUP BY ALL ORDER BY 1, 3 DESC;

-- 4. typical smartrev "sowie" titles
SELECT title FROM hits WHERE word = 'sowie' AND key = 'smartrev' LIMIT 4;
