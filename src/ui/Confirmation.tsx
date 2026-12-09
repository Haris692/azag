import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Bouton } from './Bouton'

/** Boîte de confirmation modale (élément <dialog> natif : piège du focus et touche Échap). */
export function Confirmation({
  ouvert,
  titre,
  children,
  libelleConfirmer,
  danger = false,
  onConfirmer,
  onFermer,
}: {
  ouvert: boolean
  titre: string
  children: ReactNode
  libelleConfirmer: string
  danger?: boolean
  onConfirmer: () => void
  onFermer: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (ouvert && !d.open) d.showModal()
    if (!ouvert && d.open) d.close()
  }, [ouvert])
  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-titre`}
      onClose={onFermer}
      className="m-auto w-[min(32rem,calc(100%-2rem))] carte p-5 text-[var(--texte)] backdrop:bg-black/50"
    >
      <h2 id={`${id}-titre`} className="mb-2 text-lg font-semibold">
        {titre}
      </h2>
      <div className="space-y-2 text-sm texte-doux">{children}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Bouton variante="secondaire" onClick={onFermer}>
          Annuler
        </Bouton>
        <Bouton
          variante={danger ? 'danger' : 'principal'}
          onClick={() => {
            onConfirmer()
            onFermer()
          }}
        >
          {libelleConfirmer}
        </Bouton>
      </div>
    </dialog>
  )
}
