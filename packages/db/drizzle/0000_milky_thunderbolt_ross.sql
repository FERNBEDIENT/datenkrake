CREATE TABLE "api_calls" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"endpoint" text NOT NULL,
	"units" integer NOT NULL,
	"ok" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "channel_stats" (
	"channel_id" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"subscribers" bigint,
	"total_views" bigint,
	"video_count" integer,
	CONSTRAINT "channel_stats_channel_id_observed_at_pk" PRIMARY KEY("channel_id","observed_at")
);
--> statement-breakpoint
CREATE TABLE "channels" (
	"id" text PRIMARY KEY NOT NULL,
	"handle" text,
	"title" text,
	"description" text,
	"country" text,
	"created_at" timestamp with time zone,
	"inserted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thumbnails" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"phash" "bytea" NOT NULL,
	"width" integer,
	"height" integer,
	"bytes" integer,
	"storage_path" text NOT NULL,
	"custom_slot" integer,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"observation_n" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transcripts" (
	"video_id" text PRIMARY KEY NOT NULL,
	"lang" text,
	"is_generated" boolean,
	"segments" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_descriptions" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"description" text NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_stats" (
	"video_id" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"views" bigint,
	"likes" integer,
	"comments" integer,
	CONSTRAINT "video_stats_video_id_observed_at_pk" PRIMARY KEY("video_id","observed_at")
);
--> statement-breakpoint
CREATE TABLE "video_titles" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"title" text NOT NULL,
	"is_canonical" boolean DEFAULT false NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"observation_n" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "video_variants" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"title_id" bigint NOT NULL,
	"thumbnail_id" bigint NOT NULL,
	"custom_slot" integer,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"observation_n" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"published_at" timestamp with time zone,
	"duration_s" integer,
	"is_short" boolean,
	"search_query" text,
	"tier" text DEFAULT 'warm' NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_polled_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "channel_stats" ADD CONSTRAINT "channel_stats_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thumbnails" ADD CONSTRAINT "thumbnails_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transcripts" ADD CONSTRAINT "transcripts_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_descriptions" ADD CONSTRAINT "video_descriptions_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_stats" ADD CONSTRAINT "video_stats_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_titles" ADD CONSTRAINT "video_titles_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_variants" ADD CONSTRAINT "video_variants_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_variants" ADD CONSTRAINT "video_variants_title_id_video_titles_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."video_titles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_variants" ADD CONSTRAINT "video_variants_thumbnail_id_thumbnails_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."thumbnails"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "videos" ADD CONSTRAINT "videos_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "api_calls_time_idx" ON "api_calls" USING btree ("observed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "thumbnails_uniq" ON "thumbnails" USING btree ("video_id","phash");--> statement-breakpoint
CREATE UNIQUE INDEX "video_descriptions_uniq" ON "video_descriptions" USING btree ("video_id","description");--> statement-breakpoint
CREATE UNIQUE INDEX "video_titles_uniq" ON "video_titles" USING btree ("video_id","title");--> statement-breakpoint
CREATE UNIQUE INDEX "video_variants_uniq" ON "video_variants" USING btree ("video_id","title_id","thumbnail_id");--> statement-breakpoint
CREATE INDEX "videos_channel_idx" ON "videos" USING btree ("channel_id","published_at");--> statement-breakpoint
CREATE INDEX "videos_tier_idx" ON "videos" USING btree ("tier");