-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k11_seconds.sql --limit 100
-- K11: how many seconds after a full hour/half hour do videos go online? If scheduled videos land
-- 0-60 s after the slot, the order within the minute is YouTube's scheduler, not the creators.
SELECT short, count(*) n,
  count(*) FILTER (WHERE minute(pub_local) IN (0,30) AND second(pub_local) = 0) AS at_0s,
  count(*) FILTER (WHERE minute(pub_local) IN (0,30) AND second(pub_local) BETWEEN 1 AND 59) AS at_1_59s,
  count(*) FILTER (WHERE minute(pub_local) IN (1,31)) AS in_next_minute,
  count(*) FILTER (WHERE minute(pub_local) NOT IN (0,1,30,31)) AS elsewhere
FROM v WHERE pub_local >= '2025-01-01' GROUP BY 1;
-- per channel: the four channels' usual seconds after the slot when they publish at :00
SELECT key, short, count(*) n, median(second(pub_local)) med_s, min(second(pub_local)) min_s, max(second(pub_local)) max_s
FROM v WHERE pub_local >= '2025-01-01' AND minute(pub_local) = 0 AND key IN ('flotomation','spiel_und_zeug','technik_inside','techpool')
GROUP BY 1,2 ORDER BY 1,2;
