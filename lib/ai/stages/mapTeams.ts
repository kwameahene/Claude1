import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { MappedTeam } from '@/types'

const MappedTeamSchema = z.array(
  z.object({
    teamId: z.string(),
    teamName: z.string(),
    confidenceScore: z.number().min(0).max(1),
  })
)

export async function mapTeams(
  requirementText: string,
  impactedCapabilities: Array<{ capabilityId: string; capabilityName: string }>,
  teams: Array<{ id: string; name: string; description: string | null }>
): Promise<MappedTeam[]> {
  const template = loadPrompt('mapTeams')
  const prompt = interpolate(template, {
    REQUIREMENT_TEXT: requirementText,
    CAPABILITIES_JSON: JSON.stringify(impactedCapabilities, null, 2),
    TEAMS_JSON: JSON.stringify(
      teams.map((t) => ({ id: t.id, name: t.name, description: t.description })),
      null,
      2
    ),
  })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return MappedTeamSchema.parse(raw)
}
