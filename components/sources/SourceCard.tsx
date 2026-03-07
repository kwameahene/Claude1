import Link from 'next/link'
import Badge from '@/components/ui/Badge'

interface SourceCardProps {
  id: string
  title: string
  type: string
  uploadedAt: Date | string
  _count: {
    sections: number
  }
}

function getTypeVariant(type: string): 'default' | 'info' | 'warning' | 'success' | 'danger' {
  switch (type) {
    case 'REGULATION': return 'danger'
    case 'COMPLIANCE_CONTROL': return 'warning'
    case 'CONTRACT': return 'info'
    case 'POLICY': return 'success'
    default: return 'default'
  }
}

function formatType(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default function SourceCard({ id, title, type, uploadedAt, _count }: SourceCardProps) {
  const uploadDate = typeof uploadedAt === 'string' ? new Date(uploadedAt) : uploadedAt

  return (
    <Link href={`/sources/${id}`} className="block group">
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 hover:shadow-md hover:border-brand-300 transition-all duration-150">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-base font-semibold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-2">
            {title}
          </h3>
          <Badge label={formatType(type)} variant={getTypeVariant(type)} />
        </div>
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>
            {_count.sections} {_count.sections === 1 ? 'section' : 'sections'}
          </span>
          <span>
            {uploadDate.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>
    </Link>
  )
}
