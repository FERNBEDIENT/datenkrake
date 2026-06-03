CREATE TABLE "comments" (
	"id" text PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"author_name" text,
	"author_channel_id" text,
	"author_is_creator" boolean,
	"author_is_verified" boolean,
	"text" text,
	"like_count" integer,
	"reply_count" integer,
	"is_hearted" boolean,
	"published_time_text" text,
	"rank_snapshot" integer,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"observation_n" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comments_meta" (
	"video_id" text PRIMARY KEY NOT NULL,
	"total_fetched" integer DEFAULT 0 NOT NULL,
	"last_fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"comments_disabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments_meta" ADD CONSTRAINT "comments_meta_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_video_idx" ON "comments" USING btree ("video_id","like_count");