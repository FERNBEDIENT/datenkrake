-- The @handle mask of 0026 only knew ASCII letters, so "@Bäla" would stay readable and
-- "@Säure78" become "@…äure78". A handle now runs up to the next space or punctuation
-- mark, in any script, has a letter ("@1:05" is a time) and does not end in "." or "-",
-- so a full stop after it stays.
CREATE OR REPLACE VIEW "open"."analysis_llm_sponsor" AS
  SELECT brand_key, brand, model, generated_at, videos_analyzed, comments_analyzed,
         regexp_replace(
           ((data - ARRAY['standoutComments', 'pickedPositiveComments', 'pickedNegativeComments',
                         'positiveCommentRefs', 'negativeCommentRefs'])
                 #- '{community,standoutComments}' #- '{community,positiveCommentRefs}'
                 #- '{community,negativeCommentRefs}')::text,
           '(^|[^A-Za-z0-9_.@-])@(?=[0-9_.-]*[^0-9_.\-[:space:],;:!?()\[\]{}"''„“”»«‹›/\\<>*|…+=&#%~^`$])[^[:space:],;:!?()\[\]{}"''„“”»«‹›/\\<>*|…+=&#%~^`$]*[^[:space:],;:!?()\[\]{}"''„“”»«‹›/\\<>*|…+=&#%~^`$.-]',
           '\1@…', 'g'
         )::jsonb AS data
  FROM public.analysis_llm_sponsor;
