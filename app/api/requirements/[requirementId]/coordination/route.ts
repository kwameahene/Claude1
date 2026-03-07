import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { CoordinationLevel } from '@prisma/client'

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

    const coordination = await prisma.coordinationRequirement.findUnique({
      where: { requirementId: params.requirementId },
      include: {
        teamsInvolved: { select: { id: true, name: true } },
      },
    })

    if (!coordination) {
      return NextResponse.json({ error: 'Coordination not found' }, { status: 404 })
    }

    return NextResponse.json(coordination)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch coordination' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    const body = await request.json() as { notes?: string; coordinationLevel?: CoordinationLevel }

    const existing = await prisma.coordinationRequirement.findUnique({
      where: { requirementId: params.requirementId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Coordination not found' }, { status: 404 })
    }

    if (
      body.coordinationLevel !== undefined &&
      !Object.values(CoordinationLevel).includes(body.coordinationLevel)
    ) {
      return NextResponse.json({ error: 'Invalid coordinationLevel value' }, { status: 400 })
    }

    const updated = await prisma.coordinationRequirement.update({
      where: { requirementId: params.requirementId },
      data: {
        ...(body.notes !== undefined && { notes: body.notes }),
        ...(body.coordinationLevel !== undefined && { coordinationLevel: body.coordinationLevel }),
      },
      include: {
        teamsInvolved: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update coordination' }, { status: 500 })
  }
}
