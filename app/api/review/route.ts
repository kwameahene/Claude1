import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { ReviewObjectType, ReviewStatus, RequirementStatus } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {
      objectType: ReviewObjectType
      objectId: string
      status: ReviewStatus
      reviewerEmail: string
      notes?: string
    }

    if (!body.objectType || !body.objectId || !body.status || !body.reviewerEmail) {
      return NextResponse.json(
        { error: 'objectType, objectId, status, and reviewerEmail are required' },
        { status: 400 }
      )
    }

    if (!Object.values(ReviewObjectType).includes(body.objectType)) {
      return NextResponse.json({ error: 'Invalid objectType' }, { status: 400 })
    }

    if (!Object.values(ReviewStatus).includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const reviewDecision = await prisma.reviewDecision.create({
      data: {
        objectType: body.objectType,
        objectId: body.objectId,
        status: body.status,
        reviewerEmail: body.reviewerEmail,
        notes: body.notes ?? null,
      },
    })

    // If reviewing a REQUIREMENT, sync the requirement status
    if (body.objectType === ReviewObjectType.REQUIREMENT) {
      const statusMap: Record<ReviewStatus, RequirementStatus> = {
        [ReviewStatus.APPROVED]: RequirementStatus.APPROVED,
        [ReviewStatus.REJECTED]: RequirementStatus.REJECTED,
        [ReviewStatus.NEEDS_REVISION]: RequirementStatus.NEEDS_REVISION,
      }

      await prisma.requirement.update({
        where: { id: body.objectId },
        data: { status: statusMap[body.status] },
      }).catch((err: unknown) => {
        // Non-fatal: requirement may not exist if objectId is wrong
        console.error('Failed to update requirement status:', err)
      })
    }

    return NextResponse.json(reviewDecision, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create review decision' }, { status: 500 })
  }
}
