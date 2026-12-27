import { extractUserIdFromUrl } from '../../src/parser/user-id'

describe('extractUserIdFromUrl', () => {
  it('extracts the user ID from a Skoob bookshelf URL', () => {
    expect(extractUserIdFromUrl('https://www.skoob.com.br/pt/user/12345/bookshelf')).toBe('12345')
  })

  it.each([
    'https://www.skoob.com.br/pt/user/12345',
    'https://www.skoob.com.br/pt/user/12345/bookshelf/reviews',
    'https://skoob.com.br/pt/user/12345/bookshelf',
    'http://www.skoob.com.br/pt/user/12345/bookshelf',
    'https://www.skoob.com.br/'
  ])('returns null for a URL outside the Skoob bookshelf endpoint: %s', (url) => {
    expect(extractUserIdFromUrl(url)).toBeNull()
  })
})
