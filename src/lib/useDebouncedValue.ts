import { useEffect, useState } from 'react'

/** Gibt den Wert erst zurück, wenn er sich `delay` Millisekunden nicht mehr geändert hat. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
