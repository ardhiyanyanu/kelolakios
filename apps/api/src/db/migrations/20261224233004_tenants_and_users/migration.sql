CREATE TABLE "sessions" (
	"id" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"last_active_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_hosts" (
	"host" text PRIMARY KEY,
	"tenant_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_email_key";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_clerk_user_id_key";--> statement-breakpoint
DROP INDEX "users_tenant_id_idx";--> statement-breakpoint
-- Until now there was one Tenant with one user. It becomes the sandbox, and its
-- user the Owner, who gets a password from the script owner:reset. Only a test
-- database has more: those Tenants get a name from their ID, and no address.
ALTER TABLE "tenants" ADD COLUMN "short_name" text;--> statement-breakpoint
UPDATE "tenants" SET "short_name" = CASE
	WHEN "id" = (SELECT "id" FROM "tenants" ORDER BY "created_at", "id" LIMIT 1) THEN 'sandbox'
	ELSE "id"::text END;--> statement-breakpoint
ALTER TABLE "tenants" ALTER COLUMN "short_name" SET NOT NULL;--> statement-breakpoint
INSERT INTO "tenant_hosts" ("host", "tenant_id")
SELECT "host", "id" FROM "tenants",
	(VALUES ('kelolakios.ardhiyan.dev'), ('sandbox.localhost'), ('localhost')) AS "hosts" ("host")
WHERE "short_name" = 'sandbox';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
UPDATE "users" SET "username" = 'owner';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "password_hash" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "must_change_password" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "must_change_password" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" text DEFAULT 'owner' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "failed_sign_ins" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "cash_entries" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "cash_sessions" ADD COLUMN "opened_by" text;--> statement-breakpoint
ALTER TABLE "cash_sessions" ADD COLUMN "closed_by" text;--> statement-breakpoint
ALTER TABLE "design_job_payment_voids" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "design_job_payments" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "design_job_refunds" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "expense_voids" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "sale_voids" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "entered_by" text;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "email";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "clerk_user_id";--> statement-breakpoint
ALTER TABLE "stock_movements" ALTER COLUMN "entered_by" DROP NOT NULL;--> statement-breakpoint
-- It held the email address of that one user, and nothing for Sales.
UPDATE "stock_movements" SET "entered_by" = CASE WHEN "entered_by" <> '' THEN 'owner' END;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_username_key" UNIQUE("tenant_id","username");--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_name_key" UNIQUE("short_name");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "tenant_hosts_tenant_id_idx" ON "tenant_hosts" ("tenant_id");--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "tenant_hosts" ADD CONSTRAINT "tenant_hosts_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "cash_entries" ADD CONSTRAINT "cash_entries_tenant_id_entered_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "cash_sessions" ADD CONSTRAINT "cash_sessions_tenant_id_opened_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","opened_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "cash_sessions" ADD CONSTRAINT "cash_sessions_tenant_id_closed_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","closed_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "design_job_payment_voids" ADD CONSTRAINT "design_job_payment_voids_4lRLfYWoYZo5_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "design_job_payments" ADD CONSTRAINT "design_job_payments_WDEeqUIHNbcY_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "design_job_refunds" ADD CONSTRAINT "design_job_refunds_qombvos8uQz0_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_q5Q2TnSLdXE4_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_id_entered_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "sale_voids" ADD CONSTRAINT "sale_voids_tenant_id_entered_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_tenant_id_entered_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_5CVis8SkLbNT_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");