CREATE TABLE "WeekNote" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "monday" TIMESTAMP(3) NOT NULL,
  "observations" TEXT,
  CONSTRAINT "WeekNote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WeekNote_key_monday_key" ON "WeekNote"("key", "monday");
