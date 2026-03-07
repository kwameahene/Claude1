import { NextRequest, NextResponse } from 'next/server'
import { onImpactsChanged } from '@/lib/ai/orchestrator'

export async function POST(
  _request: NextRequest,
  { params }: { params: { requirementId: string } }
) {
  try {
    // Fire and forget
    onImpactsChanged(params.requirementId).catch((err) =>
      console.error('onImpactsChanged error:', err)
    )

    return NextResponse.json(
      { message: 'Coordination recalculation started' },
      { status: 202 }
    )
  } catch (error) {
    return NextResponse.json({ error: 'Failed to trigger recalculation' }, { status: 500 })
  }
}
