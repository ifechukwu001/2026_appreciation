import { describe, expect, it } from 'vitest'
import { normalizeLetterPreview } from '#shared/utils/letter-preview'

describe('letter preview normalization', () => {
  it('trims text values and keeps a secure image link', () => {
    expect(normalizeLetterPreview({
      name: '  Ada Obi  ',
      dedication: '  Because you showed up for me.  ',
      imageUrl: '  https://images.example.com/ada.jpg  ',
      message: '  Thank you for everything.\n\nAlways.  ',
    })).toEqual({
      name: 'Ada Obi',
      dedication: 'Because you showed up for me.',
      imageUrl: 'https://images.example.com/ada.jpg',
      message: 'Thank you for everything.\n\nAlways.',
    })
  })

  it('clears a blank dedication and drops invalid or insecure image URLs', () => {
    const base = {
      name: 'Ada Obi',
      dedication: '   ',
      imageUrl: 'http://images.example.com/ada.jpg',
      message: 'Thank you.',
    }

    expect(normalizeLetterPreview(base)).toEqual({
      name: 'Ada Obi',
      dedication: null,
      imageUrl: null,
      message: 'Thank you.',
    })

    expect(normalizeLetterPreview({
      ...base,
      imageUrl: 'https://user:secret@images.example.com/ada.jpg',
    }).imageUrl).toBeNull()

    expect(normalizeLetterPreview({
      ...base,
      imageUrl: 'not-a-url',
    }).imageUrl).toBeNull()
  })

  it('allows an empty draft without throwing', () => {
    expect(normalizeLetterPreview({
      name: '',
      dedication: null,
      imageUrl: null,
      message: '',
    })).toEqual({
      name: '',
      dedication: null,
      imageUrl: null,
      message: '',
    })
  })
})
