import { prisma } from '@/lib/db/client'
import type { OntologyContext } from './types'

/**
 * Load the full ontology from the database.
 * Always fetches at runtime so human additions are automatically included.
 */
export async function loadOntology(): Promise<OntologyContext> {
  const [capabilities, teams, systems] = await Promise.all([
    prisma.capability.findMany({ orderBy: { name: 'asc' } }),
    prisma.team.findMany({ orderBy: { name: 'asc' } }),
    prisma.orgSystem.findMany({ orderBy: { name: 'asc' } }),
  ])

  return { capabilities, teams, systems }
}

/**
 * Fuzzy-match AI-returned capability names to DB IDs.
 * Returns the DB id for names that match (case-insensitive).
 */
export function resolveCapabilityId(
  name: string,
  capabilities: Array<{ id: string; name: string }>
): string | null {
  const lower = name.toLowerCase().trim()
  const exact = capabilities.find((c) => c.name.toLowerCase() === lower)
  if (exact) return exact.id

  // Partial match fallback
  const partial = capabilities.find(
    (c) => c.name.toLowerCase().includes(lower) || lower.includes(c.name.toLowerCase())
  )
  return partial?.id ?? null
}

/**
 * Fuzzy-match AI-returned team names to DB IDs.
 */
export function resolveTeamId(
  name: string,
  teams: Array<{ id: string; name: string }>
): string | null {
  const lower = name.toLowerCase().trim()
  const exact = teams.find((t) => t.name.toLowerCase() === lower)
  if (exact) return exact.id

  const partial = teams.find(
    (t) => t.name.toLowerCase().includes(lower) || lower.includes(t.name.toLowerCase())
  )
  return partial?.id ?? null
}

/**
 * Fuzzy-match AI-returned system names to DB IDs.
 */
export function resolveSystemId(
  name: string,
  systems: Array<{ id: string; name: string }>
): string | null {
  const lower = name.toLowerCase().trim()
  const exact = systems.find((s) => s.name.toLowerCase() === lower)
  if (exact) return exact.id

  const partial = systems.find(
    (s) => s.name.toLowerCase().includes(lower) || lower.includes(s.name.toLowerCase())
  )
  return partial?.id ?? null
}
