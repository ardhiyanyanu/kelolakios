CREATE TABLE "print_order_files" (
	"id" uuid,
	"tenant_id" uuid NOT NULL,
	"order_id" uuid,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"size" integer NOT NULL,
	"colour" text NOT NULL,
	"paper" text NOT NULL,
	"paper_size" text NOT NULL,
	"sides" integer NOT NULL,
	"copies" integer NOT NULL,
	"uploaded" boolean DEFAULT false NOT NULL,
	CONSTRAINT "print_order_files_pkey" PRIMARY KEY("order_id","id")
);
--> statement-breakpoint
CREATE TABLE "print_order_numbers" (
	"tenant_id" uuid PRIMARY KEY,
	"day" date NOT NULL,
	"last" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "print_orders" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"browser_id" uuid NOT NULL,
	"customer_name" text NOT NULL,
	"phone" text NOT NULL,
	"note" text NOT NULL,
	"status" text NOT NULL,
	"daily_number" integer,
	"day" date,
	"sent_at" timestamp with time zone,
	"taken_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "print_orders_tenant_id_idx" ON "print_orders" ("tenant_id");--> statement-breakpoint
ALTER TABLE "print_order_files" ADD CONSTRAINT "print_order_files_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "print_order_files" ADD CONSTRAINT "print_order_files_order_id_print_orders_id_fkey" FOREIGN KEY ("order_id") REFERENCES "print_orders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "print_order_numbers" ADD CONSTRAINT "print_order_numbers_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "print_orders" ADD CONSTRAINT "print_orders_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "print_orders" ADD CONSTRAINT "print_orders_tenant_id_taken_by_users_tenant_id_username_fkey" FOREIGN KEY ("tenant_id","taken_by") REFERENCES "users"("tenant_id","username");