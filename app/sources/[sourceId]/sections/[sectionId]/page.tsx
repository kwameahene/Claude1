import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db/client'
import Navbar from '@/components/layout/Navbar'
import WorkflowProgress from '@/components/layout/WorkflowProgress'
import RequirementEditor from '@/components/requirements/RequirementEditor'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import ExtractButton from './ExtractButton'
import ReviewButtons from './ReviewButtons'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { sourceId: string; sectionId: string }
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

export default async function SectionPage({ params }: PageProps) {
  const section = await prisma.section.findUnique({
    where: { id: params.sectionId },
    include: {
      source: { select: { id: true, title: true } },
      requirement: true,
    },
  })

  if (!section || section.sourceId !== params.sourceId) {
    notFound()
  }

  const { requirement } = section

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <WorkflowProgress currentStep={2} />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            href={`/sources/${params.sourceId}`}
            className="text-sm text-brand-600 hover:underline"
          >
            ← Back to {section.source.title}
          </Link>
          <h1 className="mt-2 text-xl font-bold text-gray-900">
            Section {section.order} — Requirement Review
          </h1>
        </div>

        {/* Original text */}
        <Card title="Original Section Text" className="mb-6">
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
            {section.text}
          </p>
        </Card>

        {/* Requirement area */}
        {!requirement ? (
          <Card title="Requirement" className="mb-6">
            <div className="text-center py-8">
              <p className="text-sm text-gray-500 mb-4">
                No requirement has been extracted from this section yet.
              </p>
              <ExtractButton sectionId={params.sectionId} sourceId={params.sourceId} />
            </div>
          </Card>
        ) : (
          <>
            <Card
              title="Requirement"
              className="mb-6"
            >
              <div className="mb-4 flex items-center gap-2">
                <span className="text-sm text-gray-500">Status:</span>
                <Badge
                  label={requirement.status.replace(/_/g, ' ')}
                  variant={getStatusVariant(requirement.status)}
                />
              </div>
              <RequirementEditor
                requirement={requirement}
                sectionId={params.sectionId}
                onSaved={() => {}}
              />
            </Card>

            <div className="flex items-center justify-between gap-4">
              <ReviewButtons
                requirementId={requirement.id}
                currentStatus={requirement.status}
              />
              {requirement.status === 'APPROVED' && (
                <Link
                  href={`/sources/${params.sourceId}/sections/${params.sectionId}/impact`}
                  className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
                >
                  Next: View Impact Analysis
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </Link>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
