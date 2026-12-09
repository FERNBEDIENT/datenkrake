-- J047 / K055 / J051: creator share and hearted share per channel
create temp table t as select c.title, (a.data->>'$.totalComments')::int tot, (a.data->>'$.creatorReplies')::int cr, (a.data->>'$.heartedCount')::int ht, a.generated_at,
 a.data->>'$.uniqueCommenters' uc
from analysis_comments_channel a join channels c on c.id=a.channel_id;
select sum(tot), sum(cr), round(100*sum(cr)/sum(tot),1) pct, min(generated_at), max(generated_at) from t;
select title, tot, cr, round(100*cr/tot,1) crpct, ht, round(100*ht/tot,1) htpct from t where tot>0 order by crpct desc;
-- per-channel median creator share (unweighted)
select round(100*median(cr/tot),1) med, round(100*avg(cr/tot),1) mean, count(*) from t where tot>=200;
;
select c.title, (a.data->>'$.totalComments')::int tot, (a.data->>'$.fetchedReplies')::int rep, (a.data->>'$.creatorReplies')::int cr,
 round(100*(a.data->>'$.creatorReplies')::int/nullif((a.data->>'$.fetchedReplies')::int,0),1) cr_of_replies
from analysis_comments_channel a join channels c on c.id=a.channel_id where c.title in ('Smartzeug','WeLoveTech','c''t 3003','Spiel und Zeug','simon42','appgefahren','Flotomation | Flo','SmartHomeFox');
select sum((data->>'$.fetchedReplies')::int) rep from analysis_comments_channel;
