-- Shared helper for the language facts ("-- needs: words"): every spoken word of the 39
-- channels' transcripts, one row per word. Tokenisation as in analysis/funfacts-2026-10-18
-- (D-language): lower case, caption tags like [Musik] removed, split on everything that is
-- not a letter or digit. (DuckDB's \b does not work next to umlauts, so no word boundaries.)
CREATE TEMP TABLE words AS
SELECT v.key, s.video_id, year(v.pub_local) AS year, v.short, w
FROM transcript_segments s JOIN v ON v.id = s.video_id,
     unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) AS t(w)
WHERE w <> '';
