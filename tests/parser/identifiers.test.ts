import { parseBookIdentifiers } from '../../src/parser/identifiers'

describe('parseBookIdentifiers', () => {
  it('extracts ISBN-13 and ISBN-10 from span elements', () => {
    expect(parseBookIdentifiers(
      '<span>ISBN-13: 978-85-7522-807-1</span><span>ISBN-10: 8575228078</span>'
    )).toEqual({ isbn: '8575228078', isbn13: '9788575228071' })
  })

  it('extracts an ISBN-10 from a span', () => {
    expect(parseBookIdentifiers('<span>ISBN-10: 0-306-40615-2</span>'))
      .toEqual({ isbn: '0306406152', isbn13: null })
  })

  it('preserves alphanumeric ASINs exposed as ISBN-10', () => {
    expect(parseBookIdentifiers('<span>ISBN-10: B09LFWPF7W</span>'))
      .toEqual({ isbn: 'B09LFWPF7W', isbn13: null })
  })

  it('returns empty identifiers when the book has no ISBN', () => {
    expect(parseBookIdentifiers('<html><body><p>Sem identificadores</p></body></html>'))
      .toEqual({ isbn: null, isbn13: null })
  })

  it('uses JSON-LD and then raw HTML when spans do not provide identifiers', () => {
    const html = [
      '<script type="application/ld+json">{"isbn":"9780306406157"}</script>',
      '<div>ISBN-10: 0306406152</div>'
    ].join('')

    expect(parseBookIdentifiers(html)).toEqual({ isbn: '0306406152', isbn13: '9780306406157' })
  })

  it('tolerates malformed HTML and malformed JSON-LD', () => {
    expect(parseBookIdentifiers(
      '<span>ISBN-10: 0306406152<script type="application/ld+json">{oops}</script>'
    )).toEqual({ isbn: '0306406152', isbn13: null })
  })
})
