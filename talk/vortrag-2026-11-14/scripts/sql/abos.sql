-- method: Abo-Zuwachs je Kanal = höchster angezeigter Wert am letzten Messtag minus höchster Wert am 20.06.2026, dem ersten Tag, an dem alle Kanäle außer FERNBEDIENT schon gemessen wurden (Tagesmaxima, damit Fehlmessungen der ersten Abfrage nicht zählen; FERNBEDIENT ab seinem ersten Messtag). YouTube rundet große Abozahlen auf drei Stellen, kleine Zuwächse großer Kanäle sind deshalb ungenau. Anteil = Zuwachs des Kanals / Netto-Zuwachs aller 39 Kanäle; relativ = Zuwachs / Startwert (wegen der Rundung bei großen Kanälen etwa ±0,5 Prozentpunkte).
CREATE TEMP TABLE _g AS
WITH s AS (SELECT * FROM subs_day WHERE day >= DATE '2026-06-20')
SELECT key, arg_min(subs, day) AS subs_start, min(day) AS day_start,
       arg_max(subs, day) AS subs_end, max(day) AS day_end,
       arg_max(subs, day) - arg_min(subs, day) AS gain
FROM s GROUP BY 1;
-- @rows
SELECT key AS ch, subs_start, subs_end, gain, gain / (SELECT sum(gain) FROM _g) AS share, gain / subs_start AS growth
FROM _g ORDER BY gain DESC, ch;
-- @values
SELECT sum(gain) AS gain_total,
       (SELECT key FROM _g ORDER BY gain DESC, key LIMIT 1) AS top_ch,
       (SELECT gain FROM _g ORDER BY gain DESC, key LIMIT 1) / sum(gain) AS top_share,
       (SELECT key FROM _g ORDER BY subs_end DESC, key LIMIT 1) AS biggest_ch,
       (SELECT gain FROM _g ORDER BY subs_end DESC, key LIMIT 1) / sum(gain) AS biggest_share,
       count(*) AS n,
       DATE '2026-06-20' AS window_from, max(day_end) AS window_to
FROM _g;
