/** CSS-Klassen für Buttons und Links, die wie Buttons aussehen */
export function buttonClass(variant: 'primary' | 'secondary' = 'primary') {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'
  return variant === 'primary'
    ? `${base} bg-accent text-white hover:bg-accent-dark`
    : `${base} border border-line bg-card text-ink hover:border-accent hover:text-accent`
}
