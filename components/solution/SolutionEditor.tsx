'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

interface Solution {
  id: string
  summary: string
  processChanges: string
  systemChanges: string
  policyChanges: string
}

interface SolutionEditorProps {
  requirementId: string
  solution: Solution
  onSaved: () => void
}

export default function SolutionEditor({ requirementId, solution, onSaved }: SolutionEditorProps) {
  const [summary, setSummary] = useState(solution.summary)
  const [processChanges, setProcessChanges] = useState(solution.processChanges)
  const [systemChanges, setSystemChanges] = useState(solution.systemChanges)
  const [policyChanges, setPolicyChanges] = useState(solution.policyChanges)

  const [saving, setSaving] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setAlert(null)
    try {
      const res = await fetch(`/api/requirements/${requirementId}/solution`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary, processChanges, systemChanges, policyChanges }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to save solution')
      }
      setAlert({ type: 'success', message: 'Solution saved successfully.' })
      onSaved()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setSaving(false)
    }
  }

  const handleRegenerateTasks = async () => {
    setRegenerating(true)
    setAlert(null)
    try {
      const res = await fetch(`/api/solutions/${solution.id}/tasks/generate`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to regenerate tasks')
      }
      setAlert({ type: 'success', message: 'Tasks regenerated successfully.' })
      onSaved()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setRegenerating(false)
    }
  }

  return (
    <div className="space-y-5">
      {alert && (
        <Alert type={alert.type} message={alert.message} onDismiss={() => setAlert(null)} />
      )}

      <div>
        <label htmlFor="sol-summary" className="block text-sm font-medium text-gray-700 mb-1">
          Summary
        </label>
        <textarea
          id="sol-summary"
          rows={4}
          value={summary}
          onChange={e => setSummary(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          placeholder="Solution summary…"
        />
      </div>

      <div>
        <label htmlFor="sol-process" className="block text-sm font-medium text-gray-700 mb-1">
          Process Changes
        </label>
        <textarea
          id="sol-process"
          rows={4}
          value={processChanges}
          onChange={e => setProcessChanges(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          placeholder="Describe process changes required…"
        />
      </div>

      <div>
        <label htmlFor="sol-system" className="block text-sm font-medium text-gray-700 mb-1">
          System Changes
        </label>
        <textarea
          id="sol-system"
          rows={4}
          value={systemChanges}
          onChange={e => setSystemChanges(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          placeholder="Describe system changes required…"
        />
      </div>

      <div>
        <label htmlFor="sol-policy" className="block text-sm font-medium text-gray-700 mb-1">
          Policy Changes
        </label>
        <textarea
          id="sol-policy"
          rows={4}
          value={policyChanges}
          onChange={e => setPolicyChanges(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          placeholder="Describe policy changes required…"
        />
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          variant="secondary"
          onClick={handleRegenerateTasks}
          loading={regenerating}
        >
          Regenerate Tasks
        </Button>
        <Button onClick={handleSave} loading={saving}>
          Save Solution
        </Button>
      </div>
    </div>
  )
}
