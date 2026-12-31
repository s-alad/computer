UPDATE "finance"."transaction" SET "label" = "stream"."label" FROM "finance"."stream" WHERE "transaction"."id" = ANY("stream"."charges") AND "stream"."label" IS NOT NULL AND "transaction"."label" IS NULL;--> statement-breakpoint
ALTER TABLE "finance"."stream" DROP COLUMN "label";
