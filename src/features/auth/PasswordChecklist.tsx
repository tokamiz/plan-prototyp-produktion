import { PASSWORD_RULES } from './schemas'

/** Zeigt beim Tippen, welche Passwort-Regeln schon erfüllt sind */
export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  return (
    <ul id={id} className="mt-2 grid gap-1 text-sm sm:grid-cols-2" aria-label="Anforderungen an das Passwort">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(value)
        return (
          <li key={rule.label} className={`flex items-center gap-2 ${ok ? 'text-gift' : 'text-muted'}`}>
            <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded-full text-[10px] ${ok ? 'bg-gift text-white' : 'border border-line'}`}>
              {ok ? '✓' : ''}
            </span>
            {rule.label}
            <span className="sr-only">{ok ? '(erfüllt)' : '(fehlt noch)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
