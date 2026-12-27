import '@picocss/pico/css/pico.min.css'
import './popup.css'
import { downloadCsv } from '../export/csv'
import { extractUserIdFromUrl } from '../parser/user-id'
import {
  isExportStatusMessage,
  isRecord,
  type ExportStatusMessage,
  type MessageResponse
} from './protocol'

declare const __APP_VERSION__: string

const PRIVACY_CONSENT_STORAGE_KEY = 'kaburePrivacyConsentVersion'
const PRIVACY_POLICY_VERSION = '2026-12-27'

function requireElement<T extends HTMLElement> (selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`UI element not found: ${selector}`)
  return element
}

const startButton = requireElement<HTMLButtonElement>('#scrape')
const cancelButton = requireElement<HTMLButtonElement>('#cancel')
const downloadButton = requireElement<HTMLButtonElement>('#download')
const privacyConsent = requireElement<HTMLInputElement>('#privacy-consent')
const statusElement = requireElement<HTMLElement>('#status')
const versionElement = requireElement<HTMLElement>('#version')
const statusDetailElement = requireElement<HTMLElement>('#status-detail')
const progressSection = requireElement<HTMLElement>('#progress-section')
const progressElement = requireElement<HTMLProgressElement>('#progress')
const progressLabel = requireElement<HTMLElement>('#progress-label')
const progressCount = requireElement<HTMLElement>('#progress-count')
const currentBookElement = requireElement<HTMLElement>('#current-book')
const summaryElement = requireElement<HTMLElement>('#summary')
const errorsElement = requireElement<HTMLUListElement>('#errors')
let currentStatus: ExportStatusMessage | null = null
let isOnBookshelfPage = false
let consentStorageAvailable = true

versionElement.textContent = `v${__APP_VERSION__}`

function setStatus (message: string): void {
  statusElement.textContent = message
}

try {
  privacyConsent.checked = localStorage.getItem(PRIVACY_CONSENT_STORAGE_KEY) === PRIVACY_POLICY_VERSION
} catch (error) {
  consentStorageAvailable = false
  setStatus(`Falha ao verificar o consentimento salvo: ${error instanceof Error ? error.message : String(error)}`)
  statusDetailElement.textContent = 'Não foi possível confirmar sua autorização'
}

function setWorking (working: boolean): void {
  startButton.disabled = working ||
    !isOnBookshelfPage ||
    !privacyConsent.checked ||
    !consentStorageAvailable
  cancelButton.disabled = !working
}

async function updatePageEligibility (): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    isOnBookshelfPage = Boolean(tab?.url && extractUserIdFromUrl(tab.url))
    startButton.disabled = !isOnBookshelfPage ||
      !privacyConsent.checked ||
      !consentStorageAvailable ||
      currentStatus?.status === 'running'
    downloadButton.disabled = !isOnBookshelfPage ||
      !currentStatus ||
      currentStatus.status !== 'complete' ||
      currentStatus.total === 0

    if (consentStorageAvailable && (!currentStatus || currentStatus.status === 'idle')) {
      setStatus(isOnBookshelfPage
        ? 'Estante do Skoob detectada.'
        : 'Abra sua estante no Skoob para habilitar a exportação.')
      statusDetailElement.textContent = isOnBookshelfPage
        ? 'Pronto para iniciar'
        : 'A exportação só está disponível na página da estante'
    }
  } catch (error) {
    isOnBookshelfPage = false
    startButton.disabled = true
    setStatus(`Falha ao verificar a página ativa: ${error instanceof Error ? error.message : String(error)}`)
    statusDetailElement.textContent = 'Não foi possível confirmar a página da estante'
  }
}

function renderStatus (status: ExportStatusMessage): void {
  currentStatus = status
  const working = status.status === 'running'
  setWorking(working)
  downloadButton.disabled = !isOnBookshelfPage || status.status !== 'complete' || status.total === 0
  progressSection.hidden = status.status === 'idle'
  progressElement.max = Math.max(status.total, 1)
  progressElement.value = status.processed
  progressCount.textContent = `${status.processed} / ${status.total} livros`
  currentBookElement.textContent = status.currentBook ? `Atual: ${status.currentBook}` : ''
  errorsElement.replaceChildren()

  for (const error of status.errors) {
    const item = document.createElement('li')
    item.textContent = `${error.title}: ${error.message}`
    errorsElement.append(item)
  }

  if (status.status === 'running') {
    setStatus(status.phase === 'bookshelf' ? 'Coletando estante...' : 'Coletando livros e ISBNs...')
    statusDetailElement.textContent = status.phase === 'bookshelf' ? 'Lendo seus livros no Skoob' : 'Exportação em andamento'
    progressLabel.textContent = status.phase === 'bookshelf' ? 'Coletando estante...' : 'Coletando livros e ISBNs...'
    summaryElement.textContent = `${status.processed} processados · ${status.errors.length} erros · ${status.missingIdentifiers ?? 0} sem ISBN`
    return
  }

  if (status.status === 'complete') {
    setStatus(status.total > 0 ? 'Exportação concluída.' : 'A estante não contém livros.')
    statusDetailElement.textContent = status.total > 0 ? 'Pronto para baixar' : 'Nenhum livro encontrado'
    progressLabel.textContent = 'Exportação concluída'
    summaryElement.textContent = `${status.processed} processados · ${status.errors.length} erros · ${status.missingIdentifiers ?? 0} sem ISBN`
    return
  }

  if (status.status === 'cancelled') {
    setStatus('Exportação cancelada.')
    statusDetailElement.textContent = 'Você pode iniciar uma nova exportação'
    progressLabel.textContent = 'Exportação cancelada'
    summaryElement.textContent = `${status.processed} processados · ${status.errors.length} erros · ${status.missingIdentifiers ?? 0} sem ISBN`
    return
  }

  if (status.status === 'error') {
    setStatus(`Falha na exportação: ${status.message ?? 'Erro desconhecido.'}`)
    statusDetailElement.textContent = 'Verifique sua conexão e tente novamente'
    progressLabel.textContent = 'A exportação encontrou um erro'
    summaryElement.textContent = `${status.processed} processados · ${status.errors.length} erros`
    return
  }

  setStatus(consentStorageAvailable
    ? isOnBookshelfPage
      ? 'Estante do Skoob detectada'
      : 'Abra sua estante no Skoob para habilitar a exportação'
    : 'Falha ao verificar o consentimento salvo.')
  statusDetailElement.textContent = consentStorageAvailable
    ? isOnBookshelfPage
      ? 'Pronto para iniciar'
      : 'A exportação só está disponível na página da estante'
    : 'Não foi possível confirmar sua autorização'
  summaryElement.textContent = ''
  progressElement.value = 0
  currentBookElement.textContent = ''
}

privacyConsent.addEventListener('change', () => {
  try {
    if (privacyConsent.checked) {
      localStorage.setItem(PRIVACY_CONSENT_STORAGE_KEY, PRIVACY_POLICY_VERSION)
    } else {
      localStorage.removeItem(PRIVACY_CONSENT_STORAGE_KEY)
    }
    consentStorageAvailable = true
  } catch (error) {
    privacyConsent.checked = false
    consentStorageAvailable = false
    setStatus(`Falha ao salvar o consentimento: ${error instanceof Error ? error.message : String(error)}`)
    statusDetailElement.textContent = 'Não foi possível confirmar sua autorização'
  }
  setWorking(currentStatus?.status === 'running')
})

async function sendCommand (message: Record<string, unknown>): Promise<void> {
  const response: unknown = await chrome.runtime.sendMessage(message)
  if (!isRecord(response) || response.ok !== true) {
    throw new Error(
      isRecord(response) && typeof response.error === 'string'
        ? response.error
        : 'Não foi possível comunicar com o processo de exportação.'
    )
  }
}

async function readTokenClient (tabId: number): Promise<string | null> {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const match = document.cookie.match(/(?:^|;\s*)tokenClient=([^;]+)/)
      return match ? decodeURIComponent(match[1]) : null
    }
  })
  return results[0]?.result ?? null
}

startButton.addEventListener('click', async () => {
  if (!privacyConsent.checked || !consentStorageAvailable) return

  setWorking(true)
  progressElement.value = 0
  progressElement.max = 1
  progressSection.hidden = false
  progressLabel.textContent = 'Conectando ao Skoob...'
  progressCount.textContent = '0 / 0 livros'
  summaryElement.textContent = ''
  errorsElement.replaceChildren()
  setStatus('Conectando à estante do Skoob...')
  statusDetailElement.textContent = 'Preparando exportação'

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const userId = tab?.url ? extractUserIdFromUrl(tab.url) : null
    if (!tab?.id || !userId) {
      isOnBookshelfPage = false
      startButton.disabled = true
      setWorking(false)
      setStatus('Abra sua estante no Skoob para habilitar a exportação.')
      statusDetailElement.textContent = 'A exportação só está disponível na página da estante'
      return
    }
    isOnBookshelfPage = true

    const token = await readTokenClient(tab.id)
    if (!token) {
      throw new Error('The tokenClient cookie was not found on the Skoob page.')
    }

    setStatus('Exportação iniciada. Ela continuará mesmo se esta janela for fechada.')
    statusDetailElement.textContent = 'Coletando seus livros em segundo plano'
    await sendCommand({ type: 'START_EXPORT', userId, token })
  } catch (error) {
    setWorking(false)
    setStatus(`Falha na exportação: ${error instanceof Error ? error.message : String(error)}`)
    statusDetailElement.textContent = 'Verifique a página aberta e tente novamente'
  }
})

cancelButton.addEventListener('click', async () => {
  cancelButton.disabled = true
  setStatus('Cancelando exportação...')
  statusDetailElement.textContent = 'Parando o processo em segundo plano'
  try {
    await sendCommand({ type: 'CANCEL_EXPORT' })
  } catch (error) {
    setStatus(`Falha ao cancelar: ${error instanceof Error ? error.message : String(error)}`)
    cancelButton.disabled = false
  }
})

downloadButton.addEventListener('click', async () => {
  downloadButton.disabled = true
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.url || !extractUserIdFromUrl(tab.url)) {
      isOnBookshelfPage = false
      startButton.disabled = true
      setStatus('Abra sua estante no Skoob para habilitar o download.')
      statusDetailElement.textContent = 'O download só está disponível na página da estante'
      return
    }
    isOnBookshelfPage = true

    const response: unknown = await chrome.runtime.sendMessage({ type: 'GET_EXPORT_CSV' })
    if (!isRecord(response) || response.ok !== true || typeof response.csv !== 'string') {
      throw new Error(
        isRecord(response) && typeof response.error === 'string'
          ? response.error
          : 'Não foi possível obter o arquivo CSV.'
      )
    }
    downloadCsv(response.csv)
    setStatus('Download iniciado.')
    window.close()
  } catch (error) {
    setStatus(`Falha no download: ${error instanceof Error ? error.message : String(error)}`)
  } finally {
    downloadButton.disabled = !isOnBookshelfPage ||
      currentStatus?.status !== 'complete' ||
      currentStatus.total === 0
  }
})

chrome.runtime.onMessage.addListener((message: unknown) => {
  if (isExportStatusMessage(message)) renderStatus(message)
})

void sendCommand({ type: 'GET_EXPORT_STATUS' }).catch((error: unknown) => {
  setStatus(`Falha ao obter o estado da exportação: ${error instanceof Error ? error.message : String(error)}`)
})

void updatePageEligibility()

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) {
    void updatePageEligibility()
  }
})

chrome.tabs.onActivated.addListener(() => {
  void updatePageEligibility()
})
