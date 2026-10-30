-- Checks kein-rezept: title A/B duels with a question mark (61 : 64), 125 duels, 248 tests, 27 channels, Jan. bis Okt. 2026.

-- quiet: per video and title (NFC-normalised), when the title was shown in a title x thumbnail pair
CREATE OR REPLACE TEMP TABLE tv AS
SELECT vr.video_id, vv.key, vv.published_at, nfc_normalize(vv.title) AS cur_title,
       nfc_normalize(t.title) AS title,
       min(vr.first_seen_at) AS first_seen, max(vr.last_seen_at) AS last_seen, sum(vr.observation_n) AS obs
FROM video_variants vr
JOIN video_titles t ON t.id = vr.title_id
JOIN vv ON vv.id = vr.video_id
GROUP BY ALL;

-- quiet: tests = videos with >= 2 titles in pairs, published >= 16 days before the snapshot, today's title among them
CREATE OR REPLACE TEMP TABLE tests AS
SELECT video_id, key, published_at
FROM tv
WHERE published_at <= TIMESTAMP '2026-10-30 03:09:50' - INTERVAL 16 DAY
GROUP BY ALL
HAVING count(DISTINCT title) >= 2 AND bool_or(title = cur_title);

-- 1. tests, channels, publication window
SELECT count(*) AS tests, count(DISTINCT key) AS channels,
       min(published_at)::DATE AS first_pub, max(published_at)::DATE AS last_pub,
       count(*) FILTER (WHERE published_at < TIMESTAMP '2026-05-25') AS published_before_tracking
FROM tests;

-- quiet: duels = today's title vs each other tested title
CREATE OR REPLACE TEMP TABLE duels AS
SELECT w.video_id, w.key, w.title AS winner, l.title AS loser,
       contains(w.title, '?') AS w_q, contains(l.title, '?') AS l_q,
       (l.first_seen < w.last_seen AND w.first_seen < l.last_seen) AS overlapping
FROM tv w JOIN tv l ON l.video_id = w.video_id AND l.title <> w.title
WHERE w.title = w.cur_title AND w.video_id IN (SELECT video_id FROM tests);

-- 2. question mark duels (exactly one of the two titles has "?")
SELECT count(*) FILTER (WHERE w_q <> l_q) AS q_duels,
       count(*) FILTER (WHERE w_q AND NOT l_q) AS question_won,
       count(*) FILTER (WHERE l_q AND NOT w_q) AS no_question_won,
       count(DISTINCT video_id) FILTER (WHERE w_q <> l_q) AS q_videos,
       count(*) AS all_duels
FROM duels;

-- 3. same, only duels where both titles were shown at the same time (a real A/B test, not a later edit)
SELECT count(*) FILTER (WHERE w_q <> l_q) AS q_duels_overlap,
       count(*) FILTER (WHERE w_q AND NOT l_q) AS question_won,
       count(*) FILTER (WHERE l_q AND NOT w_q) AS no_question_won,
       count(*) AS all_overlap_duels
FROM duels WHERE overlapping;

-- 4. one vote per video (videos with several losers count once: majority of its duels)
WITH v AS (
  SELECT video_id, sum(CASE WHEN w_q AND NOT l_q THEN 1 WHEN l_q AND NOT w_q THEN -1 ELSE 0 END) AS score
  FROM duels WHERE w_q <> l_q GROUP BY 1
)
SELECT count(*) FILTER (WHERE score > 0) AS videos_q_won, count(*) FILTER (WHERE score < 0) AS videos_noq_won,
       count(*) FILTER (WHERE score = 0) AS videos_tied FROM v;

-- 5. sensitivity: without the 16-day rule (all videos)
WITH t2 AS (SELECT video_id FROM tv GROUP BY 1 HAVING count(DISTINCT title) >= 2 AND bool_or(title = cur_title)),
d2 AS (SELECT contains(w.title,'?') AS w_q, contains(l.title,'?') AS l_q
       FROM tv w JOIN tv l ON l.video_id = w.video_id AND l.title <> w.title
       WHERE w.title = w.cur_title AND w.video_id IN (SELECT video_id FROM t2))
SELECT count(*) FILTER (WHERE w_q AND NOT l_q) AS question_won, count(*) FILTER (WHERE l_q AND NOT w_q) AS no_question_won FROM d2;

-- 6. binomial check: two-sided p for 61 of 125 under p = 0.5 (normal approximation)
SELECT round(abs(61 - 62.5) / sqrt(125 * 0.25), 2) AS z;

-- 7. tests on videos published before tracking began (25.05.2026): when were their titles seen, and did they overlap?
SELECT t.key, t.video_id, t.published_at::DATE AS pub, min(tv.first_seen)::DATE AS first_seen, max(tv.last_seen)::DATE AS last_seen,
       count(DISTINCT tv.title) AS titles,
       bool_or(d.overlapping) AS any_overlap
FROM tests t JOIN tv USING (video_id) LEFT JOIN duels d USING (video_id)
WHERE t.published_at < TIMESTAMP '2026-05-25'
GROUP BY ALL ORDER BY pub LIMIT 20;
