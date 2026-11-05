/**
 * Euro-Eingabe in Cent umwandeln. Erlaubt „12“, „12,5“, „12,50“, „12.50“ und „12 €“.
 * Gibt null zurück, wenn die Eingabe kein gültiger Betrag ist.
 */
export function parseEuro(input: string): number | null {
  const cleaned = input.replace(/€/g, '').replace(/\s/g, '')
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(cleaned)) return null
  const [euros, cents = ''] = cleaned.split(/[.,]/)
  return Number(euros) * 100 + Number(cents.padEnd(2, '0'))
}

/** Cent als Eingabetext: 1250 → „12,50“, 1000 → „10“ */
export function centsToInput(cents: number | undefined | null): string {
  if (cents == null) return ''
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ',')
}
