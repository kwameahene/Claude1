import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { RequirementStatus } from '@prisma/client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    const requirement = await prisma.requirement.findUnique({
      where: { id: params.requirementId },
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
            executionWork: {
              orderBy: { order: 'asc' },
              include: { teamOwner: { select: { id: true, name: true } } },
            },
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
  { params }: { params: { requirementId: string } }
) {
  try {
    const body = await request.json() as { status?: RequirementStatus }

    if (body.status !== undefined && !Object.values(RequirementStatus).includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 })
    }

    const updated = await prisma.requirement.update({
      where: { id: params.requirementId },
      data: {
        ...(body.status !== undefined && { status: body.status }),
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update requirement' }, { status: 500 })
  }
}
