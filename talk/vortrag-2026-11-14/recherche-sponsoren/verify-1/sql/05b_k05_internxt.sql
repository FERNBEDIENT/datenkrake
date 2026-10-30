-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/05b_k05_internxt.sql --limit 40
-- K05 hand check: the 87 % and 85 % Internxt lines in full, with videos and dates; and the trailing-number mismatches.
SELECT v.key, l AS line, count(DISTINCT v.id) AS videos, min(v.pub_local)::DATE AS first_pub, max(v.pub_local)::DATE AS last_pub
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) AS t(l)
WHERE contains(lower(l), 'internxt') AND regexp_matches(l, '\d+ ?%') GROUP BY 1, 2 ORDER BY 1, 3 DESC;
-- any other line on the 39 with 80 % or more next to a code word
SELECT v.key, l AS line, count(DISTINCT v.id) AS videos
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) AS t(l)
WHERE regexp_matches(lower(l), 'code') AND regexp_matches(l, '\b([89]\d) ?%') GROUP BY 1, 2 ORDER BY 3 DESC;
-- the lines behind researcher's examples of name+number codes
SELECT v.key, l AS line, count(DISTINCT v.id) AS videos
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) AS t(l)
WHERE regexp_matches(l, '(?i)\b(SMARTASSIST10|MARCTESTET5|MARCTESTET8|TFLOWSMARTHOME5|SPIEL15|STECKER5|SIMON10|smartdome10|smartzeug5|alkly10|ZEUG5|TRISSHM9|TFLOW15)\b')
GROUP BY 1, 2 ORDER BY 1, 3 DESC;
-- videos of simon42 with the 87 % Internxt line (any version), first and last upload
SELECT count(DISTINCT v.id) AS videos, min(v.pub_local)::DATE AS first_pub, max(v.pub_local)::DATE AS last_pub
FROM video_descriptions d JOIN v ON v.id = d.video_id WHERE v.key = 'simon42' AND regexp_matches(d.description, '87 ?% sparen');
