CREATE TABLE "quiz_night" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venue_id" uuid NOT NULL,
	"quiz_id" uuid NOT NULL,
	"status" text NOT NULL,
	"current_question_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quiz_night" ADD CONSTRAINT "quiz_night_venue_id_venue_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venue"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_night" ADD CONSTRAINT "quiz_night_quiz_id_quiz_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quiz"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_night" ADD CONSTRAINT "quiz_night_current_question_id_question_id_fk" FOREIGN KEY ("current_question_id") REFERENCES "public"."question"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_night_one_active" ON "quiz_night" USING btree ("venue_id") WHERE "quiz_night"."status" <> 'finished';