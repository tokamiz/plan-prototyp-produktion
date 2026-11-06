import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { fieldClass } from './classes'

export type SelectOption = { value: string; label: string }

/**
 * Eigenes Auswahlmenü statt des nativen <select>.
 * Die Liste des Browsers sieht je nach System anders aus und öffnet mal nach oben,
 * mal nach unten. Diese Liste öffnet immer unter dem Feld, im Stil der Website
 * (wie das Konto-Menü).
 *
 * Bedienbar mit Maus und Tastatur: Pfeiltasten, Pos1/Ende, Enter/Leertaste, Escape,
 * Anfangsbuchstabe springt zum passenden Eintrag.
 */
export function SelectField({
  label,
  labelClassName = 'mb-1 block text-sm font-medium',
  value,
  options,
  onChange,
  className = '',
}: {
  label: string
  labelClassName?: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()
  const labelId = `${id}-label`
  const listId = `${id}-list`
  const optionId = (index: number) => `${id}-opt-${index}`

  const selectedIndex = options.findIndex((o) => o.value === value)
  const selected = options[selectedIndex]

  // Klick außerhalb schließt die Liste
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  // Aktiven Eintrag sichtbar halten (lange Listen scrollen)
  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const openList = () => {
    setActive(Math.max(0, selectedIndex))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }
  const choose = (index: number) => {
    const option = options[index]
    if (option && option.value !== value) onChange(option.value)
    close()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const last = options.length - 1
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        openList()
      }
      return
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActive((i) => Math.min(last, i + 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActive((i) => Math.max(0, i - 1))
        break
      case 'Home':
        event.preventDefault()
        setActive(0)
        break
      case 'End':
        event.preventDefault()
        setActive(last)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        break
      case 'Escape':
        event.preventDefault()
        close()
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        // Anfangsbuchstabe: zum nächsten passenden Eintrag springen
        if (event.key.length === 1) {
          const key = event.key.toLowerCase()
          for (let step = 1; step <= options.length; step++) {
            const index = (active + step) % options.length
            if (options[index].label.toLowerCase().startsWith(key)) {
              setActive(index)
              break
            }
          }
        }
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span id={labelId} className={labelClassName} onClick={() => buttonRef.current?.focus()}>
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${fieldClass} flex items-center justify-between gap-2 text-left ${open ? 'border-accent' : ''}`}
      >
        <span className="truncate">{selected?.label ?? ''}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-line bg-card p-1.5 shadow-lg"
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex
            return (
              <li
                key={option.value}
                id={optionId(index)}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                // mousedown statt click: Fokus bleibt am Feld
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
                onMouseMove={() => setActive(index)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                  index === active ? 'bg-paper text-accent' : 'text-ink'
                } ${isSelected ? 'font-medium' : ''}`}
              >
                <span>{option.label}</span>
                {isSelected && (
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m4.5 10.5 3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
