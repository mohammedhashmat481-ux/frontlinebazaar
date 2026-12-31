-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LeadType" AS ENUM ('LOAN', 'CREDIT_CARD', 'CALCULATOR');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONTACTED', 'CONVERTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CalculatorType" AS ENUM ('EMI', 'ELIGIBILITY');

-- CreateEnum
CREATE TYPE "CrmSyncStatus" AS ENUM ('SKIPPED', 'PENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loan_types" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon_key" TEXT NOT NULL,
    "short_description" TEXT NOT NULL,
    "starting_rate" TEXT,
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "loan_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_cards" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "card_name" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "joining_fee" TEXT NOT NULL,
    "annual_fee" TEXT NOT NULL,
    "benefit1" TEXT NOT NULL,
    "benefit2" TEXT NOT NULL,
    "benefit3" TEXT NOT NULL,
    "image_url" TEXT,
    "image_key" TEXT,
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "credit_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "reference_number" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "lead_type" "LeadType" NOT NULL,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "full_name" TEXT NOT NULL,
    "mobile" VARCHAR(10) NOT NULL,
    "email" TEXT,
    "city" TEXT NOT NULL,
    "pin_code" VARCHAR(6),
    "employment_type" TEXT,
    "monthly_income" DECIMAL(14,2),
    "loan_type_id" UUID,
    "loan_type_name_snapshot" TEXT,
    "loan_amount" DECIMAL(14,2),
    "credit_card_id" UUID,
    "credit_card_name_snapshot" TEXT,
    "calculator_type" "CalculatorType",
    "calculator_data" JSONB,
    "consent_given" BOOLEAN NOT NULL DEFAULT true,
    "consent_text" TEXT NOT NULL,
    "consent_at" TIMESTAMP(3) NOT NULL,
    "source_path" TEXT,
    "ip_hash" TEXT,
    "notes" TEXT,
    "crm_sync_status" "CrmSyncStatus" NOT NULL DEFAULT 'SKIPPED',
    "crm_synced_at" TIMESTAMP(3),
    "crm_sync_error" TEXT,
    "crm_sync_attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "contact_phone" TEXT NOT NULL,
    "contact_email" TEXT NOT NULL,
    "contact_address" TEXT NOT NULL,
    "foir_percent" DECIMAL(5,2) NOT NULL DEFAULT 50.00,
    "default_emi_rate" DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    "default_eligibility_rate" DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    "footer_disclaimer" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "failed_lead_jobs" (
    "id" UUID NOT NULL,
    "job_id" TEXT NOT NULL,
    "reference_number" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "payload" JSONB,
    "error_message" TEXT NOT NULL,
    "attempts_made" INTEGER NOT NULL,
    "failed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "failed_lead_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "loan_types_slug_key" ON "loan_types"("slug");

-- CreateIndex
CREATE INDEX "loan_types_is_active_sort_order_idx" ON "loan_types"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "credit_cards_slug_key" ON "credit_cards"("slug");

-- CreateIndex
CREATE INDEX "credit_cards_is_active_sort_order_idx" ON "credit_cards"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "credit_cards_bank_name_idx" ON "credit_cards"("bank_name");

-- CreateIndex
CREATE UNIQUE INDEX "leads_reference_number_key" ON "leads"("reference_number");

-- CreateIndex
CREATE UNIQUE INDEX "leads_idempotency_key_key" ON "leads"("idempotency_key");

-- CreateIndex
CREATE INDEX "leads_mobile_idx" ON "leads"("mobile");

-- CreateIndex
CREATE INDEX "leads_lead_type_idx" ON "leads"("lead_type");

-- CreateIndex
CREATE INDEX "leads_status_idx" ON "leads"("status");

-- CreateIndex
CREATE INDEX "leads_created_at_idx" ON "leads"("created_at");

-- CreateIndex
CREATE INDEX "leads_lead_type_created_at_idx" ON "leads"("lead_type", "created_at");

-- CreateIndex
CREATE INDEX "leads_status_created_at_idx" ON "leads"("status", "created_at");

-- CreateIndex
CREATE INDEX "failed_lead_jobs_failed_at_idx" ON "failed_lead_jobs"("failed_at");

-- CreateIndex
CREATE INDEX "failed_lead_jobs_resolved_at_idx" ON "failed_lead_jobs"("resolved_at");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_loan_type_id_fkey" FOREIGN KEY ("loan_type_id") REFERENCES "loan_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_credit_card_id_fkey" FOREIGN KEY ("credit_card_id") REFERENCES "credit_cards"("id") ON DELETE SET NULL ON UPDATE CASCADE;

