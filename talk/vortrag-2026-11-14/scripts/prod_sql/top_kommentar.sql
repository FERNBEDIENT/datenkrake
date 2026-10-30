-- top_kommentar.csv: the most-liked collected comments under the 39 channels' videos (top 20, plus any comment about Steckdosen in the top 500), text without author.
-- Aggregate output only, no author names or ids. Read-only and light (one pass over the
-- comments of the 39 channels). Run against production Postgres, e.g. from the repo root:
--   PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=120s'
--   psql "$PROD_URL" -X -q --csv -f talk/vortrag-2026-11-14/scripts/prod_sql/top_kommentar.sql > data/csv-<date>/prod/top_kommentar.csv
--   (export PGOPTIONS first, or put it in front of psql on the same line)
-- build_deck_data.py picks the CSV up from <snapshot dir>/prod/. The key list below is
-- scripts/channel_keys.csv in meta.channel_order (alphabetical); idx = position in the pattern.
WITH keys(key, idx, channel_id) AS (VALUES
  ('aber_einfach', 0, 'UC5skEvfXKjNRnxtd5M5Yv9Q'),
  ('achnina', 1, 'UCz2tJ0QDNx8uA189xvMyMfA'),
  ('alex_kly', 2, 'UCvgSyOl0NdnpBEYF7fX7Y_A'),
  ('alles_automatisch', 3, 'UCOyx07uWVpEgQClNRz2x-gA'),
  ('carstens_world', 4, 'UC66phreQvczj6k74rwLCqLQ'),
  ('ctech_media', 5, 'UCoOZ8x60iJYz8aqpKZJ5Mkw'),
  ('fernbedient', 6, 'UCXHn09U_ix_Lk4URSoAiDig'),
  ('flotomation', 7, 'UCO7l1F-8kyiveCXyqlj96CA'),
  ('haus_automation', 8, 'UCRDCsZvUg75Bibp9qYbHivw'),
  ('jan_poertner', 9, 'UCmFmdM1ZMo0xJW-A4vMrcfw'),
  ('kleines_zuhause', 10, 'UCl-yo1WhrZcGeCJF90jlUvg'),
  ('marc_testet', 11, 'UCJJ0fiqPkZ3obx-JWU13YJQ'),
  ('meine_smarte_welt', 12, 'UCPpzG1lA071gQegxfKoKiqQ'),
  ('niels_maseberg', 13, 'UCUCb8xPz36YBQrwlixHrZfw'),
  ('powerhausai', 14, 'UC78B-KYk8lu9wCpJrMfY6aA'),
  ('richard_polzer', 15, 'UCQFKC_zmRnhR3DcGL4JtWuQ'),
  ('simon42', 16, 'UCiU--5PKQOMdfMTG7dTKc7g'),
  ('smart_dome', 17, 'UC8RvGxjoMXrUj5g6TTkJMEw'),
  ('smart_home_more', 18, 'UCkwdS6Kc2yibIyjM04A0bFQ'),
  ('smart_home_nerd', 19, 'UCiIVot3G9fFiKBTQB9THP7w'),
  ('smart_live', 20, 'UC9rJWdu8-jyyxo73DPevpKg'),
  ('smarterkram', 21, 'UCM7eEwh4LABV-lnG2yRdVFA'),
  ('smarthome_yourself', 22, 'UCd-TcFifNC20TrnEiESNumw'),
  ('smarthomeassistent', 23, 'UCaI0fhScgG93rrjX0J5hr9w'),
  ('smarthomefox', 24, 'UCKubwNhhZgd7tn9K8VdwxkQ'),
  ('smarthuette', 25, 'UCkiS_mf8Y6YkkVThPIn8uDQ'),
  ('smartrev', 26, 'UCNvXHh8fiVdYo4NkbHph-9w'),
  ('smartzeug', 27, 'UC9GhECy9pXpEnzedm_w07wA'),
  ('smattex', 28, 'UCDkSQpc1PUXPY0ipXTDUKjA'),
  ('spiel_und_zeug', 29, 'UCM1jNA8DM90LE4ywxBe8RmA'),
  ('stecker_checker', 30, 'UC0zj_ofOhrOkkXgLCRpOiBw'),
  ('steuer_dein_leben', 31, 'UC6tOdC66bmw1PTYZ9Mxup0g'),
  ('t_flow', 32, 'UCVYMlBWR5WRXQBRwWeFLn0A'),
  ('tech_sweety', 33, 'UCbyW8m3hBRICIf4Oi4ZXN1g'),
  ('tech_things', 34, 'UC-y96Krw0FjF9nJpF4Nbh9g'),
  ('technik_inside', 35, 'UC0rgZGosPuTxo2sWM-8KLOg'),
  ('techpool', 36, 'UCGhqHo8Qfv1WSqFvK2eLugA'),
  ('tristan', 37, 'UCe06G4hqXjUlYhB-rDmns4g'),
  ('verdrahtet', 38, 'UCYh0OOdITnYFgkO_vjuvupA')
),
vis AS (SELECT k.* FROM keys k JOIN kiosk_channel_config c ON c.channel_id = k.channel_id AND c.visible)
, top AS (
  SELECT co.id, co.like_count, co.text, coalesce(co.author_is_creator, false) AS by_creator, v.title AS video_title, t.key AS channel_key
  FROM comments co
  JOIN videos v ON v.id = co.video_id
  JOIN vis t ON t.channel_id = v.channel_id
  WHERE co.like_count IS NOT NULL
  ORDER BY co.like_count DESC, co.id
  LIMIT 500
), ranked AS (
  SELECT row_number() OVER (ORDER BY like_count DESC, id) AS rank, like_count AS likes,
         left(text, 400) AS text, video_title, channel_key, by_creator
  FROM top
)
SELECT rank, likes, text, video_title, channel_key, by_creator
FROM ranked
WHERE rank <= 20 OR text ILIKE '%steckdose%'
ORDER BY rank;
