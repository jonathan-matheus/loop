CREATE TYPE "public"."goal_status" AS ENUM('none', 'done', 'fail');--> statement-breakpoint
CREATE TYPE "public"."mark" AS ENUM('done', 'fail');--> statement-breakpoint
CREATE TABLE "habits" (
	"user_id" uuid NOT NULL,
	"month_key" char(7) NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "habits_user_id_month_key_id_pk" PRIMARY KEY("user_id","month_key","id")
);
--> statement-breakpoint
CREATE TABLE "key_goals" (
	"user_id" uuid NOT NULL,
	"month_key" char(7) NOT NULL,
	"position" smallint NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"status" "goal_status" DEFAULT 'none' NOT NULL,
	CONSTRAINT "key_goals_user_id_month_key_position_pk" PRIMARY KEY("user_id","month_key","position")
);
--> statement-breakpoint
CREATE TABLE "marks" (
	"user_id" uuid NOT NULL,
	"month_key" char(7) NOT NULL,
	"habit_id" text NOT NULL,
	"day" smallint NOT NULL,
	"mark" "mark" NOT NULL,
	CONSTRAINT "marks_user_id_month_key_habit_id_day_pk" PRIMARY KEY("user_id","month_key","habit_id","day")
);
--> statement-breakpoint
CREATE TABLE "months" (
	"user_id" uuid NOT NULL,
	"key" char(7) NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "months_user_id_key_pk" PRIMARY KEY("user_id","key")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"motto" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "habits" ADD CONSTRAINT "habits_user_id_month_key_months_user_id_key_fk" FOREIGN KEY ("user_id","month_key") REFERENCES "public"."months"("user_id","key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "key_goals" ADD CONSTRAINT "key_goals_user_id_month_key_months_user_id_key_fk" FOREIGN KEY ("user_id","month_key") REFERENCES "public"."months"("user_id","key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_user_id_month_key_habit_id_habits_user_id_month_key_id_fk" FOREIGN KEY ("user_id","month_key","habit_id") REFERENCES "public"."habits"("user_id","month_key","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "months" ADD CONSTRAINT "months_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");