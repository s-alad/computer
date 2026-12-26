GRANT USAGE ON SCHEMA "core", "finance" TO "finance";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "finance" TO "finance";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "core"."link" TO "finance";--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "finance" GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "finance";
