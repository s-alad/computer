CREATE TABLE "finance"."merchant" (
	"owner" text NOT NULL,
	"id" text NOT NULL,
	"category" text,
	"counted" boolean,
	CONSTRAINT "merchant_owner_id_pk" PRIMARY KEY("owner","id")
);
--> statement-breakpoint
ALTER TABLE "finance"."merchant" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."stream" (
	"id" text PRIMARY KEY NOT NULL,
	"owner" text NOT NULL,
	"account" uuid NOT NULL,
	"name" text NOT NULL,
	"frequency" text NOT NULL,
	"last" numeric(14, 2) NOT NULL,
	"average" numeric(14, 2) NOT NULL,
	"next" date,
	"charges" text[] NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "finance"."stream" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."target" (
	"owner" text NOT NULL,
	"category" text,
	"amount" numeric(14, 2) NOT NULL,
	CONSTRAINT "target_owner_category_unique" UNIQUE NULLS NOT DISTINCT("owner","category")
);
--> statement-breakpoint
ALTER TABLE "finance"."target" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finance"."transaction" (
	"id" text PRIMARY KEY NOT NULL,
	"owner" text NOT NULL,
	"account" uuid NOT NULL,
	"day" date NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"name" text NOT NULL,
	"merchant" text NOT NULL,
	"site" text,
	"broad" text,
	"fine" text,
	"pending" boolean NOT NULL,
	"category" text,
	"counted" boolean
);
--> statement-breakpoint
ALTER TABLE "finance"."transaction" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "finance"."connection" ADD COLUMN "cursor" text;--> statement-breakpoint
ALTER TABLE "finance"."merchant" ADD CONSTRAINT "merchant_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."stream" ADD CONSTRAINT "stream_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."stream" ADD CONSTRAINT "stream_account_account_id_fk" FOREIGN KEY ("account") REFERENCES "finance"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."target" ADD CONSTRAINT "target_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."transaction" ADD CONSTRAINT "transaction_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."transaction" ADD CONSTRAINT "transaction_account_account_id_fk" FOREIGN KEY ("account") REFERENCES "finance"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "own" ON "finance"."merchant" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."stream" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."target" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));--> statement-breakpoint
CREATE POLICY "own" ON "finance"."transaction" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));