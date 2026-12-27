export interface ExportError {
  title: string
  message: string
}

export type ExportPhase = 'bookshelf' | 'identifiers'
export type ExportState = 'idle' | 'running' | 'complete' | 'cancelled' | 'error'

export interface ExportStatusMessage {
  type: 'EXPORT_STATUS'
  status: ExportState
  phase?: ExportPhase
  processed: number
  total: number
  errors: ExportError[]
  currentBook?: string
  missingIdentifiers?: number
  message?: string
}

export interface StartExportMessage {
  type: 'START_EXPORT'
  userId: string
  token: string
}

export interface CancelExportMessage {
  type: 'CANCEL_EXPORT'
}

export interface GetExportStatusMessage {
  type: 'GET_EXPORT_STATUS'
}

export interface GetExportCsvMessage {
  type: 'GET_EXPORT_CSV'
}

export type OffscreenCommand =
  | (StartExportMessage & { source: 'background' })
  | (CancelExportMessage & { source: 'background' })
  | { type: 'REPORT_EXPORT_STATUS', source: 'background' }
  | { type: 'GET_EXPORT_CSV', source: 'background' }

export interface MessageResponse {
  ok: boolean
  error?: string
}

export function isRecord (value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isExportStatusMessage (value: unknown): value is ExportStatusMessage {
  if (!isRecord(value) || value.type !== 'EXPORT_STATUS') return false

  return (value.status === 'idle' ||
    value.status === 'running' ||
    value.status === 'complete' ||
    value.status === 'cancelled' ||
    value.status === 'error') &&
    typeof value.processed === 'number' &&
    typeof value.total === 'number' &&
    Array.isArray(value.errors)
}
