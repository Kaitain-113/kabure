export function extractUserIdFromUrl (url: string): string | null {
  try {
    const parsedUrl = new URL(url)
    if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'www.skoob.com.br') return null

    const match = parsedUrl.pathname.match(/^\/pt\/user\/([^/]+)\/bookshelf\/?$/)
    return match ? match[1] : null
  } catch {
    return null
  }
}
