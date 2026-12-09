-- Share of caption segments that are a single word (no space after trimming).
select count(*) as segments,
       count(*) filter (where trim(text) <> '' and not contains(trim(text), ' ')) as one_word,
       round(100.0 * count(*) filter (where trim(text) <> '' and not contains(trim(text), ' ')) / count(*), 2) as pct
from transcript_segments;

select lower(trim(text)) as one_word_segment, count(*) as n from transcript_segments
where trim(text) <> '' and not contains(trim(text), ' ') group by 1 order by 2 desc limit 8;
