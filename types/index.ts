// Re-export Prisma types for convenience
export type {
  Source,
  Section,
  Requirement,
  Team,
  Capability,
  OrgSystem,
  Impact,
  CoordinationRequirement,
  Solution,
  ExecutionWork,
  ReviewDecision,
  ExternalReference,
  SourceType,
  RequirementStatus,
  CoordinationLevel,
  ReviewObjectType,
  ReviewStatus,
} from '@prisma/client'

// ─── API Response Types ────────────────────────────────────────────────────────

export interface ApiError {
  error: string
  details?: unknown
}

// ─── AI Stage Output Types ─────────────────────────────────────────────────────

export interface ExtractedRequirement {
  title: string
  normalizedText: string
  confidenceScore: number
}

export interface MappedCapability {
  capabilityId: string
  capabilityName: string
  confidenceScore: number
}

export interface MappedTeam {
  teamId: string
  teamName: string
  confidenceScore: number
}

export interface DetectedCoordination {
  coordinationLevel: 'LOW' | 'MODERATE' | 'HIGH'
  teamsInvolved: string[] // team names
  notes: string
}

export interface DesignedSolution {
  summary: string
  processChanges: string
  systemChanges: string
  policyChanges: string
}

export interface GeneratedTask {
  title: string
  description: string
  teamOwner: string // team name
  dependency: string
  order: number
}

// ─── Full Objects with Relations ───────────────────────────────────────────────

export interface SectionWithRequirement {
  id: string
  text: string
  order: number
  requirement: {
    id: string
    title: string
    status: string
    confidenceScore: number
  } | null
}

export interface RequirementWithImpacts {
  id: string
  title: string
  normalizedText: string
  confidenceScore: number
  status: string
  impacts: Array<{
    id: string
    confidenceScore: number
    capability: { id: string; name: string } | null
    team: { id: string; name: string } | null
    system: { id: string; name: string } | null
  }>
  coordination: {
    id: string
    coordinationLevel: string
    notes: string | null
    teamsInvolved: Array<{ id: string; name: string }>
  } | null
}

export interface SolutionWithTasks {
  id: string
  summary: string
  processChanges: string
  systemChanges: string
  policyChanges: string
  executionWork: Array<{
    id: string
    title: string
    description: string
    dependency: string | null
    order: number
    teamOwner: { id: string; name: string } | null
    references: Array<{
      id: string
      externalSystem: string
      externalId: string
      externalUrl: string | null
    }>
  }>
}
