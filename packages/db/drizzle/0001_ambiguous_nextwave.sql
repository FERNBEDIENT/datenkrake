CREATE TABLE "analysis_channel" (
	"channel_id" text PRIMARY KEY NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysis_video" (
	"video_id" text PRIMARY KEY NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transcripts" ADD COLUMN "is_translated" boolean;--> statement-breakpoint
ALTER TABLE "transcripts" ADD COLUMN "no_transcript" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "analysis_channel" ADD CONSTRAINT "analysis_channel_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_video" ADD CONSTRAINT "analysis_video_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;