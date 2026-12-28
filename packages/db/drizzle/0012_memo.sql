ALTER TABLE "finance"."transaction" ADD COLUMN "memo" text;--> statement-breakpoint
UPDATE "finance"."connection" SET "cursor" = NULL;