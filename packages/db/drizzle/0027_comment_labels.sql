CREATE TABLE "comment_labels" (
	"comment_id" text PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"model" text NOT NULL,
	"kinds" text[] DEFAULT '{}'::text[] NOT NULL,
	"sentiment" smallint NOT NULL,
	"toxicity" smallint NOT NULL,
	"answered" text,
	"target" text,
	"about_ad" boolean DEFAULT false NOT NULL,
	"brands" text[] DEFAULT '{}'::text[] NOT NULL,
	"products" text[] DEFAULT '{}'::text[] NOT NULL,
	"times" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"labelled_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysis_comment_signals" (
	"video_id" text PRIMARY KEY NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comment_labels" ADD CONSTRAINT "comment_labels_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_labels" ADD CONSTRAINT "comment_labels_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_comment_signals" ADD CONSTRAINT "analysis_comment_signals_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comment_labels_video_idx" ON "comment_labels" USING btree ("video_id");
