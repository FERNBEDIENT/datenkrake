CREATE TABLE "thumbnail_features" (
	"video_id" text PRIMARY KEY NOT NULL,
	"source_phash" "bytea",
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "thumbnail_features" ADD CONSTRAINT "thumbnail_features_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;