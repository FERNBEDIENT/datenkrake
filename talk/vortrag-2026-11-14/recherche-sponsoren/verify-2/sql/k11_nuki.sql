-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k11_nuki.sql --limit 100
-- K11: every video of the 39 published on 23.-25.03.2026 (Berlin) that names Nuki or a keypad
-- in any title version, the description or the transcript; times to the second.
CREATE TEMP TABLE d AS SELECT * FROM v WHERE pub_local >= '2026-03-23' AND pub_local < '2026-03-26';
SELECT strftime(d.pub_local, '%d.%m. %H:%M:%S') AS berlin, strftime(d.published_at, '%H:%M:%S') AS utc, strftime(d.uploaded_at, '%d.%m. %H:%M:%S') AS uploaded_utc, d.key, d.short, d.id,
       d.title,
       (SELECT string_agg(DISTINCT t.title, ' || ') FROM video_titles t WHERE t.video_id = d.id AND t.title <> d.title) AS other_titles,
       EXISTS (SELECT 1 FROM video_descriptions x WHERE x.video_id=d.id AND regexp_matches(lower(x.description), 'nuki')) AS desc_nuki,
       EXISTS (SELECT 1 FROM video_descriptions x WHERE x.video_id=d.id AND regexp_matches(lower(x.description), 'keypad')) AS desc_keypad
FROM d
WHERE regexp_matches(lower(d.title), 'nuki|keypad|nfc')
   OR EXISTS (SELECT 1 FROM video_titles t WHERE t.video_id = d.id AND regexp_matches(lower(t.title), 'nuki|keypad|nfc'))
   OR EXISTS (SELECT 1 FROM video_descriptions x WHERE x.video_id=d.id AND regexp_matches(lower(x.description), 'nuki'))
ORDER BY d.published_at;
-- first video of the 39 ever with "keypad" and "nfc" (or keypad 2) in any title version, and the earliest Nuki keypad NFC mention
SELECT strftime(v.pub_local, '%Y-%m-%d %H:%M:%S') berlin, v.key, v.short, v.id, v.title FROM v
WHERE regexp_matches(lower(v.title), 'keypad') AND regexp_matches(lower(v.title), 'nfc|keypad 2|nuki')
   OR v.id IN (SELECT video_id FROM video_titles WHERE regexp_matches(lower(title), 'keypad') AND regexp_matches(lower(title), 'nfc|keypad 2'))
ORDER BY v.published_at LIMIT 40;
-- published_at precision: share of the 39's videos with a time that is not exactly on the minute
SELECT count(*) n, count(*) FILTER (WHERE second(published_at) <> 0) not_on_minute, count(*) FILTER (WHERE uploaded_at = published_at) upl_eq_pub FROM v WHERE year(pub_local) = 2026;
-- all Nuki titles: count and channels (current titles, as in the claim)
SELECT count(*) titles, count(DISTINCT key) chans, min(pub_local)::DATE, max(pub_local)::DATE FROM v WHERE lower(title) LIKE '%nuki%';
SELECT count(*) titles, count(DISTINCT key) chans FROM v WHERE id IN (SELECT video_id FROM video_titles WHERE lower(title) LIKE '%nuki%') OR lower(title) LIKE '%nuki%';
