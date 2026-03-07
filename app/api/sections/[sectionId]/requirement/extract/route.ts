import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/client'
import { extractRequirement } from '@/lib/ai/stages/extractRequirement'
import { onRequirementChanged } from '@/lib/ai/orchestrator'

export async function POST(
  _request: NextRequest,
  { params }: { params: { sectionId: string } }
) {
  try {
    const section = await prisma.section.findUnique({
      where: { id: params.sectionId },
    })

    if (!section) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 })
    }

    const extracted = await extractRequirement(section.text)

    const requirement = await prisma.requirement.upsert({
      where: { sourceSectionId: params.sectionId },
      update: {
        title: extracted.title,
        normalizedText: extracted.normalizedText,
        confidenceScore: extracted.confidenceScore,
      },
      create: {
        sourceSectionId: params.sectionId,
        title: extracted.title,
        normalizedText: extracted.normalizedText,
        confidenceScore: extracted.confidenceScore,
      },
    })

    // Fire and forget - trigger downstream pipeline without awaiting
    onRequirementChanged(requirement.id).catch((err) =>
      console.error('onRequirementChanged error:', err)
    )

    return NextResponse.json(requirement, { status: 202 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to extract requirement' }, { status: 500 })
  }
}
