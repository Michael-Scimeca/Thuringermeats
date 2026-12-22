CREATE TABLE "audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"staff_id" text,
	"staff_name" text NOT NULL,
	"role" text NOT NULL,
	"action" text NOT NULL,
	"target" text,
	"details" jsonb
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"name" text,
	"username" text,
	"phone" text,
	"phone_normalized" text,
	"phone_verified_at" timestamp with time zone,
	"address" text,
	"birthday" text,
	"preferred_pickup_time" text,
	"bio" text,
	"favorite_cut" text,
	"avatar" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"verify_token_hash" text,
	"verify_token_expiry" timestamp with time zone,
	"reset_token_hash" text,
	"reset_token_expiry" timestamp with time zone,
	"auto_sign_in_token_hash" text,
	"auto_sign_in_expiry" timestamp with time zone,
	"session_version" integer DEFAULT 0 NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"newsletter" boolean DEFAULT false NOT NULL,
	"newsletter_at" timestamp with time zone,
	"marketing_email_opt_out" boolean DEFAULT false NOT NULL,
	"marketing_email_opt_out_at" timestamp with time zone,
	"sms_marketing_opt_in" boolean DEFAULT false NOT NULL,
	"sms_marketing_opt_in_at" timestamp with time zone,
	"stripe_customer_id" text,
	"cart" jsonb,
	"cart_updated_at" timestamp with time zone,
	"loyalty_stamps" integer DEFAULT 0 NOT NULL,
	"loyalty_rewards" integer DEFAULT 0 NOT NULL,
	"anonymized_at" timestamp with time zone,
	CONSTRAINT "customers_email_lowercase" CHECK ("customers"."email" = lower("customers"."email"))
);
--> statement-breakpoint
CREATE TABLE "gift_cards" (
	"code" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"initial_cents" integer NOT NULL,
	"balance_cents" integer NOT NULL,
	"paid" boolean DEFAULT true NOT NULL,
	"expires_at" timestamp with time zone,
	"purchaser_customer_id" text,
	"ledger" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "gift_cards_balance_nonnegative" CHECK ("gift_cards"."balance_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "message_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"channel" text NOT NULL,
	"to" text NOT NULL,
	"subject" text,
	"body" text NOT NULL,
	"html" text,
	"provider" text NOT NULL,
	"status" text NOT NULL,
	"detail" text,
	"marketing" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "newsletter_subscribers" (
	"email" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text,
	"unsubscribed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"order_number" text NOT NULL,
	"customer_id" text,
	"guest_name" text,
	"guest_email" text,
	"guest_phone" text,
	"phone_normalized" text,
	"store" text NOT NULL,
	"fulfillment" text DEFAULT 'pickup' NOT NULL,
	"pickup_date" text,
	"pickup_slot" text,
	"curbside" boolean DEFAULT false NOT NULL,
	"delivery_address" text,
	"items" jsonb NOT NULL,
	"estimated_subtotal_cents" integer DEFAULT 0 NOT NULL,
	"estimated_tax_cents" integer DEFAULT 0 NOT NULL,
	"tip_cents" integer DEFAULT 0 NOT NULL,
	"delivery_fee_cents" integer DEFAULT 0 NOT NULL,
	"promo_code" text,
	"discount_cents" integer DEFAULT 0 NOT NULL,
	"gift_card_code" text,
	"gift_card_applied_cents" integer DEFAULT 0 NOT NULL,
	"deposit_cents" integer DEFAULT 0 NOT NULL,
	"deposit_payment_id" text,
	"deposit_status" text DEFAULT 'none' NOT NULL,
	"max_charge_cents" integer,
	"consent_text" text,
	"consent_at" timestamp with time zone,
	"consent_ip" text,
	"final_total_cents" integer,
	"final_tax_cents" integer,
	"balance_status" text,
	"balance_payment_id" text,
	"refunds" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"source" text DEFAULT 'online' NOT NULL,
	"notes" text,
	"ready_notified_at" timestamp with time zone,
	"ready_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pending_checkouts" (
	"payment_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pickup_capacity" (
	"id" serial PRIMARY KEY NOT NULL,
	"store" text NOT NULL,
	"kind" text DEFAULT 'pickup' NOT NULL,
	"max_orders_per_slot" integer NOT NULL,
	"max_units_per_item_per_day" jsonb
);
--> statement-breakpoint
CREATE TABLE "processed_webhook_events" (
	"event_id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"unit" text NOT NULL,
	"price_cents" integer,
	"average_weight_lb" numeric(8, 3),
	"stock" integer,
	"daily_reset_quantity" integer,
	"low_stock_threshold" integer,
	"tax_category" text DEFAULT 'grocery' NOT NULL,
	"stores" jsonb,
	"sold_out" boolean DEFAULT false NOT NULL,
	"photo" text,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "promo_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"percent_off" integer,
	"amount_off_cents" integer,
	"min_subtotal_cents" integer,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"max_uses" integer,
	"uses" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"bucket" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	CONSTRAINT "rate_limits_bucket_pk" PRIMARY KEY("bucket")
);
--> statement-breakpoint
CREATE TABLE "restock_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"customer_id" text,
	"email" text,
	"product_id" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"filled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_opt_outs" (
	"phone" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"keyword" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"username" text NOT NULL,
	"email" text,
	"phone" text,
	"photo" text,
	"role" text NOT NULL,
	"store" text,
	"pin_hash" text,
	"password_hash" text,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "staff_role_valid" CHECK ("staff"."role" in ('owner', 'manager', 'butcher', 'cashier'))
);
--> statement-breakpoint
CREATE TABLE "verification_codes" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"purpose" text NOT NULL,
	"target" text NOT NULL,
	"code_hash" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"sends" integer DEFAULT 1 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_purchaser_customer_id_customers_id_fk" FOREIGN KEY ("purchaser_customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restock_requests" ADD CONSTRAINT "restock_requests_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restock_requests" ADD CONSTRAINT "restock_requests_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "customers_email_key" ON "customers" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "customers_username_key" ON "customers" USING btree ("username");--> statement-breakpoint
CREATE INDEX "customers_phone_idx" ON "customers" USING btree ("phone_normalized");--> statement-breakpoint
CREATE INDEX "message_log_created_idx" ON "message_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_number_key" ON "orders" USING btree ("order_number");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_deposit_payment_key" ON "orders" USING btree ("deposit_payment_id");--> statement-breakpoint
CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "orders_pickup_idx" ON "orders" USING btree ("store","pickup_date","pickup_slot");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "orders_phone_idx" ON "orders" USING btree ("phone_normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "pickup_capacity_store_kind_key" ON "pickup_capacity" USING btree ("store","kind");--> statement-breakpoint
CREATE INDEX "restock_product_idx" ON "restock_requests" USING btree ("product_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_username_key" ON "staff" USING btree ("username");--> statement-breakpoint
CREATE INDEX "verification_target_idx" ON "verification_codes" USING btree ("purpose","target");