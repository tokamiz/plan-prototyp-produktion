/** CSS-Klassen, die mehrere Komponenten gemeinsam nutzen */
export function buttonClass(variant: 'primary' | 'secondary' = 'primary') {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
  return variant === 'primary'
    ? `${base} bg-accent text-white hover:bg-accent-dark`
    : `${base} border border-line bg-card text-ink hover:border-accent hover:text-accent`
}

export const inputClass =
  'w-full rounded-lg border border-line bg-card px-3 py-2 focus:border-accent focus:outline-none aria-[invalid=true]:border-red-500'

/** Gleiches Aussehen für Suchfeld und Auswahlfelder (gleiche Höhe, gleicher Rahmen) */
export const fieldClass =
  'h-11 w-full rounded-lg border border-line bg-card px-3 text-sm text-ink focus:border-accent focus:outline-none'
