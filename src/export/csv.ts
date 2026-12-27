import type { SkoobBook } from '../types'
import { formatDate, normalizeStatus } from './normalize'

const CSV_HEADERS = [
  'Book Id',
  'Title',
  'Author',
  'Author l-f',
  'Additional Authors',
  'ISBN',
  'ISBN13',
  'My Rating',
  'Average Rating',
  'Publisher',
  'Binding',
  'Number of Pages',
  'Year Published',
  'Original Publication Year',
  'Date Read',
  'Date Added',
  'Bookshelves',
  'Bookshelves with positions',
  'Exclusive Shelf',
  'My Review',
  'Spoiler',
  'Private Notes',
  'Read Count',
  'Owned Copies'
]

function escapeCsvField (value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  const text = String(value)
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function itemsToCsv (items: SkoobBook[]): string {
  const rows = [CSV_HEADERS.join(',')]

  for (const item of items) {
    const row: unknown[] = [
      '',
      item.title,
      item.author,
      '',
      '',
      item.isbn,
      item.isbn13,
      item.rating > 0 ? item.rating : '',
      '',
      item.publisher,
      '',
      item.pages,
      item.year,
      '',
      formatDate(item.finishedAt),
      '',
      '',
      '',
      normalizeStatus(item.status),
      '',
      '',
      '',
      item.status === 'read' ? 1 : '',
      ''
    ]

    rows.push(row.map(escapeCsvField).join(','))
  }

  return rows.join('\n')
}

export function downloadCsv (csvContent: string, filename = 'skoob-data.csv'): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
