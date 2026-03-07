import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db/client'
import Navbar from '@/components/layout/Navbar'
import WorkflowProgress from '@/components/layout/WorkflowProgress'
import ImpactMatrix from '@/components/impacts/ImpactMatrix'
import StakeholderEditor from '@/components/impacts/StakeholderEditor'
import CoordinationBanner from '@/components/impacts/CoordinationBanner'
import Card from '@/components/ui/Card'
import RecalculateButton from './RecalculateButton'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { sourceId: string; sectionId: string }
}

export default async function ImpactPage({ params }: PageProps) {
  const section = await prisma.section.findUnique({
    where: { id: params.sectionId },
    include: {
      source: { select: { id: true, title: true } },
      requirement: {
        include: {
          impacts: {
            include: {
              capability: true,
              team: true,
              system: true,
            },
          },
          coordination: true,
          solution: { select: { id: true } },
        },
      },
    },
  })

  if (!section || section.sourceId !== params.sourceId) {
    notFound()
  }

  const { requirement } = section

  if (!requirement) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <WorkflowProgress currentStep={3} />
        <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <p className="text-gray-500 mb-4">No requirement found for this section.</p>
            <Link
              href={`/sources/${params.sourceId}/sections/${params.sectionId}`}
              className="text-brand-600 hover:underline text-sm"
            >
              ← Go back to extract a requirement
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const impacts = requirement.impacts.map(impact => ({
    id: impact.id,
    confidenceScore: impact.confidenceScore,
    capability: impact.capability,
    team: impact.team,
    system: impact.system,
  }))

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <WorkflowProgress currentStep={3} />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            href={`/sources/${params.sourceId}/sections/${params.sectionId}`}
            className="text-sm text-brand-600 hover:underline"
          >
            ← Back to Requirement Review
          </Link>
          <div className="mt-2 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Impact & Coordination Analysis</h1>
              <p className="mt-1 text-sm text-gray-500">{requirement.title}</p>
            </div>
            <RecalculateButton requirementId={requirement.id} />
          </div>
        </div>

        {/* Coordination Banner */}
        {requirement.coordination && (
          <div className="mb-6">
            <CoordinationBanner
              coordinationLevel={requirement.coordination.coordinationLevel}
              notes={requirement.coordination.notes}
            />
          </div>
        )}

        {/* Impact Matrix */}
        <Card title="Impact Analysis" className="mb-6">
          <ImpactMatrix requirementId={requirement.id} impacts={impacts} />
        </Card>

        {/* Add Stakeholder */}
        <div className="mb-6">
          <StakeholderEditor requirementId={requirement.id} onAdded={() => {}} />
        </div>

        {/* Navigation */}
        <div className="flex justify-end">
          {requirement.solution ? (
            <Link
              href={`/sources/${params.sourceId}/sections/${params.sectionId}/solution`}
              className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
            >
              Next: View Solution
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </Link>
          ) : (
            <Link
              href={`/sources/${params.sourceId}/sections/${params.sectionId}/solution`}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Generate Solution
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </Link>
          )}
        </div>
      </main>
    </div>
  )
}
