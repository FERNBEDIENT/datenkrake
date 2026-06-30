CREATE TABLE "kiosk_seen" (
	"player_code" text NOT NULL,
	"game" text NOT NULL,
	"item_id" text NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kiosk_seen_player_code_game_item_id_pk" PRIMARY KEY("player_code","game","item_id")
);
--> statement-breakpoint
ALTER TABLE "kiosk_seen" ADD CONSTRAINT "kiosk_seen_player_code_kiosk_players_code_fk" FOREIGN KEY ("player_code") REFERENCES "public"."kiosk_players"("code") ON DELETE cascade ON UPDATE no action;