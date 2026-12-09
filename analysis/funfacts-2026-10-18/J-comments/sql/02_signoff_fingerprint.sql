-- Creator sign-off phrases in the stored aggregate phrase lists (topBrandPhrases) and the top capitalized word (topEntities).
with p as (
  select ch.title, x.phrase, x.total, x.videos,
    (a.data->>'$.creatorReplies')::int creator_replies, (a.data->>'$.videosWithComments')::int videos_with_comments
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id,
  unnest(from_json(a.data->'$.topBrandPhrases','[{"phrase":"VARCHAR","total":"INTEGER","videos":"INTEGER"}]')) t(x)
)
select * from p where phrase in ('beste grüße','grüße und bis','für dein feedback','vg tobias','vg olli') order by title, total desc;

select ch.title,
  (from_json(a.data->'$.topEntities','[{"word":"VARCHAR","total":"INTEGER","videos":"INTEGER"}]'))[1] top_entity
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where ch.title in ('smart home & more','smarterkram | Olli','simon42');
