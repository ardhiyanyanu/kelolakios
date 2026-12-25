CREATE TABLE "price_list_categories" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"seq" integer GENERATED ALWAYS AS IDENTITY (sequence name "price_list_categories_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"colour" text NOT NULL,
	"icon" text NOT NULL,
	"retired" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_list_categories_tenant_name_key" UNIQUE("tenant_id","name"),
	CONSTRAINT "price_list_categories_tenant_id_key" UNIQUE("tenant_id","id")
);
--> statement-breakpoint
ALTER TABLE "goods_prices" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "price_list_categories" ADD CONSTRAINT "price_list_categories_tenant_id_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "goods_prices" ADD CONSTRAINT "goods_prices_category_fkey" FOREIGN KEY ("tenant_id","category_id") REFERENCES "price_list_categories"("tenant_id","id");--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_category_fkey" FOREIGN KEY ("tenant_id","category_id") REFERENCES "price_list_categories"("tenant_id","id");