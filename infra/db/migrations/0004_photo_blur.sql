CREATE TABLE "photo_blur_regions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"photo_id" uuid NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"width" double precision NOT NULL,
	"height" double precision NOT NULL,
	CONSTRAINT "photo_blur_regions_fractions" CHECK ("photo_blur_regions"."x" between 0 and 1 and "photo_blur_regions"."y" between 0 and 1
        and "photo_blur_regions"."width" > 0 and "photo_blur_regions"."width" <= 1 and "photo_blur_regions"."height" > 0 and "photo_blur_regions"."height" <= 1)
);
--> statement-breakpoint
ALTER TABLE "orienteering_maps" ADD COLUMN "original_key" text;--> statement-breakpoint
ALTER TABLE "photo_blur_regions" ADD CONSTRAINT "photo_blur_regions_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photo_blur_regions_photo_id_index" ON "photo_blur_regions" USING btree ("photo_id");