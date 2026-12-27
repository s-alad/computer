ALTER TABLE "finance"."balance" RENAME COLUMN "day" TO "taken";--> statement-breakpoint
ALTER TABLE "finance"."balance" DROP CONSTRAINT "balance_account_day_pk";--> statement-breakpoint
ALTER TABLE "finance"."balance" ALTER COLUMN "taken" SET DATA TYPE timestamp with time zone USING least(("taken" + time '22:00') at time zone 'UTC', now());--> statement-breakpoint
ALTER TABLE "finance"."balance" ALTER COLUMN "taken" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "finance"."balance" ADD CONSTRAINT "balance_account_taken_pk" PRIMARY KEY("account","taken");