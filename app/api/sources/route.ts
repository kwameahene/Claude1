import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { extractText, sectionText } from '@/lib/parsing/sectioner'
import { SourceType } from '@prisma/client'

export async function GET() {
  try {
    const sources = await prisma.source.findMany({
      orderBy: { uploadedAt: 'desc' },
      include: {
        _count: { select: { sections: true } },
      },
    })
    return NextResponse.json(sources)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sources' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const title = formData.get('title')
    const type = formData.get('type')
    const file = formData.get('file')

    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'title is required' }, { status: 400 })
    }
    if (!type || typeof type !== 'string' || !(type in SourceType)) {
      return NextResponse.json({ error: 'valid type is required' }, { status: 400 })
    }
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const mimeType = file.type || 'text/plain'

    const rawText = await extractText(buffer, mimeType)
    const sections = sectionText(rawText)

    const source = await prisma.$transaction(async (tx) => {
      const created = await tx.source.create({
        data: {
          title,
          type: type as SourceType,
          rawText,
          sections: {
            create: sections.map((s) => ({
              text: s.text,
              order: s.order,
            })),
          },
        },
        include: { sections: true },
      })
      return created
    })

    return NextResponse.json(source, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create source' }, { status: 500 })
  }
}
