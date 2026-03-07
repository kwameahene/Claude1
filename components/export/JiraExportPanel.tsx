'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

interface ExternalReference {
  externalId: string
  externalUrl: string | null
}

interface JiraExportPanelProps {
  solutionId: string
  existingReferences: ExternalReference[]
}

interface JiraResult {
  key: string
  url: string
  summary: string
}

export default function JiraExportPanel({ solutionId, existingReferences }: JiraExportPanelProps) {
  const [projectKey, setProjectKey] = useState(
    process.env.NEXT_PUBLIC_JIRA_PROJECT_KEY ?? ''
  )
  const [exporting, setExporting] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [results, setResults] = useState<JiraResult[]>([])

  const handleExport = async () => {
    if (!projectKey.trim()) {
      setAlert({ type: 'error', message: 'Please enter a Jira project key.' })
      return
    }
    setExporting(true)
    setAlert(null)
    try {
      const res = await fetch('/api/export/jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ solutionId, projectKey: projectKey.trim().toUpperCase() }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Export failed')
      }
      setResults(data.issues ?? [])
      setAlert({ type: 'success', message: `Successfully exported ${data.issues?.length ?? 0} tasks to Jira.` })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setAlert({ type: 'error', message })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
      <h4 className="text-sm font-semibold text-gray-700 mb-4">Export to Jira</h4>

      {alert && (
        <div className="mb-4">
          <Alert type={alert.type} message={alert.message} onDismiss={() => setAlert(null)} />
        </div>
      )}

      <div className="flex gap-3 mb-4">
        <div className="flex-1">
          <label htmlFor="jira-project" className="block text-xs font-medium text-gray-600 mb-1">
            Project Key
          </label>
          <input
            id="jira-project"
            type="text"
            value={projectKey}
            onChange={e => setProjectKey(e.target.value.toUpperCase())}
            placeholder="e.g. PROJ"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 uppercase"
          />
        </div>
        <div className="flex items-end">
          <Button onClick={handleExport} loading={exporting} disabled={!projectKey.trim()}>
            Export Tasks
          </Button>
        </div>
      </div>

      {/* Existing references */}
      {existingReferences.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Previously Exported</p>
          <div className="space-y-1">
            {existingReferences.map((ref, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="text-gray-400">•</span>
                {ref.externalUrl ? (
                  <a
                    href={ref.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:underline"
                  >
                    {ref.externalId}
                  </a>
                ) : (
                  <span className="text-gray-600">{ref.externalId}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New export results */}
      {results.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-500 mb-2">Exported Issues</p>
          <div className="space-y-1">
            {results.map(issue => (
              <div key={issue.key} className="flex items-center gap-2 text-sm">
                <span className="text-green-500">✓</span>
                <a
                  href={issue.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 hover:underline font-medium"
                >
                  {issue.key}
                </a>
                <span className="text-gray-600 truncate">{issue.summary}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
