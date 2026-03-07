import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { onRequirementChanged } from '@/lib/ai/orchestrator'

export async function GET(
  _request: NextRequest,
  { params }: { params: { sectionId: string } }
) {
  try {
    const section = await prisma.section.findUnique({
      where: { id: params.sectionId },
      select: { id: true },
    })

    if (!section) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 })
    }

    const requirement = await prisma.requirement.findUnique({
      where: { sourceSectionId: params.sectionId },
      include: {
        impacts: {
          include: {
            capability: { select: { id: true, name: true } },
            team: { select: { id: true, name: true } },
            system: { select: { id: true, name: true } },
          },
        },
        coordination: {
          include: {
            teamsInvolved: { select: { id: true, name: true } },
          },
        },
        solution: {
          include: {
            executionWork: { orderBy: { order: 'asc' } },
          },
        },
      },
    })

    if (!requirement) {
      return NextResponse.json({ error: 'Requirement not found' }, { status: 404 })
    }

    return NextResponse.json(requirement)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch requirement' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { sectionId: string } }
) {
  try {
    const body = await request.json() as { title?: string; normalizedText?: string }

    const existing = await prisma.requirement.findUnique({
      where: { sourceSectionId: params.sectionId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Requirement not found' }, { status: 404 })
    }

    const updated = await prisma.requirement.update({
      where: { sourceSectionId: params.sectionId },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.normalizedText !== undefined && { normalizedText: body.normalizedText }),
      },
    })

    // Fire and forget
    onRequirementChanged(updated.id).catch((err) =>
      console.error('onRequirementChanged error:', err)
    )

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update requirement' }, { status: 500 })
  }
}
