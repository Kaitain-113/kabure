export interface SkoobBook {
  editionId: number | string
  bookId: number | string
  title: string
  author: string
  publisher: string | null
  year: number | string | null
  pages: number | null
  status: string
  rating: number
  progress: number
  finishedAt: string | null
  url: string
  isbn: string | null
  isbn13: string | null
}

export interface BookIdentifiers {
  isbn: string | null
  isbn13: string | null
}
