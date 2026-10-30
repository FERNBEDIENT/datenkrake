-- method: Publikum: Häufigkeitstabelle der Kanal-Muster aller Kommentierenden der 39 Kanäle (Creator-Accounts ausgenommen); Muster = 39 Zeichen 0/1 in der Reihenfolge von meta.channel_order. Anteil im Raum = Menschen, die bei mindestens zwei Kanälen kommentiert haben und davon bei mindestens einem anwesenden.
-- @list publikum_patterns
SELECT pattern FROM prod_publikum_muster WHERE length(pattern) = (SELECT count(*) FROM ch) ORDER BY count::BIGINT DESC, pattern;
-- @list publikum_counts
SELECT count::BIGINT FROM prod_publikum_muster WHERE length(pattern) = (SELECT count(*) FROM ch) ORDER BY count::BIGINT DESC, pattern;
-- @values publikum
SELECT sum(count::BIGINT) AS commenters,
       sum(count::BIGINT) FILTER (WHERE length(replace(pattern, '0', '')) >= 2) AS cross_channel_commenters,
       count(*) AS patterns
FROM prod_publikum_muster WHERE length(pattern) = (SELECT count(*) FROM ch);
