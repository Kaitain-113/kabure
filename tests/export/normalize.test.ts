import { formatDate, normalizeStatus } from '../../src/export/normalize'

describe('formatDate', () => {
  it('formats a reading date as YYYY/MM/DD', () => {
    expect(formatDate('2026-12-05T03:00:00.000Z')).toBe('2026/12/05')
  })

  it('returns an empty value when the date is missing', () => {
    expect(formatDate(null)).toBe('')
  })
})

describe('normalizeStatus', () => {
  it.each([
    ['read', 'Lido'],
    ['reading', 'Lendo'],
    ['want_to_read', 'Quero ler'],
    ['abandoned', 'Abandonei'],
    ['rereading', 'Relendo'],
    ['unknown', '']
  ])('maps %s to %s', (status, expected) => {
    expect(normalizeStatus(status)).toBe(expected)
  })
})
