'use client'

import { useState, useEffect } from 'react'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

interface OntologyItem {
  id: string
  name: string
}

interface Ontology {
  capabilities: OntologyItem[]
  teams: OntologyItem[]
  systems: OntologyItem[]
}

interface StakeholderEditorProps {
  requirementId: string
  onAdded: () => void
}

export default function StakeholderEditor({ requirementId, onAdded }: StakeholderEditorProps) {
  const [ontology, setOntology] = useState<Ontology | null>(null)
  const [loadingOntology, setLoadingOntology] = useState(true)

  const [capabilityId, setCapabilityId] = useState('')
  const [teamId, setTeamId] = useState('')
  const [systemId, setSystemId] = useState('')

  const [saving, setSaving] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    fetch('/api/ontology')
      .then(r => r.json())
      .then((data: Ontology) => setOntology(data))
      .catch(() => setAlert({ type: 'error', message: 'Failed to load ontology data.' }))
      .finally(() => setLoadingOntology(false))
  }, [])

  const handleAdd = async () => {
    if (!capabilityId && !teamId && !systemId) {
      setAlert({ type: 'error', message: 'Please select at least one capability, team, or system.' })
      return
    }
    setSaving(true)
    setAlert(null)
    try {
      const res = await fetch(`/api/requirements/${requirementId}/impacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capabilityId: capabilityId || undefined,
          teamId: teamId || undefined,
          systemId: systemId || undefined,
          confidenceScore: 1.0,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to add stakeholder')
      }
      setCapabilityId('')
      setTeamId('')
      setSystemId('')
      setAlert({ type: 'success', message: 'Stakeholder added successfully.' })
      onAdded()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
      <h4 className="text-sm font-semibold text-gray-700 mb-4">Add Stakeholder / Impact</h4>

      {alert && (
        <div className="mb-4">
          <Alert type={alert.type} message={alert.message} onDismiss={() => setAlert(null)} />
        </div>
      )}

      {loadingOntology ? (
        <p className="text-sm text-gray-400">Loading ontology…</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Capability</label>
            <select
              value={capabilityId}
              onChange={e => setCapabilityId(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">— None —</option>
              {ontology?.capabilities.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Team</label>
            <select
              value={teamId}
              onChange={e => setTeamId(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">— None —</option>
              {ontology?.teams.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">System</label>
            <select
              value={systemId}
              onChange={e => setSystemId(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">— None —</option>
              {ontology?.systems.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={handleAdd}
          loading={saving}
          disabled={loadingOntology}
        >
          Add Impact
        </Button>
      </div>
    </div>
  )
}
