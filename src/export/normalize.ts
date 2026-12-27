const SHELF_MAP: Record<string, string> = {
  read: 'Lido',
  reading: 'Lendo',
  want_to_read: 'Quero ler',
  abandoned: 'Abandonei',
  rereading: 'Relendo',
}

export function formatDate (isoString: string | null): string {
  if (!isoString) return ''
  return isoString.slice(0, 10).replace(/-/g, '/')
}

export function normalizeStatus (status: string): string {
  return SHELF_MAP[status] ?? ''
}
