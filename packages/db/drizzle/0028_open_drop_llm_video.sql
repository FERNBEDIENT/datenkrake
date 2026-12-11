-- The LLM summaries quote comments word for word in almost every field, and masking @handles (0026)
-- misses names with umlauts or Cyrillic letters. The table stays private.
DROP VIEW IF EXISTS "open"."analysis_llm_video";
