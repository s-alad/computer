CREATE TABLE "finance"."terms" (
	"source" text PRIMARY KEY NOT NULL,
	"taken" timestamp with time zone NOT NULL,
	"cards" jsonb NOT NULL
);
