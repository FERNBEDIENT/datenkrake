create temp table a as select c.title, (data->>'$.totalComments')::int tc, (data->>'$.uniqueCommenters')::int uc, (data->>'$.creatorReplies')::int cr from analysis_comments_channel a join channels c on c.id=a.channel_id;
-- does uniqueCommenters include the creator? subtract 1 at most
select title, tc, cr, uc, round(100.0*(uc-1)/(tc-cr),1) per100, round((tc-cr)*1.0/(uc-1),2) per_person from a where tc-cr>=500 order by per100 desc;
select count(*) from a where tc-cr>=500;
