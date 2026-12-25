CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"image_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "products" RENAME COLUMN "name" TO "title";
ALTER TABLE "products" RENAME COLUMN "original_price_kobo" TO "compare_at_kobo";
ALTER TABLE "products" RENAME COLUMN "stock" TO "stock_count";
ALTER TABLE "products" RENAME COLUMN "rating" TO "rating_avg";
ALTER TABLE "products" RENAME COLUMN "featured" TO "is_featured";
ALTER TABLE "products" RENAME COLUMN "active" TO "is_active";
ALTER TABLE "products" ALTER COLUMN "brand" SET DEFAULT '';
ALTER TABLE "products" ADD COLUMN "collection_id" uuid REFERENCES "collections"("id") ON DELETE SET NULL;
ALTER TABLE "products" ADD COLUMN "subtitle" text;
ALTER TABLE "products" ADD COLUMN "deleted_at" timestamp with time zone;
ALTER TABLE "products" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
UPDATE "products" SET "updated_at" = "created_at";
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "tags_new" jsonb NOT NULL DEFAULT '[]';
UPDATE "products" SET "tags_new" = to_jsonb("tags");
ALTER TABLE "products" DROP COLUMN "tags";
ALTER TABLE "products" RENAME COLUMN "tags_new" TO "tags";
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "media_new" jsonb NOT NULL DEFAULT '{"images":[],"videos":[]}';
UPDATE "products" SET "media_new" = jsonb_build_object('images', "images", "videos", "videos");
ALTER TABLE "products" DROP COLUMN "images";
ALTER TABLE "products" DROP COLUMN "videos";
ALTER TABLE "products" RENAME COLUMN "media_new" TO "media";
--> statement-breakpoint
CREATE TABLE "cart_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "cart_items_user_product_unique" ON "cart_items" USING btree ("user_id", "product_id");
--> statement-breakpoint
ALTER TABLE "order_items" RENAME COLUMN "name" TO "title";
ALTER TABLE "orders" ADD COLUMN "payment_reference" text;
ALTER TABLE "orders" ADD COLUMN "paid_at" timestamp with time zone;
ALTER TABLE "orders" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
UPDATE "orders" SET "updated_at" = "created_at";
UPDATE "orders" SET "status" = 'cancelled' WHERE "status" = 'canceled';
--> statement-breakpoint
ALTER TABLE "payments" RENAME COLUMN "provider_reference" TO "reference";
ALTER TABLE "payments" DROP CONSTRAINT "payments_provider_reference_unique";
ALTER TABLE "payments" ADD CONSTRAINT "payments_reference_unique" UNIQUE("reference");
ALTER TABLE "payments" ADD COLUMN "idempotency_key" text;
ALTER TABLE "payments" ADD COLUMN "raw_webhook_payload" jsonb;
ALTER TABLE "payments" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
UPDATE "payments" SET "updated_at" = "created_at";
ALTER TABLE "payments" ADD CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key");
--> statement-breakpoint
ALTER TABLE "audit_logs" RENAME COLUMN "actor_id" TO "actor_user_id";
ALTER TABLE "audit_logs" RENAME COLUMN "entity" TO "entity_type";
ALTER TABLE "audit_logs" ADD COLUMN "before_json" jsonb;
ALTER TABLE "audit_logs" ADD COLUMN "after_json" jsonb;