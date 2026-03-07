# Requirements Intelligence Platform

A lightweight platform that ingests requirements, maps them to organizational capabilities and teams, identifies cross-functional coordination, drafts operational solutions, and generates execution-ready tasks for downstream systems.

## Overview

**Workflow:**
```
Upload Source → Section Source → Extract Requirement → Map to Capabilities → Map to Teams
→ Detect Cross-Functional Coordination → Generate Solution Draft → Generate Execution Tasks
→ Human Review → Export to Jira
```

## Tech Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes
- **Database:** PostgreSQL + Prisma ORM
- **AI:** Claude API (`claude-sonnet-4-6`)
- **Auth:** NextAuth.js (email magic-link)
- **Export:** Jira REST API v3

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `NEXTAUTH_SECRET` — random secret for session encryption
- `ANTHROPIC_API_KEY` — Claude API key
- Email server settings (for magic-link auth)
- Jira credentials (for export)

### 2. Database Setup

```bash
# Run migrations
npx prisma migrate dev --name init

# Seed ontology data (teams, capabilities, systems)
npm run db:seed
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## AI Pipeline

Six dedicated AI reasoning stages, each with its own prompt template:

| Stage | File | Input → Output |
|-------|------|----------------|
| 1. Extract Requirement | `lib/ai/stages/extractRequirement.ts` | Section text → normalized requirement |
| 2. Map Capabilities | `lib/ai/stages/mapCapabilities.ts` | Requirement → impacted capabilities |
| 3. Map Teams | `lib/ai/stages/mapTeams.ts` | Capabilities → impacted teams |
| 4. Detect Coordination | `lib/ai/stages/detectCoordination.ts` | Teams → coordination level + notes |
| 5. Design Solution | `lib/ai/stages/designSolution.ts` | Requirement + impacts → solution |
| 6. Generate Tasks | `lib/ai/stages/generateTasks.ts` | Solution → execution tasks |

Prompt templates: `lib/prompts/*.txt`

## Recalculation Rules

| Trigger | Recalculates |
|---------|-------------|
| Requirement edited | Capabilities → Teams → Coordination → Solution → Tasks |
| Teams/Capabilities changed | Coordination → Solution → Tasks |
| Solution edited | Tasks only |
| Tasks edited | Nothing upstream |

## UI Screens

| Screen | Path | Purpose |
|--------|------|---------|
| Source List | `/sources` | Browse uploaded sources |
| Upload | `/sources/new` | Upload document |
| Sections | `/sources/[id]` | View parsed sections, trigger extraction |
| Requirement Review | `/sources/[id]/sections/[id]` | Review/edit extracted requirement |
| Impact & Coordination | `.../impact` | View teams, capabilities, coordination |
| Solution & Tasks | `.../solution` | Review/edit solution and tasks, export to Jira |

## Test Fixture

Input: `"The organization must maintain audit logs for all access to sensitive data."`

Expected output:
- **Capabilities:** Logging, Access Control
- **Teams:** Security Engineering, Platform Engineering
- **Coordination:** MODERATE
- **Tasks:** configure log collection, enable audit events, create monitoring dashboard

## Project Structure

```
app/              # Next.js pages + API routes
components/       # React UI components
lib/
  ai/             # AI orchestration + 6 stage functions
  prompts/        # Prompt templates (.txt files)
  ontology/       # Org model mapper
  parsing/        # Document sectioner
  jira/           # Jira export
  db/             # Prisma client singleton
  auth/           # NextAuth config
prisma/           # Schema + seed
types/            # Shared TypeScript types
docs/             # Product thesis, workflow, ontology docs
db/               # Reference SQL schema
```