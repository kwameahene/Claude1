/**
 * Document sectioner: splits raw text into logical sections for requirement extraction.
 */

export interface ParsedSection {
  text: string
  order: number
}

const MIN_SECTION_CHARS = 50
const MAX_SECTIONS = 100

/**
 * Extract raw text from a file buffer based on MIME type.
 */
export async function extractText(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
    return buffer.toString('utf-8')
  }

  if (mimeType === 'application/pdf') {
    const pdfParse = (await import('pdf-parse')).default
    const data = await pdfParse(buffer)
    return data.text
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }

  // Default: try as plain text
  return buffer.toString('utf-8')
}

/**
 * Split text into sections using heading patterns, falling back to paragraph splits.
 */
export function sectionText(rawText: string): ParsedSection[] {
  const lines = rawText.split('\n')

  // Try heading-based splitting
  const headingPattern = /^(#{1,4}\s+.+|(\d+\.)+\s+.+|\([a-z]\)\s+.+|[A-Z][A-Z\s]{3,}$)/

  const sections: ParsedSection[] = []
  let currentChunk: string[] = []
  let order = 0

  const flush = () => {
    const text = currentChunk.join('\n').trim()
    if (text.length >= MIN_SECTION_CHARS) {
      sections.push({ text, order: order++ })
    }
    currentChunk = []
  }

  let hasHeadings = false

  for (const line of lines) {
    if (headingPattern.test(line.trim())) {
      hasHeadings = true
      if (currentChunk.length > 0) flush()
      currentChunk.push(line)
    } else {
      currentChunk.push(line)
    }
  }
  flush()

  // If no headings were found, fall back to double-newline paragraph splitting
  if (!hasHeadings || sections.length < 2) {
    return paragraphFallback(rawText)
  }

  return sections.slice(0, MAX_SECTIONS)
}

function paragraphFallback(rawText: string): ParsedSection[] {
  const paragraphs = rawText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length >= MIN_SECTION_CHARS)

  // Merge very short paragraphs with the next one
  const merged: string[] = []
  let buffer = ''

  for (const para of paragraphs) {
    if (buffer) {
      buffer += '\n\n' + para
      if (buffer.length >= 200) {
        merged.push(buffer)
        buffer = ''
      }
    } else if (para.length < 200) {
      buffer = para
    } else {
      merged.push(para)
    }
  }
  if (buffer) merged.push(buffer)

  return merged.slice(0, MAX_SECTIONS).map((text, i) => ({ text, order: i }))
}
