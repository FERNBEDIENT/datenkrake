CREATE TABLE "video_storyboard" (
	"video_id" text PRIMARY KEY NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"level" integer NOT NULL,
	"frame_width" integer NOT NULL,
	"frame_height" integer NOT NULL,
	"cols" integer NOT NULL,
	"rows" integer NOT NULL,
	"interval_ms" integer NOT NULL,
	"total_frames" integer NOT NULL,
	"sheet_count" integer NOT NULL,
	"rel_dir" text NOT NULL,
	"ext" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "video_storyboard" ADD CONSTRAINT "video_storyboard_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;