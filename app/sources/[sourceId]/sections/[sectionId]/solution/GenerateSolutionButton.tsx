'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'

interface GenerateSolutionButtonProps {
  requirementId: string
}

export default function GenerateSolutionButton({ requirementId }: GenerateSolutionButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/requirements/${requirementId}/solution/generate`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Generation failed')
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
      {error && <p className="text-sm text-red-500 mb-3">{error}</p>}
      <Button onClick={handleGenerate} loading={loading}>
        Generate Solution with AI
      </Button>
    </div>
  )
}
