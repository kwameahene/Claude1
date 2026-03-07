'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'

interface Requirement {
  id: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION'
}

interface Section {
  id: string
  text: string
  order: number
  requirement: Requirement | null
}

interface SectionListProps {
  sections: Section[]
  sourceId: string
}

function getStatusVariant(status: string): 'default' | 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'APPROVED': return 'success'
    case 'PENDING': return 'warning'
    case 'REJECTED': return 'danger'
    case 'NEEDS_REVISION': return 'info'
    default: return 'default'
  }
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default function SectionList({ sections, sourceId }: SectionListProps) {
  const router = useRouter()
  const [extracting, setExtracting] = useState<Record<string, boolean>>({})

  const handleExtract = useCallback(async (sectionId: string) => {
    setExtracting(prev => ({ ...prev, [sectionId]: true }))
    try {
      const res = await fetch(`/api/sections/${sectionId}/requirement/extract`, {
        method: 'POST',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        console.error('Extract failed:', data)
      }
      router.refresh()
    } catch (err) {
      console.error('Extract error:', err)
    } finally {
      setExtracting(prev => ({ ...prev, [sectionId]: false }))
    }
  }, [router])

  if (sections.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No sections found for this source.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sections.map(section => (
        <div
          key={section.id}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Section {section.order}
                </span>
                {section.requirement ? (
                  <Badge
                    label={formatStatus(section.requirement.status)}
                    variant={getStatusVariant(section.requirement.status)}
                  />
                ) : (
                  <Badge label="No Requirement" variant="default" />
                )}
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                {section.text.length > 200
                  ? `${section.text.slice(0, 200)}…`
                  : section.text}
              </p>
            </div>
            <div className="flex-shrink-0 flex flex-col gap-2 items-end">
              {section.requirement ? (
                <Link
                  href={`/sources/${sourceId}/sections/${section.id}`}
                  className="inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                >
                  View Requirement
                </Link>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={extracting[section.id]}
                  onClick={() => handleExtract(section.id)}
                >
                  {extracting[section.id] ? 'Processing…' : 'Extract Requirement'}
                </Button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
