'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Alert from '@/components/ui/Alert'

interface ExternalReference {
  id: string
  externalSystem: string
  externalId: string
  externalUrl: string | null
}

interface Task {
  id: string
  title: string
  description: string
  teamOwner: { id: string; name: string } | null
  dependency: string | null
  order: number
  references: ExternalReference[]
}

interface TaskListProps {
  solutionId: string
  tasks: Task[]
}

interface TaskCardProps {
  task: Task
  onDelete: (id: string) => void
  onSave: (id: string, title: string, description: string) => void
  deleting: boolean
  saving: boolean
}

function TaskCard({ task, onDelete, onSave, deleting, saving }: TaskCardProps) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description)

  const handleSave = () => {
    onSave(task.id, title, description)
    setEditing(false)
  }

  const handleCancel = () => {
    setTitle(task.title)
    setDescription(task.description)
    setEditing(false)
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">
            {task.order}
          </span>
          {task.teamOwner && (
            <Badge label={task.teamOwner.name} variant="info" />
          )}
        </div>
        <div className="flex items-center gap-2">
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="text-xs text-gray-500 hover:text-gray-800 transition-colors"
            >
              Edit
            </button>
          )}
          <button
            onClick={() => onDelete(task.id)}
            disabled={deleting}
            className="text-xs text-red-400 hover:text-red-600 transition-colors disabled:opacity-40"
          >
            Delete
          </button>
        </div>
      </div>

      {editing ? (
        <div className="space-y-3">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <textarea
            rows={3}
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
          />
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="ghost" onClick={handleCancel}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-1">{task.title}</h4>
          <p className="text-sm text-gray-600 leading-relaxed">{task.description}</p>
          {task.dependency && (
            <p className="mt-2 text-xs text-gray-400">
              <span className="font-medium">Depends on:</span> {task.dependency}
            </p>
          )}
          {task.references.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.references.map(ref => (
                ref.externalUrl ? (
                  <a
                    key={ref.id}
                    href={ref.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-brand-600 hover:underline"
                  >
                    {ref.externalSystem}: {ref.externalId}
                  </a>
                ) : (
                  <span key={ref.id} className="text-xs text-gray-400">
                    {ref.externalSystem}: {ref.externalId}
                  </span>
                )
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function TaskList({ solutionId, tasks: initialTasks }: TaskListProps) {
  const router = useRouter()
  const [tasks, setTasks] = useState(initialTasks)
  const [deleting, setDeleting] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState<Record<string, boolean>>({})
  const [generating, setGenerating] = useState(false)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleDelete = async (taskId: string) => {
    setDeleting(prev => ({ ...prev, [taskId]: true }))
    try {
      await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
      setTasks(prev => prev.filter(t => t.id !== taskId))
      router.refresh()
    } catch {
      setAlert({ type: 'error', message: 'Failed to delete task.' })
    } finally {
      setDeleting(prev => ({ ...prev, [taskId]: false }))
    }
  }

  const handleSave = async (taskId: string, title: string, description: string) => {
    setSaving(prev => ({ ...prev, [taskId]: true }))
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      })
      if (!res.ok) throw new Error('Save failed')
      const updated = await res.json()
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updated } : t))
      router.refresh()
    } catch {
      setAlert({ type: 'error', message: 'Failed to save task.' })
    } finally {
      setSaving(prev => ({ ...prev, [taskId]: false }))
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setAlert(null)
    try {
      const res = await fetch(`/api/solutions/${solutionId}/tasks/generate`, {
        method: 'POST',
      })
      if (!res.ok) throw new Error('Generation failed')
      setAlert({ type: 'success', message: 'Tasks generated. Refreshing…' })
      router.refresh()
    } catch {
      setAlert({ type: 'error', message: 'Failed to generate tasks.' })
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">
          Execution Tasks ({tasks.length})
        </h3>
        <Button size="sm" variant="secondary" loading={generating} onClick={handleGenerate}>
          Generate New Tasks
        </Button>
      </div>

      {alert && (
        <Alert type={alert.type} message={alert.message} onDismiss={() => setAlert(null)} />
      )}

      {tasks.length === 0 ? (
        <div className="text-center py-8 text-sm text-gray-400 bg-white rounded-lg border border-gray-200">
          No tasks yet. Click &quot;Generate New Tasks&quot; to create execution tasks.
        </div>
      ) : (
        <div className="space-y-3">
          {tasks
            .slice()
            .sort((a, b) => a.order - b.order)
            .map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onDelete={handleDelete}
                onSave={handleSave}
                deleting={!!deleting[task.id]}
                saving={!!saving[task.id]}
              />
            ))}
        </div>
      )}
    </div>
  )
}
