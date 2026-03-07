'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ConfidenceBadge from '@/components/ui/ConfidenceBadge'

interface ImpactItem {
  id: string
  confidenceScore: number
  capability: { id: string; name: string } | null
  team: { id: string; name: string } | null
  system: { id: string; name: string } | null
}

interface ImpactMatrixProps {
  requirementId: string
  impacts: ImpactItem[]
}

function ImpactRow({
  item,
  name,
  onDelete,
  deleting,
}: {
  item: ImpactItem
  name: string
  onDelete: (id: string) => void
  deleting: boolean
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm text-gray-800 truncate">{name}</span>
        <ConfidenceBadge score={item.confidenceScore} />
      </div>
      <button
        onClick={() => onDelete(item.id)}
        disabled={deleting}
        className="ml-2 flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40"
        aria-label={`Remove ${name}`}
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  )
}

export default function ImpactMatrix({ requirementId, impacts }: ImpactMatrixProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<Record<string, boolean>>({})

  const handleDelete = async (impactId: string) => {
    setDeleting(prev => ({ ...prev, [impactId]: true }))
    try {
      await fetch(`/api/requirements/${requirementId}/impacts/${impactId}`, {
        method: 'DELETE',
      })
      router.refresh()
    } catch (err) {
      console.error('Delete impact error:', err)
    } finally {
      setDeleting(prev => ({ ...prev, [impactId]: false }))
    }
  }

  const capabilities = impacts.filter(i => i.capability !== null)
  const teams = impacts.filter(i => i.team !== null)
  const systems = impacts.filter(i => i.system !== null)

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Capabilities */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100">
          <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-blue-500" />
            Capabilities
            <span className="ml-auto text-xs font-normal text-gray-400">{capabilities.length}</span>
          </h4>
        </div>
        <div className="px-4 py-2">
          {capabilities.length === 0 ? (
            <p className="text-xs text-gray-400 py-2">No capabilities mapped</p>
          ) : (
            capabilities.map(item => (
              <ImpactRow
                key={item.id}
                item={item}
                name={item.capability!.name}
                onDelete={handleDelete}
                deleting={!!deleting[item.id]}
              />
            ))
          )}
        </div>
      </div>

      {/* Teams */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100">
          <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
            Teams
            <span className="ml-auto text-xs font-normal text-gray-400">{teams.length}</span>
          </h4>
        </div>
        <div className="px-4 py-2">
          {teams.length === 0 ? (
            <p className="text-xs text-gray-400 py-2">No teams mapped</p>
          ) : (
            teams.map(item => (
              <ImpactRow
                key={item.id}
                item={item}
                name={item.team!.name}
                onDelete={handleDelete}
                deleting={!!deleting[item.id]}
              />
            ))
          )}
        </div>
      </div>

      {/* Systems */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100">
          <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-purple-500" />
            Systems
            <span className="ml-auto text-xs font-normal text-gray-400">{systems.length}</span>
          </h4>
        </div>
        <div className="px-4 py-2">
          {systems.length === 0 ? (
            <p className="text-xs text-gray-400 py-2">No systems mapped</p>
          ) : (
            systems.map(item => (
              <ImpactRow
                key={item.id}
                item={item}
                name={item.system!.name}
                onDelete={handleDelete}
                deleting={!!deleting[item.id]}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
