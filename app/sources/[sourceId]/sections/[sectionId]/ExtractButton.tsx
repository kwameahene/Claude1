'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'

interface ExtractButtonProps {
  sectionId: string
  sourceId: string
}

export default function ExtractButton({ sectionId }: ExtractButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleExtract = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/sections/${sectionId}/requirement/extract`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Extraction failed')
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
      <Button onClick={handleExtract} loading={loading}>
        Extract Requirement with AI
      </Button>
    </div>
  )
}
