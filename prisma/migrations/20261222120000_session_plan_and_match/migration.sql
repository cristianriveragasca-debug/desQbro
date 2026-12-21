-- Planificación de sesión y ficha de partido
CREATE TYPE "MatchRole" AS ENUM ('TITULAR', 'SUPLENTE');
CREATE TYPE "MatchEventType" AS ENUM ('GOL_FAVOR', 'GOL_CONTRA', 'AMARILLA', 'ROJA', 'SUSTITUCION');

ALTER TABLE "ClassGroup" ADD COLUMN "category" TEXT;

CREATE TABLE "SessionPlan" (
  "id" TEXT NOT NULL,
  "classGroupId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "objective" TEXT,
  "contentTypes" TEXT[],
  "warmup" TEXT,
  "warmupMin" INTEGER,
  "main" TEXT,
  "mainMin" INTEGER,
  "cooldown" TEXT,
  "cooldownMin" INTEGER,
  "observations" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SessionPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SessionPlan_classGroupId_date_key" ON "SessionPlan"("classGroupId", "date");
ALTER TABLE "SessionPlan" ADD CONSTRAINT "SessionPlan_classGroupId_fkey" FOREIGN KEY ("classGroupId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Match" (
  "id" TEXT NOT NULL,
  "classGroupId" TEXT NOT NULL,
  "competition" TEXT,
  "rival" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "time" TEXT,
  "place" TEXT,
  "problem" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "Match" ADD CONSTRAINT "Match_classGroupId_fkey" FOREIGN KEY ("classGroupId") REFERENCES "ClassGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MatchLineup" (
  "id" TEXT NOT NULL,
  "matchId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "role" "MatchRole" NOT NULL,
  "shirtNumber" INTEGER,
  CONSTRAINT "MatchLineup_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MatchLineup_matchId_clientId_key" ON "MatchLineup"("matchId", "clientId");
ALTER TABLE "MatchLineup" ADD CONSTRAINT "MatchLineup_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchLineup" ADD CONSTRAINT "MatchLineup_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MatchEvent" (
  "id" TEXT NOT NULL,
  "matchId" TEXT NOT NULL,
  "type" "MatchEventType" NOT NULL,
  "minute" INTEGER,
  "clientId" TEXT,
  "outClientId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MatchEvent_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "MatchEvent" ADD CONSTRAINT "MatchEvent_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchEvent" ADD CONSTRAINT "MatchEvent_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MatchEvent" ADD CONSTRAINT "MatchEvent_outClientId_fkey" FOREIGN KEY ("outClientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
