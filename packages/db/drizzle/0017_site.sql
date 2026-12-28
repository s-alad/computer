CREATE TABLE "finance"."logo" (
	"owner" text NOT NULL,
	"id" text NOT NULL,
	"site" text,
	CONSTRAINT "logo_owner_id_pk" PRIMARY KEY("owner","id")
);
--> statement-breakpoint
ALTER TABLE "finance"."logo" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "finance"."logo" ADD CONSTRAINT "logo_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "finance"."logo" SELECT DISTINCT ON ("owner", "id") * FROM (
	SELECT "owner", "id"::text, "site" FROM "finance"."account"
	UNION ALL SELECT "owner", "institution", "site" FROM "finance"."connection"
	UNION ALL SELECT "owner", "merchant", "site" FROM "finance"."transaction"
) AS "known" ("owner", "id", "site") WHERE "id" IS NOT NULL AND "site" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "finance"."account" DROP COLUMN "site";--> statement-breakpoint
ALTER TABLE "finance"."connection" DROP COLUMN "site";--> statement-breakpoint
ALTER TABLE "finance"."transaction" DROP COLUMN "site";--> statement-breakpoint
CREATE POLICY "own" ON "finance"."logo" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));