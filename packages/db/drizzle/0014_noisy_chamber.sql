CREATE TABLE "video_heatmap" (
	"video_id" text PRIMARY KEY NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"duration_ms" integer,
	"markers" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "video_heatmap" ADD CONSTRAINT "video_heatmap_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;