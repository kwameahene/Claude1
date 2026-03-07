'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

interface ReviewButtonsProps {
  requirementId: string
  currentStatus: string
}

export default function ReviewButtons({ requirementId, currentStatus }: ReviewButtonsProps) {
  const router = useRouter()
  const [approving, setApproving] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const submitReview = async (status: 'APPROVED' | 'REJECTED') => {
    const setter = status === 'APPROVED' ? setApproving : setRejecting
    setter(true)
    setAlert(null)
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectType: 'REQUIREMENT',
          objectId: requirementId,
          status,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Review submission failed')
      }
      setAlert({
        type: 'success',
        message: `Requirement ${status === 'APPROVED' ? 'approved' : 'rejected'} successfully.`,
      })
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setter(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {alert && (
        <Alert type={alert.type} message={alert.message} onDismiss={() => setAlert(null)} />
      )}
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          onClick={() => submitReview('APPROVED')}
          loading={approving}
          disabled={currentStatus === 'APPROVED'}
        >
          Approve
        </Button>
        <Button
          variant="danger"
          onClick={() => submitReview('REJECTED')}
          loading={rejecting}
          disabled={currentStatus === 'REJECTED'}
        >
          Reject
        </Button>
      </div>
    </div>
  )
}
