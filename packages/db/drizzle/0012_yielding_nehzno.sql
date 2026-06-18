CREATE TABLE "analysis_llm_sponsor" (
	"brand_key" text PRIMARY KEY NOT NULL,
	"brand" text NOT NULL,
	"model" text,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"videos_analyzed" integer DEFAULT 0 NOT NULL,
	"comments_analyzed" integer DEFAULT 0 NOT NULL,
	"data" jsonb NOT NULL
);
