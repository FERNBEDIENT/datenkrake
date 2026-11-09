-- The LLM analyses quote commenters and name them by @handle, in the comment section and in
-- free text all over the result. Drop the quote lists and mask every @handle that starts a word
-- (e-mail addresses and "4K@120Hz" stay). description and selfPromo are taken from the creator's
-- own description, so their handles are kept.
CREATE OR REPLACE VIEW "open"."analysis_llm_video" AS
  SELECT video_id, model, generated_at,
         regexp_replace(
           ((data #- '{comments,standoutComments}' #- '{comments,quotes}') - ARRAY['description', 'selfPromo'])::text,
           '(^|[^A-Za-z0-9_.@-])@[A-Za-z0-9_.-]{3,}', '\1@…', 'g'
         )::jsonb
         || CASE WHEN data ? 'description' THEN jsonb_build_object('description', data->'description') ELSE '{}' END
         || CASE WHEN data ? 'selfPromo' THEN jsonb_build_object('selfPromo', data->'selfPromo') ELSE '{}' END AS data
  FROM public.analysis_llm_video;
--> statement-breakpoint
CREATE OR REPLACE VIEW "open"."analysis_llm_sponsor" AS
  SELECT brand_key, brand, model, generated_at, videos_analyzed, comments_analyzed,
         regexp_replace(
           ((data - ARRAY['standoutComments', 'pickedPositiveComments', 'pickedNegativeComments',
                         'positiveCommentRefs', 'negativeCommentRefs'])
                 #- '{community,standoutComments}' #- '{community,positiveCommentRefs}'
                 #- '{community,negativeCommentRefs}')::text,
           '(^|[^A-Za-z0-9_.@-])@[A-Za-z0-9_.-]{3,}', '\1@…', 'g'
         )::jsonb AS data
  FROM public.analysis_llm_sponsor;
