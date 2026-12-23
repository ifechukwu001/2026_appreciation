function firstLetterLikeCharacter(word: string): string {
  const characters = Array.from(word)
  return characters.find(character => /[\p{L}\p{N}]/u.test(character)) ?? characters[0] ?? ''
}

/**
 * Derives public initials from a recipient's name.
 * "Ifechukwu Ogidi" -> "IO", "Ada Obi" -> "AO", "Ada" -> "A".
 */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/u).filter(Boolean)
  if (words.length === 0) {
    return '•'
  }

  // Prefer words that actually contain letters or numbers, so decorative
  // leading symbols don't become initials. Emoji-only names still work.
  const meaningfulWords = words.filter(word => /[\p{L}\p{N}]/u.test(word))
  const source = meaningfulWords.length > 0 ? meaningfulWords : words

  const first = firstLetterLikeCharacter(source[0]!)
  const last = source.length > 1 ? firstLetterLikeCharacter(source[source.length - 1]!) : ''
  return `${first}${last}`.toUpperCase()
}
