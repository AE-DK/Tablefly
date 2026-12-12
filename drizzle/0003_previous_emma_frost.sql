CREATE TABLE "table" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venue_id" uuid NOT NULL,
	"name" text NOT NULL,
	"qr_token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "table_qr_token_unique" UNIQUE("qr_token"),
	CONSTRAINT "table_venue_id_name_unique" UNIQUE("venue_id","name")
);
--> statement-breakpoint
ALTER TABLE "table" ADD CONSTRAINT "table_venue_id_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venue"("id") ON DELETE no action ON UPDATE no action;