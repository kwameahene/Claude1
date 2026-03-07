'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'

interface RecalculateButtonProps {
  requirementId: string
}

export default function RecalculateButton({ requirementId }: RecalculateButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRecalculate = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/requirements/${requirementId}/impacts/recalculate`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Recalculation failed')
      }
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {error && <p className="text-xs text-red-500 mb-1">{error}</p>}
      <Button variant="secondary" size="sm" onClick={handleRecalculate} loading={loading}>
        Recalculate Impacts
      </Button>
    </div>
  )
}
