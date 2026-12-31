CREATE TABLE "finance"."holding" (
	"account" uuid NOT NULL,
	"owner" text NOT NULL,
	"security" text NOT NULL,
	"name" text NOT NULL,
	"ticker" text,
	"held" numeric,
	"amount" numeric(14, 2) NOT NULL,
	"paid" numeric(14, 2),
	"logo" text,
	CONSTRAINT "holding_account_security_pk" PRIMARY KEY("account","security")
);
--> statement-breakpoint
ALTER TABLE "finance"."holding" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "finance"."holding" ADD CONSTRAINT "holding_account_account_id_fk" FOREIGN KEY ("account") REFERENCES "finance"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."holding" ADD CONSTRAINT "holding_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "own" ON "finance"."holding" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));