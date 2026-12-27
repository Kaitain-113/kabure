import { itemsToCsv } from '../../src/export/csv'
import type { SkoobBook } from '../../src/types'

const book: SkoobBook = {
  editionId: 1,
  bookId: 1,
  title: 'Book',
  author: 'Author',
  publisher: 'Publisher',
  year: 2024,
  pages: 100,
  status: 'read',
  rating: 5,
  progress: 100,
  finishedAt: '2026-12-05T03:00:00.000Z',
  url: 'https://www.skoob.com.br/pt/book/1',
  isbn: 'B09LFWPF7W',
  isbn13: '9780306406157'
}

describe('itemsToCsv', () => {
  it('outputs the 24 Maratona columns and normalized book data', () => {
    const [header, row] = itemsToCsv([book]).split('\n')

    expect(header.split(',')).toHaveLength(24)
    expect(row.split(',')).toHaveLength(24)
    expect(row).toContain('2026/12/05')
    expect(row).toContain('B09LFWPF7W')
    expect(row).toContain('9780306406157')
  })

  it('escapes commas and quotes in CSV fields', () => {
    const csv = itemsToCsv([{ ...book, title: 'Book, "Name"' }])

    expect(csv).toContain('"Book, ""Name"""')
  })

  it('quotes line breaks inside CSV fields', () => {
    const csv = itemsToCsv([{ ...book, title: 'First line\nSecond line' }])

    expect(csv).toContain('"First line\nSecond line"')
  })
})
