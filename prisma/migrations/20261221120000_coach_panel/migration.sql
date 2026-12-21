-- Panel de Formadores
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'COACH';

ALTER TABLE "ClassGroup" ADD COLUMN "coachId" TEXT;
ALTER TABLE "ClassGroup" ADD CONSTRAINT "ClassGroup_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClassSession" ADD COLUMN "objective" TEXT, ADD COLUMN "taught" TEXT, ADD COLUMN "notes" TEXT;

ALTER TABLE "Attendance" ADD COLUMN "learned" TEXT, ADD COLUMN "toStrengthen" TEXT;
