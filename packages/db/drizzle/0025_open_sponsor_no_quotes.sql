-- The sponsor profiles quote single comments verbatim; like the comments themselves they stay private.
CREATE OR REPLACE VIEW "open"."analysis_llm_sponsor" AS
  SELECT brand_key, brand, model, generated_at, videos_analyzed, comments_analyzed,
         data - ARRAY['standoutComments', 'pickedPositiveComments', 'pickedNegativeComments',
                      'positiveCommentRefs', 'negativeCommentRefs'] AS data
  FROM public.analysis_llm_sponsor;
