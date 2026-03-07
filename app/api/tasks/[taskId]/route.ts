import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const body = await request.json() as {
      title?: string
      description?: string
      dependency?: string | null
      teamOwnerId?: string | null
    }

    const task = await prisma.executionWork.findUnique({
      where: { id: params.taskId },
    })

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const updated = await prisma.executionWork.update({
      where: { id: params.taskId },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.dependency !== undefined && { dependency: body.dependency }),
        ...(body.teamOwnerId !== undefined && { teamOwnerId: body.teamOwnerId }),
      },
      include: {
        teamOwner: { select: { id: true, name: true } },
        references: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const task = await prisma.executionWork.findUnique({
      where: { id: params.taskId },
    })

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    await prisma.executionWork.delete({ where: { id: params.taskId } })

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 })
  }
}
