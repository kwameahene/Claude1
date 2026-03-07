import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { onSolutionChanged } from '@/lib/ai/orchestrator'

export async function POST(
  _request: NextRequest,
  { params }: { params: { solutionId: string } }
) {
  try {
    const solution = await prisma.solution.findUnique({
      where: { id: params.solutionId },
      select: { id: true },
    })

    if (!solution) {
      return NextResponse.json({ error: 'Solution not found' }, { status: 404 })
    }

    // Fire and forget
    onSolutionChanged(params.solutionId).catch((err) =>
      console.error('onSolutionChanged error:', err)
    )

    return NextResponse.json(
      { message: 'Task generation started' },
      { status: 202 }
    )
  } catch (error) {
    return NextResponse.json({ error: 'Failed to trigger task generation' }, { status: 500 })
  }
}
