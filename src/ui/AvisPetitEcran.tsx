import { useEffect, useState } from 'react'
import { Monitor, X } from 'lucide-react'

/**
 * Message affiché sur petit écran pour les simulateurs « ordinateur recommandé ».
 * Il n'empêche jamais l'utilisation (cahier des charges § 3).
 */
export function AvisPetitEcran() {
  const [petit, setPetit] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )
  const [ferme, setFerme] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const maj = () => setPetit(mq.matches)
    mq.addEventListener('change', maj)
    return () => mq.removeEventListener('change', maj)
  }, [])
  if (!petit || ferme) return null
  return (
    <div
      role="note"
      className="mb-4 flex items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 p-3 text-sm text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100"
    >
      <Monitor aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p className="flex-1">
        Ce simulateur est plus confortable sur ordinateur, comme au travail. Tu peux quand même
        l’utiliser ici.
      </p>
      <button
        type="button"
        onClick={() => setFerme(true)}
        className="rounded p-1 hover:bg-sky-100 dark:hover:bg-sky-900"
        aria-label="Fermer le message"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  )
}
