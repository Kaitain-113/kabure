import {
  isRecord,
  type CancelExportMessage,
  type GetExportCsvMessage,
  type GetExportStatusMessage,
  type MessageResponse,
  type OffscreenCommand,
  type StartExportMessage
} from './protocol'

let creatingOffscreenDocument: Promise<void> | null = null

async function ensureOffscreenDocument (): Promise<void> {
  if (await chrome.offscreen.hasDocument()) return
  if (!creatingOffscreenDocument) {
    creatingOffscreenDocument = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [chrome.offscreen.Reason.BLOBS],
      justification: 'Keep an export running and create its CSV after the popup closes.'
    }).finally(() => {
      creatingOffscreenDocument = null
    })
  }
  await creatingOffscreenDocument
}

async function sendToOffscreen (message: OffscreenCommand): Promise<void> {
  await ensureOffscreenDocument()
  const response: unknown = await chrome.runtime.sendMessage(message)
  if (!isRecord(response) || response.ok !== true) {
    throw new Error(
      isRecord(response) && typeof response.error === 'string'
        ? response.error
        : 'The offscreen export document did not respond.'
    )
  }
}

async function getCsvFromOffscreen (): Promise<string> {
  await ensureOffscreenDocument()
  const response: unknown = await chrome.runtime.sendMessage({
    type: 'GET_EXPORT_CSV',
    source: 'background'
  })
  if (!isRecord(response) || response.ok !== true || typeof response.csv !== 'string') {
    throw new Error(
      isRecord(response) && typeof response.error === 'string'
        ? response.error
        : 'The completed CSV is not available for download.'
    )
  }
  return response.csv
}

function isStartExportMessage (value: unknown): value is StartExportMessage {
  return isRecord(value) &&
    value.type === 'START_EXPORT' &&
    typeof value.userId === 'string' &&
    typeof value.token === 'string'
}

function isCancelExportMessage (value: unknown): value is CancelExportMessage {
  return isRecord(value) && value.type === 'CANCEL_EXPORT'
}

function isGetExportStatusMessage (value: unknown): value is GetExportStatusMessage {
  return isRecord(value) && value.type === 'GET_EXPORT_STATUS'
}

function isGetExportCsvMessage (value: unknown): value is GetExportCsvMessage {
  return isRecord(value) && value.type === 'GET_EXPORT_CSV'
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (isStartExportMessage(message)) {
    void sendToOffscreen({ ...message, source: 'background' })
      .then(() => sendResponse({ ok: true } satisfies MessageResponse))
      .catch((error: unknown) => {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error)
        } satisfies MessageResponse)
      })
    return true
  }

  if (isCancelExportMessage(message)) {
    void sendToOffscreen({ ...message, source: 'background' })
      .then(() => sendResponse({ ok: true } satisfies MessageResponse))
      .catch((error: unknown) => {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error)
        } satisfies MessageResponse)
      })
    return true
  }

  if (isGetExportStatusMessage(message)) {
    void chrome.offscreen.hasDocument()
      .then(async (hasDocument) => {
        if (!hasDocument) {
          sendResponse({ ok: true } satisfies MessageResponse)
          return
        }
        await sendToOffscreen({ type: 'REPORT_EXPORT_STATUS', source: 'background' })
        sendResponse({ ok: true } satisfies MessageResponse)
      })
      .catch((error: unknown) => {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error)
        } satisfies MessageResponse)
      })
    return true
  }

  if (isGetExportCsvMessage(message)) {
    void getCsvFromOffscreen()
      .then((csv) => sendResponse({ ok: true, csv }))
      .catch((error: unknown) => {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error)
        } satisfies MessageResponse)
      })
    return true
  }

  if (isRecord(message) && message.type === 'EXPORT_STATUS') {
    sendResponse({ ok: true } satisfies MessageResponse)
  }
})
