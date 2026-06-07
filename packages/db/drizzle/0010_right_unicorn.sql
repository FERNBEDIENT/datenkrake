CREATE TABLE "analysis_llm_video" (
	"video_id" text PRIMARY KEY NOT NULL,
	"model" text,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "analysis_llm_video" ADD CONSTRAINT "analysis_llm_video_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;