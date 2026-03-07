-- Requirements Intelligence Platform — Database Schema
-- This file is for reference. The actual schema is managed by Prisma.
-- Run: npx prisma migrate dev --name init

-- Enums
CREATE TYPE "SourceType" AS ENUM ('REGULATION', 'COMPLIANCE_CONTROL', 'CONTRACT', 'POLICY', 'OTHER');
CREATE TYPE "RequirementStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_REVISION');
CREATE TYPE "CoordinationLevel" AS ENUM ('LOW', 'MODERATE', 'HIGH');
CREATE TYPE "ReviewObjectType" AS ENUM ('REQUIREMENT', 'COORDINATION', 'SOLUTION', 'EXECUTION_WORK');
CREATE TYPE "ReviewStatus" AS ENUM ('APPROVED', 'REJECTED', 'NEEDS_REVISION');

-- Auth tables (managed by NextAuth + Prisma adapter)
CREATE TABLE "Account" (...);
CREATE TABLE "Session" (...);
CREATE TABLE "User" (...);
CREATE TABLE "VerificationToken" (...);

-- Core domain tables
CREATE TABLE "Source" (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    type "SourceType" NOT NULL,
    "rawText" TEXT NOT NULL,
    "uploadedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE "Section" (
    id TEXT PRIMARY KEY,
    "sourceId" TEXT NOT NULL REFERENCES "Source"(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    UNIQUE("sourceId", "order")
);

CREATE TABLE "Requirement" (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    "normalizedText" TEXT NOT NULL,
    "sourceSectionId" TEXT NOT NULL UNIQUE REFERENCES "Section"(id),
    "confidenceScore" DOUBLE PRECISION NOT NULL,
    status "RequirementStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE "Team" (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE "Capability" (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE "OrgSystem" (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE "Impact" (
    id TEXT PRIMARY KEY,
    "requirementId" TEXT NOT NULL REFERENCES "Requirement"(id) ON DELETE CASCADE,
    "capabilityId" TEXT REFERENCES "Capability"(id),
    "teamId" TEXT REFERENCES "Team"(id),
    "systemId" TEXT REFERENCES "OrgSystem"(id),
    "confidenceScore" DOUBLE PRECISION NOT NULL
);

CREATE TABLE "CoordinationRequirement" (
    id TEXT PRIMARY KEY,
    "requirementId" TEXT NOT NULL UNIQUE REFERENCES "Requirement"(id) ON DELETE CASCADE,
    "coordinationLevel" "CoordinationLevel" NOT NULL,
    notes TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL
);

-- M2M join for CoordinationRequirement <-> Team
CREATE TABLE "_CoordinationTeams" (
    "A" TEXT NOT NULL REFERENCES "CoordinationRequirement"(id),
    "B" TEXT NOT NULL REFERENCES "Team"(id),
    UNIQUE("A", "B")
);

CREATE TABLE "Solution" (
    id TEXT PRIMARY KEY,
    "requirementId" TEXT NOT NULL UNIQUE REFERENCES "Requirement"(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    "processChanges" TEXT NOT NULL,
    "systemChanges" TEXT NOT NULL,
    "policyChanges" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE "ExecutionWork" (
    id TEXT PRIMARY KEY,
    "solutionId" TEXT NOT NULL REFERENCES "Solution"(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    "teamOwnerId" TEXT REFERENCES "Team"(id),
    dependency TEXT,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE "ReviewDecision" (
    id TEXT PRIMARY KEY,
    "objectType" "ReviewObjectType" NOT NULL,
    "objectId" TEXT NOT NULL,
    status "ReviewStatus" NOT NULL,
    "reviewerEmail" TEXT NOT NULL,
    notes TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE "ExternalReference" (
    id TEXT PRIMARY KEY,
    "executionWorkId" TEXT NOT NULL REFERENCES "ExecutionWork"(id) ON DELETE CASCADE,
    "externalSystem" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "externalUrl" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
