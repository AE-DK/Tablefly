CREATE TABLE "team" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_night_id" uuid NOT NULL,
	"table_id" uuid NOT NULL,
	"name" text NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "team_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "team_quiz_night_id_table_id_unique" UNIQUE("quiz_night_id","table_id")
);
--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_quiz_night_id_quiz_night_id_fk" FOREIGN KEY ("quiz_night_id") REFERENCES "public"."quiz_night"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_table_id_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."table"("id") ON DELETE no action ON UPDATE no action;