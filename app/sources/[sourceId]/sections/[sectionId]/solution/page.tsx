import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db/client'
import Navbar from '@/components/layout/Navbar'
import WorkflowProgress from '@/components/layout/WorkflowProgress'
import SolutionEditor from '@/components/solution/SolutionEditor'
import TaskList from '@/components/solution/TaskList'
import JiraExportPanel from '@/components/export/JiraExportPanel'
import Card from '@/components/ui/Card'
import GenerateSolutionButton from './GenerateSolutionButton'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { sourceId: string; sectionId: string }
}

export default async function SolutionPage({ params }: PageProps) {
  const section = await prisma.section.findUnique({
    where: { id: params.sectionId },
    include: {
      source: { select: { id: true, title: true } },
      requirement: {
        include: {
          solution: {
            include: {
              executionWork: {
                orderBy: { order: 'asc' },
                include: {
                  teamOwner: { select: { id: true, name: true } },
                  references: true,
                },
              },
            },
          },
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
        <WorkflowProgress currentStep={4} />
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

  const { solution } = requirement

  // Gather all existing Jira references across tasks
  const existingReferences = solution
    ? solution.executionWork
        .flatMap(w => w.references)
        .filter(r => r.externalSystem === 'jira')
        .map(r => ({ externalId: r.externalId, externalUrl: r.externalUrl }))
    : []

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <WorkflowProgress currentStep={4} />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            href={`/sources/${params.sourceId}/sections/${params.sectionId}/impact`}
            className="text-sm text-brand-600 hover:underline"
          >
            ← Back to Impact Analysis
          </Link>
          <h1 className="mt-2 text-xl font-bold text-gray-900">Solution & Tasks</h1>
          <p className="mt-1 text-sm text-gray-500">{requirement.title}</p>
        </div>

        {!solution ? (
          <Card title="Solution" className="mb-6">
            <div className="text-center py-10">
              <p className="text-sm text-gray-500 mb-4">
                No solution has been generated yet. Click below to generate one with AI.
              </p>
              <GenerateSolutionButton requirementId={requirement.id} />
            </div>
          </Card>
        ) : (
          <>
            {/* Solution Editor */}
            <Card title="Solution" className="mb-6">
              <SolutionEditor
                requirementId={requirement.id}
                solution={solution}
                onSaved={() => {}}
              />
            </Card>

            {/* Task List */}
            <Card title="Execution Tasks" className="mb-6">
              <TaskList
                solutionId={solution.id}
                tasks={solution.executionWork.map(w => ({
                  id: w.id,
                  title: w.title,
                  description: w.description,
                  teamOwner: w.teamOwner,
                  dependency: w.dependency,
                  order: w.order,
                  references: w.references.map(r => ({
                    id: r.id,
                    externalSystem: r.externalSystem,
                    externalId: r.externalId,
                    externalUrl: r.externalUrl,
                  })),
                }))}
              />
            </Card>

            {/* Jira Export */}
            <JiraExportPanel
              solutionId={solution.id}
              existingReferences={existingReferences}
            />
          </>
        )}
      </main>
    </div>
  )
}
