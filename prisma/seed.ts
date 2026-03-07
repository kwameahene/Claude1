import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding ontology data...')

  // Teams
  const teams = [
    { name: 'Security Engineering', description: 'Owns security controls, vulnerability management, and security tooling.' },
    { name: 'Platform Engineering', description: 'Owns infrastructure, cloud platforms, and internal developer platforms.' },
    { name: 'Data Engineering', description: 'Owns data pipelines, data warehouses, and data governance tooling.' },
    { name: 'Backend Engineering', description: 'Owns application services, APIs, and business logic.' },
    { name: 'Compliance', description: 'Owns regulatory compliance programs, audits, and policy management.' },
    { name: 'Legal', description: 'Owns legal review, contracts, and regulatory interpretation.' },
    { name: 'Product Engineering', description: 'Owns product features and user-facing applications.' },
    { name: 'IT Operations', description: 'Owns end-user computing, identity management, and IT service management.' },
  ]

  for (const team of teams) {
    await prisma.team.upsert({
      where: { name: team.name },
      update: {},
      create: team,
    })
  }

  // Capabilities
  const capabilities = [
    { name: 'Access Control', description: 'Managing authentication, authorization, and access policies.' },
    { name: 'Logging', description: 'Collecting, storing, and querying system and audit logs.' },
    { name: 'Data Encryption', description: 'Encrypting data at rest and in transit.' },
    { name: 'Monitoring & Alerting', description: 'Real-time observability, metrics, and alerting on system events.' },
    { name: 'Incident Response', description: 'Detecting, triaging, and responding to security incidents.' },
    { name: 'Data Governance', description: 'Data classification, retention policies, and data lifecycle management.' },
    { name: 'API Management', description: 'API gateway, rate limiting, and API security controls.' },
    { name: 'CI/CD', description: 'Continuous integration and deployment pipelines and tooling.' },
    { name: 'Vulnerability Management', description: 'Scanning, tracking, and remediating security vulnerabilities.' },
    { name: 'Identity Management', description: 'User provisioning, SSO, MFA, and identity lifecycle.' },
    { name: 'Network Security', description: 'Firewalls, network segmentation, and traffic inspection.' },
    { name: 'Data Residency', description: 'Ensuring data is stored and processed in compliant geographic regions.' },
    { name: 'Change Management', description: 'Controlling and documenting changes to production systems.' },
    { name: 'Business Continuity', description: 'Backup, recovery, and disaster recovery planning.' },
    { name: 'Third-Party Risk', description: 'Assessing and managing vendor and supply chain risks.' },
  ]

  for (const capability of capabilities) {
    await prisma.capability.upsert({
      where: { name: capability.name },
      update: {},
      create: capability,
    })
  }

  // Systems
  const systems = [
    { name: 'AWS', description: 'Amazon Web Services cloud infrastructure.' },
    { name: 'Datadog', description: 'Observability, monitoring, and security analytics platform.' },
    { name: 'Okta', description: 'Identity and access management platform.' },
    { name: 'Splunk', description: 'Log management and SIEM platform.' },
    { name: 'GitHub', description: 'Source code management and CI/CD platform.' },
    { name: 'Snowflake', description: 'Cloud data warehouse platform.' },
    { name: 'PagerDuty', description: 'Incident management and on-call scheduling platform.' },
    { name: 'Vault', description: 'HashiCorp Vault for secrets management.' },
    { name: 'Jira', description: 'Project and issue tracking platform.' },
    { name: 'Confluence', description: 'Team knowledge and documentation platform.' },
  ]

  for (const system of systems) {
    await prisma.orgSystem.upsert({
      where: { name: system.name },
      update: {},
      create: system,
    })
  }

  console.log('Seeding complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
