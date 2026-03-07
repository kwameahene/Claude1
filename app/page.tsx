import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-600 mb-8">
          <svg className="h-8 w-8 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
          </svg>
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Requirements Intelligence Platform
        </h1>
        <p className="text-lg text-gray-500 mb-10 max-w-2xl mx-auto">
          AI-powered analysis of regulatory requirements, compliance controls, and contracts.
          Extract, review, assess impact, and generate actionable execution tasks.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/sources"
            className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-6 py-3 text-base font-medium text-white hover:bg-brand-700 transition-colors shadow-sm"
          >
            Get Started
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          {[
            {
              step: '1',
              title: 'Upload Source',
              desc: 'Upload regulations, contracts, or policy documents in PDF, DOCX, or text format.',
            },
            {
              step: '2',
              title: 'Review Requirements',
              desc: 'AI extracts and normalizes individual requirements from each section.',
            },
            {
              step: '3',
              title: 'Assess Impact',
              desc: 'Map requirements to capabilities, teams, and systems to determine coordination level.',
            },
            {
              step: '4',
              title: 'Execute Solutions',
              desc: 'Generate solutions with process, system, and policy changes, and export tasks to Jira.',
            },
          ].map(item => (
            <div key={item.step} className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 text-sm font-bold flex items-center justify-center mb-3">
                {item.step}
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">{item.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
