import Anthropic from '@anthropic-ai/sdk'
import fs from 'fs'
import path from 'path'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-6'

/**
 * Load a prompt template from lib/prompts/{name}.txt
 */
export function loadPrompt(name: string): string {
  const promptPath = path.join(process.cwd(), 'lib', 'prompts', `${name}.txt`)
  return fs.readFileSync(promptPath, 'utf-8')
}

/**
 * Interpolate {{VARIABLE}} placeholders in a prompt template.
 */
export function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`)
}

/**
 * Extract JSON content from <result>...</result> tags.
 * Falls back to trying to parse the full text as JSON.
 */
export function extractResult(text: string): unknown {
  const match = text.match(/<result>([\s\S]*?)<\/result>/)
  if (match) {
    return JSON.parse(match[1].trim())
  }
  // Fallback: try to find a JSON block
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/)
  if (jsonMatch) {
    return JSON.parse(jsonMatch[1].trim())
  }
  return JSON.parse(text.trim())
}

/**
 * Call Claude with a prompt and return the text response.
 */
export async function callClaude(prompt: string): Promise<string> {
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  })

  const content = message.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude')
  }
  return content.text
}
