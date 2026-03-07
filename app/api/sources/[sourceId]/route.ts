import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { sourceId: string } }
) {
  try {
    const source = await prisma.source.findUnique({
      where: { id: params.sourceId },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            requirement: {
              select: {
                id: true,
                title: true,
                status: true,
                confidenceScore: true,
              },
            },
          },
        },
      },
    })

    if (!source) {
      return NextResponse.json({ error: 'Source not found' }, { status: 404 })
    }

    return NextResponse.json(source)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch source' }, { status: 500 })
  }
}
