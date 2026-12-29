CREATE TABLE "Evaluation" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "program" "Program" NOT NULL,
  "period" TEXT NOT NULL,
  "scores" TEXT NOT NULL,
  "comment" TEXT,
  "objectives" TEXT,
  "authorName" TEXT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Evaluation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Evaluation_clientId_program_period_key" ON "Evaluation"("clientId", "program", "period");
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
