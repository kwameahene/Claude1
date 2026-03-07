import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { sourceId: string } }
) {
  try {
    const source = await prisma.source.findUnique({
      where: { id: params.sourceId },
      select: { id: true },
    })

    if (!source) {
      return NextResponse.json({ error: 'Source not found' }, { status: 404 })
    }

    const sections = await prisma.section.findMany({
      where: { sourceId: params.sourceId },
      orderBy: { order: 'asc' },
      include: {
        requirement: {
          include: {
            impacts: {
              include: {
                capability: { select: { id: true, name: true } },
                team: { select: { id: true, name: true } },
                system: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    })

    return NextResponse.json(sections)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sections' }, { status: 500 })
  }
}
