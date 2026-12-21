CREATE TABLE "answer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"answer_option_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "answer_team_id_question_id_unique" UNIQUE("team_id","question_id")
);
--> statement-breakpoint
ALTER TABLE "answer" ADD CONSTRAINT "answer_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer" ADD CONSTRAINT "answer_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer" ADD CONSTRAINT "answer_answer_option_id_question_id_answer_option_id_question_id_fk" FOREIGN KEY ("answer_option_id","question_id") REFERENCES "public"."answer_option"("id","question_id") ON DELETE cascade ON UPDATE no action;