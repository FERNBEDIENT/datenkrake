CREATE TABLE "video_ad_segments" (
	"video_id" text PRIMARY KEY NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"duration_ms" integer,
	"segments" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "video_ad_segments" ADD CONSTRAINT "video_ad_segments_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;