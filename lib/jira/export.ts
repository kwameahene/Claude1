import { prisma } from '@/lib/db/client'

const JIRA_BASE_URL = process.env.JIRA_BASE_URL ?? ''
const JIRA_USER_EMAIL = process.env.JIRA_USER_EMAIL ?? ''
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN ?? ''

export interface JiraExportResult {
  executionWorkId: string
  jiraKey: string
  jiraUrl: string
}

export async function exportTasksToJira(
  solutionId: string,
  projectKey: string
): Promise<JiraExportResult[]> {
  const tasks = await prisma.executionWork.findMany({
    where: { solutionId },
    orderBy: { order: 'asc' },
    include: { references: true },
  })

  const credentials = Buffer.from(`${JIRA_USER_EMAIL}:${JIRA_API_TOKEN}`).toString('base64')
  const results: JiraExportResult[] = []

  for (const task of tasks) {
    const existingRef = task.references.find((ref) => ref.externalSystem === 'JIRA')

    if (existingRef) {
      results.push({
        executionWorkId: task.id,
        jiraKey: existingRef.externalId,
        jiraUrl: existingRef.externalUrl ?? `${JIRA_BASE_URL}/browse/${existingRef.externalId}`,
      })
      continue
    }

    const response = await fetch(`${JIRA_BASE_URL}/rest/api/3/issue`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary: task.title,
          description: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: task.description }],
              },
            ],
          },
          issuetype: { name: 'Story' },
          labels: ['requirements-intelligence'],
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(
        `Jira API error for task "${task.title}": ${response.status} ${errorText}`
      )
    }

    const data = (await response.json()) as { id: string; key: string; self: string }
    const jiraKey = data.key
    const jiraUrl = `${JIRA_BASE_URL}/browse/${jiraKey}`

    await prisma.externalReference.create({
      data: {
        executionWorkId: task.id,
        externalSystem: 'JIRA',
        externalId: jiraKey,
        externalUrl: jiraUrl,
      },
    })

    results.push({ executionWorkId: task.id, jiraKey, jiraUrl })
  }

  return results
}
