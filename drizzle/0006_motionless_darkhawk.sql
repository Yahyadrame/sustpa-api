ALTER TABLE "deliverable_reviews" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "status" SET DEFAULT 'PENDING'::text;--> statement-breakpoint
DROP TYPE "public"."deliverable_status";--> statement-breakpoint
CREATE TYPE "public"."deliverable_status" AS ENUM('PENDING', 'APPROVED', 'REVISION_REQUESTED');--> statement-breakpoint
ALTER TABLE "deliverable_reviews" ALTER COLUMN "status" SET DATA TYPE "public"."deliverable_status" USING "status"::"public"."deliverable_status";--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "status" SET DEFAULT 'PENDING'::"public"."deliverable_status";--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "status" SET DATA TYPE "public"."deliverable_status" USING "status"::"public"."deliverable_status";--> statement-breakpoint
ALTER TABLE "deliverable_reviews" ALTER COLUMN "status" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "file_size" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "file_size" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "mime_type" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "deliverables" ALTER COLUMN "mime_type" SET NOT NULL;