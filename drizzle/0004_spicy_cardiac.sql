CREATE TYPE "public"."subject_status" AS ENUM('PENDING_VALIDATION', 'VALIDATED', 'REJECTED', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."jury_role" AS ENUM('PRESIDENT', 'RAPPORTEUR', 'EXAMINATEUR', 'ENCADRANT');--> statement-breakpoint
ALTER TABLE "project_subjects" ALTER COLUMN "is_available" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "project_subjects" ADD COLUMN "proposed_by_student_id" uuid;--> statement-breakpoint
ALTER TABLE "project_subjects" ADD COLUMN "validation_status" "subject_status" DEFAULT 'PENDING_VALIDATION' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_subjects" ADD COLUMN "rejection_reason" text;--> statement-breakpoint
ALTER TABLE "jury_members" ADD COLUMN "jury_role" "jury_role" DEFAULT 'EXAMINATEUR' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_subjects" ADD CONSTRAINT "project_subjects_proposed_by_student_id_users_id_fk" FOREIGN KEY ("proposed_by_student_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;