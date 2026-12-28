CREATE TABLE "finance"."image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"type" text,
	"file" "bytea",
	CONSTRAINT "image_source_unique" UNIQUE("source")
);
--> statement-breakpoint
INSERT INTO "finance"."image" ("source") SELECT "site" FROM "finance"."logo" WHERE "site" IS NOT NULL UNION SELECT "logo" FROM "finance"."account" WHERE "logo" IS NOT NULL;
