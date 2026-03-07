'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import ConfidenceBadge from '@/components/ui/ConfidenceBadge'
import Alert from '@/components/ui/Alert'

interface Requirement {
  id: string
  title: string
  normalizedText: string
  confidenceScore: number
  status: string
}

interface RequirementEditorProps {
  requirement: Requirement
  sectionId: string
  onSaved: () => void
}

export default function RequirementEditor({
  requirement,
  sectionId,
  onSaved,
}: RequirementEditorProps) {
  const [title, setTitle] = useState(requirement.title)
  const [normalizedText, setNormalizedText] = useState(requirement.normalizedText)
  const [saving, setSaving] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setAlert(null)
    try {
      const res = await fetch(`/api/sections/${sectionId}/requirement`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, normalizedText }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to save requirement')
      }
      setAlert({ type: 'success', message: 'Requirement saved successfully.' })
      onSaved()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      <div>
        <label htmlFor="req-title" className="block text-sm font-medium text-gray-700 mb-1">
          Title
        </label>
        <input
          id="req-title"
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          placeholder="Requirement title"
        />
      </div>

      <div>
        <label htmlFor="req-text" className="block text-sm font-medium text-gray-700 mb-1">
          Normalized Text
        </label>
        <textarea
          id="req-text"
          rows={8}
          value={normalizedText}
          onChange={e => setNormalizedText(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          placeholder="Normalized requirement text…"
        />
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500">Confidence:</span>
        <ConfidenceBadge score={requirement.confidenceScore} />
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving} disabled={!title.trim() || !normalizedText.trim()}>
          Save Changes
        </Button>
      </div>
    </div>
  )
}
