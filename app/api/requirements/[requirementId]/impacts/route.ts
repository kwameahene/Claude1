import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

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

    const impacts = await prisma.impact.findMany({
      where: { requirementId: params.requirementId },
      include: {
        capability: { select: { id: true, name: true } },
        team: { select: { id: true, name: true } },
        system: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(impacts)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch impacts' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    const body = await request.json() as { capabilityId?: string; teamId?: string }

    const requirement = await prisma.requirement.findUnique({
      where: { id: params.requirementId },
      select: { id: true },
    })

    if (!requirement) {
      return NextResponse.json({ error: 'Requirement not found' }, { status: 404 })
    }

    if (!body.capabilityId && !body.teamId) {
      return NextResponse.json(
        { error: 'Either capabilityId or teamId is required' },
        { status: 400 }
      )
    }

    const impact = await prisma.impact.create({
      data: {
        requirementId: params.requirementId,
        capabilityId: body.capabilityId ?? null,
        teamId: body.teamId ?? null,
        confidenceScore: 1.0,
      },
      include: {
        capability: { select: { id: true, name: true } },
        team: { select: { id: true, name: true } },
        system: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(impact, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create impact' }, { status: 500 })
  }
}
