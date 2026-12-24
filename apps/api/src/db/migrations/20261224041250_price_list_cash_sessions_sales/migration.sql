CREATE TABLE "cash_entries" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"cash_session_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cash_sessions" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"opening_cash" bigint NOT NULL,
	"closed_at" timestamp with time zone,
	"counted_cash" bigint
);
--> statement-breakpoint
CREATE TABLE "goods_prices" (
	"goods_id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"price" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_price_tiers" (
	"variant_id" uuid,
	"tenant_id" uuid NOT NULL,
	"min_quantity" integer,
	"unit_price" bigint NOT NULL,
	CONSTRAINT "service_price_tiers_pkey" PRIMARY KEY("variant_id","min_quantity")
);
--> statement-breakpoint
CREATE TABLE "service_variants" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"paper_size" text,
	"colour" text,
	"sides" smallint
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"retired" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sale_lines" (
	"sale_id" uuid,
	"position" integer,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"goods_id" uuid,
	"service_id" uuid,
	"service_variant_id" uuid,
	"name" text NOT NULL,
	"paper_size" text,
	"colour" text,
	"sides" smallint,
	"quantity" integer NOT NULL,
	"unit_price" bigint NOT NULL,
	"total" bigint NOT NULL,
	CONSTRAINT "sale_lines_pkey" PRIMARY KEY("sale_id","position")
);
--> statement-breakpoint
CREATE TABLE "sale_voids" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"sale_id" uuid NOT NULL UNIQUE,
	"cash_session_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"cash_session_id" uuid NOT NULL,
	"day" date NOT NULL,
	"daily_number" integer NOT NULL,
	"subtotal" bigint NOT NULL,
	"discount" bigint NOT NULL,
	"discount_reason" text NOT NULL,
	"total" bigint NOT NULL,
	"cash_received" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sales_daily_number_key" UNIQUE("tenant_id","day","daily_number")
);
--> statement-breakpoint
CREATE TABLE "goods" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"retired" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "address" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "phone" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX "cash_entries_session_id_idx" ON "cash_entries" ("cash_session_id");--> statement-breakpoint
CREATE INDEX "cash_sessions_tenant_opened_idx" ON "cash_sessions" ("tenant_id","opened_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cash_sessions_one_open_idx" ON "cash_sessions" ("tenant_id") WHERE "closed_at" is null;--> statement-breakpoint
CREATE INDEX "service_variants_service_id_idx" ON "service_variants" ("service_id");--> statement-breakpoint
CREATE INDEX "services_tenant_id_idx" ON "services" ("tenant_id");--> statement-breakpoint
CREATE INDEX "sale_voids_tenant_id_idx" ON "sale_voids" ("tenant_id");--> statement-breakpoint
CREATE INDEX "goods_tenant_id_idx" ON "goods" ("tenant_id");--> statement-breakpoint
ALTER TABLE "cash_entries" ADD CONSTRAINT "cash_entries_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "cash_entries" ADD CONSTRAINT "cash_entries_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "cash_sessions" ADD CONSTRAINT "cash_sessions_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "goods_prices" ADD CONSTRAINT "goods_prices_goods_id_goods_id_fkey" FOREIGN KEY ("goods_id") REFERENCES "goods"("id");--> statement-breakpoint
ALTER TABLE "goods_prices" ADD CONSTRAINT "goods_prices_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "service_price_tiers" ADD CONSTRAINT "service_price_tiers_variant_id_service_variants_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "service_variants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "service_price_tiers" ADD CONSTRAINT "service_price_tiers_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "service_variants" ADD CONSTRAINT "service_variants_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "service_variants" ADD CONSTRAINT "service_variants_service_id_services_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id");--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_sale_id_sales_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id");--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_goods_id_goods_id_fkey" FOREIGN KEY ("goods_id") REFERENCES "goods"("id");--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_service_id_services_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id");--> statement-breakpoint
ALTER TABLE "sale_voids" ADD CONSTRAINT "sale_voids_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "sale_voids" ADD CONSTRAINT "sale_voids_sale_id_sales_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id");--> statement-breakpoint
ALTER TABLE "sale_voids" ADD CONSTRAINT "sale_voids_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_cash_session_id_cash_sessions_id_fkey" FOREIGN KEY ("cash_session_id") REFERENCES "cash_sessions"("id");--> statement-breakpoint
ALTER TABLE "goods" ADD CONSTRAINT "goods_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");