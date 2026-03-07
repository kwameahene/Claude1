import { NextRequest, NextResponse } from 'next/server'
import { exportTasksToJira } from '@/lib/jira/export'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { solutionId: string; projectKey?: string }

    if (!body.solutionId) {
      return NextResponse.json({ error: 'solutionId is required' }, { status: 400 })
    }

    const projectKey = body.projectKey ?? process.env.JIRA_DEFAULT_PROJECT_KEY ?? 'REQ'

    const results = await exportTasksToJira(body.solutionId, projectKey)

    return NextResponse.json(results)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: `Failed to export to Jira: ${message}` }, { status: 500 })
  }
}
