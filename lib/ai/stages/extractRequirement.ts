import { z } from 'zod'
import { callClaude, extractResult, interpolate, loadPrompt } from '../client'
import type { ExtractedRequirement } from '@/types'

const ExtractedRequirementSchema = z.object({
  title: z.string().min(1),
  normalizedText: z.string().min(1),
  confidenceScore: z.number().min(0).max(1),
})

export async function extractRequirement(sectionText: string): Promise<ExtractedRequirement> {
  const template = loadPrompt('extractRequirement')
  const prompt = interpolate(template, { SECTION_TEXT: sectionText })
  const response = await callClaude(prompt)
  const raw = extractResult(response)
  return ExtractedRequirementSchema.parse(raw)
}
