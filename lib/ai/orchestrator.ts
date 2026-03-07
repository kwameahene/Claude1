/**
 * AI Orchestrator: central coordinator for the 6-stage AI pipeline and recalculation cascade.
 *
 * Recalculation rules:
 *   requirement changes  → stages 2→3→4→5→6
 *   impacts change       → stages 4→5→6
 *   solution changes     → stage 6 only
 *   tasks change         → no upstream recalc
 */

import { prisma } from '@/lib/db/client'
import { loadOntology, resolveCapabilityId, resolveTeamId } from '@/lib/ontology/mapper'
import { mapCapabilities } from './stages/mapCapabilities'
import { mapTeams } from './stages/mapTeams'
import { detectCoordination } from './stages/detectCoordination'
import { designSolution } from './stages/designSolution'
import { generateTasks } from './stages/generateTasks'

// In-memory deduplication map to prevent concurrent re-runs for the same requirement
const runningJobs = new Map<string, Promise<void>>()

/**
 * Run stages 2→3→4→5→6 when a requirement changes.
 */
export async function onRequirementChanged(requirementId: string): Promise<void> {
  if (runningJobs.has(requirementId)) {
    return runningJobs.get(requirementId)
  }
  const job = runImpactPipeline(requirementId)
  runningJobs.set(requirementId, job)
  job.finally(() => runningJobs.delete(requirementId))
  return job
}

/**
 * Run stages 4→5→6 when impacts (teams/capabilities) change.
 */
export async function onImpactsChanged(requirementId: string): Promise<void> {
  const key = `impacts-${requirementId}`
  if (runningJobs.has(key)) return runningJobs.get(key)
  const job = runCoordinationAndSolutionPipeline(requirementId)
  runningJobs.set(key, job)
  job.finally(() => runningJobs.delete(key))
  return job
}

/**
 * Run stage 6 only when a solution changes.
 */
export async function onSolutionChanged(solutionId: string): Promise<void> {
  const key = `solution-${solutionId}`
  if (runningJobs.has(key)) return runningJobs.get(key)
  const job = runTaskGeneration(solutionId)
  runningJobs.set(key, job)
  job.finally(() => runningJobs.delete(key))
  return job
}

// ─── Private pipeline helpers ──────────────────────────────────────────────────

async function runImpactPipeline(requirementId: string): Promise<void> {
  const requirement = await prisma.requirement.findUniqueOrThrow({
    where: { id: requirementId },
  })

  const ontology = await loadOntology()

  // Stage 2: Capability mapping
  const mappedCapabilities = await mapCapabilities(requirement.normalizedText, ontology.capabilities)

  // Stage 3: Team mapping
  const mappedTeams = await mapTeams(
    requirement.normalizedText,
    mappedCapabilities,
    ontology.teams
  )

  // Persist impacts (replace existing)
  await prisma.impact.deleteMany({ where: { requirementId } })

  const capImpacts = mappedCapabilities
    .map((c) => ({
      requirementId,
      capabilityId: resolveCapabilityId(c.capabilityName, ontology.capabilities),
      confidenceScore: c.confidenceScore,
    }))
    .filter((d): d is { requirementId: string; capabilityId: string; confidenceScore: number } =>
      d.capabilityId !== null
    )

  const teamImpactRows = mappedTeams
    .map((t) => ({
      requirementId,
      teamId: resolveTeamId(t.teamName, ontology.teams),
      confidenceScore: t.confidenceScore,
    }))
    .filter((d): d is { requirementId: string; teamId: string; confidenceScore: number } =>
      d.teamId !== null
    )

  await prisma.impact.createMany({ data: [...capImpacts, ...teamImpactRows] })

  await runCoordinationAndSolutionPipeline(requirementId)
}

async function runCoordinationAndSolutionPipeline(requirementId: string): Promise<void> {
  const requirement = await prisma.requirement.findUniqueOrThrow({
    where: { id: requirementId },
  })

  const impacts = await prisma.impact.findMany({
    where: { requirementId },
    include: { team: true, capability: true },
  })

  const teamImpacts = impacts
    .filter((i) => i.team !== null)
    .map((i) => ({ teamId: i.team!.id, teamName: i.team!.name }))

  const capabilityImpacts = impacts
    .filter((i) => i.capability !== null)
    .map((i) => ({ capabilityName: i.capability!.name }))

  // Stage 4: Coordination detection
  const coordination = await detectCoordination(requirement.normalizedText, teamImpacts)

  const ontology = await loadOntology()

  // Resolve team IDs for teamsInvolved
  const teamIds = coordination.teamsInvolved
    .map((name) => resolveTeamId(name, ontology.teams))
    .filter((id): id is string => id !== null)

  await prisma.coordinationRequirement.upsert({
    where: { requirementId },
    create: {
      requirementId,
      coordinationLevel: coordination.coordinationLevel,
      notes: coordination.notes,
      teamsInvolved: { connect: teamIds.map((id) => ({ id })) },
    },
    update: {
      coordinationLevel: coordination.coordinationLevel,
      notes: coordination.notes,
      teamsInvolved: { set: teamIds.map((id) => ({ id })) },
    },
  })

  // Stage 5: Solution design
  const allTeams = await prisma.team.findMany()
  const solutionData = await designSolution(
    requirement.normalizedText,
    capabilityImpacts,
    teamImpacts.map((t) => ({ teamName: t.teamName })),
    coordination.coordinationLevel,
    coordination.notes
  )

  const solution = await prisma.solution.upsert({
    where: { requirementId },
    create: { requirementId, ...solutionData },
    update: solutionData,
  })

  await runTaskGeneration(solution.id)
}

async function runTaskGeneration(solutionId: string): Promise<void> {
  const solution = await prisma.solution.findUniqueOrThrow({
    where: { id: solutionId },
    include: { requirement: true },
  })

  const allTeams = await prisma.team.findMany()

  const tasks = await generateTasks(solution.requirement.normalizedText, solution, allTeams)

  // Replace existing tasks
  await prisma.executionWork.deleteMany({ where: { solutionId } })

  for (const task of tasks) {
    const teamMatch = allTeams.find(
      (t) => t.name.toLowerCase() === task.teamOwner.toLowerCase()
    )
    await prisma.executionWork.create({
      data: {
        solutionId,
        title: task.title,
        description: task.description,
        teamOwnerId: teamMatch?.id ?? null,
        dependency: task.dependency || null,
        order: task.order,
      },
    })
  }
}
