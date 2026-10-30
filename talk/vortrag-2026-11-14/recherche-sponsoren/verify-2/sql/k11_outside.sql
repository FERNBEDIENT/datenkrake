-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k11_outside.sql --limit 80
-- K11: did any channel outside the 39 (hidden or not on the kiosk) publish a Nuki Keypad NFC video on 24.03.2026?
-- Channel names are not printed, only whether the channel is one of the 39.
SELECT strftime(berlin(vi.published_at), '%Y-%m-%d %H:%M:%S') berlin, (ch.key IS NOT NULL) AS in_39, vi.is_short
FROM videos vi LEFT JOIN ch ON ch.channel_id = vi.channel_id
WHERE regexp_matches(lower(vi.title), 'nuki') AND regexp_matches(lower(vi.title), 'keypad|nfc')
  AND berlin(vi.published_at) BETWEEN '2026-03-20' AND '2026-03-28'
ORDER BY vi.published_at;
