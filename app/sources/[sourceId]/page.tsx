import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db/client'
import Navbar from '@/components/layout/Navbar'
import Badge from '@/components/ui/Badge'
import SectionList from '@/components/sources/SectionList'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { sourceId: string }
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

export default async function SourceDetailPage({ params }: PageProps) {
  const source = await prisma.source.findUnique({
    where: { id: params.sourceId },
    include: {
      sections: {
        orderBy: { order: 'asc' },
        include: {
          requirement: {
            select: { id: true, status: true },
          },
        },
      },
    },
  })

  if (!source) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/sources" className="text-sm text-brand-600 hover:underline">
            ← Back to Sources
          </Link>
          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{source.title}</h1>
              <div className="mt-2 flex items-center gap-3">
                <Badge label={formatType(source.type)} variant={getTypeVariant(source.type)} />
                <span className="text-sm text-gray-500">
                  {source.sections.length} {source.sections.length === 1 ? 'section' : 'sections'}
                </span>
                <span className="text-sm text-gray-400">
                  Uploaded {new Date(source.uploadedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        <SectionList sections={source.sections} sourceId={source.id} />
      </main>
    </div>
  )
}
