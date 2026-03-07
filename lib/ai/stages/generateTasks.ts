import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { GeneratedTask } from '@/types'

const GeneratedTaskSchema = z.array(
  z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    teamOwner: z.string().min(1),
    dependency: z.string(),
    order: z.number().int().min(1),
  })
)

export async function generateTasks(
  requirementText: string,
  solution: {
    summary: string
    processChanges: string
    systemChanges: string
    policyChanges: string
  },
  teams: Array<{ name: string }>
): Promise<GeneratedTask[]> {
  const template = loadPrompt('generateTasks')
  const prompt = interpolate(template, {
    REQUIREMENT_TEXT: requirementText,
    SOLUTION_SUMMARY: solution.summary,
    PROCESS_CHANGES: solution.processChanges,
    SYSTEM_CHANGES: solution.systemChanges,
    POLICY_CHANGES: solution.policyChanges,
    TEAMS_JSON: JSON.stringify(
      teams.map((t) => t.name),
      null,
      2
    ),
  })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return GeneratedTaskSchema.parse(raw)
}
