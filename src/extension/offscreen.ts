import { forEachInBatches } from '../api/concurrency'
import { delay, fetchBookIdentifiers, fetchSkoobBookshelf } from '../api/skoob'
import { itemsToCsv } from '../export/csv'
import {
  isRecord,
  type ExportError,
  type ExportPhase,
  type ExportStatusMessage
} from './protocol'

const IDENTIFIER_BATCH_SIZE = 10

let activeController: AbortController | null = null
let currentStatus: ExportStatusMessage = {
  type: 'EXPORT_STATUS',
  status: 'idle',
  processed: 0,
  total: 0,
  errors: []
}
let currentCsv: string | null = null

function errorMessage (error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isAbortError (error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

async function publishStatus (status: ExportStatusMessage): Promise<void> {
  currentStatus = status
  const response: unknown = await chrome.runtime.sendMessage(status)
  if (!isRecord(response) || response.ok !== true) {
    throw new Error('The background service worker did not acknowledge the export status.')
  }
}

async function runExport (userId: string, token: string): Promise<void> {
  if (activeController) {
    await publishStatus(currentStatus)
    return
  }

  currentCsv = null
  const controller = new AbortController()
  activeController = controller
  let phase: ExportPhase = 'bookshelf'
  let processed = 0
  let total = 0
  let currentBook: string | undefined
  let missingIdentifiers = 0
  const errors: ExportError[] = []

  try {
    await publishStatus({
      type: 'EXPORT_STATUS',
      status: 'running',
      phase,
      processed,
      total,
      errors: [],
      missingIdentifiers
    })

    const books = await fetchSkoobBookshelf(userId, token, controller.signal)
    if (controller.signal.aborted) throw new DOMException('Operation cancelled.', 'AbortError')

    phase = 'identifiers'
    total = books.length
    await publishStatus({
      type: 'EXPORT_STATUS',
      status: 'running',
      phase,
      processed,
      total,
      errors: [],
      missingIdentifiers
    })

    await forEachInBatches(books, IDENTIFIER_BATCH_SIZE, async (book) => {
      currentBook = `${book.title} — ${book.author}`

      try {
        const identifiers = await fetchBookIdentifiers(book.editionId, controller.signal)
        book.isbn = identifiers.isbn
        book.isbn13 = identifiers.isbn13
      } catch (error) {
        if (controller.signal.aborted) return
        errors.push({ title: book.title, message: errorMessage(error) })
        console.error(`Failed to fetch identifiers for edition ${book.editionId}.`, error)
      }

      if (controller.signal.aborted) return
      if (!book.isbn && !book.isbn13) missingIdentifiers += 1
      processed += 1
      await publishStatus({
        type: 'EXPORT_STATUS',
        status: 'running',
        phase,
        processed,
        total,
        errors: [...errors],
        currentBook,
        missingIdentifiers
      })
    }, () => delay(400, controller.signal))

    if (controller.signal.aborted) throw new DOMException('Operation cancelled.', 'AbortError')
    if (books.length > 0) currentCsv = itemsToCsv(books)

    await publishStatus({
      type: 'EXPORT_STATUS',
      status: 'complete',
      processed,
      total,
      errors: [...errors],
      currentBook,
      missingIdentifiers
    })
  } catch (error) {
    currentCsv = null
    if (isAbortError(error) || controller.signal.aborted) {
      await publishStatus({
        type: 'EXPORT_STATUS',
        status: 'cancelled',
        processed,
        total,
        errors: [...errors],
        currentBook,
        missingIdentifiers
      })
    } else {
      await publishStatus({
        type: 'EXPORT_STATUS',
        status: 'error',
        processed,
        total,
        errors: [...errors],
        currentBook,
        missingIdentifiers,
        message: errorMessage(error)
      })
    }
  } finally {
    activeController = null
  }
}

function isStartExportMessage (
  value: unknown
): value is { type: 'START_EXPORT', source: 'background', userId: string, token: string } {
  return isRecord(value) &&
    value.type === 'START_EXPORT' &&
    value.source === 'background' &&
    typeof value.userId === 'string' &&
    typeof value.token === 'string'
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isRecord(message) || message.source !== 'background') return

  if (isStartExportMessage(message)) {
    sendResponse({ ok: true })
    void runExport(message.userId, message.token)
    return
  }

  if (message.type === 'CANCEL_EXPORT') {
    activeController?.abort()
    sendResponse({ ok: true })
    return
  }

  if (message.type === 'REPORT_EXPORT_STATUS') {
    sendResponse({ ok: true })
    void publishStatus(currentStatus)
    return
  }

  if (message.type === 'GET_EXPORT_CSV') {
    if (!currentCsv || currentStatus.status !== 'complete') {
      sendResponse({ ok: false, error: 'The CSV is not ready for download.' })
      return
    }
    sendResponse({ ok: true, csv: currentCsv })
  }
})
