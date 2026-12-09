-- B072: "Ich habe ... getestet" vs "im Test" in current titles
select count(*) n,
 sum(regexp_matches(lower(title), '\bich hab(e)?\b.*\bgetestet\b')::INT) ich_hab_getestet,
 sum(regexp_matches(lower(title), '\bich habe\b.*\bgetestet\b')::INT) ich_habe_getestet,
 sum(regexp_matches(lower(title), '\bgetestet\b')::INT) getestet_any,
 sum(regexp_matches(lower(title), '\bim test\b')::INT) im_test,
 sum(regexp_matches(lower(title), '\bich\b')::INT) ich_any,
 sum(regexp_matches(lower(title), '\b(ich|wir)\b.*\b(getestet|ausprobiert|probiert)\b')::INT) ich_wir_tried,
 sum(regexp_matches(lower(title), '\btest(e|en)?\b')::INT) test_word
from videos;
select count(distinct channel_id) from videos where regexp_matches(lower(title), '\bim test\b');
select c.title, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(lower(v.title), '\bich hab(e)?\b.*\bgetestet\b');
select left(v.title,90) from videos v where regexp_matches(lower(v.title), '\b(ich|wir)\b.*\b(getestet|ausprobiert)\b') limit 30;
