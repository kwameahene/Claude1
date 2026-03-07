import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { DesignedSolution } from '@/types'

const DesignedSolutionSchema = z.object({
  summary: z.string().min(1),
  processChanges: z.string().min(1),
  systemChanges: z.string().min(1),
  policyChanges: z.string().min(1),
})

export async function designSolution(
  requirementText: string,
  capabilities: Array<{ capabilityName: string }>,
  teams: Array<{ teamName: string }>,
  coordinationLevel: string,
  coordinationNotes: string
): Promise<DesignedSolution> {
  const template = loadPrompt('designSolution')
  const prompt = interpolate(template, {
    REQUIREMENT_TEXT: requirementText,
    CAPABILITIES_JSON: JSON.stringify(capabilities, null, 2),
    TEAMS_JSON: JSON.stringify(teams, null, 2),
    COORDINATION_LEVEL: coordinationLevel,
    COORDINATION_NOTES: coordinationNotes,
  })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return DesignedSolutionSchema.parse(raw)
}
