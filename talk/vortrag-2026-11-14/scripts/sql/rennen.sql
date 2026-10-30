-- method: Release-Video = Titel mit einer Home-Assistant-Versionsnummer 20JJ.M (2018 bis 2026) und „Home Assistant“, „HA“ oder „#homeassistant“, Shorts eingeschlossen, 39 Kanäle. Je Version und Kanal das erste solche Video mit Zeitpunkt (UTC); der Browser kürt den Ersten unter den Anwesenden. Gezählt werden nur Versionen, bei denen mindestens zwei der verglichenen Kanäle ein Video haben. Videos mehr als zehn Tage vor dem Ersten des Release-Monats zählen nicht (sie meinen eine ältere Version). Ein Release-Video ohne Versionsnummer im Titel ist unsichtbar.
CREATE TEMP TABLE _rel AS
SELECT v.id, v.key, v.short, v.published_at, v.title,
       regexp_extract(v.title, '(^|[^0-9.])(20(1[89]|2[0-6])\.(1[0-2]|[1-9]))([^0-9]|$)', 2) AS version
FROM v
WHERE regexp_matches(v.title, '(^|[^0-9.])20(1[89]|2[0-6])\.(1[0-2]|[1-9])([^0-9]|$)')
  AND regexp_matches(lower(v.title), 'home ?assistant|(^|[^a-z])ha([^a-z]|$)|#homeassistant');
-- a video more than ten days before the first of the release month talks about an older version
DELETE FROM _rel WHERE published_at < make_date((split_part(version, '.', 1))::INTEGER, (split_part(version, '.', 2))::INTEGER, 1) - INTERVAL 10 DAY;
-- @rows
SELECT version, key AS ch, min(published_at) AS published_utc,
       first(id ORDER BY published_at, id) AS video_id, first(title ORDER BY published_at, id) AS title, first(short ORDER BY published_at, id) AS short
FROM _rel GROUP BY 1, 2
ORDER BY (split_part(version, '.', 1))::INTEGER, (split_part(version, '.', 2))::INTEGER, published_utc, ch;
-- @rows winners_all
-- winner among all 39 channels, versions with at least two channels
WITH f AS (SELECT version, key, min(published_at) AS t FROM _rel GROUP BY 1, 2),
q AS (SELECT *, row_number() OVER (PARTITION BY version ORDER BY t, key) AS rn, count(*) OVER (PARTITION BY version) AS nch FROM f)
SELECT key AS ch, count(*) AS wins FROM q WHERE rn = 1 AND nch >= 2 GROUP BY 1 ORDER BY wins DESC, ch;
-- @values
SELECT count(DISTINCT version) AS versions, count(DISTINCT key) AS channels, count(*) AS n,
       min(published_at)::DATE AS window_from, max(published_at)::DATE AS window_to
FROM _rel;
