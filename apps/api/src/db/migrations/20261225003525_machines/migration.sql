CREATE TABLE "design_job_click_voids" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"clicks_id" uuid NOT NULL UNIQUE,
	"reason" text NOT NULL,
	"entered_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_job_clicks" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"job_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"counter" text NOT NULL,
	"clicks" integer NOT NULL,
	"entered_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "machine_counters" (
	"tenant_id" uuid,
	"machine_id" uuid,
	"counter" text,
	CONSTRAINT "machine_counters_pkey" PRIMARY KEY("tenant_id","machine_id","counter")
);
--> statement-breakpoint
CREATE TABLE "machines" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"counting" text NOT NULL,
	"material_id" uuid NOT NULL,
	"retired" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "machines_tenant_id_key" UNIQUE("tenant_id","id")
);
--> statement-breakpoint
CREATE TABLE "meter_reading_values" (
	"reading_id" uuid,
	"tenant_id" uuid NOT NULL,
	"counter" text,
	"value" bigint NOT NULL,
	CONSTRAINT "meter_reading_values_pkey" PRIMARY KEY("reading_id","counter")
);
--> statement-breakpoint
CREATE TABLE "meter_reading_voids" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"reading_id" uuid NOT NULL UNIQUE,
	"reason" text NOT NULL,
	"entered_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meter_readings" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"is_reset" boolean NOT NULL,
	"entered_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "waste_confirmations" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"reading_id" uuid NOT NULL,
	"material_id" uuid NOT NULL,
	"sheets" integer NOT NULL,
	"entered_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"undone_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sale_line_materials" (
	"sale_id" uuid,
	"position" integer,
	"material_id" uuid,
	"tenant_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "sale_line_materials_pkey" PRIMARY KEY("sale_id","position","material_id")
);
--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "machine_id" uuid;--> statement-breakpoint
ALTER TABLE "service_variants" ADD COLUMN "machine_id" uuid;--> statement-breakpoint
ALTER TABLE "service_variants" ADD COLUMN "counter" text;--> statement-breakpoint
ALTER TABLE "service_variants" ADD COLUMN "clicks" integer;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD COLUMN "machine_id" uuid;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD COLUMN "counter" text;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD COLUMN "clicks" integer;--> statement-breakpoint
ALTER TABLE "sale_lines" ADD COLUMN "revenue" bigint;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD COLUMN "amount" bigint;--> statement-breakpoint
CREATE INDEX "design_job_clicks_job_id_idx" ON "design_job_clicks" ("job_id");--> statement-breakpoint
CREATE INDEX "design_job_clicks_machine_idx" ON "design_job_clicks" ("machine_id","created_at");--> statement-breakpoint
CREATE INDEX "meter_readings_machine_idx" ON "meter_readings" ("machine_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "waste_confirmations_one_for_reading_idx" ON "waste_confirmations" ("reading_id") WHERE "undone_at" is null;--> statement-breakpoint
CREATE INDEX "sale_lines_machine_idx" ON "sale_lines" ("machine_id");--> statement-breakpoint
ALTER TABLE "design_job_click_voids" ADD CONSTRAINT "design_job_click_voids_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_job_click_voids" ADD CONSTRAINT "design_job_click_voids_clicks_id_design_job_clicks_id_fkey" FOREIGN KEY ("clicks_id") REFERENCES "design_job_clicks"("id");--> statement-breakpoint
ALTER TABLE "design_job_click_voids" ADD CONSTRAINT "design_job_click_voids_3CEyoTDoAXrT_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "design_job_clicks" ADD CONSTRAINT "design_job_clicks_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "design_job_clicks" ADD CONSTRAINT "design_job_clicks_job_id_design_jobs_id_fkey" FOREIGN KEY ("job_id") REFERENCES "design_jobs"("id");--> statement-breakpoint
ALTER TABLE "design_job_clicks" ADD CONSTRAINT "design_job_clicks_BWr5lhrRXqhm_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "design_job_clicks" ADD CONSTRAINT "design_job_clicks_machine_fkey" FOREIGN KEY ("tenant_id","machine_id","counter") REFERENCES "machine_counters"("tenant_id","machine_id","counter");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_machine_fkey" FOREIGN KEY ("tenant_id","machine_id") REFERENCES "machines"("tenant_id","id");--> statement-breakpoint
ALTER TABLE "machine_counters" ADD CONSTRAINT "machine_counters_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "machine_counters" ADD CONSTRAINT "machine_counters_machine_fkey" FOREIGN KEY ("tenant_id","machine_id") REFERENCES "machines"("tenant_id","id");--> statement-breakpoint
ALTER TABLE "machines" ADD CONSTRAINT "machines_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "machines" ADD CONSTRAINT "machines_material_id_materials_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id");--> statement-breakpoint
ALTER TABLE "meter_reading_values" ADD CONSTRAINT "meter_reading_values_reading_id_meter_readings_id_fkey" FOREIGN KEY ("reading_id") REFERENCES "meter_readings"("id");--> statement-breakpoint
ALTER TABLE "meter_reading_values" ADD CONSTRAINT "meter_reading_values_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "meter_reading_voids" ADD CONSTRAINT "meter_reading_voids_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "meter_reading_voids" ADD CONSTRAINT "meter_reading_voids_reading_id_meter_readings_id_fkey" FOREIGN KEY ("reading_id") REFERENCES "meter_readings"("id");--> statement-breakpoint
ALTER TABLE "meter_reading_voids" ADD CONSTRAINT "meter_reading_voids_zvqvRpQALRjo_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_MblImd3hD6JX_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_machine_fkey" FOREIGN KEY ("tenant_id","machine_id") REFERENCES "machines"("tenant_id","id");--> statement-breakpoint
ALTER TABLE "waste_confirmations" ADD CONSTRAINT "waste_confirmations_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "waste_confirmations" ADD CONSTRAINT "waste_confirmations_reading_id_meter_readings_id_fkey" FOREIGN KEY ("reading_id") REFERENCES "meter_readings"("id");--> statement-breakpoint
ALTER TABLE "waste_confirmations" ADD CONSTRAINT "waste_confirmations_material_id_materials_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id");--> statement-breakpoint
ALTER TABLE "waste_confirmations" ADD CONSTRAINT "waste_confirmations_ZMDd5tvm72zl_fkey" FOREIGN KEY ("tenant_id","entered_by") REFERENCES "users"("tenant_id","username");--> statement-breakpoint
ALTER TABLE "service_variants" ADD CONSTRAINT "service_variants_machine_fkey" FOREIGN KEY ("tenant_id","machine_id","counter") REFERENCES "machine_counters"("tenant_id","machine_id","counter");--> statement-breakpoint
ALTER TABLE "sale_line_materials" ADD CONSTRAINT "sale_line_materials_material_id_materials_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id");--> statement-breakpoint
ALTER TABLE "sale_line_materials" ADD CONSTRAINT "sale_line_materials_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "sale_line_materials" ADD CONSTRAINT "sale_line_materials_line_fkey" FOREIGN KEY ("sale_id","position") REFERENCES "sale_lines"("sale_id","position");--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_machine_fkey" FOREIGN KEY ("tenant_id","machine_id","counter") REFERENCES "machine_counters"("tenant_id","machine_id","counter");--> statement-breakpoint
ALTER TABLE "service_variants" ADD CONSTRAINT "service_variants_machine_complete" CHECK (num_nonnulls("machine_id", "counter", "clicks") in (0, 3));--> statement-breakpoint
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_machine_complete" CHECK (num_nonnulls("machine_id", "counter", "clicks", "revenue") in (0, 4));