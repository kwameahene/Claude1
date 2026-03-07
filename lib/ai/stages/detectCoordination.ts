import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { DetectedCoordination } from '@/types'

const DetectedCoordinationSchema = z.object({
  coordinationLevel: z.enum(['LOW', 'MODERATE', 'HIGH']),
  teamsInvolved: z.array(z.string()),
  notes: z.string(),
})

export async function detectCoordination(
  requirementText: string,
  teams: Array<{ teamId: string; teamName: string }>
): Promise<DetectedCoordination> {
  const template = loadPrompt('detectCoordination')
  const prompt = interpolate(template, {
    REQUIREMENT_TEXT: requirementText,
    TEAMS_JSON: JSON.stringify(teams, null, 2),
  })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return DetectedCoordinationSchema.parse(raw)
}
