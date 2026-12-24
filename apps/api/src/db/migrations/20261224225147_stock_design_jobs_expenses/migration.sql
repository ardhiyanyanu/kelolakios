CREATE TABLE "design_job_payment_voids" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL UNIQUE,
	"cash_session_id" uuid NOT NULL,
	"day" date NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_job_payments" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"job_id" uuid NOT NULL,
	"cash_session_id" uuid NOT NULL,
	"day" date NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_job_refunds" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"job_id" uuid NOT NULL UNIQUE,
	"cash_session_id" uuid NOT NULL,
	"day" date NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_job_settings" (
	"tenant_id" uuid PRIMARY KEY,
	"down_payment_percent" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_jobs" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"customer_name" text NOT NULL,
	"phone" text NOT NULL,
	"description" text NOT NULL,
	"price" bigint NOT NULL,
	"due_date" date NOT NULL,
	"file_link" text NOT NULL,
	"status" text NOT NULL,
	"down_payment_percent" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"cancellation_id" uuid
);
--> statement-breakpoint
CREATE TABLE "expense_categories" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"retired" boolean NOT NULL,
	"for_purchases" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expense_categories_name_key" UNIQUE("tenant_id","name")
);
--> statement-breakpoint
CREATE TABLE "expense_voids" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"expense_id" uuid NOT NULL UNIQUE,
	"cash_session_id" uuid,
	"day" date NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"cash_session_id" uuid,
	"day" date NOT NULL,
	"description" text NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_variant_materials" (
	"variant_id" uuid,
	"material_id" uuid,
	"tenant_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "service_variant_materials_pkey" PRIMARY KEY("variant_id","material_id")
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"unit" text NOT NULL,
	"retired" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"quantity" bigint DEFAULT 0 NOT NULL,
	"started" boolean DEFAULT false NOT NULL,
	"low_stock_level" bigint
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY,
	"seq" bigint GENERATED ALWAYS AS IDENTITY (sequence name "stock_movements_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"tenant_id" uuid NOT NULL,
	"goods_id" uuid,
	"material_id" uuid,
	"kind" text NOT NULL,
	"change" bigint NOT NULL,
	"reason" text NOT NULL,
	"entered_by" text NOT NULL,
	"source_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stock_movements_one_item" CHECK (num_nonnulls("goods_id", "material_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "goods" ADD COLUMN "quantity" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "goods" ADD COLUMN "started" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "goods" ADD COLUMN "low_stock_level" bigint;--> statement-breakpoint
CREATE INDEX "design_job_payment_voids_tenant_day_idx" ON "design_job_payment_voids" ("tenant_id","day");--> statement-breakpoint
CREATE INDEX "design_job_payments_job_id_idx" ON "design_job_payments" ("job_id");--> statement-breakpoint
CREATE INDEX "design_job_payments_tenant_day_idx" ON "design_job_payments" ("tenant_id","day");--> statement-breakpoint
CREATE INDEX "design_job_refunds_tenant_day_idx" ON "design_job_refunds" ("tenant_id","day");--> statement-breakpoint
CREATE INDEX "design_jobs_tenant_finished_idx" ON "design_jobs" ("tenant_id","finished_at");--> statement-breakpoint
CREATE UNIQUE INDEX "expense_categories_one_for_purchases_idx" ON "expense_categories" ("tenant_id") WHERE "for_purchases";--> statement-breakpoint
CREATE INDEX "expense_voids_tenant_day_idx" ON "expense_voids" ("tenant_id","day");--> statement-breakpoint
CREATE INDEX "expenses_tenant_day_idx" ON "expenses" ("tenant_id","day");--> statement-breakpoint
CREATE INDEX "materials_tenant_id_idx" ON "materials" ("tenant_id");--> statement-breakpoint
CREATE INDEX "stock_movements_goods_idx" ON "stock_movements" ("goods_id","seq");--> statement-breakpoint
CREATE INDEX "stock_movements_material_idx" ON "stock_movements" ("material_id","seq");--> statement-breakpoint
CREATE INDEX "stock_movements_source_idx" ON "stock_movements" ("source_id");--> statement-breakpoint
ALTER TABLE "design_job_payment_voids" ADD CONSTRAINT "design_job_payment_voids_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_job_payment_voids" ADD CONSTRAINT "design_job_payment_voids_payment_id_design_job_payments_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "design_job_payments"("id");--> statement-breakpoint
ALTER TABLE "design_job_payment_voids" ADD CONSTRAINT "design_job_payment_voids_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "design_job_payments" ADD CONSTRAINT "design_job_payments_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_job_payments" ADD CONSTRAINT "design_job_payments_job_id_design_jobs_id_fkey" FOREIGN KEY ("job_id") REFERENCES "design_jobs"("id");--> statement-breakpoint
ALTER TABLE "design_job_payments" ADD CONSTRAINT "design_job_payments_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "design_job_refunds" ADD CONSTRAINT "design_job_refunds_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_job_refunds" ADD CONSTRAINT "design_job_refunds_job_id_design_jobs_id_fkey" FOREIGN KEY ("job_id") REFERENCES "design_jobs"("id");--> statement-breakpoint
ALTER TABLE "design_job_refunds" ADD CONSTRAINT "design_job_refunds_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "design_job_settings" ADD CONSTRAINT "design_job_settings_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_jobs" ADD CONSTRAINT "design_jobs_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_expense_id_expenses_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "expenses"("id");--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_category_id_expense_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "expense_categories"("id");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "service_variant_materials" ADD CONSTRAINT "service_variant_materials_variant_id_service_variants_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "service_variants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "service_variant_materials" ADD CONSTRAINT "service_variant_materials_material_id_materials_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id");--> statement-breakpoint
ALTER TABLE "service_variant_materials" ADD CONSTRAINT "service_variant_materials_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_goods_id_goods_id_fkey" FOREIGN KEY ("goods_id") REFERENCES "goods"("id");--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_material_id_materials_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id");