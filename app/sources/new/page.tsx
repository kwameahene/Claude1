'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'

const SOURCE_TYPES = [
  { value: 'REGULATION', label: 'Regulation' },
  { value: 'COMPLIANCE_CONTROL', label: 'Compliance Control' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'POLICY', label: 'Policy' },
  { value: 'OTHER', label: 'Other' },
]

export default function NewSourcePage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [type, setType] = useState('REGULATION')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please enter a title.')
      return
    }
    if (!file) {
      setError('Please select a file to upload.')
      return
    }

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('type', type)
      formData.append('file', file)

      const res = await fetch('/api/sources', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload source')
      }

      router.push(`/sources/${data.id}`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(message)
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/sources" className="text-sm text-brand-600 hover:underline">
            ← Back to Sources
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">Upload New Source</h1>
          <p className="mt-1 text-sm text-gray-500">
            Upload a document to extract and analyze requirements.
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
          {error && (
            <div className="mb-5">
              <Alert type="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                placeholder="e.g. GDPR Article 32 Requirements"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                Document Type <span className="text-red-500">*</span>
              </label>
              <select
                id="type"
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {SOURCE_TYPES.map(t => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="file" className="block text-sm font-medium text-gray-700 mb-1">
                File <span className="text-red-500">*</span>
              </label>
              <div className="mt-1">
                <input
                  id="file"
                  type="file"
                  accept=".txt,.md,.pdf,.docx"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Accepted formats: .txt, .md, .pdf, .docx
              </p>
            </div>

            {file && (
              <div className="rounded-md bg-gray-50 border border-gray-200 p-3 text-sm text-gray-600">
                <span className="font-medium">Selected:</span> {file.name}{' '}
                <span className="text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link href="/sources">
                <Button variant="secondary" type="button">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" loading={uploading} disabled={!title.trim() || !file}>
                {uploading ? 'Uploading…' : 'Upload Source'}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
