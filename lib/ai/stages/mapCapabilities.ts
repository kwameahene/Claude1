import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { MappedCapability } from '@/types'

const MappedCapabilitySchema = z.array(
  z.object({
    capabilityId: z.string(),
    capabilityName: z.string(),
    confidenceScore: z.number().min(0).max(1),
  })
)

export async function mapCapabilities(
  requirementText: string,
  capabilities: Array<{ id: string; name: string; description: string | null }>
): Promise<MappedCapability[]> {
  const template = loadPrompt('mapCapabilities')
  const prompt = interpolate(template, {
    REQUIREMENT_TEXT: requirementText,
    CAPABILITIES_JSON: JSON.stringify(
      capabilities.map((c) => ({ id: c.id, name: c.name, description: c.description })),
      null,
      2
    ),
  })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return MappedCapabilitySchema.parse(raw)
}
