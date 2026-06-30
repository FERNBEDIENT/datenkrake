CREATE TABLE "video_music" (
	"video_id" text PRIMARY KEY NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"tracks" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "video_music" ADD CONSTRAINT "video_music_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;