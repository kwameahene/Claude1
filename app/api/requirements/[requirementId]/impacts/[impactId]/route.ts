import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { requirementId: string; impactId: string } }
) {
  try {
    const impact = await prisma.impact.findFirst({
      where: {
        id: params.impactId,
        requirementId: params.requirementId,
      },
    })

    if (!impact) {
      return NextResponse.json({ error: 'Impact not found' }, { status: 404 })
    }

    await prisma.impact.delete({ where: { id: params.impactId } })

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete impact' }, { status: 500 })
  }
}
