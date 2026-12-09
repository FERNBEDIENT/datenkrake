-- L057 polls: votes vs likes. Inspect the raw strings first
select data->'$.poll' poll, votes_text, data->>'$.votesText' vt, published_text from channel_posts where data->'$.poll' is not null and json_type(data->'$.poll')<>'NULL' limit 5;
select count(*) n_posts, count(*) filter (where json_type(data->'$.poll')='OBJECT') polls, count(distinct id) ids, count(distinct channel_id) chs from channel_posts;
select json_keys(data->'$.poll') from channel_posts where json_type(data->'$.poll')='OBJECT' limit 1
