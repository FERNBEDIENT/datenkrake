-- R02 check: count caption segments that contain the word, straight from
-- transcript_segments (no per-video concatenation, no tokenizer), and look at the
-- spelling variants the captions use.
SELECT vis.name, vis.in_room,
  count(*) FILTER (WHERE regexp_matches(lower(s.text), '(^|[^a-zäöüß])offenbar([^a-zäöüß]|$)')) AS segs_offenbar,
  count(*) FILTER (WHERE regexp_matches(lower(s.text), '(^|[^a-zäöüß])d(ä|ae)umchen([^a-zäöüß]|$)')) AS segs_daeumchen
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1, 2
HAVING segs_offenbar > 0 OR segs_daeumchen > 0
ORDER BY segs_offenbar DESC, segs_daeumchen DESC;

-- other spellings that could hide uses elsewhere ("offen bar", "daumen" as the base form)
SELECT vis.in_room AND vis.name = 'smartrev' AS is_smartrev,
  count(*) FILTER (WHERE regexp_matches(lower(s.text), 'däumchen|daeumchen|deumchen')) AS diminutive,
  count(*) FILTER (WHERE regexp_matches(lower(s.text), '(^|[^a-zäöüß])daumen([^a-zäöüß]|$)')) AS daumen
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1;
