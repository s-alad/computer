ALTER TABLE "finance"."connection" ALTER COLUMN "token" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD COLUMN "coin" text;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD COLUMN "ticker" text;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD COLUMN "held" numeric;--> statement-breakpoint
ALTER TABLE "finance"."connection" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD CONSTRAINT "account_connection_coin_unique" UNIQUE("connection","coin");--> statement-breakpoint
ALTER TABLE "finance"."connection" ADD CONSTRAINT "connection_owner_address_unique" UNIQUE("owner","address");