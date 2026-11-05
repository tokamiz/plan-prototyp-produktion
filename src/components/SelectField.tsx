import type { SelectHTMLAttributes } from 'react'
import { fieldClass } from './classes'

/**
 * Auswahlfeld im gleichen Stil wie die Eingabefelder.
 * Der Standardpfeil des Browsers wird ausgeblendet (sieht je nach System anders aus)
 * und durch einen eigenen ersetzt.
 */
export function SelectField({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={`${fieldClass} cursor-pointer appearance-none pr-10 ${className}`} {...props}>
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
