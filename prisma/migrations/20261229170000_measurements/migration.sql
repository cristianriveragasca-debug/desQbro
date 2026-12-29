CREATE TABLE "Measurement" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "period" TEXT NOT NULL,
  "weightKg" DOUBLE PRECISION,
  "heightCm" DOUBLE PRECISION,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Measurement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Measurement_clientId_period_key" ON "Measurement"("clientId", "period");
ALTER TABLE "Measurement" ADD CONSTRAINT "Measurement_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Measurement" ("id", "clientId", "period", "weightKg", "heightCm", "updatedAt")
SELECT DISTINCT ON ("clientId", "period") "id", "clientId", "period", "weightKg", "heightCm", "updatedAt"
FROM "Evaluation"
WHERE "weightKg" IS NOT NULL OR "heightCm" IS NOT NULL
ORDER BY "clientId", "period", "updatedAt" DESC;

ALTER TABLE "Evaluation" DROP COLUMN "weightKg", DROP COLUMN "heightCm";
