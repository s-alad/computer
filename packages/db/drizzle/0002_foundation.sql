CREATE SCHEMA "core";
--> statement-breakpoint
CREATE SCHEMA "finance";
--> statement-breakpoint
CREATE ROLE "finance";--> statement-breakpoint
CREATE TABLE "jwks" (
	"id" text PRIMARY KEY NOT NULL,
	"public_key" text NOT NULL,
	"private_key" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"expires_at" timestamp,
	"alg" text,
	"crv" text
);
--> statement-breakpoint
CREATE TABLE "core"."link" (
	"owner" text NOT NULL,
	"source" text NOT NULL,
	"target" text NOT NULL,
	"created" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "link_owner_source_target_pk" PRIMARY KEY("owner","source","target")
);
--> statement-breakpoint
ALTER TABLE "core"."link" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" text NOT NULL,
	"connection" uuid NOT NULL,
	"plaid" text NOT NULL,
	"name" text NOT NULL,
	"mask" text,
	"type" text NOT NULL,
	CONSTRAINT "account_plaid_unique" UNIQUE("plaid")
);
--> statement-breakpoint
ALTER TABLE "finance"."account" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."balance" (
	"account" uuid NOT NULL,
	"owner" text NOT NULL,
	"day" date DEFAULT current_date NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	CONSTRAINT "balance_account_day_pk" PRIMARY KEY("account","day")
);
--> statement-breakpoint
ALTER TABLE "finance"."balance" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."connection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" text NOT NULL,
	"institution" text,
	"token" text NOT NULL,
	"synced" timestamp
);
--> statement-breakpoint
ALTER TABLE "finance"."connection" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "core"."link" ADD CONSTRAINT "link_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD CONSTRAINT "account_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."account" ADD CONSTRAINT "account_connection_connection_id_fk" FOREIGN KEY ("connection") REFERENCES "finance"."connection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."balance" ADD CONSTRAINT "balance_account_account_id_fk" FOREIGN KEY ("account") REFERENCES "finance"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."balance" ADD CONSTRAINT "balance_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."connection" ADD CONSTRAINT "connection_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "link_target" ON "core"."link" USING btree ("owner","target");--> statement-breakpoint
CREATE POLICY "own" ON "core"."link" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."account" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."balance" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."connection" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));