import type { BookIdentifiers, SkoobBook } from '../types'
import { parseBookIdentifiers } from '../parser/identifiers'

const BOOKSHELF_URL = 'https://prd-api.skoob.com.br/api/v1/bookshelf'
const BOOK_URL = 'https://www.skoob.com.br/pt/book/'

interface BookshelfResponse {
  total_pages?: unknown
  items?: unknown
}

function asRecord (value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid response from the Skoob API.')
  }
  return value as Record<string, unknown>
}

function numberOrDefault (value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function toShelfBook (value: unknown): SkoobBook {
  const item = asRecord(value)
  if ((typeof item.edition_id !== 'number' && typeof item.edition_id !== 'string') ||
      (typeof item.title !== 'string')) {
    throw new Error('The Skoob API returned a book without an edition or title.')
  }

  return {
    editionId: item.edition_id,
    bookId: typeof item.book_id === 'number' || typeof item.book_id === 'string' ? item.book_id : '',
    title: item.title,
    author: typeof item.author === 'string' ? item.author.trim() : '',
    publisher: typeof item.publisher === 'string' ? item.publisher : null,
    year: typeof item.year === 'number' || typeof item.year === 'string' ? item.year : null,
    pages: typeof item.pages === 'number' ? item.pages : null,
    status: typeof item.status === 'string' ? item.status : '',
    rating: numberOrDefault(item.rating, 0),
    progress: numberOrDefault(item.progress, 0),
    finishedAt: typeof item.finished_at === 'string' ? item.finished_at : null,
    url: `${BOOK_URL}${encodeURIComponent(String(item.edition_id))}`,
    isbn: null,
    isbn13: null
  }
}

export async function fetchSkoobBookshelf (
  userId: string,
  token: string,
  signal: AbortSignal
): Promise<SkoobBook[]> {
  const books: SkoobBook[] = []
  let page = 1
  let totalPages = 1

  while (page <= totalPages) {
    const url = new URL(BOOKSHELF_URL)
    url.search = new URLSearchParams({
      page: String(page),
      limit: '30',
      bookshelf_type: 'book',
      user_id: userId,
      filter: 'all',
      search_type: 'title'
    }).toString()

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while loading bookshelf page ${page}.`)
    }

    const data = asRecord(await response.json()) as BookshelfResponse
    if (data.total_pages !== undefined) {
      if (typeof data.total_pages !== 'number' || !Number.isInteger(data.total_pages) || data.total_pages < 1) {
        throw new Error('The Skoob API returned an invalid page count.')
      }
      totalPages = data.total_pages
    }

    const items = data.items ?? []
    if (!Array.isArray(items)) {
      throw new Error(`The Skoob API returned an invalid book list on page ${page}.`)
    }
    books.push(...items.map(toShelfBook))
    page += 1
  }

  return books
}

export async function fetchBookIdentifiers (
  editionId: number | string,
  signal: AbortSignal
): Promise<BookIdentifiers> {
  const url = `${BOOK_URL}${encodeURIComponent(String(editionId))}`
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while loading edition ${editionId}.`)
  }
  return parseBookIdentifiers(await response.text())
}

export function delay (milliseconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(new DOMException('Operation cancelled.', 'AbortError'))

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, milliseconds)

    function onAbort (): void {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      reject(new DOMException('Operation cancelled.', 'AbortError'))
    }

    signal.addEventListener('abort', onAbort, { once: true })
  })
}
