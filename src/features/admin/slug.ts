/**
 * Adressname (Slug) aus einem Titel: „Märchenbuch mit Illustrationen“ → „maerchenbuch-mit-illustrationen“.
 * Gleiche Regel wie in der Datenbank: nur a–z, 0–9 und einzelne Bindestriche.
 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // übrige Akzente entfernen (é → e)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '') || 'eintrag'
}

/** Ersten freien Slug finden: basis, basis-2, basis-3 … */
export function uniqueSlug(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`
    if (!taken.includes(candidate)) return candidate
  }
}
