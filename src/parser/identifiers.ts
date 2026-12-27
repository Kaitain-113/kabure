import type { BookIdentifiers } from '../types'

function normalizeIdentifier (value: string, typeHint?: '10' | '13'): BookIdentifiers {
  const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (!clean) return { isbn: null, isbn13: null }

  if (typeHint === '13' || clean.length === 13) {
    return { isbn: null, isbn13: clean }
  }

  if (typeHint === '10' || clean.length === 10) {
    return { isbn: clean, isbn13: null }
  }

  return { isbn: null, isbn13: null }
}

function textFromHtml (html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
}

function extractFromText (text: string, identifiers: BookIdentifiers): void {
  const match13 = text.match(/ISBN-13\s*:\s*([A-Za-z0-9-]{10,17})/i)
  const match10 = text.match(/ISBN-10\s*:\s*([A-Za-z0-9-]{10,17})/i)

  if (match13 && !identifiers.isbn13) {
    identifiers.isbn13 = normalizeIdentifier(match13[1], '13').isbn13
  }
  if (match10 && !identifiers.isbn) {
    identifiers.isbn = normalizeIdentifier(match10[1], '10').isbn
  }
}

function extractJsonLdIsbn (html: string): string | null {
  const script = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/i)
  if (!script) return null

  try {
    const data: unknown = JSON.parse(script[1])
    if (!data || typeof data !== 'object') return null

    const record = data as Record<string, unknown>
    const workExample = record.workExample
    const workExampleRecord = workExample && typeof workExample === 'object'
      ? workExample as Record<string, unknown>
      : null
    const isbn = record.isbn ?? workExampleRecord?.isbn
    return typeof isbn === 'string' || typeof isbn === 'number' ? String(isbn) : null
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
}

export function parseBookIdentifiers (html: string): BookIdentifiers {
  const identifiers: BookIdentifiers = { isbn: null, isbn13: null }

  const spans = html.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span\s*>/gi)
  for (const span of spans) {
    extractFromText(textFromHtml(span[1]), identifiers)
  }

  if (!identifiers.isbn || !identifiers.isbn13) {
    const jsonLdIsbn = extractJsonLdIsbn(html)
    if (jsonLdIsbn) {
      const parsed = normalizeIdentifier(jsonLdIsbn)
      if (!identifiers.isbn && parsed.isbn) identifiers.isbn = parsed.isbn
      if (!identifiers.isbn13 && parsed.isbn13) identifiers.isbn13 = parsed.isbn13
    }
  }

  if (!identifiers.isbn || !identifiers.isbn13) {
    extractFromText(html, identifiers)
  }

  return identifiers
}
