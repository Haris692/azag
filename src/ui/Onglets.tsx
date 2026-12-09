import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from './cn'

export interface Onglet {
  id: string
  libelle: ReactNode
  contenu: ReactNode
}

/** Onglets accessibles (motif ARIA « tabs ») : flèches, Début, Fin. */
export function Onglets({
  onglets,
  actif,
  onChange,
  libelle,
}: {
  onglets: Onglet[]
  actif: string
  onChange: (id: string) => void
  libelle: string
}) {
  const base = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = Math.max(
    0,
    onglets.findIndex((o) => o.id === actif),
  )

  const clavier = (e: KeyboardEvent) => {
    const n = onglets.length
    let cible: number | null = null
    if (e.key === 'ArrowRight') cible = (index + 1) % n
    else if (e.key === 'ArrowLeft') cible = (index - 1 + n) % n
    else if (e.key === 'Home') cible = 0
    else if (e.key === 'End') cible = n - 1
    if (cible === null) return
    e.preventDefault()
    const o = onglets[cible]
    if (o) {
      onChange(o.id)
      refs.current[cible]?.focus()
    }
  }

  const courant = onglets[index]
  return (
    <div>
      <div
        role="tablist"
        aria-label={libelle}
        className="flex gap-1 overflow-x-auto border-b bordure"
      >
        {onglets.map((o, i) => {
          const sel = i === index
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el
              }}
              role="tab"
              type="button"
              id={`${base}-tab-${o.id}`}
              aria-selected={sel}
              aria-controls={`${base}-panel-${o.id}`}
              tabIndex={sel ? 0 : -1}
              onClick={() => onChange(o.id)}
              onKeyDown={clavier}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
                sel
                  ? 'border-marque-600 text-marque-800 dark:text-marque-200'
                  : 'border-transparent texte-doux hover:text-[var(--texte)]',
              )}
            >
              {o.libelle}
            </button>
          )
        })}
      </div>
      {courant && (
        <div
          role="tabpanel"
          id={`${base}-panel-${courant.id}`}
          aria-labelledby={`${base}-tab-${courant.id}`}
          tabIndex={0}
          className="pt-4"
        >
          {courant.contenu}
        </div>
      )}
    </div>
  )
}
