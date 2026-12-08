-- CreateEnum
CREATE TYPE "transaction_type" AS ENUM ('transfer', 'deposit', 'withdraw');

-- CreateEnum
CREATE TYPE "transaction_status" AS ENUM ('success', 'failed', 'refunded');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstname" VARCHAR(255) NOT NULL,
    "lastname" VARCHAR(255) NOT NULL,
    "middlename" VARCHAR(255),
    "email" TEXT NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "account_number" BIGSERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "balance" DECIMAL(16,2) NOT NULL DEFAULT 0,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" "transaction_type" NOT NULL,
    "from_account" INTEGER,
    "to_account" INTEGER,
    "amount" DECIMAL(16,2) NOT NULL,
    "status" "transaction_status" NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_account_number_key" ON "accounts"("account_number");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE INDEX "transactions_from_account_idx" ON "transactions"("from_account");

-- CreateIndex
CREATE INDEX "transactions_to_account_idx" ON "transactions"("to_account");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_from_account_fkey" FOREIGN KEY ("from_account") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_to_account_fkey" FOREIGN KEY ("to_account") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterSequence
-- Account numbers are 14 digits: 10000000000000..99999999999999.
ALTER SEQUENCE "accounts_account_number_seq"
    MINVALUE 10000000000000
    MAXVALUE 99999999999999
    START WITH 10000000000000
    RESTART
    NO CYCLE;

-- AddCheckConstraint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_account_number_check" CHECK ("account_number" BETWEEN 10000000000000 AND 99999999999999);

-- AddCheckConstraint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_from_to_check" CHECK ("from_account" <> "to_account");

-- AddCheckConstraint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_check" CHECK ("amount" >= 0.01);

-- AddCheckConstraint
-- transfer: both accounts; deposit: only the recipient; withdraw: only the sender.
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_type_accounts_check" CHECK (
    ("type" = 'transfer' AND "from_account" IS NOT NULL AND "to_account" IS NOT NULL)
    OR ("type" = 'deposit' AND "from_account" IS NULL AND "to_account" IS NOT NULL)
    OR ("type" = 'withdraw' AND "from_account" IS NOT NULL AND "to_account" IS NULL)
);
