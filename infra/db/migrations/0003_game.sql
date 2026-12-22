CREATE TYPE "public"."challenge_visibility" AS ENUM('public', 'club', 'private');--> statement-breakpoint
CREATE TYPE "public"."map_standard" AS ENUM('issprom', 'isom');--> statement-breakpoint
CREATE TYPE "public"."photo_position_source" AS ENUM('exif', 'manual');--> statement-breakpoint
CREATE TYPE "public"."photo_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "challenge_photos" (
	"challenge_id" uuid NOT NULL,
	"photo_id" uuid NOT NULL,
	"map_id" uuid NOT NULL,
	CONSTRAINT "challenge_photos_pkey" PRIMARY KEY("challenge_id","photo_id")
);
--> statement-breakpoint
CREATE TABLE "challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"map_id" uuid NOT NULL,
	"organization_id" uuid,
	"created_by" uuid,
	"visibility" "challenge_visibility" DEFAULT 'private' NOT NULL,
	"round_count" integer NOT NULL,
	"time_limit_seconds" integer,
	"scoring_config_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "challenges_id_map_id_unique" UNIQUE("id","map_id"),
	CONSTRAINT "challenges_round_count_range" CHECK ("challenges"."round_count" between 1 and 20),
	CONSTRAINT "challenges_time_limit_positive" CHECK ("challenges"."time_limit_seconds" > 0),
	CONSTRAINT "challenges_club_has_organization" CHECK ("challenges"."visibility" <> 'club' or "challenges"."organization_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "game_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"photo_id" uuid NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"target" geometry(Point,4326),
	"points" integer,
	CONSTRAINT "game_rounds_game_id_number_unique" UNIQUE("game_id","number"),
	CONSTRAINT "game_rounds_game_id_photo_id_unique" UNIQUE("game_id","photo_id"),
	CONSTRAINT "game_rounds_number_positive" CHECK ("game_rounds"."number" > 0),
	CONSTRAINT "game_rounds_finished_after_start" CHECK ("game_rounds"."finished_at" >= "game_rounds"."started_at"),
	CONSTRAINT "game_rounds_finished_complete" CHECK (num_nonnulls("game_rounds"."finished_at", "game_rounds"."target", "game_rounds"."points") in (0, 3)
        and ("game_rounds"."finished_at" is null or "game_rounds"."started_at" is not null)),
	CONSTRAINT "game_rounds_points_not_negative" CHECK ("game_rounds"."points" >= 0)
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenge_id" uuid NOT NULL,
	"user_id" uuid,
	"guest_session_id" uuid,
	"scoring_config_id" uuid NOT NULL,
	"time_limit_seconds" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "games_one_player" CHECK (num_nonnulls("games"."user_id", "games"."guest_session_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "guesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"position" geometry(Point,4326) NOT NULL,
	"distance_meters" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guesses_round_id_unique" UNIQUE("round_id"),
	CONSTRAINT "guesses_distance_not_negative" CHECK ("guesses"."distance_meters" >= 0)
);
--> statement-breakpoint
CREATE TABLE "scoring_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"strategy" text NOT NULL,
	"version" integer NOT NULL,
	"params" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scoring_configs_content_unique" UNIQUE("strategy","version","params")
);
--> statement-breakpoint
CREATE TABLE "map_control_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"map_id" uuid NOT NULL,
	"pixel_x" double precision NOT NULL,
	"pixel_y" double precision NOT NULL,
	"position" geometry(Point,4326) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orienteering_maps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"standard" "map_standard" NOT NULL,
	"scale_denominator" integer NOT NULL,
	"organization_id" uuid,
	"attribution" text,
	"image_key" text NOT NULL,
	"width_px" integer NOT NULL,
	"height_px" integer NOT NULL,
	"extent" geometry(Polygon,4326),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orienteering_maps_scale_positive" CHECK ("orienteering_maps"."scale_denominator" > 0),
	CONSTRAINT "orienteering_maps_size_positive" CHECK ("orienteering_maps"."width_px" > 0 and "orienteering_maps"."height_px" > 0)
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"map_id" uuid NOT NULL,
	"author_id" uuid,
	"position" geometry(Point,4326) NOT NULL,
	"position_source" "photo_position_source" NOT NULL,
	"heading_degrees" double precision,
	"taken_at" timestamp with time zone,
	"status" "photo_status" DEFAULT 'pending' NOT NULL,
	"original_key" text,
	"image_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photos_id_map_id_unique" UNIQUE("id","map_id"),
	CONSTRAINT "photos_approved_has_image" CHECK ("photos"."status" <> 'approved' or "photos"."image_key" is not null),
	CONSTRAINT "photos_heading_range" CHECK ("photos"."heading_degrees" >= 0 and "photos"."heading_degrees" <= 360)
);
--> statement-breakpoint
ALTER TABLE "challenge_photos" ADD CONSTRAINT "challenge_photos_challenge_fk" FOREIGN KEY ("challenge_id","map_id") REFERENCES "public"."challenges"("id","map_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_photos" ADD CONSTRAINT "challenge_photos_photo_fk" FOREIGN KEY ("photo_id","map_id") REFERENCES "public"."photos"("id","map_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_map_id_orienteering_maps_id_fk" FOREIGN KEY ("map_id") REFERENCES "public"."orienteering_maps"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_scoring_config_id_scoring_configs_id_fk" FOREIGN KEY ("scoring_config_id") REFERENCES "public"."scoring_configs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_guest_session_id_sessions_id_fk" FOREIGN KEY ("guest_session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_scoring_config_id_scoring_configs_id_fk" FOREIGN KEY ("scoring_config_id") REFERENCES "public"."scoring_configs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guesses" ADD CONSTRAINT "guesses_round_id_game_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."game_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "map_control_points" ADD CONSTRAINT "map_control_points_map_id_orienteering_maps_id_fk" FOREIGN KEY ("map_id") REFERENCES "public"."orienteering_maps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orienteering_maps" ADD CONSTRAINT "orienteering_maps_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_map_id_orienteering_maps_id_fk" FOREIGN KEY ("map_id") REFERENCES "public"."orienteering_maps"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenge_photos_photo_id_index" ON "challenge_photos" USING btree ("photo_id");--> statement-breakpoint
CREATE INDEX "challenges_organization_id_index" ON "challenges" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "challenges_created_by_index" ON "challenges" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "game_rounds_photo_id_index" ON "game_rounds" USING btree ("photo_id");--> statement-breakpoint
CREATE INDEX "games_challenge_id_index" ON "games" USING btree ("challenge_id");--> statement-breakpoint
CREATE INDEX "games_user_id_index" ON "games" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "games_guest_session_id_index" ON "games" USING btree ("guest_session_id");--> statement-breakpoint
CREATE INDEX "games_scoring_config_id_index" ON "games" USING btree ("scoring_config_id");--> statement-breakpoint
CREATE INDEX "map_control_points_map_id_index" ON "map_control_points" USING btree ("map_id");--> statement-breakpoint
CREATE INDEX "map_control_points_position_index" ON "map_control_points" USING gist ("position");--> statement-breakpoint
CREATE INDEX "orienteering_maps_organization_id_index" ON "orienteering_maps" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "orienteering_maps_extent_index" ON "orienteering_maps" USING gist ("extent");--> statement-breakpoint
CREATE INDEX "photos_map_id_status_index" ON "photos" USING btree ("map_id","status");--> statement-breakpoint
CREATE INDEX "photos_author_id_index" ON "photos" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "photos_position_index" ON "photos" USING gist ("position");--> statement-breakpoint
CREATE FUNCTION "scoring_configs_reject_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'scoring_configs rows are immutable' USING ERRCODE = 'restrict_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "scoring_configs_immutable" BEFORE UPDATE ON "scoring_configs" FOR EACH ROW EXECUTE FUNCTION "scoring_configs_reject_update"();
