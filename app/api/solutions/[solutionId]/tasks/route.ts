import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { solutionId: string } }
) {
  try {
    const solution = await prisma.solution.findUnique({
      where: { id: params.solutionId },
      select: { id: true },
    })

    if (!solution) {
      return NextResponse.json({ error: 'Solution not found' }, { status: 404 })
    }

    const tasks = await prisma.executionWork.findMany({
      where: { solutionId: params.solutionId },
      orderBy: { order: 'asc' },
      include: {
        teamOwner: { select: { id: true, name: true } },
        references: true,
      },
    })

    return NextResponse.json(tasks)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { solutionId: string } }
) {
  try {
    const body = await request.json() as {
      title: string
      description: string
      teamOwnerId?: string
      dependency?: string
      order?: number
    }

    if (!body.title || !body.description) {
      return NextResponse.json(
        { error: 'title and description are required' },
        { status: 400 }
      )
    }

    const solution = await prisma.solution.findUnique({
      where: { id: params.solutionId },
      select: { id: true },
    })

    if (!solution) {
      return NextResponse.json({ error: 'Solution not found' }, { status: 404 })
    }

    // Determine order: use provided or append at end
    let order = body.order
    if (order === undefined) {
      const lastTask = await prisma.executionWork.findFirst({
        where: { solutionId: params.solutionId },
        orderBy: { order: 'desc' },
        select: { order: true },
      })
      order = lastTask ? lastTask.order + 1 : 0
    }

    const task = await prisma.executionWork.create({
      data: {
        solutionId: params.solutionId,
        title: body.title,
        description: body.description,
        teamOwnerId: body.teamOwnerId ?? null,
        dependency: body.dependency ?? null,
        order,
      },
      include: {
        teamOwner: { select: { id: true, name: true } },
        references: true,
      },
    })

    return NextResponse.json(task, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
  }
}
