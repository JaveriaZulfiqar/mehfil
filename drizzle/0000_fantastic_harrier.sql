CREATE TYPE "public"."event_type" AS ENUM('shadi', 'trip', 'seminar', 'dawat');--> statement-breakpoint
CREATE TYPE "public"."member_role" AS ENUM('owner', 'cohost', 'guest', 'photographer', 'speaker', 'volunteer');--> statement-breakpoint
CREATE TYPE "public"."rsvp_status" AS ENUM('pending', 'yes', 'no', 'maybe');--> statement-breakpoint
CREATE TYPE "public"."member_side" AS ENUM('bride', 'groom');--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"type" "event_type" NOT NULL,
	"location" text,
	"starts_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"role" "member_role" DEFAULT 'guest' NOT NULL,
	"side" "member_side",
	"rsvp" "rsvp_status" DEFAULT 'pending' NOT NULL,
	"phone" text,
	"invite_token" text NOT NULL,
	"avatar" jsonb NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sub_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"theme_key" text,
	"starts_at" timestamp with time zone,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_events" ADD CONSTRAINT "sub_events_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "events_slug_uq" ON "events" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "memberships_invite_token_uq" ON "memberships" USING btree ("invite_token");--> statement-breakpoint
CREATE INDEX "memberships_event_idx" ON "memberships" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "sub_events_event_idx" ON "sub_events" USING btree ("event_id");