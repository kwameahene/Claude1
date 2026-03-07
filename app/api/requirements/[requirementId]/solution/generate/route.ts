import { NextRequest, NextResponse } from 'next/server'
import { onRequirementChanged } from '@/lib/ai/orchestrator'

export async function POST(
  _request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    // Fire and forget - triggers full pipeline stages 2→3→4→5→6
    onRequirementChanged(params.requirementId).catch((err) =>
      console.error('onRequirementChanged error:', err)
    )

    return NextResponse.json(
      { message: 'Full pipeline generation started' },
      { status: 202 }
    )
  } catch (error) {
    return NextResponse.json({ error: 'Failed to trigger generation' }, { status: 500 })
  }
}
