# Ontology Model

The ontology describes the organization's structure for the purposes of requirement impact mapping.

## Entities

### Teams
Represent organizational units that own capabilities and execute work.

Seed teams:
- Security Engineering
- Platform Engineering
- Data Engineering
- Backend Engineering
- Compliance
- Legal
- Product Engineering
- IT Operations

### Capabilities
Represent organizational capabilities — things the organization can do or must govern.

Seed capabilities:
- Access Control
- Logging
- Data Encryption
- Monitoring & Alerting
- Incident Response
- Data Governance
- API Management
- CI/CD
- Vulnerability Management
- Identity Management
- Network Security
- Data Residency
- Change Management
- Business Continuity
- Third-Party Risk

### Systems
Represent the technology systems used by the organization.

Seed systems:
- AWS
- Datadog
- Okta
- Splunk
- GitHub
- Snowflake
- PagerDuty
- Vault
- Jira
- Confluence

## Adding to the Ontology

Teams, capabilities, and systems can be added via:
1. The UI (manual entry — planned)
2. CSV upload (planned)
3. Direct database seed updates

Additions made via the UI are automatically included in subsequent AI pipeline runs because the mapper always fetches from the database at runtime.

## AI Usage

The AI capability and team mapping stages use the ontology as a **closed vocabulary**. The model is instructed to only select from the provided list and return IDs from the list. This prevents hallucination of non-existent organizational units.
