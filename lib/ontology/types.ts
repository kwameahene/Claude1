export interface OntologyCapability {
  id: string
  name: string
  description: string | null
}

export interface OntologyTeam {
  id: string
  name: string
  description: string | null
}

export interface OntologySystem {
  id: string
  name: string
  description: string | null
}

export interface OntologyContext {
  capabilities: OntologyCapability[]
  teams: OntologyTeam[]
  systems: OntologySystem[]
}
