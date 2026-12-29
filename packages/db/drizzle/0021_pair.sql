CREATE TABLE "finance"."pair" (
	"owner" text NOT NULL,
	"source" text NOT NULL,
	"target" text NOT NULL,
	"linked" boolean NOT NULL,
	CONSTRAINT "pair_source_target_pk" PRIMARY KEY("source","target")
);
--> statement-breakpoint
ALTER TABLE "finance"."pair" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "finance"."pair" ADD CONSTRAINT "pair_owner_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."pair" ADD CONSTRAINT "pair_source_transaction_id_fk" FOREIGN KEY ("source") REFERENCES "finance"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance"."pair" ADD CONSTRAINT "pair_target_transaction_id_fk" FOREIGN KEY ("target") REFERENCES "finance"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "own" ON "finance"."pair" AS PERMISSIVE FOR ALL TO public USING (owner = current_setting('app.user')) WITH CHECK (owner = current_setting('app.user'));