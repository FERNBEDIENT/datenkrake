-- method: Willkommens-Kommentare: Kommentare von Kanal-Accounts der 39 Kanäle unter FERNBEDIENT-Videos (Prod-Aggregat).
-- @rows willkommen
SELECT channel_key AS ch, text FROM prod_fernbedient_willkommen
WHERE channel_key IN (SELECT key FROM ch) AND channel_key <> 'fernbedient'
ORDER BY channel_key, text;
