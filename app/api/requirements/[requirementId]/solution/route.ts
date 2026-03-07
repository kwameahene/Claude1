import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { onSolutionChanged } from '@/lib/ai/orchestrator'

export async function GET(
  _request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    const requirement = await prisma.requirement.findUnique({
      where: { id: params.requirementId },
      select: { id: true },
    })

    if (!requirement) {
      return NextResponse.json({ error: 'Requirement not found' }, { status: 404 })
    }

    const solution = await prisma.solution.findUnique({
      where: { requirementId: params.requirementId },
      include: {
        executionWork: {
          orderBy: { order: 'asc' },
          include: { teamOwner: { select: { id: true, name: true } } },
        },
      },
    })

    if (!solution) {
      return NextResponse.json({ error: 'Solution not found' }, { status: 404 })
    }

    return NextResponse.json(solution)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch solution' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    const body = await request.json() as {
      summary?: string
      processChanges?: string
      systemChanges?: string
      policyChanges?: string
    }

    const existing = await prisma.solution.findUnique({
      where: { requirementId: params.requirementId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Solution not found' }, { status: 404 })
    }

    const updated = await prisma.solution.update({
      where: { requirementId: params.requirementId },
      data: {
        ...(body.summary !== undefined && { summary: body.summary }),
        ...(body.processChanges !== undefined && { processChanges: body.processChanges }),
        ...(body.systemChanges !== undefined && { systemChanges: body.systemChanges }),
        ...(body.policyChanges !== undefined && { policyChanges: body.policyChanges }),
      },
      include: {
        executionWork: {
          orderBy: { order: 'asc' },
          include: { teamOwner: { select: { id: true, name: true } } },
        },
      },
    })

    // Fire and forget
    onSolutionChanged(updated.id).catch((err) =>
      console.error('onSolutionChanged error:', err)
    )

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update solution' }, { status: 500 })
  }
}
