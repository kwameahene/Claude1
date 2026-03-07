import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function GET() {
  try {
    const [teams, capabilities, systems] = await Promise.all([
      prisma.team.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true },
      }),
      prisma.capability.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true },
      }),
      prisma.orgSystem.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true },
      }),
    ])

    return NextResponse.json({ teams, capabilities, systems })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch ontology data' }, { status: 500 })
  }
}
