CREATE TABLE "kiosk_balances" (
	"player_code" text NOT NULL,
	"game" text NOT NULL,
	"balance" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kiosk_balances_player_code_game_pk" PRIMARY KEY("player_code","game")
);
--> statement-breakpoint
ALTER TABLE "kiosk_balances" ADD CONSTRAINT "kiosk_balances_player_code_kiosk_players_code_fk" FOREIGN KEY ("player_code") REFERENCES "public"."kiosk_players"("code") ON DELETE cascade ON UPDATE no action;