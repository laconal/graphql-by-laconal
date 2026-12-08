-- Replace firstname / middlename / lastname with a single "name".
-- Existing users keep their full name: "firstname middlename lastname".

-- AlterTable
ALTER TABLE "users" ADD COLUMN "name" VARCHAR(255);

UPDATE "users"
SET "name" = left(concat_ws(' ', "firstname", "middlename", "lastname"), 255);

ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;

ALTER TABLE "users"
    DROP COLUMN "firstname",
    DROP COLUMN "middlename",
    DROP COLUMN "lastname";
