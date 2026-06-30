CREATE TABLE "kiosk_players" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kiosk_scores" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"player_code" text NOT NULL,
	"game" text NOT NULL,
	"score" integer NOT NULL,
	"max" integer,
	"label" text DEFAULT '' NOT NULL,
	"played_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kiosk_scores" ADD CONSTRAINT "kiosk_scores_player_code_kiosk_players_code_fk" FOREIGN KEY ("player_code") REFERENCES "public"."kiosk_players"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kiosk_scores_game_idx" ON "kiosk_scores" USING btree ("game","score");--> statement-breakpoint
CREATE INDEX "kiosk_scores_player_idx" ON "kiosk_scores" USING btree ("player_code","played_at");