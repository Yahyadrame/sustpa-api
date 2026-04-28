CREATE TYPE "public"."application_status" AS ENUM('PENDING', 'ACCEPTED', 'REJECTED');--> statement-breakpoint
ALTER TABLE "project_subjects" ALTER COLUMN "is_available" SET DATA TYPE boolean;--> statement-breakpoint
ALTER TABLE "project_subjects" ALTER COLUMN "is_available" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "subject_applications" ALTER COLUMN "status" SET DEFAULT 'PENDING'::"public"."application_status";--> statement-breakpoint
ALTER TABLE "subject_applications" ALTER COLUMN "status" SET DATA TYPE "public"."application_status" USING "status"::"public"."application_status";