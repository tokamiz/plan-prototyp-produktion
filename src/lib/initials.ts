/**
 * Initialen für den Kreis in der Kopfzeile.
 * „Erika Muster“ → „EM“, „Anna-Lena von Berg“ → „AB“, „Familie“ → „F“, ohne Namen → erster Buchstabe der E-Mail.
 */
export function initials(name: string | null | undefined, email?: string | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (first(words[0]) + first(words[words.length - 1])).toUpperCase()
  if (words.length === 1) return first(words[0]).toUpperCase()
  return first(email ?? '').toUpperCase() || '?'
}

/** Erster Buchstabe, auch bei Umlauten und Emojis korrekt (nicht nur das erste Byte) */
function first(word: string): string {
  return Array.from(word.replace(/^[^\p{L}\p{N}]+/u, ''))[0] ?? ''
}
